import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Eye,
  History,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import type { VersionSummary } from '../types';
import { cn, formatDateTime } from '../lib/utils';

interface VersionsPaneProps {
  versions: VersionSummary[];
  currentVersionId: string | null;
  publishedVersionId: string | null;
  onPreview: (versionId: string) => void;
  onViewCode: (versionId: string) => void;
  onRestore: (versionId: string) => Promise<void>;
}

export function VersionsPane({
  versions,
  currentVersionId,
  publishedVersionId,
  onPreview,
  onViewCode,
  onRestore,
}: VersionsPaneProps) {
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      await onRestore(id);
    } finally {
      setRestoringId(null);
    }
  };

  if (versions.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-white dark:bg-[#0D1117] text-center px-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 mb-3">
          <History className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          暂无历史版本
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          每次成功构建都会生成不可变快照，方便随时预览与回滚。
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-white p-5 dark:bg-[#0D1117]">
      <div className="max-w-2xl mx-auto">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="h-4 w-4 text-slate-400" />
            版本历史
            <span className="text-xs font-normal text-slate-400 tabular-nums">
              ({versions.length})
            </span>
          </h3>
        </div>

        <div className="relative space-y-3 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
          {versions.map((ver) => {
            const isCurrent = ver.id === currentVersionId;
            const isPublished = ver.id === publishedVersionId;

            return (
              <div key={ver.id} className="relative flex gap-3.5 pl-0">
                <div
                  className={cn(
                    'relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums',
                    ver.buildStatus === 'success'
                      ? isCurrent
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : ver.buildStatus === 'error'
                        ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950/60 dark:text-red-400'
                        : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900'
                  )}
                >
                  v{ver.versionNum}
                </div>

                <div
                  className={cn(
                    'flex-1 rounded-xl border p-3.5 transition',
                    isCurrent
                      ? 'border-blue-200 bg-blue-50/40 dark:border-blue-900/70 dark:bg-blue-950/25'
                      : 'border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/60'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        版本 v{ver.versionNum}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                          当前
                        </span>
                      )}
                      {isPublished && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                          已发布
                        </span>
                      )}
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[10.5px] font-medium',
                          ver.buildStatus === 'success'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : ver.buildStatus === 'error'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-blue-600 dark:text-blue-400'
                        )}
                      >
                        {ver.buildStatus === 'success' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : ver.buildStatus === 'error' ? (
                          <AlertCircle className="h-3 w-3" />
                        ) : (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        {ver.buildStatus === 'success'
                          ? '构建成功'
                          : ver.buildStatus === 'error'
                            ? '构建失败'
                            : '构建中'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatDateTime(ver.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ver.summary || '快照构建'}
                  </p>

                  {ver.buildError && (
                    <pre className="mt-2 max-h-24 overflow-auto rounded-lg bg-[#0D1117] p-2 font-mono text-[10.5px] text-red-300 whitespace-pre-wrap break-all">
                      {ver.buildError}
                    </pre>
                  )}

                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreview(ver.id)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Eye className="h-3 w-3" />
                      预览
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewCode(ver.id)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Code2 className="h-3 w-3" />
                      代码
                    </button>
                    {!isCurrent && ver.buildStatus === 'success' && (
                      <button
                        type="button"
                        onClick={() => void handleRestore(ver.id)}
                        disabled={restoringId === ver.id}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        {restoringId === ver.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3 w-3" />
                        )}
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
