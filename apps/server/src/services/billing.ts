import { eq, sql } from 'drizzle-orm';
import { getEnv } from '../config/env.js';
import { getModelPrice } from '../config/models.js';
import { getDb } from '../db/index.js';
import { usageLogs, users, type UserRow } from '../db/schema.js';

export type QuotaErrorCode = 'GUEST_QUOTA_EXCEEDED' | 'QUOTA_EXCEEDED';

export class QuotaError extends Error {
  readonly status = 402;
  readonly code: QuotaErrorCode;

  constructor(code: QuotaErrorCode, message: string) {
    super(message);
    this.name = 'QuotaError';
    this.code = code;
  }
}

export function assertCanInvoke(user: Pick<UserRow, 'isGuest' | 'balanceUsd' | 'byokApiKeyEnc'>): void {
  if (user.byokApiKeyEnc) return;
  const balance = Number(user.balanceUsd);
  if (balance > 0) return;

  if (user.isGuest) {
    throw new QuotaError(
      'GUEST_QUOTA_EXCEEDED',
      `免费体验额度（$${getEnv().GUEST_FREE_QUOTA_USD.toFixed(2)}）已用完，注册即可保留当前项目并继续使用`
    );
  }

  throw new QuotaError(
    'QUOTA_EXCEEDED',
    '账户额度已用完，可在设置中配置自带 Gemini API Key（BYOK）继续使用'
  );
}

export interface CostInput {
  model: string;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens?: number;
  multiplier?: number;
}

/**
 * Gemini 4 计费规则：thoughtsTokens 按输出 token 单价计费，保留 6 位小数。
 */
export function calculateCostUsd(input: CostInput): number {
  const { inputPricePer1M, outputPricePer1M } = getModelPrice(input.model);
  const multiplier = input.multiplier ?? getEnv().BILLING_MULTIPLIER;
  const safeInput = Math.max(0, Math.floor(input.inputTokens));
  const safeOutput = Math.max(0, Math.floor(input.outputTokens));
  const safeThoughts = Math.max(0, Math.floor(input.thoughtsTokens ?? 0));

  const raw =
    ((safeInput * inputPricePer1M + (safeOutput + safeThoughts) * outputPricePer1M) / 1_000_000) *
    multiplier;

  return Math.round(raw * 1_000_000) / 1_000_000;
}

export interface RecordUsageParams {
  userId: string;
  projectId?: string | null;
  agentName: string;
  model: string;
  thinkingLevel: string;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
  billingSource: 'platform' | 'byok';
}

export interface RecordUsageResult {
  costUsd: number;
  balanceUsd: number;
  totalSpentUsd: number;
}

/**
 * 在 PostgreSQL 事务中加行级锁（FOR UPDATE）写入流水并原子扣减余额。
 */
export async function recordUsageAndDeduct(params: RecordUsageParams): Promise<RecordUsageResult> {
  const db = getDb();
  const costUsd = calculateCostUsd({
    model: params.model,
    inputTokens: params.inputTokens,
    outputTokens: params.outputTokens,
    thoughtsTokens: params.thoughtsTokens,
  });
  const costStr = costUsd.toFixed(6);

  return db.transaction(async (tx) => {
    const lockedRows = await tx
      .select({
        id: users.id,
        balanceUsd: users.balanceUsd,
        totalSpentUsd: users.totalSpentUsd,
      })
      .from(users)
      .where(eq(users.id, params.userId))
      .for('update');

    const current = lockedRows[0];
    if (!current) {
      throw new Error(`User not found for billing: ${params.userId}`);
    }

    await tx.insert(usageLogs).values({
      userId: params.userId,
      projectId: params.projectId ?? null,
      agentName: params.agentName,
      model: params.model,
      thinkingLevel: params.thinkingLevel,
      inputTokens: Math.max(0, Math.floor(params.inputTokens)),
      outputTokens: Math.max(0, Math.floor(params.outputTokens)),
      thoughtsTokens: Math.max(0, Math.floor(params.thoughtsTokens)),
      costUsd: params.billingSource === 'byok' ? '0.000000' : costStr,
      billingSource: params.billingSource,
    });

    if (params.billingSource === 'byok') {
      return {
        costUsd: 0,
        balanceUsd: Number(current.balanceUsd),
        totalSpentUsd: Number(current.totalSpentUsd),
      };
    }

    const updatedRows = await tx
      .update(users)
      .set({
        balanceUsd: sql`GREATEST(0, ${users.balanceUsd} - ${costStr}::numeric)`,
        totalSpentUsd: sql`${users.totalSpentUsd} + ${costStr}::numeric`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, params.userId))
      .returning({
        balanceUsd: users.balanceUsd,
        totalSpentUsd: users.totalSpentUsd,
      });

    const updated = updatedRows[0]!;
    return {
      costUsd,
      balanceUsd: Number(updated.balanceUsd),
      totalSpentUsd: Number(updated.totalSpentUsd),
    };
  });
}
