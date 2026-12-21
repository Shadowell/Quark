import { ChevronDown, CreditCard, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PublicUser } from '../types';

interface AccountMenuProps {
  user: PublicUser | null;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onOpenBilling: () => void;
  onLogout: () => void;
}

export function AccountMenu({ user, onOpenAuth, onOpenBilling, onLogout }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!user || user.isGuest) {
    return (
      <button
        type="button"
        onClick={() => onOpenAuth('register')}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
      >
        <User className="h-3.5 w-3.5" />
        <span>登录 / 注册</span>
      </button>
    );
  }

  const label = user.email ? user.email.split('@')[0] : '已登录';

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-semibold text-white uppercase">
          {(label || 'U')[0]}
        </span>
        <span className="max-w-[100px] truncate hidden sm:inline">{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700/80 dark:bg-slate-900 z-50">
          <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
              {user.email}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">正式账户</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenBilling();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <CreditCard className="h-3.5 w-3.5 text-slate-400" />
            <span>计费明细 & BYOK</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>退出登录</span>
          </button>
        </div>
      )}
    </div>
  );
}
