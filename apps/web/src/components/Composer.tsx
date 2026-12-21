import { ArrowUp, Brain, ImagePlus, Palette, Sparkles, Square, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import type {
  GeminiModelSpec,
  ImageAttachment,
  StylePresetId,
  StylePresetSpec,
  ThinkingLevel,
  ThinkingLevelSpec,
} from '../types';
import { cn, fileToImageAttachment, MAX_ATTACHMENTS } from '../lib/utils';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  attachments: ImageAttachment[];
  onAttachmentsChange: (attachments: ImageAttachment[]) => void;
  models: GeminiModelSpec[];
  model: string;
  onModelChange: (model: string) => void;
  thinkingLevels: ThinkingLevelSpec[];
  thinkingLevel: ThinkingLevel;
  onThinkingLevelChange: (level: ThinkingLevel) => void;
  stylePresets: StylePresetSpec[];
  stylePreset: StylePresetId;
  onStylePresetChange: (preset: StylePresetId) => void;
  onSubmit: () => void;
  onStop?: () => void;
  isBusy?: boolean;
  disabled?: boolean;
  variant?: 'hero' | 'workspace';
  placeholder?: string;
  onNotifyError?: (msg: string) => void;
  autoFocus?: boolean;
}

export function Composer({
  value,
  onChange,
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
  onSubmit,
  onStop,
  isBusy = false,
  disabled = false,
  variant = 'workspace',
  placeholder,
  onNotifyError,
  autoFocus = false,
}: ComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [dragging, setDragging] = useState(false);

  const isHero = variant === 'hero';

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = isHero ? 240 : 168;
    const minHeight = isHero ? 104 : 52;
    el.style.height = `${Math.min(maxHeight, Math.max(minHeight, el.scrollHeight))}px`;
  }, [value, isHero]);

  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      onNotifyError?.(`最多上传 ${MAX_ATTACHMENTS} 张参考图`);
      return;
    }

    const toProcess = incoming.slice(0, remaining);
    if (incoming.length > remaining) {
      onNotifyError?.(`最多支持 ${MAX_ATTACHMENTS} 张参考图，已截取前 ${remaining} 张`);
    }

    const next: ImageAttachment[] = [...attachments];
    for (const file of toProcess) {
      try {
        const converted = await fileToImageAttachment(file);
        next.push(converted);
      } catch (err) {
        onNotifyError?.(err instanceof Error ? err.message : '图片处理失败');
      }
    }
    onAttachmentsChange(next);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isBusy && !disabled && value.trim()) {
        onSubmit();
      }
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      void handleFiles(imageFiles);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  const canSend = !disabled && value.trim().length > 0;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'relative rounded-2xl border bg-white transition-all dark:bg-slate-900',
        isHero
          ? 'shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] border-slate-200/90 dark:border-slate-700/80 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10'
          : 'border-slate-200 dark:border-slate-700/80 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/10 shadow-sm',
        dragging && 'border-blue-500 ring-4 ring-blue-500/15 bg-blue-50/30 dark:bg-blue-950/20'
      )}
    >
      {/* Attachment preview strip */}
      {attachments.length > 0 && (
        <div className={cn('flex flex-wrap gap-2 px-3.5 pt-3', isHero && 'px-4 pt-3.5')}>
          {attachments.map((att) => (
            <div
              key={att.id}
              className="group relative h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              <img
                src={att.previewUrl}
                alt={att.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  onAttachmentsChange(attachments.filter((item) => item.id !== att.id))
                }
                aria-label={`移除 ${att.name}`}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white opacity-90 transition hover:bg-slate-900"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        disabled={disabled}
        placeholder={
          placeholder ||
          (isHero
            ? '描述你想构建的应用，或拖拽参考截图进来…\n例如：创建一个极简个人收支记账看板，支持分类筛选与云端数据持久化'
            : '继续描述修改需求，或提问代码问题…')
        }
        className={cn(
          'w-full resize-none bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500 leading-relaxed',
          isHero ? 'px-4 pt-4 pb-2 text-[15px]' : 'px-3.5 pt-3 pb-1.5 text-sm'
        )}
      />

      {/* Bottom control bar */}
      <div
        className={cn(
          'flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80',
          isHero ? 'px-3 py-2.5 flex-wrap' : 'px-2.5 py-2'
        )}
      >
        <div className="flex items-center gap-1 flex-wrap min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                void handleFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={attachments.length >= MAX_ATTACHMENTS || disabled}
            title={`上传图片 / 二维码 / Logo（支持直接嵌入页面或作为参考图，最多 ${MAX_ATTACHMENTS} 张，PNG/JPEG/WebP ≤ 5MB）`}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {isHero && <span className="hidden sm:inline">图片/二维码</span>}
            {attachments.length > 0 && (
              <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                {attachments.length}/{MAX_ATTACHMENTS}
              </span>
            )}
          </button>

          {/* Style preset selector */}
          <label
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            title="应用视觉风格预设"
          >
            <Palette className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <select
              value={stylePreset}
              onChange={(e) => onStylePresetChange(e.target.value as StylePresetId)}
              aria-label="应用风格预设"
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200 cursor-pointer max-w-[84px]"
            >
              {stylePresets.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-white dark:bg-slate-900">
                  {preset.label}
                </option>
              ))}
            </select>
          </label>

          {/* Gemini model selector (clean pill when only 1 model is enabled) */}
          {models.length <= 1 ? (
            <div
              title={models[0]?.description || '当前启用模型'}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-100/90 px-2 text-xs font-medium text-slate-700 dark:bg-slate-800/90 dark:text-slate-200 select-none"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-500" />
              <span className="max-w-[132px] truncate">
                {isHero
                  ? models[0]?.label || model
                  : (models[0]?.label || model).replace(/^Gemini 4\s+/i, '')}
              </span>
            </div>
          ) : (
            <label
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              title="选择 Gemini 模型"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-500" />
              <select
                value={model}
                onChange={(e) => onModelChange(e.target.value)}
                aria-label="选择 Gemini 模型"
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200 cursor-pointer max-w-[132px] truncate"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900">
                    {isHero ? m.label : m.label.replace(/^Gemini 4\s+/i, '')}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Thinking level selector */}
          <label
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            title="思考强度（Thinking Level）"
          >
            <Brain className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <select
              value={thinkingLevel}
              onChange={(e) => onThinkingLevelChange(e.target.value as ThinkingLevel)}
              aria-label="选择思考强度"
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200 cursor-pointer max-w-[82px]"
            >
              {thinkingLevels.map((lv) => (
                <option key={lv.id} value={lv.id} className="bg-white dark:bg-slate-900">
                  {lv.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Send / Stop action */}
        <div className="flex items-center gap-2 shrink-0">
          {isHero && (
            <span className="hidden md:inline text-[11px] text-slate-400 dark:text-slate-500">
              Enter 发送
            </span>
          )}
          {isBusy ? (
            <button
              type="button"
              onClick={onStop}
              title="停止生成"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSend}
              title="发送"
              className={cn(
                'inline-flex h-8 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600',
                isHero ? 'px-3.5 gap-1.5 text-xs font-medium' : 'w-8'
              )}
            >
              {isHero && <span>开始构建</span>}
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
