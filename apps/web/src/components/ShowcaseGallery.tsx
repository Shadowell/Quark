import { ArrowUpRight, Database, Eye, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  SHOWCASE_FILTERS,
  SHOWCASE_TEMPLATES,
  type ShowcaseFilter,
  type ShowcaseTemplate,
} from '../data/showcaseTemplates';
import { cn } from '../lib/utils';
import { ShowcaseDetailModal } from './ShowcaseDetailModal';

function EditorialCardCover({ template }: { template: ShowcaseTemplate }) {
  const { id, image, domain } = template;

  const hoverCue = (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 opacity-0 transition-all duration-300 group-hover:bg-slate-950/25 group-hover:opacity-100">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3.5 py-1.5 text-[11px] font-medium text-slate-900 shadow-md backdrop-blur-sm translate-y-1 transition-transform duration-300 group-hover:translate-y-0">
        <Eye className="h-3.5 w-3.5" />
        点击预览整站与工程细节
      </span>
    </div>
  );

  if (id === 'maison_noir') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-900">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-right transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/72 via-black/32 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-[9px] tracking-[0.26em] uppercase text-white/75">
            <span>{domain.split('.')[0]}</span>
            <span>PARIS</span>
          </div>
          <div className="max-w-[66%]">
            <p className="text-[9px] tracking-[0.3em] uppercase text-white/75 mb-1.5">
              N°09 · EXTRAIT
            </p>
            <h4 className="font-editorial text-[22px] sm:text-[24px] leading-[1.08] tracking-[0.06em] font-medium text-white">
              MAISON
              <br />
              NOIR
            </h4>
            <div className="mt-3 inline-flex items-center border border-white/55 px-2.5 py-1 text-[9px] tracking-[0.22em] uppercase text-white/95 backdrop-blur-[2px]">
              EXPLORE
            </div>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'aura_15') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#18120C]">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-[72%_28%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E0A06]/90 via-[#0E0A06]/48 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-[9px] font-medium tracking-[0.22em] uppercase text-amber-100/70">
            <span>AURA</span>
            <span>OPTICS</span>
          </div>
          <div className="max-w-[62%]">
            <p className="text-[9px] font-semibold tracking-[0.2em] uppercase text-amber-200/85 mb-1">
              2026 旗舰发布
            </p>
            <h4 className="text-[22px] sm:text-[24px] font-semibold tracking-tight leading-[1.05] text-white">
              AURA 15
              <span className="block text-[16px] font-light tracking-[0.1em] text-amber-100/80 mt-0.5">
                Ultra
              </span>
            </h4>
            <p className="mt-2 text-[10.5px] font-medium text-stone-200/90">
              1&quot; 光学主摄 · 钛金属机身
            </p>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'aero_p9') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0D1117]">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D14]/88 via-[#090D14]/45 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-[9px] tracking-[0.24em] uppercase text-slate-300/80">
            <span>AERO MOTORS</span>
            <span>EV</span>
          </div>
          <div className="max-w-[64%]">
            <p className="text-[9px] font-medium tracking-[0.22em] uppercase text-sky-300/90 mb-1">
              0.192 Cd · 全域智能驾驶
            </p>
            <h4 className="text-[24px] font-semibold tracking-[0.04em] leading-none text-white">
              AERO P9
            </h4>
            <div className="mt-3 flex items-center gap-3 text-[9.5px] text-slate-200/90 tabular-nums">
              <span>2.8s 破百</span>
              <span className="h-2.5 w-px bg-white/25" />
              <span>850km CLTC</span>
            </div>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'apex_8k') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0E17]">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-right transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070A10]/88 via-[#070A10]/42 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-[9px] tracking-[0.22em] uppercase text-[#D6B882]/90">
            <span>PRO CINEMA</span>
            <span>8K RAW</span>
          </div>
          <div className="max-w-[62%]">
            <p className="text-[9px] font-medium tracking-[0.2em] uppercase text-[#D6B882] mb-1">
              MASTER AERIAL
            </p>
            <h4 className="text-[22px] font-semibold tracking-[0.04em] leading-[1.08] text-white">
              APEX 8K
              <span className="ml-1.5 text-sm font-light tracking-[0.16em] text-[#D6B882]">
                PRO
              </span>
            </h4>
            <p className="mt-2 text-[10.5px] text-slate-300">
              全画幅航拍 · 三轴电影云台
            </p>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'velo') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#111113]">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/38 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-[9px] tracking-[0.24em] uppercase text-zinc-300/80">
            <span>VELO</span>
            <span>D2C STORE</span>
          </div>
          <div className="max-w-[64%]">
            <p className="text-[9px] tracking-[0.2em] uppercase text-zinc-300/85 mb-1">
              CARBON E-BIKE · 12.4KG
            </p>
            <h4 className="text-[23px] font-semibold tracking-tight leading-none text-white">
              VELO C1
            </h4>
            <p className="mt-2 text-[10.5px] text-zinc-300 tabular-nums">
              $2,290 起 · 在线选配与结账
            </p>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'nordic_brew') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE6E0]">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#F7F5F2]/92 via-[#F7F5F2]/58 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-[#1F1D1A]">
          <div className="flex items-center justify-between text-[9px] font-medium tracking-[0.2em] uppercase text-[#8B5A2B]">
            <span>NORDIC BREW</span>
            <span>SUBSCRIPTION</span>
          </div>
          <div className="max-w-[64%]">
            <p className="text-[9px] font-semibold tracking-[0.18em] uppercase text-[#8B5A2B]/85 mb-1">
              双周订阅省 15%
            </p>
            <h4 className="font-editorial text-[22px] leading-[1.1] text-[#1F1D1A]">
              精品咖啡
              <br />
              订阅独立站
            </h4>
            <p className="mt-2 text-[10.5px] text-stone-600">
              现烘直邮 · 烘焙与研磨定制
            </p>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'kinetic') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={image}
          alt={template.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/55 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 text-slate-900">
          <div className="flex items-center justify-between text-[9px] font-medium tracking-[0.2em] uppercase text-slate-500">
            <span>KINETIC</span>
            <span>WORKSPACE</span>
          </div>
          <div className="max-w-[64%]">
            <p className="text-[9px] font-semibold tracking-[0.18em] uppercase text-blue-600 mb-1">
              套装加购立省 12%
            </p>
            <h4 className="text-[22px] font-semibold tracking-tight leading-[1.1] text-slate-900">
              人体工学
              <br />
              桌搭独立站
            </h4>
            <p className="mt-2 text-[10.5px] text-slate-600">
              实木桌板 · 材质与尺寸选配
            </p>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'omni_erp') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F8FAFC] p-4 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.015]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-500">
            OmniERP · 多仓进销存
          </span>
          <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[9px] font-medium text-amber-700">
            2 项低库存预警
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: '总货值', v: '¥62.4k' },
            { l: '在库 SKU', v: '4 类' },
            { l: '周转率', v: '94%' },
          ].map((k) => (
            <div key={k.l} className="rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
              <p className="text-[7.5px] text-slate-400">{k.l}</p>
              <p className="text-xs font-semibold text-slate-900 tabular-nums mt-0.5">{k.v}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200/80 bg-white divide-y divide-slate-100 text-[9px]">
          {[
            { sku: 'VL-C1-M', name: '碳纤维单车', qty: '28', warn: false },
            { sku: 'NB-YIR-250', name: '耶加雪菲熟豆', qty: '12', warn: true },
            { sku: 'AX-BAT-PRO', name: '高能电池组', qty: '9', warn: true },
          ].map((r) => (
            <div key={r.sku} className="flex items-center justify-between px-2.5 py-1.5">
              <span className="font-mono text-slate-400">{r.sku}</span>
              <span className="font-medium text-slate-700">{r.name}</span>
              <span className={cn('font-mono font-semibold tabular-nums', r.warn ? 'text-amber-600' : 'text-emerald-600')}>
                {r.qty}
              </span>
            </div>
          ))}
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'flow_crm') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F7F8FA] p-4 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.015]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-500">
            FlowCRM · 销售漏斗
          </span>
          <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[9px] font-medium text-indigo-700 tabular-nums">
            ¥741k Pipeline
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 flex-1 mt-2.5">
          {[
            { col: '需求沟通', dot: 'bg-sky-500', items: ['海岚贸易 ¥96k', '北极光 ¥140k'] },
            { col: '方案报价', dot: 'bg-indigo-500', items: ['星辰制造 ¥185k'] },
            { col: '已赢单', dot: 'bg-emerald-500', items: ['青藤集团 ¥320k'] },
          ].map((c) => (
            <div key={c.col} className="rounded-lg bg-slate-100/80 border border-slate-200/70 p-2 flex flex-col gap-1.5">
              <div className="flex items-center gap-1">
                <span className={cn('h-1.5 w-1.5 rounded-full', c.dot)} />
                <span className="text-[8px] font-semibold text-slate-600">{c.col}</span>
              </div>
              {c.items.map((it) => (
                <div key={it} className="rounded bg-white border border-slate-200/70 px-1.5 py-1.5 text-[8px] font-medium text-slate-800 shadow-2xs truncate">
                  {it}
                </div>
              ))}
            </div>
          ))}
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'ops_desk') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F6F7F8] p-4 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.015]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-slate-500">
            OpsDesk · 订单履约台
          </span>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-medium text-emerald-700 tabular-nums">
            多渠道聚合
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: '待发货', v: '2 单', tone: 'text-amber-600' },
            { l: '运输中', v: '1 单', tone: 'text-slate-900' },
            { l: '履约率', v: '25%', tone: 'text-emerald-600' },
          ].map((k) => (
            <div key={k.l} className="rounded-lg border border-slate-200/80 bg-white px-2 py-1.5">
              <p className="text-[7.5px] text-slate-400">{k.l}</p>
              <p className={cn('text-xs font-semibold tabular-nums mt-0.5', k.tone)}>{k.v}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200/80 bg-white divide-y divide-slate-100 text-[9px]">
          {[
            { no: 'SH-90418', ch: 'Shopify', st: '待发货', tone: 'text-amber-700 bg-amber-50' },
            { no: 'AM-31209', ch: 'Amazon', st: '待发货', tone: 'text-amber-700 bg-amber-50' },
            { no: 'TK-77452', ch: 'TikTok', st: '运输中', tone: 'text-emerald-700 bg-emerald-50' },
          ].map((o) => (
            <div key={o.no} className="flex items-center justify-between px-2.5 py-1.5">
              <span className="font-mono text-slate-700 font-medium">{o.no}</span>
              <span className="text-slate-400">{o.ch}</span>
              <span className={cn('rounded px-1.5 py-0.5 text-[7.5px] font-medium', o.tone)}>
                {o.st}
              </span>
            </div>
          ))}
        </div>
        {hoverCue}
      </div>
    );
  }

  if (id === 'peiliaojun') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#ECFDF5] via-[#F7FEFA] to-[#D1FAE5]/70 p-5 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.015]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-emerald-300/25 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-emerald-700/80">
            AI FOOD LAB
          </span>
          <span className="rounded-full bg-white/85 border border-emerald-200/80 px-2 py-0.5 text-[9px] font-medium text-emerald-700">
            评级 A+
          </span>
        </div>

        <div className="relative flex items-end justify-between gap-4">
          <div>
            <h4 className="font-editorial text-[24px] leading-tight text-slate-900">
              配料君
            </h4>
            <p className="mt-1 text-[11px] text-emerald-800/80">
              拍一下配料表，看懂每一口成分
            </p>
            <div className="mt-2.5 flex items-center gap-1.5">
              {['0 蔗糖', '天然发酵'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/90 border border-emerald-200/70 px-2 py-0.5 text-[9px] font-medium text-emerald-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="relative h-20 w-20 shrink-0">
            <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
              <circle cx="40" cy="40" r="33" fill="none" stroke="#A7F3D0" strokeWidth="5" />
              <circle
                cx="40"
                cy="40"
                r="33"
                fill="none"
                stroke="#059669"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="207.3"
                strokeDashoffset="6"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold leading-none text-emerald-800 tabular-nums">
                97
              </span>
              <span className="text-[8px] text-emerald-700/70 mt-0.5">健康分</span>
            </div>
          </div>
        </div>
        {hoverCue}
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-white to-[#EFF6FF] p-5 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.015]">
      <div className="pointer-events-none absolute -right-12 -bottom-12 h-40 w-40 rounded-full bg-blue-400/15 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-slate-500">
          LEDGER
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white border border-blue-200/70 px-2 py-0.5 text-[9px] font-medium text-blue-700">
          <Database className="h-2.5 w-2.5" />
          云端数据保存
        </span>
      </div>

      <div className="relative flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] text-slate-400">本月结余</p>
          <p className="text-[28px] font-semibold tracking-tight leading-none text-slate-900 tabular-nums mt-1">
            ¥8,420
          </p>
          <p className="mt-2 text-[10px] text-emerald-600 font-medium tabular-nums">
            +¥14,800 收入 · -¥6,380 支出
          </p>
        </div>

        <div className="flex items-end gap-1.5 h-16 pb-0.5 shrink-0">
          {[42, 68, 55, 86, 72, 100].map((pct, idx) => (
            <span
              key={idx}
              className={cn(
                'w-2.5 rounded-full transition-all duration-500',
                idx === 5 ? 'bg-blue-600' : 'bg-slate-200/90 group-hover:bg-blue-200'
              )}
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      </div>
      {hoverCue}
    </div>
  );
}

interface ShowcaseGalleryProps {
  onUsePrompt: (template: ShowcaseTemplate) => void;
}

export function ShowcaseGallery({ onUsePrompt }: ShowcaseGalleryProps) {
  const [filter, setFilter] = useState<ShowcaseFilter>('全部');
  const [inspectTemplate, setInspectTemplate] = useState<ShowcaseTemplate | null>(null);

  const visibleTemplates =
    filter === '全部'
      ? SHOWCASE_TEMPLATES
      : SHOWCASE_TEMPLATES.filter((tpl) => tpl.category === filter);

  return (
    <section className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Sparkles className="h-3.5 w-3.5" />
            精选案例
          </span>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            杂志级品牌官网与全栈应用
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            点击任意卡片即可沉浸预览交互式整站与完整工程架构，或一键复用同款 Prompt。
          </p>
        </div>

        {/* Category Filter Tabs with counts */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          {SHOWCASE_FILTERS.map((item) => {
            const active = filter === item;
            const count =
              item === '全部'
                ? SHOWCASE_TEMPLATES.length
                : SHOWCASE_TEMPLATES.filter((t) => t.category === item).length;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-blue-600 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                )}
              >
                <span>{item}</span>
                <span
                  className={cn(
                    'text-[10px] tabular-nums',
                    active ? 'text-white/75' : 'text-slate-400'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Fully Clickable Editorial Showcase Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleTemplates.map((tpl) => (
          <article
            key={tpl.id}
            role="button"
            tabIndex={0}
            onClick={() => setInspectTemplate(tpl)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setInspectTemplate(tpl);
              }
            }}
            className="group cursor-pointer flex flex-col rounded-2xl border border-slate-200/90 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_rgba(15,23,42,0.09)] focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 overflow-hidden"
          >
            <EditorialCardCover template={tpl} />

            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tpl.category}
                  </span>
                  {tpl.hasCloudDb && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60">
                      <Database className="h-2.5 w-2.5" />
                      云端 PG
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] text-slate-400">{tpl.styleLabel}</span>
              </div>

              <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors dark:text-white dark:group-hover:text-blue-400 leading-snug">
                {tpl.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                {tpl.description}
              </p>

              <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUsePrompt(tpl);
                  }}
                  className="inline-flex flex-1 h-8 items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white transition hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>使用同款 Prompt</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setInspectTemplate(tpl);
                  }}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>查看详情</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Immersive Full-Site Interactive Preview + Engineering Blueprint Modal */}
      <ShowcaseDetailModal
        template={inspectTemplate}
        onClose={() => setInspectTemplate(null)}
        onUsePrompt={onUsePrompt}
      />
    </section>
  );
}
