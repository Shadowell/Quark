import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  Layers,
  ListChecks,
  Loader2,
  Route,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import type { IntentRoute, StepTraceData } from '../types';
import { cn, formatBytes, formatDuration, formatTokens, formatUsd } from '../lib/utils';

interface StepSummaryProps {
  trace: StepTraceData;
  isStreaming?: boolean;
  onSelectFile?: (path: string) => void;
}

const INTENT_META: Record<IntentRoute, { label: string; tone: string }> = {
  ask: {
    label: '直接解答',
    tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/60',
  },
  patch: {
    label: '局部微调',
    tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
  },
  build: {
    label: '完整构建',
    tone: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900/60',
  },
};

export function StepSummary({ trace, isStreaming = false, onSelectFile }: StepSummaryProps) {
  const [expanded, setExpanded] = useState(false);

  const stepCount =
    (trace.routeDecision ? 1 : 0) +
    trace.steps.length +
    (trace.files.length > 0 ? 1 : 0) +
    (trace.builds.length > 0 ? 1 : 0);

  const hasContent =
    Boolean(trace.routeDecision) ||
    trace.steps.length > 0 ||
    Boolean(trace.planCard) ||
    Boolean(trace.archCard) ||
    trace.files.length > 0 ||
    trace.builds.length > 0 ||
    trace.usages.length > 0 ||
    Boolean(trace.thoughts);

  if (!hasContent && !isStreaming) return null;

  const activeStep = trace.steps[trace.steps.length - 1];
  const writingFile = trace.files.find((f) => f.status === 'writing');
  const activeBuild = trace.builds[trace.builds.length - 1];
  const totalCost =
    trace.totalCostUsd ?? trace.usages.reduce((sum, u) => sum + (Number(u.costUsd) || 0), 0);
  const totalDuration = trace.usages.reduce((sum, u) => sum + (Number(u.durationMs) || 0), 0);

  const headerText = isStreaming
    ? writingFile
      ? `正在编写 ${writingFile.path.split('/').pop()}`
      : activeBuild?.status === 'error' && activeBuild.autoFixing
        ? 'Sam 正在自动修复编译错误…'
        : activeBuild?.status === 'building'
          ? `正在编译 v${activeBuild.versionNum ?? ''}…`
          : activeStep
            ? `${activeStep.agent}${activeStep.role ? ` (${activeStep.role})` : ''} 处理中…`
            : '正在分析意图…'
    : `已处理 ${Math.max(1, stepCount)} 步`;

  const hasError = trace.builds.some((b) => b.status === 'error' && !b.autoFixing);

  return (
    <div className="mb-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 text-xs dark:border-slate-800 dark:bg-slate-900/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
          ) : hasError ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          )}
          <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
            {headerText}
          </span>
          {trace.routeDecision && !isStreaming && (
            <span
              className={cn(
                'hidden sm:inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium shrink-0',
                INTENT_META[trace.routeDecision.intent]?.tone
              )}
            >
              {INTENT_META[trace.routeDecision.intent]?.label ?? trace.routeDecision.intent}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          {!isStreaming && totalDuration > 0 && <span>{formatDuration(totalDuration)}</span>}
          {!isStreaming && totalCost > 0 && <span>{formatUsd(totalCost)}</span>}
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-200/80 px-3 py-2.5 space-y-3 bg-white/70 dark:border-slate-800 dark:bg-slate-950/40">
          {/* Route decision */}
          {trace.routeDecision && (
            <div className="flex items-start gap-2">
              <Route className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    智能路由
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium',
                      INTENT_META[trace.routeDecision.intent]?.tone
                    )}
                  >
                    {trace.routeDecision.intent} ·{' '}
                    {INTENT_META[trace.routeDecision.intent]?.label}
                  </span>
                </div>
                {trace.routeDecision.reason && (
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {trace.routeDecision.reason}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Plan Card (Maya) */}
          {trace.planCard && (
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                <ListChecks className="h-3.5 w-3.5 text-blue-500" />
                <span>Maya · 产品方案</span>
              </div>
              {trace.planCard.summary && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mb-1.5">
                  {trace.planCard.summary}
                </p>
              )}
              {trace.planCard.tasks && trace.planCard.tasks.length > 0 && (
                <ul className="space-y-1">
                  {trace.planCard.tasks.map((task, idx) => (
                    <li
                      key={task.id || idx}
                      className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="h-3 w-3 mt-0.5 shrink-0 text-emerald-500" />
                      <span>{task.title}</span>
                    </li>
                  ))}
                </ul>
              )}
              {trace.planCard.pages && trace.planCard.pages.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {trace.planCard.pages.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-500 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Arch Card (Leo) */}
          {trace.archCard && (
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-500" />
                <span>Leo · 架构蓝图</span>
              </div>
              {trace.archCard.files && trace.archCard.files.length > 0 && (
                <ul className="space-y-1">
                  {trace.archCard.files.map((f, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <code className="font-mono text-[10px] text-blue-600 dark:text-blue-400 shrink-0">
                        {f.path}
                      </code>
                      {f.purpose && (
                        <span className="text-slate-500 dark:text-slate-400">— {f.purpose}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* File changes list (clickable to Code tab) */}
          {trace.files.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                <FileCode2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>文件变更 ({trace.files.length})</span>
              </div>
              <div className="space-y-1">
                {trace.files.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => onSelectFile?.(file.path)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-white px-2.5 py-1.5 text-left transition hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700/70"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 font-mono text-[11px] text-slate-700 dark:text-slate-200 truncate">
                      {file.status === 'writing' ? (
                        <Loader2 className="h-3 w-3 shrink-0 animate-spin text-blue-500" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" />
                      )}
                      <span className="truncate">{file.path}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {file.status === 'writing' ? '编写中…' : formatBytes(file.bytes)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Build logs / auto-fix */}
          {trace.builds.length > 0 && (
            <div className="space-y-1">
              {trace.builds.map((b, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px]',
                    b.status === 'success' &&
                      'border-emerald-200/80 bg-emerald-50/60 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
                    b.status === 'building' &&
                      'border-blue-200/80 bg-blue-50/60 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
                    b.status === 'error' &&
                      'border-amber-200/80 bg-amber-50/60 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
                  )}
                >
                  {b.status === 'success' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  ) : b.status === 'building' ? (
                    <Loader2 className="h-3.5 w-3.5 mt-0.5 shrink-0 animate-spin" />
                  ) : (
                    <Wrench className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <span>
                      {b.status === 'success' && `编译成功（v${b.versionNum ?? ''}）`}
                      {b.status === 'building' &&
                        `esbuild 编译中（v${b.versionNum ?? ''} · 第 ${b.attempt} 次）`}
                      {b.status === 'error' &&
                        `第 ${b.attempt} 次编译失败${b.autoFixing ? '，Sam 正在自动修复…' : ''}`}
                    </span>
                    {b.error && (
                      <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-[10px] opacity-85">
                        {b.error.slice(0, 400)}
                      </pre>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Thoughts summary */}
          {trace.thoughts && trace.thoughts.trim().length > 0 && (
            <details className="rounded-lg border border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50">
              <summary className="cursor-pointer px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Bot className="h-3 w-3 text-slate-400" />
                思考摘要
              </summary>
              <pre className="px-2.5 pb-2 pt-1 whitespace-pre-wrap break-words font-sans text-[11px] text-slate-500 dark:text-slate-400 max-h-40 overflow-y-auto leading-relaxed">
                {trace.thoughts.trim()}
              </pre>
            </details>
          )}

          {/* Per-node usage table */}
          {trace.usages.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                <Cpu className="h-3.5 w-3.5 text-slate-400" />
                <span>节点消耗明细</span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-[10px] tabular-nums">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-2 py-1 text-left font-medium">Agent</th>
                      <th className="px-2 py-1 text-left font-medium">模型</th>
                      <th className="px-2 py-1 text-right font-medium">耗时</th>
                      <th className="px-2 py-1 text-right font-medium">Tokens</th>
                      <th className="px-2 py-1 text-right font-medium">费用</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {trace.usages.map((u, idx) => (
                      <tr key={idx} className="text-slate-600 dark:text-slate-300">
                        <td className="px-2 py-1 font-medium">{u.agent}</td>
                        <td className="px-2 py-1 font-mono text-slate-500 dark:text-slate-400">
                          {u.model}
                          <span className="ml-1 opacity-70">({u.thinkingLevel})</span>
                        </td>
                        <td className="px-2 py-1 text-right text-slate-400">
                          {formatDuration(u.durationMs) || '-'}
                        </td>
                        <td className="px-2 py-1 text-right">
                          {formatTokens(u.inputTokens + u.outputTokens + u.thoughtsTokens)}
                        </td>
                        <td className="px-2 py-1 text-right font-medium">
                          {u.billingSource === 'byok' ? 'BYOK' : formatUsd(u.costUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
