import { eq } from 'drizzle-orm';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { getEnv, isProd } from '../config/env.js';
import { getDb } from '../db/index.js';
import { users, type UserRow } from '../db/schema.js';
import { decryptSecret, maskApiKey, signSessionToken, verifySessionToken } from '../lib/crypto.js';

export const SESSION_COOKIE_NAME = 'quark_session';

export type AppVariables = {
  user: UserRow;
};

export interface PublicUserDto {
  id: string;
  email: string | null;
  isGuest: boolean;
  balanceUsd: number;
  totalSpentUsd: number;
  hasByok: boolean;
  byokMasked: string | null;
  createdAt: string;
}

export function toPublicUserDto(user: UserRow): PublicUserDto {
  let byokMasked: string | null = null;
  if (user.byokApiKeyEnc) {
    try {
      byokMasked = maskApiKey(decryptSecret(user.byokApiKeyEnc));
    } catch {
      byokMasked = '****';
    }
  }
  return {
    id: user.id,
    email: user.email,
    isGuest: user.isGuest,
    balanceUsd: Number(user.balanceUsd),
    totalSpentUsd: Number(user.totalSpentUsd),
    hasByok: Boolean(user.byokApiKeyEnc),
    byokMasked,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function issueSessionCookie(c: Context, userId: string): Promise<void> {
  const token = await signSessionToken(userId);
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isProd(),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
}

export async function createGuestUser(): Promise<UserRow> {
  const db = getDb();
  const initialBalance = getEnv().GUEST_FREE_QUOTA_USD.toFixed(6);
  const [created] = await db
    .insert(users)
    .values({
      isGuest: true,
      balanceUsd: initialBalance,
      totalSpentUsd: '0.000000',
    })
    .returning();
  if (!created) throw new Error('Failed to create guest user');
  return created;
}

/**
 * 读取当前会话用户；若无有效 Cookie，则自动创建带默认 $10 体验额度的匿名访客。
 */
export const ensureSessionUser: MiddlewareHandler<{ Variables: AppVariables }> = async (
  c,
  next
) => {
  if (c.get('user')) {
    await next();
    return;
  }
  const db = getDb();
  const token = getCookie(c, SESSION_COOKIE_NAME);
  let user: UserRow | undefined;

  if (token) {
    const payload = await verifySessionToken(token);
    if (payload) {
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, payload.userId))
        .limit(1);
      user = rows[0];
    }
  }

  if (!user) {
    user = await createGuestUser();
    await issueSessionCookie(c, user.id);
  }

  c.set('user', user);
  await next();
};
