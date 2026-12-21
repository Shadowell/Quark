import { AlertCircle, ArrowUpRight, CheckCircle2, Eye, Layers, Sparkles, Wrench } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type {
  ChatMessage,
  GeminiModelSpec,
  ImageAttachment,
  StepTraceData,
  StylePresetId,
  StylePresetSpec,
  ThinkingLevel,
  ThinkingLevelSpec,
} from '../types';
import { cn, formatUsd } from '../lib/utils';
import { Composer } from './Composer';
import { StepSummary } from './StepSummary';

interface ChatPaneProps {
  messages: ChatMessage[];
  suggestions: string[];
  currentVersionId: string | null;
  prompt: string;
  onPromptChange: (v: string) => void;
  attachments: ImageAttachment[];
  onAttachmentsChange: (atts: ImageAttachment[]) => void;
  models: GeminiModelSpec[];
  model: string;
  onModelChange: (m: string) => void;
  thinkingLevels: ThinkingLevelSpec[];
  thinkingLevel: ThinkingLevel;
  onThinkingLevelChange: (lv: ThinkingLevel) => void;
  stylePresets: StylePresetSpec[];
  stylePreset: StylePresetId;
  onStylePresetChange: (preset: StylePresetId) => void;
  isStreaming: boolean;
  onSend: (overridePrompt?: string) => void;
  onStop: () => void;
  onPreviewVersion: (versionId: string) => void;
  onSelectFile: (path: string, versionId?: string) => void;
  onFixBuildError: (error: string) => void;
  onNotifyError: (msg: string) => void;
}

function extractTrace(msg: ChatMessage): StepTraceData | null {
  if (msg.liveTrace) return msg.liveTrace;
  const meta = msg.metadata;
  if (!meta) return null;
  if (meta.trace) return meta.trace;

  const hasAny =
    meta.routeDecision ||
    meta.intent ||
    meta.planCard ||
    meta.archCard ||
    (Array.isArray(meta.files) && meta.files.length > 0) ||
    (Array.isArray(meta.usages) && meta.usages.length > 0) ||
    meta.thoughts ||
    (Array.isArray(meta.steps) && meta.steps.length > 0);

  if (!hasAny) return null;

  const rawSteps = Array.isArray(meta.steps) ? meta.steps : [];
  const normalizedFiles = Array.isArray(meta.files)
    ? meta.files
        .map((f) =>
          typeof f === 'string'
            ? { path: f, status: 'done' as const }
            : { path: f.path, status: 'done' as const, bytes: f.bytes }
        )
        .filter((f) => Boolean(f.path))
    : [];

  const derivedUsages =
    Array.isArray(meta.usages) && meta.usages.length > 0
      ? meta.usages
      : rawSteps
          .filter(
            (s) =>
              typeof s.inputTokens === 'number' ||
              typeof s.outputTokens === 'number' ||
              typeof s.costUsd === 'number'
          )
          .map((s) => ({
            agent: s.agent,
            model: s.model ?? meta.model ?? 'gemini-helium',
            thinkingLevel: s.thinkingLevel ?? meta.thinkingLevel ?? 'medium',
            inputTokens: Number(s.inputTokens ?? 0),
            outputTokens: Number(s.outputTokens ?? 0),
            thoughtsTokens: Number(s.thoughtsTokens ?? 0),
            costUsd: Number(s.costUsd ?? 0),
            durationMs: typeof s.durationMs === 'number' ? s.durationMs : undefined,
            billingSource: s.billingSource,
          }));

  const derivedThoughts =
    typeof meta.thoughts === 'string' && meta.thoughts.trim()
      ? meta.thoughts
      : rawSteps
          .map((s) => (typeof s.thoughts === 'string' && s.thoughts.trim() ? `[${s.agent}] ${s.thoughts.trim()}` : ''))
          .filter(Boolean)
          .join('\n\n') || undefined;

  return {
    routeDecision:
      meta.routeDecision ??
      (meta.intent
        ? {
            intent: meta.intent,
            reason: typeof meta.intentReason === 'string' ? meta.intentReason : undefined,
          }
        : undefined),
    steps: rawSteps,
    planCard: meta.planCard,
    archCard: meta.archCard,
    files: normalizedFiles,
    builds: meta.buildError
      ? [{ attempt: 1, status: 'error' as const, error: meta.buildError }]
      : meta.versionNum
        ? [{ attempt: 1, status: 'success' as const, versionNum: meta.versionNum }]
        : [],
    usages: derivedUsages,
    thoughts: derivedThoughts,
    totalCostUsd: typeof meta.totalCostUsd === 'number' ? meta.totalCostUsd : undefined,
    versionId: meta.versionId,
    versionNum: meta.versionNum,
    previewUrl: meta.previewUrl,
  };
}

