import { KeyRound, Wallet } from 'lucide-react';
import type { PublicUser } from '../types';
import { cn, formatUsd } from '../lib/utils';

interface BalancePillProps {
  user: PublicUser | null;
  guestFreeQuotaUsd?: number;
  onClick: () => void;
  compact?: boolean;
}

export function BalancePill({ user, onClick, compact }: BalancePillProps) {
  if (!user) {
    return (
      <div className="h-8 w-28 animate-pulse rounded-full bg-slate-200/70 dark:bg-slate-800" />
    );
  }

  const isLow = !user.hasByok && user.balanceUsd <= 1;
  const isEmpty = !user.hasByok && user.balanceUsd <= 0;
  const spent = Math.max(0, Number(user.totalSpentUsd ?? 0));

  return (
    <button
      type="button"
      onClick={onClick}
      title="点击查看完整费用明细、Token 流水与 BYOK API Key 设置"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 h-8 text-xs font-medium transition-colors tabular-nums shrink-0 whitespace-nowrap',
        isEmpty
          ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950'
          : isLow
            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
            : user.hasByok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'skin-border skin-surface text-slate-700 hover:opacity-90 dark:text-slate-200'
      )}
    >
      {user.hasByok ? (
        <KeyRound className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
      )}
      {user.hasByok ? (
        <span>
          BYOK
          {spent > 0 && !compact && (
            <span className="ml-1 opacity-80">· 已耗 {formatUsd(spent, true)}</span>
          )}
        </span>
      ) : (
        <span>
          <span>余 {formatUsd(user.balanceUsd, true)}</span>
          {!compact && (
            <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
              {' '}
              · 已耗 {formatUsd(spent, true)}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
