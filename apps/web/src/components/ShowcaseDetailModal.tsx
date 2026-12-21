import {
  ArrowUpRight,
  Bot,
  Check,
  Code2,
  Copy,
  Database,
  Eye,
  FileCode2,
  Globe,
  Layers,
  Monitor,
  Palette,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ShowcaseTemplate } from '../data/showcaseTemplates';
import { cn } from '../lib/utils';
import { DemoFooterStrip, DemoPhotoGallery } from './DemoPhotoGallery';
import { ShowcaseLiveDemo } from './ShowcaseLiveDemos';

const DARK_DEMO_IDS = new Set(['aura_15', 'aero_p9', 'apex_8k', 'velo']);

interface ShowcaseDetailModalProps {
  template: ShowcaseTemplate | null;
  onClose: () => void;
  onUsePrompt: (template: ShowcaseTemplate) => void;
}

export function ShowcaseDetailModal({
  template,
  onClose,
  onUsePrompt,
}: ShowcaseDetailModalProps) {
  const [tab, setTab] = useState<'preview' | 'engineering'>('preview');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!template) return;
    setTab('preview');
    setViewport('desktop');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [template, onClose]);

  if (!template) return null;

  const { engineering } = template;
  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  };

  const apiSnippet = `// 标准云端 PostgreSQL REST API 调用示例
const { projectId, appToken, apiBase } = window.__QUARK_APP__;

// 查询列表
const list = await fetch(\`\${apiBase}/api/apps/\${projectId}/data/${engineering.api.collection}\`, {
  headers: { 'X-App-Token': appToken },
}).then((r) => r.json());

// 新增记录
await fetch(\`\${apiBase}/api/apps/\${projectId}/data/${engineering.api.collection}\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-App-Token': appToken },
  body: JSON.stringify(${JSON.stringify(engineering.api.samplePayload, null, 2)}),
});`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={template.title}
        className="flex h-[90vh] w-full max-w-6xl flex-col rounded-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#0D1117] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[#0F141D]">
          {/* Title + Domain */}
          <div className="flex items-center gap-2.5 min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {template.title}
            </h3>
            <span className="hidden lg:inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10.5px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
              <Globe className="h-3 w-3 text-slate-400" />
              {template.domain}
            </span>
          </div>

          {/* Segmented Tabs + Viewport */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition',
                  tab === 'preview'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>整站落地页预览</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('engineering')}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition',
                  tab === 'engineering'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>工程与架构细节</span>
              </button>
            </div>

            {tab === 'preview' && (
              <div className="hidden sm:flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  title="桌面预览"
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-md transition',
                    viewport === 'desktop'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  )}
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  title="手机预览"
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-md transition',
                    viewport === 'mobile'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Primary CTA + Close */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onUsePrompt(template);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white transition hover:bg-blue-700"
            >
              <span>使用同款一键生成</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭预览"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {tab === 'preview' ? (
          <div className="flex-1 overflow-y-auto bg-slate-100/90 dark:bg-[#070A10] p-0 sm:p-5 flex justify-center">
            <div
              className={cn(
                'w-full transition-all duration-300 shadow-xl overflow-hidden bg-white self-start',
                viewport === 'mobile'
                  ? 'max-w-[390px] rounded-[28px] border-[6px] border-slate-900 dark:border-slate-700'
                  : 'max-w-full sm:rounded-xl border border-slate-200/80 dark:border-slate-800'
              )}
            >
              <ShowcaseLiveDemo id={template.id} viewport={viewport} />
              <DemoPhotoGallery
                items={template.gallery}
                dark={DARK_DEMO_IDS.has(template.id)}
                isMobile={viewport === 'mobile'}
              />
              <DemoFooterStrip
                brand={template.title.split('·')[0]?.trim() || template.title}
                dark={DARK_DEMO_IDS.has(template.id)}
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B0F17] p-5 sm:p-7">
            <div className="max-w-5xl mx-auto space-y-6">
              {/* 1. Page Sections & UX Flow */}
              <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                  <Layers className="h-4 w-4 text-blue-500" />
                  页面叙事结构与交互流
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {engineering.sections.map((sec, idx) => (
                    <div
                      key={sec.name}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-900 text-[10px] font-semibold text-white tabular-nums dark:bg-blue-600">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {sec.name}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {sec.intent}
                      </p>
                      <p className="mt-1.5 text-[11px] text-blue-600 dark:text-blue-400">
                        交互：{sec.interaction}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. Design Tokens + File Tree */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Palette className="h-4 w-4 text-indigo-500" />
                      设计系统 Token
                    </h4>
                    <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      stylePreset: {template.stylePreset}
                    </code>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { label: '背景 Bg', color: engineering.tokens.bg },
                      { label: '卡片 Surface', color: engineering.tokens.surface },
                      { label: '文字 Ink', color: engineering.tokens.ink },
                      { label: '强调 Accent', color: engineering.tokens.accent },
                    ].map((sw) => (
                      <div
                        key={sw.label}
                        className="rounded-xl border border-slate-200/80 p-2 dark:border-slate-800"
                      >
                        <div
                          className="h-10 w-full rounded-lg border border-black/10"
                          style={{ backgroundColor: sw.color }}
                        />
                        <p className="mt-1.5 text-[10.5px] font-medium text-slate-700 dark:text-slate-200">
                          {sw.label}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">{sw.color}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 dark:bg-slate-950/60 dark:border-slate-800">
                      <p className="text-[10.5px] text-slate-400">标题字体</p>
                      <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">
                        {engineering.tokens.fontHeading}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 dark:bg-slate-950/60 dark:border-slate-800">
                      <p className="text-[10.5px] text-slate-400">正文字体</p>
                      <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">
                        {engineering.tokens.fontBody}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3.5">
                    <FileCode2 className="h-4 w-4 text-emerald-500" />
                    前端工程目录树
                  </h4>
                  <ul className="space-y-2">
                    {engineering.fileTree.map((f) => (
                      <li
                        key={f.path}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-lg bg-slate-50/90 border border-slate-200/70 px-3 py-2 dark:bg-slate-950/60 dark:border-slate-800"
                      >
                        <code className="font-mono text-[11.5px] text-blue-600 dark:text-blue-400 shrink-0">
                          {f.path}
                        </code>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-right">
                          {f.purpose}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* 3. Cloud PostgreSQL REST API */}
              <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Database className="h-4 w-4 text-emerald-500" />
                    云端 PostgreSQL 16 数据模型与 REST API
                  </h4>
                  <code className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-mono text-[11px] text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-300">
                    collection: {engineering.api.collection}
                  </code>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">字段名</th>
                        <th className="px-3 py-2 text-left font-medium">类型</th>
                        <th className="px-3 py-2 text-left font-medium">说明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {engineering.api.fields.map((field) => (
                        <tr key={field.name} className="text-slate-700 dark:text-slate-200">
                          <td className="px-3 py-2 font-mono text-[11px]">{field.name}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                            {field.type}
                          </td>
                          <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                            {field.desc}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="relative rounded-xl bg-[#0D1117] border border-slate-800 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 text-[10.5px] text-slate-400">
                    <span className="font-mono">GET / POST /api/apps/:projectId/data/{engineering.api.collection}</span>
                    <button
                      type="button"
                      onClick={() => void copy('api', apiSnippet)}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-slate-300 hover:bg-slate-800"
                    >
                      {copiedKey === 'api' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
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
                  <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
                    <code>{apiSnippet}</code>
                  </pre>
                </div>
              </section>

              {/* 4. Multi-Agent Breakdown + Prompt */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3.5">
                    <Bot className="h-4 w-4 text-blue-500" />
                    多智能体分工拆解
                  </h4>
                  <div className="space-y-2.5">
                    {engineering.agents.map((item) => (
                      <div
                        key={item.agent}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {item.agent}
                          </span>
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                            {item.role}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.output}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      完整生成 Prompt
                    </h4>
                    <button
                      type="button"
                      onClick={() => void copy('prompt', template.prompt)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {copiedKey === 'prompt' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          复制 Prompt
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="flex-1 whitespace-pre-wrap break-words rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                    {template.prompt}
                  </pre>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
