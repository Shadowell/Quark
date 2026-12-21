import { AlertTriangle, Gift, Loader2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { PublicUser } from '../types';
import { api } from '../lib/api';
import { cn, formatUsd } from '../lib/utils';

interface AuthModalProps {
  open: boolean;
  initialTab: 'login' | 'register';
  quotaNotice?: string | null;
  isGuest: boolean;
  registeredBonusUsd: number;
  onClose: () => void;
  onAuthenticated: (user: PublicUser, message: string) => void;
}

export function AuthModal({
  open,
  initialTab,
  quotaNotice,
  isGuest,
  registeredBonusUsd,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError(null);
      setPassword('');
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (tab === 'register') {
        const res = await api.register(email.trim(), password);
        const msg = res.claimedGuestData
          ? `注册成功！已保留原有项目并获赠 ${formatUsd(res.bonusAddedUsd, true)} 额度`
          : `注册成功！已获赠 ${formatUsd(res.bonusAddedUsd, true)} 额度`;
        onAuthenticated(res.user, msg);
        onClose();
      } else {
        const res = await api.login(email.trim(), password);
        const msg =
          res.migratedProjects > 0
            ? `登录成功，已合并 ${res.migratedProjects} 个游客项目`
            : '登录成功';
        onAuthenticated(res.user, msg);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {tab === 'register' ? '创建 Quark 账户' : '登录 Quark'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isGuest ? '当前访客项目、对话与发布链接将无损保留' : '同步管理你的项目与额度'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* 402 Quota Exceeded Highlight Notice */}
          {quotaNotice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div className="leading-relaxed">
                <p className="font-medium">{quotaNotice}</p>
                {isGuest && (
                  <p className="mt-0.5 opacity-85">
                    注册后可无损保留现有项目，并获赠{' '}
                    <strong>+{formatUsd(registeredBonusUsd, true)}</strong> 额度。
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {[
              { id: 'register' as const, label: '注册账号' },
              { id: 'login' as const, label: '已有账号登录' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError(null);
                }}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-medium transition',
                  tab === item.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'register' && !quotaNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span>
                注册即赠 <strong>+{formatUsd(registeredBonusUsd, true)}</strong> 额度，游客数据原地无损认领
              </span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                邮箱地址
              </label>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                密码
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位字符"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{tab === 'register' ? '注册并保留项目' : '登录'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
