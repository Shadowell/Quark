import { PassThrough, Readable } from 'node:stream';
import archiver from 'archiver';
import { and, asc, desc, eq, max, ne, sql } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import {
  isValidStylePreset,
  isValidThinkingLevel,
  parseEnabledModels,
  type StylePresetId,
  type ThinkingLevel,
} from '../config/models.js';
import { getDb } from '../db/index.js';
import { appRecords, messages, projectAssets, projectFiles, projects, versions } from '../db/schema.js';
import {
  buildPublishedUrl,
  generateShortPrefix,
  validateCustomDomain,
  validateSubdomainSlug,
  verifyDomainDns,
} from '../lib/domains.js';
import { ensureSessionUser, type AppVariables } from '../middleware/auth.js';
import { sanitizeAssetFilename, type ProjectAssetInfo } from './assets.js';
import { runMultiAgentTurn } from '../services/agents.js';
import { assertCanInvoke, QuotaError } from '../services/billing.js';
import { bundleApp } from '../services/bundler.js';
import { validateAttachments, type ImageAttachment } from '../services/gemini.js';
import { mergeProjectFiles, validateProjectPath } from '../services/parser.js';

const uuidSchema = z.string().uuid();

const attachmentSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  base64: z.string().min(1),
  name: z.string().trim().max(120).optional(),
});

const chatBodySchema = z.object({
  prompt: z.string().trim().min(1, '请输入你的需求').max(8000, '需求描述过长（最多 8000 字符）'),
  model: z.string().trim().optional(),
  thinkingLevel: z.string().trim().optional(),
  stylePreset: z.string().trim().optional(),
  attachments: z.array(attachmentSchema).max(3, '最多上传 3 张参考图片').optional(),
  runtimeError: z
    .object({
      message: z.string().min(1).max(2000),
      source: z.string().max(500).optional(),
      stack: z.string().max(4000).optional(),
    })
    .optional(),
});

const saveFilesBodySchema = z.object({
  files: z
    .array(
      z.object({
        path: z.string().min(1),
        content: z.string(),
      })
    )
    .min(1, '至少需要提交一个文件'),
  replaceAll: z.boolean().optional(),
});

const publishBodySchema = z
  .object({
    versionId: z.string().uuid().optional(),
    slug: z.string().optional(),
  })
  .optional();

const bindDomainBodySchema = z.object({
  domain: z.string().trim().min(1, '请输入自定义域名').max(253),
});

const SECRET_SCAN_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Google API Key', regex: /AIza[0-9A-Za-z_-]{35}/ },
  { label: 'OpenAI/Anthropic Key', regex: /\bsk-[0-9A-Za-z_-]{20,}\b/ },
  { label: 'Private Key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

function deriveApiBase(c: Context): string {
  const forwardedProto = c.req.header('x-forwarded-proto')?.split(',')[0]?.trim();
  const forwardedHost = c.req.header('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || c.req.header('host')?.trim();
  if (host) {
    let proto = forwardedProto;
    if (!proto) {
      try {
        proto = new URL(c.req.url).protocol.replace(/:$/, '');
      } catch {
        proto = 'http';
      }
    }
    return `${proto}://${host}`.replace(/\/+$/, '');
  }
  return getEnv().APP_BASE_URL.replace(/\/+$/, '');
}

async function allocateUniqueShortSlug(): Promise<string> {
  const db = getDb();
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateShortPrefix(7);
    const [conflict] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.publishedSlug, candidate))
      .limit(1);
    if (!conflict) {
      return candidate;
    }
  }
  return generateShortPrefix(10);
}

export interface ManualSavePlan {
  forkNewVersion: boolean;
  updateCurrentVersionId: boolean;
  summary: string | null;
}

/**
 * 决定手动保存代码时是「分叉新版本保护线上版本」还是「原地更新未发布草稿」。
 */
export function resolveManualSavePlan(params: {
  publishedVersionId: string | null;
  currentVersionId: string | null;
  targetVersionId: string;
  targetVersionNum: number;
  buildOk: boolean;
}): ManualSavePlan {
  const isEditingPublished =
    params.publishedVersionId !== null && params.publishedVersionId === params.targetVersionId;
  if (isEditingPublished) {
    return {
      forkNewVersion: true,
      updateCurrentVersionId: params.buildOk,
      summary: `手动编辑代码（基于 v${params.targetVersionNum}）`,
    };
  }
  return {
    forkNewVersion: false,
    updateCurrentVersionId: params.buildOk && params.currentVersionId !== params.targetVersionId,
    summary: null,
  };
}

