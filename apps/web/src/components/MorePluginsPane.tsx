import { BarChart3, Globe, Megaphone, Plug, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { GrowthPluginId } from '../types';
import { cn } from '../lib/utils';

interface GrowthPluginSlot {
  id: GrowthPluginId;
  label: string;
  title: string;
  subtitle: string;
  icon: typeof BarChart3;
  accent: string;
  capabilities: string[];
}

export const GROWTH_PLUGIN_SLOTS: GrowthPluginSlot[] = [
  {
    id: 'analytics',
    label: '分析（GA4）',
    title: '站点流量分析（GA4 / 事件追踪）',
    subtitle: '可扩展面板槽位已预留，后续支持插件化接入 Google Analytics 4 与隐私友好统计。',
    icon: BarChart3,
    accent: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    capabilities: ['自动注入 GA4 Measurement ID 到发布页', 'PV / UV / 转化漏斗趋势视图', '自定义交互事件一键埋点'],
  },
  {
    id: 'seo',
    label: 'SEO',
    title: '搜索引擎优化（SEO）',
    subtitle: '自动审计发布页面的元数据、语义化结构与可索引性，提供一键修复建议。',
    icon: Search,
    accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    capabilities: ['Meta Title / Description / Open Graph 预览', 'Sitemap 与 robots.txt 自动生成', 'Core Web Vitals 基础体检'],
  },
  {
    id: 'geo',
    label: 'GEO',
    title: '生成式引擎优化（GEO）',
    subtitle: '面向 AI 搜索引擎（ChatGPT / Perplexity / Gemini）优化结构化信息与引用率。',
    icon: Globe,
    accent: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    capabilities: ['JSON-LD Schema 结构化数据注入', 'llms.txt 摘要清单自动产出', '关键事实可引用性评分'],
  },
  {
    id: 'ads',
    label: '广告',
    title: '投放与归因（Ads）',
    subtitle: '为已发布落地页预留广告像素与 UTM 归因集成入口，闭环增长验证。',
    icon: Megaphone,
    accent: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    capabilities: ['Meta / Google Ads Pixel 安全挂载', 'UTM 参数归因与线索转化追踪', 'A/B 落地页版本分流实验'],
  },
];

export function MorePluginsPane() {
  const [activeSlot, setActiveSlot] = useState<GrowthPluginId>('analytics');
  const current = GROWTH_PLUGIN_SLOTS.find((s) => s.id === activeSlot) ?? GROWTH_PLUGIN_SLOTS[0]!;
  const Icon = current.icon;

  return (
    <div className="flex h-full bg-white dark:bg-[#0D1117]">
      {/* Left sub-nav */}
      <aside className="w-44 shrink-0 border-r border-slate-200/80 bg-[#FAFAFB] p-2 dark:border-slate-800 dark:bg-[#0B0F17]">
        <p className="px-2.5 pt-1 pb-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          扩展槽位
        </p>
        <nav className="space-y-0.5">
          {GROWTH_PLUGIN_SLOTS.map((slot) => {
            const SlotIcon = slot.icon;
            const active = slot.id === activeSlot;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => setActiveSlot(slot.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
                  active
                    ? 'bg-white font-medium text-slate-900 shadow-xs border border-slate-200/80 dark:bg-slate-800 dark:text-white dark:border-slate-700'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60'
                )}
              >
                <SlotIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{slot.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Coming Soon Slot View */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-7 text-center dark:border-slate-700/80 dark:bg-slate-900/40">
          <div className={cn('mx-auto flex h-12 w-12 items-center justify-center rounded-2xl mb-4', current.accent)}>
            <Icon className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Sparkles className="h-3 w-3 text-blue-500" />
            Coming Soon · 插件预留
          </span>
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            {current.title}
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {current.subtitle}
          </p>

          <ul className="mt-5 space-y-2 text-left rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            {current.capabilities.map((cap, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"
              >
                <Plug className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
                <span>{cap}</span>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-[11px] text-slate-400 dark:text-slate-500">
            注册槽位 ID：<code className="font-mono">growth.{current.id}</code>（MVP 暂不接外部 OAuth）
          </p>
        </div>
      </div>
    </div>
  );
}
