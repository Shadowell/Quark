import { eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { getDb } from '../db/index.js';
import { projects, usageLogs, users } from '../db/schema.js';
import { encryptSecret, hashPassword, verifyPassword } from '../lib/crypto.js';
import {
  clearSessionCookie,
  createGuestUser,
  ensureSessionUser,
  issueSessionCookie,
  toPublicUserDto,
  type AppVariables,
} from '../middleware/auth.js';

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email('请输入有效邮箱地址'),
  password: z.string().min(6, '密码至少需要 6 个字符').max(128),
});

const byokSchema = z.object({
  apiKey: z.string().trim().max(256).nullable(),
});

export const authRoutes = new Hono<{ Variables: AppVariables }>();

authRoutes.use('*', ensureSessionUser);

authRoutes.get('/me', (c) => {
  const user = c.get('user');
  return c.json({
    user: toPublicUserDto(user),
    guestFreeQuotaUsd: getEnv().GUEST_FREE_QUOTA_USD,
    registeredBonusUsd: getEnv().REGISTERED_BONUS_USD,
  });
});

authRoutes.post('/register', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const { email, password } = parsed.data;
  const db = getDb();
  const currentUser = c.get('user');

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return c.json({ code: 'EMAIL_EXISTS', message: '该邮箱已注册，请直接登录' }, 409);
  }

  const passwordHash = await hashPassword(password);
  const bonusStr = getEnv().REGISTERED_BONUS_USD.toFixed(6);

  // 若当前会话是匿名访客，原地升级为正式账号以无损保留全部项目/对话/版本/发布链接
  const registered = await db.transaction(async (tx) => {
    if (currentUser.isGuest) {
      const [upgraded] = await tx
        .update(users)
        .set({
          email,
          passwordHash,
          isGuest: false,
          balanceUsd: sql`${users.balanceUsd} + ${bonusStr}::numeric`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, currentUser.id))
        .returning();
      return upgraded!;
    }

    const [created] = await tx
      .insert(users)
      .values({
        email,
        passwordHash,
        isGuest: false,
        balanceUsd: bonusStr,
        totalSpentUsd: '0.000000',
      })
      .returning();
    return created!;
  });

  await issueSessionCookie(c, registered.id);
  return c.json({
    user: toPublicUserDto(registered),
    claimedGuestData: currentUser.isGuest,
    bonusAddedUsd: getEnv().REGISTERED_BONUS_USD,
  });
});

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? '参数错误' },
      400
    );
  }

  const { email, password } = parsed.data;
  const db = getDb();
  const currentUser = c.get('user');

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const target = rows[0];
  if (!target || !target.passwordHash) {
    return c.json({ code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' }, 401);
  }

  const valid = await verifyPassword(password, target.passwordHash);
  if (!valid) {
    return c.json({ code: 'INVALID_CREDENTIALS', message: '邮箱或密码错误' }, 401);
  }

  let migratedProjects = 0;
  if (currentUser.isGuest && currentUser.id !== target.id) {
    migratedProjects = await db.transaction(async (tx) => {
      const moved = await tx
        .update(projects)
        .set({ userId: target.id, updatedAt: new Date() })
        .where(eq(projects.userId, currentUser.id))
        .returning({ id: projects.id });

      await tx
        .update(usageLogs)
        .set({ userId: target.id })
        .where(eq(usageLogs.userId, currentUser.id));

      return moved.length;
    });
  }

  await issueSessionCookie(c, target.id);
  return c.json({
    user: toPublicUserDto(target),
    migratedProjects,
  });
});

authRoutes.post('/logout', async (c) => {
  clearSessionCookie(c);
  const guest = await createGuestUser();
  await issueSessionCookie(c, guest.id);
  return c.json({ ok: true, user: toPublicUserDto(guest) });
});

authRoutes.put('/byok', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = byokSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ code: 'INVALID_INPUT', message: '无效的 API Key 参数' }, 400);
  }

  const currentUser = c.get('user');
  const db = getDb();
  const nextEnc = parsed.data.apiKey ? encryptSecret(parsed.data.apiKey) : null;

  const [updated] = await db
    .update(users)
    .set({ byokApiKeyEnc: nextEnc, updatedAt: new Date() })
    .where(eq(users.id, currentUser.id))
    .returning();

  return c.json({ user: toPublicUserDto(updated!) });
});