async function ensureOwnedProject(userId: string, projectId: string) {
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  return project ?? null;
}

export const chatRoutes = new Hono<{ Variables: AppVariables }>();

chatRoutes.use('*', ensureSessionUser);

/**
 * POST /api/projects/:id/chat
 * 核心 SSE 接口：智能意图路由 + 4 角色多智能体协同 + esbuild 编译自愈
 */
chatRoutes.post('/:id/chat', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsed = chatBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const env = getEnv();
  const enabledModels = parseEnabledModels(env.ENABLED_GEMINI_MODELS, env.DEFAULT_MODEL);
  const model = parsed.data.model || env.DEFAULT_MODEL;
  if (!enabledModels.some((m) => m.id === model)) {
    return c.json({ code: 'INVALID_MODEL', message: `不支持的模型：${model}` }, 400);
  }

  const rawThinking = parsed.data.thinkingLevel || env.DEFAULT_THINKING_LEVEL;
  if (!isValidThinkingLevel(rawThinking)) {
    return c.json({ code: 'INVALID_THINKING_LEVEL', message: `不支持的思考强度：${rawThinking}` }, 400);
  }
  const thinkingLevel: ThinkingLevel = rawThinking;

  const rawStyle = parsed.data.stylePreset || 'auto';
  const stylePreset: StylePresetId = isValidStylePreset(rawStyle) ? rawStyle : 'auto';

  const rawAttachments = parsed.data.attachments;
  const attachmentsForGemini: ImageAttachment[] | undefined = rawAttachments?.map(
    ({ mimeType, base64 }) => ({ mimeType, base64 })
  );
  try {
    validateAttachments(attachmentsForGemini);
  } catch (err) {
    return c.json(
      { code: 'INVALID_ATTACHMENT', message: err instanceof Error ? err.message : '附件校验失败' },
      400
    );
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  // 前置额度门禁：在开启 SSE 流之前返回标准 HTTP 402
  assertCanInvoke(user);

  const db = getDb();
  const apiBase = deriveApiBase(c);

  const [existingFiles, recentMessages, maxVerRows] = await Promise.all([
    project.currentVersionId
      ? db
          .select({ path: projectFiles.path, content: projectFiles.content })
          .from(projectFiles)
          .where(eq(projectFiles.versionId, project.currentVersionId))
          .orderBy(asc(projectFiles.path))
      : Promise.resolve([]),
    db
      .select({
        role: messages.role,
        agentName: messages.agentName,
        content: messages.content,
      })
      .from(messages)
      .where(eq(messages.projectId, project.id))
      .orderBy(desc(messages.createdAt))
      .limit(10),
    db
      .select({ maxNum: max(versions.versionNum) })
      .from(versions)
      .where(eq(versions.projectId, project.id)),
  ]);

  const nextVersionNum = (maxVerRows[0]?.maxNum ?? 0) + 1;

  // 持久化本轮上传的图片资源到 project_assets（供生成页面通过真实 URL 直接 <img> 嵌入）
  const newAssets: ProjectAssetInfo[] = [];
  if (rawAttachments && rawAttachments.length > 0) {
    for (let i = 0; i < rawAttachments.length; i++) {
      const att = rawAttachments[i]!;
      const filename = sanitizeAssetFilename(att.name, att.mimeType, i);
      const sizeBytes = Buffer.from(att.base64, 'base64').length;
      const [inserted] = await db
        .insert(projectAssets)
        .values({
          projectId: project.id,
          filename,
          mimeType: att.mimeType,
          sizeBytes,
          dataBase64: att.base64,
        })
        .returning({
          id: projectAssets.id,
          filename: projectAssets.filename,
          mimeType: projectAssets.mimeType,
          sizeBytes: projectAssets.sizeBytes,
        });
      if (inserted) {
        newAssets.push({
          id: inserted.id,
          filename: inserted.filename,
          mimeType: inserted.mimeType,
          sizeBytes: inserted.sizeBytes,
          url: `${apiBase}/api/assets/${inserted.id}`,
          isNewThisTurn: true,
        });
      }
    }
  }

  // 读取项目最近 12 条历史图片元数据（绝不读取 dataBase64）
  const historicalRows = await db
    .select({
      id: projectAssets.id,
      filename: projectAssets.filename,
      mimeType: projectAssets.mimeType,
      sizeBytes: projectAssets.sizeBytes,
    })
    .from(projectAssets)
    .where(eq(projectAssets.projectId, project.id))
    .orderBy(desc(projectAssets.createdAt))
    .limit(12);

  const seenAssetIds = new Set(newAssets.map((a) => a.id));
  const projectAssetsList: ProjectAssetInfo[] = [...newAssets];
  for (const row of historicalRows) {
    if (seenAssetIds.has(row.id)) continue;
    seenAssetIds.add(row.id);
    projectAssetsList.push({
      id: row.id,
      filename: row.filename,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      url: `${apiBase}/api/assets/${row.id}`,
      isNewThisTurn: false,
    });
  }

  // 保存用户消息（仅记录轻量图片资源元数据，不落库 base64 大图）
  await db.insert(messages).values({
    projectId: project.id,
    role: 'user',
    content: parsed.data.prompt,
    metadata: {
      model,
      thinkingLevel,
      stylePreset,
      attachmentCount: rawAttachments?.length ?? 0,
      uploadedAssets: newAssets.map(({ id, filename, url, mimeType }) => ({
        id,
        filename,
        url,
        mimeType,
      })),
      hasRuntimeError: Boolean(parsed.data.runtimeError),
    },
  });

  c.header('Content-Type', 'text/event-stream; charset=utf-8');
  c.header('Cache-Control', 'no-cache, no-transform');
  c.header('Connection', 'keep-alive');
  c.header('X-Accel-Buffering', 'no');

  return streamSSE(c, async (stream) => {
    let aborted = false;
    stream.onAbort(() => {
      aborted = true;
    });

    const emit = async (evt: { event: string; data: unknown }) => {
      if (aborted) return;
      await stream.writeSSE({
        event: evt.event,
        data: JSON.stringify(evt.data),
      });
    };

    try {
      const result = await runMultiAgentTurn({
        user: { ...user },
        project,
        prompt: parsed.data.prompt,
        model,
        thinkingLevel,
        stylePreset,
        attachments: attachmentsForGemini,
        projectAssets: projectAssetsList,
        runtimeError: parsed.data.runtimeError,
        existingFiles,
        recentMessages: [...recentMessages].reverse(),
        nextVersionNum,
        apiBase,
        isAborted: () => aborted,
        emit,
        persistVersion: async (input) => {
          const [createdVersion] = await db.transaction(async (tx) => {
            const inserted = await tx
              .insert(versions)
              .values({
                projectId: project.id,
                versionNum: input.versionNum,
                summary: input.summary,
                bundleHtml: input.bundleHtml,
                buildStatus: input.buildStatus,
                buildError: input.buildError,
              })
              .returning();

            const ver = inserted[0]!;
            if (input.files.length > 0) {
              await tx.insert(projectFiles).values(
                input.files.map((f) => ({
                  versionId: ver.id,
                  path: f.path,
                  content: f.content,
                }))
              );
            }

            const projectUpdate: { updatedAt: Date; currentVersionId?: string } = {
              updatedAt: new Date(),
            };
            if (input.buildStatus === 'success') {
              projectUpdate.currentVersionId = ver.id;
            }
            await tx.update(projects).set(projectUpdate).where(eq(projects.id, project.id));

            return inserted;
          });

          const ver = createdVersion!;
          return {
            versionId: ver.id,
            versionNum: ver.versionNum,
            previewUrl: `/preview/${project.id}/${ver.id}`,
          };
        },
      });

      const usages = result.steps.map((s) => ({
        agent: s.agent,
        model,
        thinkingLevel: s.agent === 'Router' ? 'minimal' : s.agent === 'Sam' ? 'low' : thinkingLevel,
        inputTokens: s.inputTokens,
        outputTokens: s.outputTokens,
        thoughtsTokens: s.thoughtsTokens,
        costUsd: s.costUsd,
        durationMs: s.durationMs,
      }));
      const thoughts = result.steps
        .filter((s) => s.thoughts && s.thoughts.trim().length > 0)
        .map((s) => `[${s.agent}] ${s.thoughts!.trim()}`)
        .join('\n\n');

      await db.insert(messages).values({
        projectId: project.id,
        role: 'agent',
        agentName: result.intent === 'build' ? 'Maya' : 'Alex',
        content: result.summary,
        metadata: {
          intent: result.intent,
          reason: result.reason,
          steps: result.steps,
          usages,
          thoughts: thoughts || undefined,
          planCard: result.planCard,
          archCard: result.archCard,
          files: result.changedFiles,
          versionId: result.versionId,
          versionNum: result.versionNum,
          previewUrl: result.previewUrl,
          buildStatus: result.buildStatus,
          buildError: result.buildError,
          suggestions: result.suggestions,
          totalCostUsd: result.totalCostUsd,
          model,
          thinkingLevel,
          stylePreset,
        },
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'CLIENT_ABORTED') {
        return;
      }
      if (err instanceof QuotaError) {
        await emit({
          event: 'error',
          data: { code: err.code, message: err.message },
        });
        return;
      }
      console.error('[Quark Chat SSE Error]', err);
      await emit({
        event: 'error',
        data: {
          code: 'AGENT_ERROR',
          message: err instanceof Error ? err.message : '生成过程中发生未知错误',
        },
      });
    }
  });
});

/**
 * GET /api/projects/:id/versions/:versionId/files
 */
chatRoutes.get('/:id/versions/:versionId/files', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  const versionId = c.req.param('versionId');
  if (!uuidSchema.safeParse(projectId).success || !uuidSchema.safeParse(versionId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目或版本 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  const [version] = await db
    .select({
      id: versions.id,
      versionNum: versions.versionNum,
      summary: versions.summary,
      buildStatus: versions.buildStatus,
      buildError: versions.buildError,
      createdAt: versions.createdAt,
    })
    .from(versions)
    .where(and(eq(versions.id, versionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version) {
    return c.json({ code: 'NOT_FOUND', message: '版本不存在' }, 404);
  }

  const files = await db
    .select({ path: projectFiles.path, content: projectFiles.content })
    .from(projectFiles)
    .where(eq(projectFiles.versionId, version.id))
    .orderBy(asc(projectFiles.path));

  return c.json({
    version: {
      id: version.id,
      versionNum: version.versionNum,
      summary: version.summary,
      buildStatus: version.buildStatus,
      buildError: version.buildError,
      createdAt: version.createdAt.toISOString(),
    },
    files,
  });
});

/**
 * PUT /api/projects/:id/versions/:versionId/files
 * 保存手动代码编辑并立即触发 esbuild 重编译
 */
chatRoutes.put('/:id/versions/:versionId/files', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  const versionId = c.req.param('versionId');
  if (!uuidSchema.safeParse(projectId).success || !uuidSchema.safeParse(versionId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目或版本 ID' }, 400);
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsed = saveFilesBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const validatedIncoming: Array<{ path: string; content: string }> = [];
  for (const file of parsed.data.files) {
    const check = validateProjectPath(file.path);
    if (!check.valid) {
      return c.json({ code: 'INVALID_PATH', message: `${file.path}: ${check.reason}` }, 400);
    }
    validatedIncoming.push({ path: check.normalized, content: file.content });
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  const [version] = await db
    .select()
    .from(versions)
    .where(and(eq(versions.id, versionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version) {
    return c.json({ code: 'NOT_FOUND', message: '版本不存在' }, 404);
  }

  const existingFiles = await db
    .select({ path: projectFiles.path, content: projectFiles.content })
    .from(projectFiles)
    .where(eq(projectFiles.versionId, version.id));

  const nextFiles = parsed.data.replaceAll
    ? validatedIncoming
    : mergeProjectFiles(existingFiles, validatedIncoming);

  const apiBase = deriveApiBase(c);
  const bundleResult = await bundleApp({
    projectId: project.id,
    appToken: project.appToken,
    apiBase,
    title: project.name,
    files: nextFiles,
  });

  const savePlan = resolveManualSavePlan({
    publishedVersionId: project.publishedVersionId,
    currentVersionId: project.currentVersionId,
    targetVersionId: version.id,
    targetVersionNum: version.versionNum,
    buildOk: bundleResult.ok,
  });

  if (savePlan.forkNewVersion) {
    const newVersion = await db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({ maxNum: max(versions.versionNum) })
        .from(versions)
        .where(eq(versions.projectId, project.id));
      const nextVersionNum = (maxRow?.maxNum ?? version.versionNum) + 1;

      const [created] = await tx
        .insert(versions)
        .values({
          projectId: project.id,
          versionNum: nextVersionNum,
          summary: savePlan.summary ?? `手动编辑代码（基于 v${version.versionNum}）`,
          bundleHtml: bundleResult.ok ? bundleResult.html : null,
          buildStatus: bundleResult.ok ? 'success' : 'error',
          buildError: bundleResult.ok ? null : bundleResult.error,
        })
        .returning();

      const createdVer = created!;
      if (nextFiles.length > 0) {
        await tx.insert(projectFiles).values(
          nextFiles.map((f) => ({
            versionId: createdVer.id,
            path: f.path,
            content: f.content,
          }))
        );
      }

      const projectUpdate: { updatedAt: Date; currentVersionId?: string } = {
        updatedAt: new Date(),
      };
      if (savePlan.updateCurrentVersionId) {
        projectUpdate.currentVersionId = createdVer.id;
      }
      await tx.update(projects).set(projectUpdate).where(eq(projects.id, project.id));

      return createdVer;
    });

    const previewUrl = `/preview/${project.id}/${newVersion.id}`;
    return c.json({
      ok: bundleResult.ok,
      createdNewVersion: true,
      version: {
        id: newVersion.id,
        versionNum: newVersion.versionNum,
        summary: newVersion.summary,
        buildStatus: newVersion.buildStatus,
        buildError: newVersion.buildError,
        previewUrl,
        createdAt: newVersion.createdAt.toISOString(),
      },
      ...(bundleResult.ok ? {} : { error: bundleResult.error, errors: bundleResult.errors }),
    });
  }

  await db.transaction(async (tx) => {
    await tx.delete(projectFiles).where(eq(projectFiles.versionId, version.id));
    if (nextFiles.length > 0) {
      await tx.insert(projectFiles).values(
        nextFiles.map((f) => ({
          versionId: version.id,
          path: f.path,
          content: f.content,
        }))
      );
    }

    await tx
      .update(versions)
      .set({
        bundleHtml: bundleResult.ok ? bundleResult.html : null,
        buildStatus: bundleResult.ok ? 'success' : 'error',
        buildError: bundleResult.ok ? null : bundleResult.error,
      })
      .where(eq(versions.id, version.id));

    const projectUpdate: { updatedAt: Date; currentVersionId?: string } = {
      updatedAt: new Date(),
    };
    if (savePlan.updateCurrentVersionId) {
      projectUpdate.currentVersionId = version.id;
    }
    await tx.update(projects).set(projectUpdate).where(eq(projects.id, project.id));
  });

  const previewUrl = `/preview/${project.id}/${version.id}`;
  return c.json({
    ok: bundleResult.ok,
    createdNewVersion: false,
    version: {
      id: version.id,
      versionNum: version.versionNum,
      summary: version.summary,
      buildStatus: bundleResult.ok ? 'success' : 'error',
      buildError: bundleResult.ok ? null : bundleResult.error,
      previewUrl,
      createdAt: version.createdAt.toISOString(),
    },
    ...(bundleResult.ok ? {} : { error: bundleResult.error, errors: bundleResult.errors }),
  });
});

/**
 * POST /api/projects/:id/versions/:versionId/restore
 * 一键回滚当前版本指针
 */
chatRoutes.post('/:id/versions/:versionId/restore', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  const versionId = c.req.param('versionId');
  if (!uuidSchema.safeParse(projectId).success || !uuidSchema.safeParse(versionId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目或版本 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  const [version] = await db
    .select({
      id: versions.id,
      versionNum: versions.versionNum,
      summary: versions.summary,
      buildStatus: versions.buildStatus,
    })
    .from(versions)
    .where(and(eq(versions.id, versionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version) {
    return c.json({ code: 'NOT_FOUND', message: '版本不存在' }, 404);
  }

  await db
    .update(projects)
    .set({ currentVersionId: version.id, updatedAt: new Date() })
    .where(eq(projects.id, project.id));

  return c.json({
    ok: true,
    project: {
      id: project.id,
      currentVersionId: version.id,
    },
    version: {
      id: version.id,
      versionNum: version.versionNum,
      summary: version.summary,
      buildStatus: version.buildStatus,
      previewUrl: `/preview/${project.id}/${version.id}`,
    },
  });
});

/**
 * GET /api/projects/:id/publish-info
 * 获取发布状态、推荐短前缀、自定义域名 DNS 目标与安全检查摘要
 */
chatRoutes.get('/:id/publish-info', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const env = getEnv();
  const db = getDb();
  const isPublished = Boolean(project.publishedVersionId && project.publishedSlug);
  const hasUnpublishedChanges = Boolean(
    isPublished && project.currentVersionId && project.currentVersionId !== project.publishedVersionId
  );

  const suggestedSlug = project.publishedSlug ?? (await allocateUniqueShortSlug());
  const publishedUrl = isPublished
    ? buildPublishedUrl(project.publishedSlug, env.PUBLISH_PROTOCOL, env.PUBLISH_BASE_DOMAIN)
    : null;
  const fallbackPath = isPublished && project.publishedSlug ? `/p/${project.publishedSlug}` : null;

  const targetVersionId = project.currentVersionId || project.publishedVersionId;
  let buildReady = false;
  let noSecrets = true;
  let secretDetail = '未发现明文 API Key 或私钥';
  let sandboxIsolated = true;

  if (targetVersionId) {
    const [[targetVersion], files] = await Promise.all([
      db
        .select({ buildStatus: versions.buildStatus, bundleHtml: versions.bundleHtml })
        .from(versions)
        .where(and(eq(versions.id, targetVersionId), eq(versions.projectId, project.id)))
        .limit(1),
      db
        .select({ path: projectFiles.path, content: projectFiles.content })
        .from(projectFiles)
        .where(eq(projectFiles.versionId, targetVersionId)),
    ]);

    buildReady = Boolean(targetVersion?.buildStatus === 'success' && targetVersion?.bundleHtml);
    sandboxIsolated = !(targetVersion?.bundleHtml?.includes('quarkDB') ?? false);

    for (const file of files) {
      for (const rule of SECRET_SCAN_PATTERNS) {
        if (rule.regex.test(file.content)) {
          noSecrets = false;
          secretDetail = `${file.path} 可能包含 ${rule.label}`;
          break;
        }
      }
      if (!noSecrets) break;
    }
  }

  const items = [
    {
      id: 'build_ready',
      label: '构建产物已就绪',
      passed: buildReady,
      detail: buildReady ? '当前版本已完成 esbuild 打包' : '尚无编译成功的版本',
    },
    {
      id: 'no_secrets',
      label: '未检测到硬编码密钥',
      passed: noSecrets,
      detail: secretDetail,
    },
    {
      id: 'sandbox_isolated',
      label: '隔离令牌与云端数据通道合规',
      passed: sandboxIsolated,
      detail: sandboxIsolated ? '使用受限 X-App-Token 访问云端数据 API' : '检测到不合规的全局对象引用',
    },
  ];

  return c.json({
    isPublished,
    hasUnpublishedChanges,
    slug: project.publishedSlug,
    suggestedSlug,
    publishBaseDomain: env.PUBLISH_BASE_DOMAIN,
    publishedUrl,
    fallbackPath,
    customDomain: project.customDomain,
    customDomainVerified: project.customDomainVerified,
    dnsTargets: {
      cname: env.PUBLISH_BASE_DOMAIN,
      aRecord: env.PUBLISH_SERVER_IP,
    },
    securityCheck: {
      passed: items.every((item) => item.passed),
      items,
    },
  });
});

/**
 * POST /api/projects/:id/publish
 * 发布/更新当前版本到通配符子域名 https://<slug>.<PUBLISH_BASE_DOMAIN>（并保留 /p/:slug 兜底）
 */
chatRoutes.post('/:id/publish', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const rawBody = await c.req.json().catch(() => undefined);
  const parsed = publishBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json({ code: 'INVALID_INPUT', message: '参数错误' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const targetVersionId = parsed.data?.versionId || project.currentVersionId;
  if (!targetVersionId) {
    return c.json({ code: 'NO_VERSION', message: '当前项目尚无已构建成功的版本可发布' }, 400);
  }

  const db = getDb();
  const [version] = await db
    .select({
      id: versions.id,
      buildStatus: versions.buildStatus,
      bundleHtml: versions.bundleHtml,
    })
    .from(versions)
    .where(and(eq(versions.id, targetVersionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version || version.buildStatus !== 'success' || !version.bundleHtml) {
    return c.json({ code: 'VERSION_NOT_READY', message: '所选版本尚未编译成功，无法发布' }, 400);
  }

  let slug = project.publishedSlug;
  if (parsed.data?.slug !== undefined && parsed.data.slug.trim() !== '') {
    const slugCheck = validateSubdomainSlug(parsed.data.slug);
    if (!slugCheck.valid) {
      return c.json({ code: slugCheck.code, message: slugCheck.message }, 400);
    }
    const [conflict] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.publishedSlug, slugCheck.slug), ne(projects.id, project.id)))
      .limit(1);
    if (conflict) {
      return c.json({ code: 'SLUG_TAKEN', message: `前缀 "${slugCheck.slug}" 已被占用，请更换其他名称` }, 409);
    }
    slug = slugCheck.slug;
  } else if (!slug) {
    slug = await allocateUniqueShortSlug();
  }

  await db
    .update(projects)
    .set({
      publishedSlug: slug,
      publishedVersionId: version.id,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  const env = getEnv();
  const apiBase = deriveApiBase(c);
  const url = buildPublishedUrl(slug, env.PUBLISH_PROTOCOL, env.PUBLISH_BASE_DOMAIN) ?? `${apiBase}/p/${slug}`;
  return c.json({
    ok: true,
    slug,
    versionId: version.id,
    path: `/p/${slug}`,
    url,
    fallbackUrl: `${apiBase}/p/${slug}`,
  });
});

/**
 * DELETE /api/projects/:id/publish
 * 下线当前已发布应用（保留子域名前缀以便再次发布）
 */
chatRoutes.delete('/:id/publish', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  await db
    .update(projects)
    .set({ publishedVersionId: null, updatedAt: new Date() })
    .where(eq(projects.id, project.id));

  return c.json({
    ok: true,
    isPublished: false,
    slug: project.publishedSlug,
  });
});

/**
 * POST /api/projects/:id/domain
 * 绑定自定义域名并重置 DNS 验证状态
 */
chatRoutes.post('/:id/domain', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const rawBody = await c.req.json().catch(() => null);
  const parsed = bindDomainBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const env = getEnv();
  const domainCheck = validateCustomDomain(parsed.data.domain, env.PUBLISH_BASE_DOMAIN);
  if (!domainCheck.valid) {
    return c.json({ code: domainCheck.code, message: domainCheck.message }, 400);
  }

  const db = getDb();
  const [conflict] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.customDomain, domainCheck.domain), ne(projects.id, project.id)))
    .limit(1);
  if (conflict) {
    return c.json({ code: 'DOMAIN_TAKEN', message: `域名 "${domainCheck.domain}" 已被其他项目绑定` }, 409);
  }

  await db
    .update(projects)
    .set({
      customDomain: domainCheck.domain,
      customDomainVerified: false,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  return c.json({
    ok: true,
    domain: domainCheck.domain,
    verified: false,
    dnsTargets: {
      cname: env.PUBLISH_BASE_DOMAIN,
      aRecord: env.PUBLISH_SERVER_IP,
    },
  });
});

/**
 * POST /api/projects/:id/domain/verify
 * 通过真实 DNS 查询验证自定义域名是否指向平台 CNAME 或服务器 IP
 */
chatRoutes.post('/:id/domain/verify', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }
  if (!project.customDomain) {
    return c.json({ code: 'NO_DOMAIN', message: '尚未绑定自定义域名' }, 400);
  }

  const env = getEnv();
  const result = await verifyDomainDns(
    project.customDomain,
    env.PUBLISH_BASE_DOMAIN,
    env.PUBLISH_SERVER_IP
  );

  const db = getDb();
  await db
    .update(projects)
    .set({
      customDomainVerified: result.verified,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  return c.json(result);
});

/**
 * DELETE /api/projects/:id/domain
 * 解绑自定义域名
 */
chatRoutes.delete('/:id/domain', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  await db
    .update(projects)
    .set({
      customDomain: null,
      customDomainVerified: false,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  return c.json({
    ok: true,
    customDomain: null,
    customDomainVerified: false,
  });
});

/**
 * GET /api/projects/:id/export
 * 流式导出标准 Vite + React 19 + Tailwind 工程 ZIP
 */
chatRoutes.get('/:id/export', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const versionIdParam = c.req.query('versionId');
  const targetVersionId = versionIdParam || project.currentVersionId;
  if (!targetVersionId || !uuidSchema.safeParse(targetVersionId).success) {
    return c.json({ code: 'NO_VERSION', message: '当前项目尚无可用版本可导出' }, 400);
  }

  const db = getDb();
  const [version] = await db
    .select({ id: versions.id, versionNum: versions.versionNum, summary: versions.summary })
    .from(versions)
    .where(and(eq(versions.id, targetVersionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version) {
    return c.json({ code: 'NOT_FOUND', message: '版本不存在' }, 404);
  }

  const files = await db
    .select({ path: projectFiles.path, content: projectFiles.content })
    .from(projectFiles)
    .where(eq(projectFiles.versionId, version.id))
    .orderBy(asc(projectFiles.path));

  const filePaths = new Set(files.map((f) => f.path));
  const safePkgName =
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'quark-app';

  const archive = archiver('zip', { zlib: { level: 6 } });
  const passThrough = new PassThrough();
  archive.on('error', (err) => {
    passThrough.destroy(err);
  });
  archive.pipe(passThrough);

  archive.append(
    JSON.stringify(
      {
        name: safePkgName,
        private: true,
        version: '0.1.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
        },
        dependencies: {
          react: '^19.1.0',
          'react-dom': '^19.1.0',
          'lucide-react': '^0.511.0',
        },
        devDependencies: {
          '@tailwindcss/vite': '^4.1.0',
          '@types/react': '^19.1.0',
          '@types/react-dom': '^19.1.0',
          '@vitejs/plugin-react': '^4.5.0',
          tailwindcss: '^4.1.0',
          typescript: '^5.8.0',
          vite: '^6.3.0',
        },
      },
      null,
      2
    ),
    { name: 'package.json' }
  );

  archive.append(
    `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
`,
    { name: 'vite.config.ts' }
  );

  archive.append(
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          paths: { '@/*': ['./src/*'] },
        },
        include: ['src'],
      },
      null,
      2
    ),
    { name: 'tsconfig.json' }
  );

  if (!filePaths.has('index.html')) {
    const escapedTitle = project.name
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    archive.append(
      `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapedTitle}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
      { name: 'index.html' }
    );
  }

  if (!filePaths.has('src/main.tsx')) {
    archive.append(
      `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
`,
      { name: 'src/main.tsx' }
    );
  }

  if (!filePaths.has('src/index.css')) {
    archive.append(`@import "tailwindcss";\n`, { name: 'src/index.css' });
  }

  archive.append(
    `# ${project.name}

由 Quark（Multi-Agent App Builder）导出（v${version.versionNum}）。

## 本地运行

\`\`\`bash
pnpm install
pnpm dev
\`\`\`

## 云端数据接口说明

若应用调用了 Quark 云端 PostgreSQL 数据接口（\`window.__QUARK_APP__\`），本地运行前请在 \`index.html\` 中按需注入对应测试环境配置（切勿将真实生产 Token 提交至公开仓库）。
`,
    { name: 'README.md' }
  );

  for (const file of files) {
    const check = validateProjectPath(file.path);
    if (check.valid) {
      archive.append(file.content, { name: check.normalized });
    }
  }

  void archive.finalize();

  const filename = `${safePkgName}-v${version.versionNum}.zip`;
  const webStream = Readable.toWeb(passThrough) as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
});

/**
 * GET /api/projects/:id/collections
 * 列出该项目在云端 app_records 中的集合名与记录数量
 */
chatRoutes.get('/:id/collections', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  const rows = await db
    .select({
      name: appRecords.collection,
      count: sql<number>`count(*)::int`,
      lastUpdatedAt: sql<Date | string | null>`max(${appRecords.updatedAt})`,
    })
    .from(appRecords)
    .where(eq(appRecords.projectId, project.id))
    .groupBy(appRecords.collection)
    .orderBy(asc(appRecords.collection));

  return c.json({
    projectId: project.id,
    collections: rows.map((row) => ({
      name: row.name,
      count: Number(row.count),
      lastUpdatedAt:
        row.lastUpdatedAt instanceof Date
          ? row.lastUpdatedAt.toISOString()
          : row.lastUpdatedAt
            ? String(row.lastUpdatedAt)
            : null,
    })),
  });
});

/**
 * GET /api/projects/:id/assets
 * 返回该项目已上传的图片资源元数据列表（不含 dataBase64）
 */
chatRoutes.get('/:id/assets', async (c) => {
  const user = c.get('user');
  const projectId = c.req.param('id');
  if (!uuidSchema.safeParse(projectId).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const project = await ensureOwnedProject(user.id, projectId);
  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const db = getDb();
  const apiBase = deriveApiBase(c);
  const rows = await db
    .select({
      id: projectAssets.id,
      filename: projectAssets.filename,
      mimeType: projectAssets.mimeType,
      sizeBytes: projectAssets.sizeBytes,
      createdAt: projectAssets.createdAt,
    })
    .from(projectAssets)
    .where(eq(projectAssets.projectId, project.id))
    .orderBy(desc(projectAssets.createdAt))
    .limit(50);

  return c.json({
    projectId: project.id,
    assets: rows.map((row) => ({
      id: row.id,
      filename: row.filename,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      url: `${apiBase}/api/assets/${row.id}`,
      createdAt: row.createdAt.toISOString(),
    })),
  });
});
