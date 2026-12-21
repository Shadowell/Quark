import { ArrowUpRight, Check, CheckCircle2, Copy, Globe, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface PublishSuccessPayload {
  url: string;
  fallbackPath?: string | null;
  slug: string;
  versionNum: number;
  isUpdate: boolean;
  customDomain?: string | null;
  customDomainVerified?: boolean;
}

interface PublishSuccessModalProps {
  data: PublishSuccessPayload | null;
  onClose: () => void;
}

export function PublishSuccessModal({ data, onClose }: PublishSuccessModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setCopiedKey(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [data, onClose]);

  if (!data) return null;

  const hasVerifiedDomain = Boolean(data.customDomain && data.customDomainVerified);
  const customDomainUrl = hasVerifiedDomain ? `https://${data.customDomain}` : null;
  const primaryUrl = customDomainUrl || data.url;
  const fallbackFullUrl = data.fallbackPath
    ? `${window.location.origin}${data.fallbackPath}`
    : null;

  const copyText = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={data.isUpdate ? '已更新线上版本' : '发布成功'}
        className="w-full max-w-lg rounded-2xl border skin-border skin-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900/70">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {data.isUpdate ? '已更新线上版本' : '发布成功'}
                </h2>
                <span className="rounded-full skin-muted border skin-border px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                  v{data.versionNum}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                你的应用已上线至云端 HTTPS 地址，任何人打开链接即可直接访问。
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* URL Card */}
        <div className="px-6 pb-5 space-y-3">
          <div className="rounded-xl border skin-border skin-muted p-3.5 space-y-2.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {hasVerifiedDomain ? '自定义主域名（已验证）' : '最终访问链接'}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  HTTPS 已就绪
                </span>
              </div>
              <a
                href={primaryUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 font-mono text-xs sm:text-[13px] font-semibold skin-accent-text hover:underline break-all"
              >
                <Globe className="h-4 w-4 shrink-0" />
                <span>{primaryUrl}</span>
              </a>
            </div>

            {hasVerifiedDomain && (
              <div className="pt-2.5 border-t skin-border flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400 shrink-0">默认子域名</span>
                <a
                  href={data.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-slate-600 hover:underline dark:text-slate-300 truncate"
                >
                  {data.url}
                </a>
              </div>
            )}

            {data.fallbackPath && fallbackFullUrl && (
              <div className="pt-2 border-t skin-border flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400 shrink-0">备用路径</span>
                <a
                  href={fallbackFullUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-slate-500 hover:underline dark:text-slate-400 truncate"
                >
                  {data.fallbackPath}
                </a>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={primaryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700"
            >
              <span>立即打开访问</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => void copyText('primary', primaryUrl)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border skin-border skin-surface px-4 text-xs font-medium text-slate-700 transition hover:bg-black/5 dark:text-slate-200 dark:hover:bg-white/5"
            >
              {copiedKey === 'primary' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>已复制 ✓</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>复制访问链接</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t skin-border skin-muted px-6 py-3 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition"
          >
            返回工作台继续编辑
          </button>
        </div>
      </div>
    </div>
  );
}
