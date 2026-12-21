import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
  Sparkles,
  Tablet,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RuntimeErrorPayload, VersionSummary } from '../types';
import { cn } from '../lib/utils';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface PreviewPaneProps {
  projectId: string;
  version: VersionSummary | null;
  refreshKey: number;
  isBuilding?: boolean;
  onRefresh: () => void;
  onFixRuntimeError: (err: RuntimeErrorPayload) => void;
}

const VIEWPORT_WIDTHS: Record<ViewportMode, string> = {
  desktop: 'w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

export function PreviewPane({
  projectId,
  version,
  refreshKey,
  isBuilding = false,
  onRefresh,
  onFixRuntimeError,
}: PreviewPaneProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [runtimeError, setRuntimeError] = useState<RuntimeErrorPayload | null>(null);

  const previewUrl = version ? `/preview/${projectId}/${version.id}?r=${refreshKey}` : null;
  const openUrl = version ? `/preview/${projectId}/${version.id}` : null;

  // Clear runtime error on new preview build/version
  useEffect(() => {
    setRuntimeError(null);
  }, [version?.id, refreshKey]);

  // Listen for runtime error reports from isolated sandbox iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; payload?: unknown } | null;
      if (!data || data.type !== 'QUARK_RUNTIME_ERROR') return;
      const p = data.payload as Record<string, unknown> | undefined;
      const message =
        typeof p?.message === 'string'
          ? p.message
          : typeof p?.error === 'string'
            ? p.error
            : '运行期发生未知错误';
      setRuntimeError({
        message,
        source: typeof p?.source === 'string' ? p.source : undefined,
        lineno: typeof p?.lineno === 'number' ? p.lineno : undefined,
        colno: typeof p?.colno === 'number' ? p.colno : undefined,
        stack: typeof p?.stack === 'string' ? p.stack : undefined,
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="flex h-full flex-col bg-[#F1F3F6] dark:bg-[#090D14]">
      {/* Preview Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-3 dark:border-slate-800 dark:bg-[#0F141D]">
        <div className="flex items-center gap-1.5 min-w-0">
          {version ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 tabular-nums shrink-0">
              v{version.versionNum}
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  version.buildStatus === 'success'
                    ? 'bg-emerald-500'
                    : version.buildStatus === 'error'
                      ? 'bg-red-500'
                      : 'bg-blue-500 animate-pulse'
                )}
              />
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">暂无预览版本</span>
          )}
          {isBuilding && (
            <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              编译中…
            </span>
          )}
        </div>

        {/* Viewport switcher */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-900">
          {[
            { id: 'desktop' as const, icon: Monitor, label: '桌面' },
            { id: 'tablet' as const, icon: Tablet, label: '平板' },
            { id: 'mobile' as const, icon: Smartphone, label: '手机' },
          ].map((item) => {
            const Icon = item.icon;
            const active = viewport === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewport(item.id)}
                title={item.label}
                className={cn(
                  'inline-flex h-6 w-7 items-center justify-center rounded-md transition',
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRefresh}
            disabled={!version}
            title="刷新预览"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          {openUrl ? (
            <a
              href={openUrl}
              target="_blank"
              rel="noreferrer"
              title="在新窗口打开预览"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="inline-flex h-7 w-7 items-center justify-center text-slate-300 dark:text-slate-700">
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="relative flex-1 overflow-auto flex items-stretch justify-center p-3">
        {!version ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center px-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-xs mb-4 dark:border-slate-800 dark:bg-slate-900">
              {isBuilding ? (
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              ) : (
                <Sparkles className="h-6 w-6 text-slate-300 dark:text-slate-600" />
              )}
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {isBuilding ? '多智能体团队正在构建你的应用…' : '实时预览区已就绪'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              {isBuilding
                ? '完成后将在此处自动渲染可交互画面'
                : '在左侧输入需求，生成并编译通过后会自动呈现。'}
            </p>
          </div>
        ) : version.buildStatus === 'error' ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <div className="max-w-lg w-full rounded-2xl border border-red-200 bg-white p-5 shadow-sm dark:border-red-900/60 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    v{version.versionNum} 编译失败
                  </h3>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-[#0D1117] p-3 font-mono text-[11px] leading-relaxed text-red-300 whitespace-pre-wrap break-all">
                    {version.buildError || '未知编译错误'}
                  </pre>
                  <button
                    type="button"
                    onClick={() =>
                      onFixRuntimeError({
                        message: version.buildError || '编译失败，请修复',
                      })
                    }
                    className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-medium text-white transition hover:bg-red-700"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Fix with AI
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              'relative h-full transition-all duration-200 rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden dark:border-slate-700/80',
              VIEWPORT_WIDTHS[viewport]
            )}
          >
            {previewUrl && (
              <iframe
                key={previewUrl}
                src={previewUrl}
                title="Quark App Preview"
                sandbox="allow-scripts allow-forms allow-modals allow-popups"
                className="h-full w-full border-0 bg-white"
              />
            )}
            {isBuilding && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[2px] dark:bg-slate-950/70">
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  正在重新编译…
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Runtime Error Banner */}
      {runtimeError && (
        <div className="shrink-0 border-t border-red-200 bg-red-50 px-3.5 py-2.5 dark:border-red-900/70 dark:bg-red-950/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-red-800 dark:text-red-200 truncate">
                  运行期错误：{runtimeError.message}
                </p>
                {(runtimeError.source || runtimeError.lineno) && (
                  <p className="text-[10.5px] font-mono text-red-600/80 dark:text-red-300/80 truncate">
                    {runtimeError.source || 'app'}
                    {runtimeError.lineno ? `:${runtimeError.lineno}` : ''}
                    {runtimeError.colno ? `:${runtimeError.colno}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onFixRuntimeError(runtimeError)}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-red-600 px-2.5 text-[11px] font-medium text-white transition hover:bg-red-700"
              >
                <Wrench className="h-3 w-3" />
                Fix with AI
              </button>
              <button
                type="button"
                onClick={() => setRuntimeError(null)}
                aria-label="忽略错误"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