function SimpleMarkdown({ content }: { content: string }) {
  if (!content) return null;
  const blocks = content.split(/(\`\`\`[\s\S]*?\`\`\`)/g);

  return (
    <div className="space-y-2 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200 break-words">
      {blocks.map((block, bIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const inner = block.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return (
            <pre
              key={bIdx}
              className="overflow-x-auto rounded-lg bg-[#0D1117] px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-slate-100 border border-slate-800"
            >
              <code>{code.trimEnd()}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        return (
          <div key={bIdx} className="space-y-1">
            {lines.map((line, lIdx) => {
              if (!line.trim()) return <div key={lIdx} className="h-1" />;
              const isBullet = /^\s*[-*]\s+/.test(line);
              const text = isBullet ? line.replace(/^\s*[-*]\s+/, '') : line;
              const isHeading = /^#{1,3}\s+/.test(text);
              const cleanText = isHeading ? text.replace(/^#{1,3}\s+/, '') : text;

              const parts = cleanText.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, pIdx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return (
                    <strong key={pIdx} className="font-semibold text-slate-900 dark:text-white">
                      {part.slice(2, -2)}
                    </strong>
                  );
                }
                if (part.startsWith('`') && part.endsWith('`')) {
                  return (
                    <code
                      key={pIdx}
                      className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11.5px] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {part.slice(1, -1)}
                    </code>
                  );
                }
                return <span key={pIdx}>{part}</span>;
              });

              if (isHeading) {
                return (
                  <p key={lIdx} className="font-semibold text-slate-900 dark:text-white pt-1">
                    {parts}
                  </p>
                );
              }

              if (isBullet) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                    <span className="flex-1">{parts}</span>
                  </div>
                );
              }

              return <p key={lIdx}>{parts}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function ChatPane({
  messages,
  suggestions,
  currentVersionId,
  prompt,
  onPromptChange,
  attachments,
  onAttachmentsChange,
  models,
  model,
  onModelChange,
  thinkingLevels,
  thinkingLevel,
  onThinkingLevelChange,
  stylePresets,
  stylePreset,
  onStylePresetChange,
  isStreaming,
  onSend,
  onStop,
  onPreviewVersion,
  onSelectFile,
  onFixBuildError,
  onNotifyError,
}: ChatPaneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#0D1117]">
      {/* Message stream */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-5"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6 py-12">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 mb-3">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              描述你想构建或改进的功能
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
              系统会自动识别问答、局部微调或完整构建，无需手动切换模式。
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              const previews = msg.attachmentPreviews ?? [];
              const uploadedAssets = Array.isArray(msg.metadata?.uploadedAssets)
                ? msg.metadata.uploadedAssets.filter((a) => Boolean(a && a.url))
                : [];
              const metaAttCount =
                typeof msg.metadata?.attachmentCount === 'number'
                  ? msg.metadata.attachmentCount
                  : Array.isArray(msg.metadata?.attachments)
                    ? msg.metadata.attachments.length
                    : 0;
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[88%] space-y-1.5">
                    {previews.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {previews.map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt={`上传图片 ${idx + 1}`}
                            className="h-14 w-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                          />
                        ))}
                      </div>
                    )}
                    {previews.length === 0 && uploadedAssets.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {uploadedAssets.map((asset) => (
                          <a
                            key={asset.id || asset.url}
                            href={asset.url}
                            target="_blank"
                            rel="noreferrer"
                            title={asset.filename || '查看原图'}
                            className="block h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
                          >
                            <img
                              src={asset.url}
                              alt={asset.filename || '上传图片'}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                    {previews.length === 0 && uploadedAssets.length === 0 && metaAttCount > 0 && (
                      <div className="flex justify-end">
                        <span className="text-[10px] text-slate-400">
                          已附带 {metaAttCount} 张参考图
                        </span>
                      </div>
                    )}
                    <div className="rounded-2xl rounded-tr-sm bg-slate-100 px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-900 dark:bg-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            }

            if (msg.role === 'system') {
              return (
                <div
                  key={msg.id}
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span className="leading-relaxed break-words">{msg.content}</span>
                </div>
              );
            }

            const trace = extractTrace(msg);
            const versionId = trace?.versionId ?? msg.metadata?.versionId;
            const versionNum = trace?.versionNum ?? msg.metadata?.versionNum;
            const buildError = msg.metadata?.buildError ?? trace?.errorMessage;
            const isActiveVersion = Boolean(versionId && versionId === currentVersionId);

            return (
              <div key={msg.id} className="space-y-1">
                {trace && (
                  <StepSummary
                    trace={trace}
                    isStreaming={msg.isStreaming}
                    onSelectFile={(path) => onSelectFile(path, versionId)}
                  />
                )}

                {msg.content && <SimpleMarkdown content={msg.content} />}

                {msg.isStreaming && !msg.content && !trace && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                    正在思考…
                  </div>
                )}

                {/* Inline Version Card */}
                {versionId && versionNum && !msg.isStreaming && (
                  <div
                    className={cn(
                      'mt-2.5 flex items-center justify-between gap-3 rounded-xl border p-3 transition',
                      isActiveVersion
                        ? 'border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/30'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 text-blue-600 shadow-xs dark:bg-slate-800 dark:border-slate-700 dark:text-blue-400">
                        <Layers className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            版本 v{versionNum}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" />
                            已就绪
                          </span>
                          {trace?.totalCostUsd ? (
                            <span className="text-[10px] text-slate-400 tabular-nums">
                              · {formatUsd(trace.totalCostUsd)}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {isActiveVersion ? '当前预览版本' : '点击切换预览此快照'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPreviewVersion(versionId)}
                      className={cn(
                        'inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium shrink-0 transition',
                        isActiveVersion
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      )}
                    >
                      <Eye className="h-3 w-3" />
                      预览
                    </button>
                  </div>
                )}

                {/* Error card with quick fix */}
                {buildError && !msg.isStreaming && (
                  <div className="mt-2 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5" />
                        执行异常
                      </span>
                      <button
                        type="button"
                        onClick={() => onFixBuildError(buildError)}
                        className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-red-700"
                      >
                        <Wrench className="h-3 w-3" />
                        Fix with AI
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap break-all font-mono text-[10.5px] opacity-90 max-h-28 overflow-y-auto">
                      {buildError}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom area: suggestion chips + minimal composer */}
      <div className="border-t border-slate-200/80 bg-[#FAFAFB] px-3.5 pt-2.5 pb-3 dark:border-slate-800 dark:bg-[#0B0F17]">
        {suggestions.length > 0 && !isStreaming && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {suggestions.slice(0, 3).map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSend(chip)}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300"
              >
                <span className="truncate">{chip}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-60" />
              </button>
            ))}
          </div>
        )}

        <Composer
          variant="workspace"
          value={prompt}
          onChange={onPromptChange}
          attachments={attachments}
          onAttachmentsChange={onAttachmentsChange}
          models={models}
          model={model}
          onModelChange={onModelChange}
          thinkingLevels={thinkingLevels}
          thinkingLevel={thinkingLevel}
          onThinkingLevelChange={onThinkingLevelChange}
          stylePresets={stylePresets}
          stylePreset={stylePreset}
          onStylePresetChange={onStylePresetChange}
          onSubmit={() => onSend()}
          onStop={onStop}
          isBusy={isStreaming}
          onNotifyError={onNotifyError}
        />
      </div>
    </div>
  );
}
