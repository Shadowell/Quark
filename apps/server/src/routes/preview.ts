import { and, eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { projects, versions } from '../db/schema.js';
import { buildErrorHtmlPage } from '../services/bundler.js';

const uuidSchema = z.string().uuid();
const slugSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/);

export async function servePublishedProject(
  c: Context,
  lookup: { kind: 'slug'; value: string } | { kind: 'customDomain'; value: string }
): Promise<Response> {
  const db = getDb();
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      publishedVersionId: projects.publishedVersionId,
    })
    .from(projects)
    .where(
      lookup.kind === 'slug'
        ? eq(projects.publishedSlug, lookup.value)
        : eq(projects.customDomain, lookup.value)
    )
    .limit(1);

  if (!project || !project.publishedVersionId) {
    return c.html(buildErrorHtmlPage('应用未发布', '该域名对应的应用尚未发布、已下线或不存在。'), 404);
  }

  const [version] = await db
    .select({
      bundleHtml: versions.bundleHtml,
      buildStatus: versions.buildStatus,
    })
    .from(versions)
    .where(and(eq(versions.id, project.publishedVersionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version || version.buildStatus !== 'success' || !version.bundleHtml) {
    return c.html(buildErrorHtmlPage('应用暂不可用', '已发布的版本构建产物缺失，请重新发布。'), 503);
  }

  c.header('Content-Type', 'text/html; charset=utf-8');
  c.header('Cache-Control', 'no-cache');
  c.header('X-Content-Type-Options', 'nosniff');
  return c.body(version.bundleHtml, 200);
}

export const previewRoutes = new Hono();

/**
 * GET /preview/:projectId/:versionId
 * 返回工作台沙箱预览 HTML（iframe sandbox 严禁挂载 allow-same-origin）
 */
previewRoutes.get('/preview/:projectId/:versionId', async (c) => {
  const projectId = c.req.param('projectId');
  const versionId = c.req.param('versionId');

  if (!uuidSchema.safeParse(projectId).success || !uuidSchema.safeParse(versionId).success) {
    return c.html(buildErrorHtmlPage('无效的预览地址', '项目 ID 或版本 ID 格式不合法。'), 400);
  }

  const db = getDb();
  const [version] = await db
    .select({
      id: versions.id,
      versionNum: versions.versionNum,
      bundleHtml: versions.bundleHtml,
      buildStatus: versions.buildStatus,
      buildError: versions.buildError,
    })
    .from(versions)
    .where(and(eq(versions.id, versionId), eq(versions.projectId, projectId)))
    .limit(1);

  if (!version) {
    return c.html(buildErrorHtmlPage('预览版本不存在', '未找到对应的项目版本快照。'), 404);
  }

  if (version.buildStatus === 'error' || !version.bundleHtml) {
    return c.html(
      buildErrorHtmlPage(
        `v${version.versionNum} 编译失败`,
        version.buildError || '该版本尚未生成可预览的构建产物。'
      ),
      200
    );
  }

  c.header('Content-Type', 'text/html; charset=utf-8');
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  return c.body(version.bundleHtml, 200);
});

/**
 * GET /p/:slug
 * 返回公开已发布应用 HTML（无需登录）
 */
previewRoutes.get('/p/:slug', async (c) => {
  const slug = c.req.param('slug').toLowerCase();
  if (!slugSchema.safeParse(slug).success) {
    return c.html(buildErrorHtmlPage('页面不存在', '未找到该公开应用链接。'), 404);
  }

  const db = getDb();
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      publishedVersionId: projects.publishedVersionId,
    })
    .from(projects)
    .where(eq(projects.publishedSlug, slug))
    .limit(1);

  if (!project || !project.publishedVersionId) {
    return c.html(buildErrorHtmlPage('应用未发布', '该链接对应的应用尚未发布或已被删除。'), 404);
  }

  const [version] = await db
    .select({
      bundleHtml: versions.bundleHtml,
      buildStatus: versions.buildStatus,
    })
    .from(versions)
    .where(and(eq(versions.id, project.publishedVersionId), eq(versions.projectId, project.id)))
    .limit(1);

  if (!version || version.buildStatus !== 'success' || !version.bundleHtml) {
    return c.html(buildErrorHtmlPage('应用暂不可用', '已发布的版本构建产物缺失，请重新发布。'), 503);
  }

  c.header('Content-Type', 'text/html; charset=utf-8');
  c.header('Cache-Control', 'no-cache');
  c.header('X-Content-Type-Options', 'nosniff');
  return c.body(version.bundleHtml, 200);
});
