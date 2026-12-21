import { and, desc, eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { appRecords, projects } from '../db/schema.js';
import { verifySessionToken } from '../lib/crypto.js';
import { SESSION_COOKIE_NAME } from '../middleware/auth.js';

const uuidSchema = z.string().uuid();
const collectionSchema = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/, '集合名只能包含字母、数字、下划线与短横线');

const recordDataSchema = z.record(z.string(), z.unknown());

/**
 * 校验请求是否有权读写指定项目的云端 PostgreSQL 集合数据：
 * - 生成的沙箱应用 / 公开页 /p/:slug 使用受限请求头 `X-App-Token`
 * - 工作台 Data 面板使用项目所有者会话 Cookie
 */
async function authorizeProjectDataAccess(c: Context, projectId: string): Promise<boolean> {
  if (!uuidSchema.safeParse(projectId).success) return false;
  const db = getDb();
  const [project] = await db
    .select({ id: projects.id, userId: projects.userId, appToken: projects.appToken })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) return false;

  const appToken = c.req.header('x-app-token');
  if (appToken && appToken === project.appToken) {
    return true;
  }

  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  if (sessionToken) {
    const payload = await verifySessionToken(sessionToken);
    if (payload && payload.userId === project.userId) {
      return true;
    }
  }

  return false;
}

export const appDataRoutes = new Hono();

appDataRoutes.get('/:projectId/data/:collection', async (c) => {
  const projectId = c.req.param('projectId');
  const collection = c.req.param('collection');
  if (!collectionSchema.safeParse(collection).success) {
    return c.json({ code: 'INVALID_COLLECTION', message: '非法集合名称' }, 400);
  }
  if (!(await authorizeProjectDataAccess(c, projectId))) {
    return c.json({ code: 'FORBIDDEN', message: '无权访问该应用数据' }, 403);
  }

  const db = getDb();
  const records = await db
    .select()
    .from(appRecords)
    .where(and(eq(appRecords.projectId, projectId), eq(appRecords.collection, collection)))
    .orderBy(desc(appRecords.createdAt))
    .limit(200);

  return c.json({ collection, records });
});

appDataRoutes.post('/:projectId/data/:collection', async (c) => {
  const projectId = c.req.param('projectId');
  const collection = c.req.param('collection');
  if (!collectionSchema.safeParse(collection).success) {
    return c.json({ code: 'INVALID_COLLECTION', message: '非法集合名称' }, 400);
  }
  if (!(await authorizeProjectDataAccess(c, projectId))) {
    return c.json({ code: 'FORBIDDEN', message: '无权写入该应用数据' }, 403);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = recordDataSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ code: 'INVALID_DATA', message: '请求体必须是 JSON 对象' }, 400);
  }

  const db = getDb();
  const [record] = await db
    .insert(appRecords)
    .values({
      projectId,
      collection,
      data: parsed.data,
    })
    .returning();

  return c.json({ record }, 201);
});

appDataRoutes.put('/:projectId/data/:collection/:recordId', async (c) => {
  const projectId = c.req.param('projectId');
  const collection = c.req.param('collection');
  const recordId = c.req.param('recordId');
  if (!collectionSchema.safeParse(collection).success || !uuidSchema.safeParse(recordId).success) {
    return c.json({ code: 'INVALID_INPUT', message: '非法集合名或记录 ID' }, 400);
  }
  if (!(await authorizeProjectDataAccess(c, projectId))) {
    return c.json({ code: 'FORBIDDEN', message: '无权修改该应用数据' }, 403);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = recordDataSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ code: 'INVALID_DATA', message: '请求体必须是 JSON 对象' }, 400);
  }

  const db = getDb();
  const [updated] = await db
    .update(appRecords)
    .set({ data: parsed.data, updatedAt: new Date() })
    .where(
      and(
        eq(appRecords.id, recordId),
        eq(appRecords.projectId, projectId),
        eq(appRecords.collection, collection)
      )
    )
    .returning();

  if (!updated) {
    return c.json({ code: 'NOT_FOUND', message: '记录不存在' }, 404);
  }

  return c.json({ record: updated });
});

appDataRoutes.delete('/:projectId/data/:collection/:recordId', async (c) => {
  const projectId = c.req.param('projectId');
  const collection = c.req.param('collection');
  const recordId = c.req.param('recordId');
  if (!collectionSchema.safeParse(collection).success || !uuidSchema.safeParse(recordId).success) {
    return c.json({ code: 'INVALID_INPUT', message: '非法集合名或记录 ID' }, 400);
  }
  if (!(await authorizeProjectDataAccess(c, projectId))) {
    return c.json({ code: 'FORBIDDEN', message: '无权删除该应用数据' }, 403);
  }

  const db = getDb();
  const [deleted] = await db
    .delete(appRecords)
    .where(
      and(
        eq(appRecords.id, recordId),
        eq(appRecords.projectId, projectId),
        eq(appRecords.collection, collection)
      )
    )
    .returning({ id: appRecords.id });

  if (!deleted) {
    return c.json({ code: 'NOT_FOUND', message: '记录不存在' }, 404);
  }

  return c.json({ ok: true, id: deleted.id });
});
