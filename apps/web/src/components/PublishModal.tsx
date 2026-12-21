import { Check, CheckCircle2, Copy, ExternalLink, Globe, X } from 'lucide-react';
import { useState } from 'react';

interface PublishModalProps {
  open: boolean;
  slug: string | null;
  url: string | null;
  versionNum?: number | null;
  onClose: () => void;
}

export function PublishModal({ open, slug, url, versionNum, onClose }: PublishModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open || !slug) return null;

  const fullUrl =
    url && (url.startsWith('http://') || url.startsWith('https://'))
      ? url
      : `${window.location.origin}/p/${slug}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fullUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              应用已上线
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {versionNum ? `当前已将版本 v${versionNum} 发布至云端公开地址。` : '你的应用已发布至云端公开地址。'}
            后续继续迭代后再次点击 Publish 可原地更新，链接保持不变。
          </p>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-950">
            <Globe className="h-4 w-4 shrink-0 text-slate-400 ml-1" />
            <input
              readOnly
              value={fullUrl}
              className="flex-1 min-w-0 bg-transparent font-mono text-xs text-slate-800 focus:outline-none dark:text-slate-200"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  复制
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              关闭
            </button>
            <a
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
            >
              <span>打开线上页面</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
