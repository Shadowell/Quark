import { desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { getEnv } from '../config/env.js';
import { parseEnabledModels } from '../config/models.js';
import { getDb } from '../db/index.js';
import { usageLogs } from '../db/schema.js';
import { ensureSessionUser, type AppVariables } from '../middleware/auth.js';

export const billingRoutes = new Hono<{ Variables: AppVariables }>();

billingRoutes.use('*', ensureSessionUser);

billingRoutes.get('/usage', async (c) => {
  const user = c.get('user');
  const env = getEnv();
  const db = getDb();

  const logs = await db
    .select()
    .from(usageLogs)
    .where(eq(usageLogs.userId, user.id))
    .orderBy(desc(usageLogs.createdAt))
    .limit(50);

  return c.json({
    balanceUsd: Number(user.balanceUsd),
    totalSpentUsd: Number(user.totalSpentUsd),
    isGuest: user.isGuest,
    guestFreeQuotaUsd: env.GUEST_FREE_QUOTA_USD,
    registeredBonusUsd: env.REGISTERED_BONUS_USD,
    billingMultiplier: env.BILLING_MULTIPLIER,
    hasByok: Boolean(user.byokApiKeyEnc),
    pricing: parseEnabledModels(env.ENABLED_GEMINI_MODELS, env.DEFAULT_MODEL).map((m) => ({
      id: m.id,
      label: m.label,
      inputPricePer1M: m.inputPricePer1M,
      outputPricePer1M: m.outputPricePer1M,
    })),
    logs: logs.map((row) => ({
      id: row.id,
      projectId: row.projectId,
      agentName: row.agentName,
      model: row.model,
      thinkingLevel: row.thinkingLevel,
      inputTokens: row.inputTokens,
      outputTokens: row.outputTokens,
      thoughtsTokens: row.thoughtsTokens,
      costUsd: Number(row.costUsd),
      billingSource: row.billingSource,
      createdAt: row.createdAt.toISOString(),
    })),
  });
});
