import { KeyRound, Wallet } from 'lucide-react';
import type { PublicUser } from '../types';
import { cn, formatUsd } from '../lib/utils';

interface BalancePillProps {
  user: PublicUser | null;
  guestFreeQuotaUsd: number;
  onClick: () => void;
  compact?: boolean;
}

export function BalancePill({ user, guestFreeQuotaUsd, onClick, compact }: BalancePillProps) {
  if (!user) {
    return (
      <div className="h-8 w-28 animate-pulse rounded-full bg-slate-200/70 dark:bg-slate-800" />
    );
  }

  const isLow = !user.hasByok && user.balanceUsd <= 1;
  const isEmpty = !user.hasByok && user.balanceUsd <= 0;

  return (
    <button
      type="button"
      onClick={onClick}
      title="查看计费明细与 BYOK API Key 设置"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 h-8 text-xs font-medium transition-colors tabular-nums shrink-0',
        isEmpty
          ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950'
          : isLow
            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
            : user.hasByok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      )}
    >
      {user.hasByok ? (
        <KeyRound className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
      )}
      {user.hasByok ? (
        <span>BYOK</span>
      ) : user.isGuest ? (
        <span className="truncate">
          Guest · {formatUsd(user.balanceUsd, true)}
          {!compact && (
            <span className="text-slate-400 dark:text-slate-500">
              {' '}
              / {formatUsd(guestFreeQuotaUsd, true)}
            </span>
          )}
        </span>
      ) : (
        <span>{formatUsd(user.balanceUsd, true)}</span>
      )}
    </button>
  );
}
