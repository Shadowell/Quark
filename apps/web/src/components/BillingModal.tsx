import { KeyRound, Loader2, ReceiptText, ShieldCheck, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { BillingUsageResponse, PublicUser } from '../types';
import { api } from '../lib/api';
import { cn, formatDateTime, formatTokens, formatUsd } from '../lib/utils';

interface BillingModalProps {
  open: boolean;
  user: PublicUser | null;
  onClose: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
  onOpenRegister: () => void;
}

export function BillingModal({
  open,
  user,
  onClose,
  onUserUpdated,
  onNotifySuccess,
  onNotifyError,
  onOpenRegister,
}: BillingModalProps) {
  const [usage, setUsage] = useState<BillingUsageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBillingUsage();
      setUsage(res);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '加载账单明细失败');
    } finally {
      setLoading(false);
    }
  }, [onNotifyError]);

  useEffect(() => {
    if (open) {
      void loadUsage();
      setApiKeyInput('');
    }
  }, [open, loadUsage]);

  if (!open) return null;

  const handleSaveByok = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) return;
    setSavingKey(true);
    try {
      const res = await api.saveByok(trimmed);
      onUserUpdated(res.user);
      setApiKeyInput('');
      onNotifySuccess('已加密保存 BYOK Gemini API Key');
      void loadUsage();
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '保存 API Key 失败');
    } finally {
      setSavingKey(false);
    }
  };

  const handleClearByok = async () => {
    setSavingKey(true);
    try {
      const res = await api.saveByok(null);
      onUserUpdated(res.user);
      onNotifySuccess('已清除 BYOK API Key，恢复使用平台额度');
      void loadUsage();
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '清除失败');
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              透明计费明细与 BYOK 设置
            </h2>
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                当前可用余额
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatUsd(usage?.balanceUsd ?? user?.balanceUsd ?? 0)}
              </p>
              {user?.isGuest && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRegister();
                  }}
                  className="mt-1.5 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  注册领取 +{formatUsd(usage?.registeredBonusUsd ?? 20, true)} →
                </button>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                累计消耗
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatUsd(usage?.totalSpentUsd ?? user?.totalSpentUsd ?? 0)}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                计费倍率：{usage?.billingMultiplier ?? 1}x
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                BYOK 状态
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                {user?.hasByok ? (
                  <span className="text-emerald-600 dark:text-emerald-400">已启用自有 Key</span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">使用平台额度</span>
                )}
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-slate-400 truncate">
                {user?.hasByok ? user.byokMasked || '已加密存储' : '未配置自定义 Key'}
              </p>
            </div>
          </div>

          {/* BYOK Form */}
          <section className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-blue-500" />
                BYOK（自带 Google Gemini API Key）
              </h3>
              <span className="inline-flex items-center gap-1 text-[10.5px] text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                AES-256-GCM 加密存储
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
              配置后调用将使用你自己的 Key（仅记录 Token 统计，不扣减平台余额），接口永不回传明文。
            </p>
            <form onSubmit={(e) => void handleSaveByok(e)} className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={user?.hasByok ? '输入新 Key 以覆盖当前配置…' : 'AIza...'}
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={savingKey || !apiKeyInput.trim()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition hover:bg-slate-700 disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {savingKey && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>保存 Key</span>
              </button>
              {user?.hasByok && (
                <button
                  type="button"
                  onClick={() => void handleClearByok()}
                  disabled={savingKey}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-45 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>清除</span>
                </button>
              )}
            </form>
          </section>

          {/* Model Pricing Table */}
          {usage && usage.pricing.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Gemini 模型参考单价（USD / 1M Tokens）
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-xs tabular-nums">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">模型</th>
                      <th className="px-3 py-2 text-left font-medium">模型 ID</th>
                      <th className="px-3 py-2 text-right font-medium">输入单价</th>
                      <th className="px-3 py-2 text-right font-medium">输出 + 思考单价</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {usage.pricing.map((m) => (
                      <tr key={m.id} className="text-slate-700 dark:text-slate-200">
                        <td className="px-3 py-2 font-medium">{m.label}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {m.id}
                        </td>
                        <td className="px-3 py-2 text-right">${m.inputPricePer1M.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">${m.outputPricePer1M.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Usage Logs */}
          <section>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
              最近调用流水（最多 50 条）
            </h3>
            {loading && !usage ? (
              <div className="flex justify-center py-8 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : !usage || usage.logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-800">
                暂无调用记录
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-[11px] tabular-nums">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">时间</th>
                      <th className="px-3 py-2 text-left font-medium">Agent</th>
                      <th className="px-3 py-2 text-left font-medium">模型 / 强度</th>
                      <th className="px-3 py-2 text-right font-medium">输入</th>
                      <th className="px-3 py-2 text-right font-medium">输出</th>
                      <th className="px-3 py-2 text-right font-medium">思考</th>
                      <th className="px-3 py-2 text-right font-medium">费用</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {usage.logs.map((log) => (
                      <tr key={log.id} className="text-slate-700 dark:text-slate-300">
                        <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="px-3 py-2 font-medium">{log.agentName}</td>
                        <td className="px-3 py-2 font-mono text-[10.5px]">
                          {log.model}{' '}
                          <span className="text-slate-400">({log.thinkingLevel})</span>
                        </td>
                        <td className="px-3 py-2 text-right">{formatTokens(log.inputTokens)}</td>
                        <td className="px-3 py-2 text-right">{formatTokens(log.outputTokens)}</td>
                        <td className="px-3 py-2 text-right">{formatTokens(log.thoughtsTokens)}</td>
                        <td className="px-3 py-2 text-right font-medium">
                          <span
                            className={cn(
                              log.billingSource === 'byok' && 'text-emerald-600 dark:text-emerald-400'
                            )}
                          >
                            {log.billingSource === 'byok' ? 'BYOK' : formatUsd(log.costUsd)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
