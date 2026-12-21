import { and, asc, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { getDb } from '../db/index.js';
import { messages, projects, versions } from '../db/schema.js';
import { generateAppToken } from '../lib/crypto.js';
import { buildPublishedUrl } from '../lib/domains.js';
import { ensureSessionUser, type AppVariables } from '../middleware/auth.js';

function withPublishedUrl<
  T extends {
    publishedSlug: string | null;
    publishedVersionId: string | null;
    customDomain: string | null;
    customDomainVerified: boolean;
  },
>(row: T) {
  const env = getEnv();
  return {
    ...row,
    publishedUrl:
      row.publishedVersionId && row.publishedSlug
        ? buildPublishedUrl(row.publishedSlug, env.PUBLISH_PROTOCOL, env.PUBLISH_BASE_DOMAIN)
        : null,
  };
}

const uuidSchema = z.string().uuid();

const createProjectSchema = z.object({
  name: z.string().trim().min(1, '项目名不能为空').max(80),
  description: z.string().trim().max(500).default(''),
});

const patchProjectSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
});

export const projectRoutes = new Hono<{ Variables: AppVariables }>();

projectRoutes.use('*', ensureSessionUser);

projectRoutes.get('/', async (c) => {
  const user = c.get('user');
  const db = getDb();

  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      currentVersionId: projects.currentVersionId,
      publishedSlug: projects.publishedSlug,
      publishedVersionId: projects.publishedVersionId,
      customDomain: projects.customDomain,
      customDomainVerified: projects.customDomainVerified,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.updatedAt));

  return c.json({ projects: rows.map(withPublishedUrl) });
});

projectRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const db = getDb();
  const [created] = await db
    .insert(projects)
    .values({
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      appToken: generateAppToken(),
    })
    .returning({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      currentVersionId: projects.currentVersionId,
      publishedSlug: projects.publishedSlug,
      publishedVersionId: projects.publishedVersionId,
      customDomain: projects.customDomain,
      customDomainVerified: projects.customDomainVerified,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    });

  return c.json({ project: created ? withPublishedUrl(created) : null }, 201);
});

projectRoutes.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  if (!uuidSchema.safeParse(id).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, user.id)))
    .limit(1);

  if (!project) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  const [msgList, verList] = await Promise.all([
    db
      .select()
      .from(messages)
      .where(eq(messages.projectId, project.id))
      .orderBy(asc(messages.createdAt)),
    db
      .select({
        id: versions.id,
        versionNum: versions.versionNum,
        summary: versions.summary,
        buildStatus: versions.buildStatus,
        buildError: versions.buildError,
        createdAt: versions.createdAt,
      })
      .from(versions)
      .where(eq(versions.projectId, project.id))
      .orderBy(desc(versions.versionNum)),
  ]);

  return c.json({
    project: withPublishedUrl({
      id: project.id,
      name: project.name,
      description: project.description,
      currentVersionId: project.currentVersionId,
      publishedSlug: project.publishedSlug,
      publishedVersionId: project.publishedVersionId,
      customDomain: project.customDomain,
      customDomainVerified: project.customDomainVerified,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    }),
    messages: msgList,
    versions: verList,
  });
});

projectRoutes.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  if (!uuidSchema.safeParse(id).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = patchProjectSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ code: 'INVALID_INPUT', message: '参数错误' }, 400);
  }

  const db = getDb();
  const updates: { name?: string; description?: string; updatedAt: Date } = {
    updatedAt: new Date(),
  };
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;

  const [updated] = await db
    .update(projects)
    .set(updates)
    .where(and(eq(projects.id, id), eq(projects.userId, user.id)))
    .returning({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      currentVersionId: projects.currentVersionId,
      publishedSlug: projects.publishedSlug,
      publishedVersionId: projects.publishedVersionId,
      customDomain: projects.customDomain,
      customDomainVerified: projects.customDomainVerified,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    });

  if (!updated) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  return c.json({ project: withPublishedUrl(updated) });
});

projectRoutes.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  if (!uuidSchema.safeParse(id).success) {
    return c.json({ code: 'INVALID_ID', message: '无效的项目 ID' }, 400);
  }

  const db = getDb();
  const [deleted] = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, user.id)))
    .returning({ id: projects.id });

  if (!deleted) {
    return c.json({ code: 'NOT_FOUND', message: '项目不存在' }, 404);
  }

  return c.json({ ok: true, id: deleted.id });
});
