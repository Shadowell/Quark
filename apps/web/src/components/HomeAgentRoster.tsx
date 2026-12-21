import {
  ArrowRight,
  BarChart3,
  Bot,
  Code2,
  Compass,
  Globe,
  Megaphone,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { cn } from '../lib/utils';

export interface AgentProfile {
  id: 'maya' | 'leo' | 'alex' | 'sam' | 'nova' | 'vega';
  name: string;
  roleEn: string;
  roleCn: string;
  isExtension?: boolean;
  avatarBg: string;
  avatarInk: string;
  cardGrad: string;
  summary: string;
  deliverables: string[];
  samplePrompt: string;
}

export const CORE_AGENTS: ReadonlyArray<AgentProfile> = [
  {
    id: 'maya',
    name: 'Maya',
    roleEn: 'Product Manager',
    roleCn: '产品规划与叙事',
    avatarBg: 'bg-sky-100 dark:bg-sky-900/60',
    avatarInk: 'text-sky-700 dark:text-sky-300',
    cardGrad: 'from-sky-50 via-blue-50/60 to-transparent dark:from-sky-950/50 dark:via-blue-950/20',
    summary: '将模糊需求拆解为清晰 PRD、页面章节结构、交互流程与验收清单，渲染为可展开 Plan Card。',
    deliverables: ['需求拆解 PRD', '章节与页面流', '转化路径规划'],
    samplePrompt:
      '帮我规划并构建一座高端独立咖啡品牌的发布官网，要求先拆解首屏价值主张、风味故事、订阅套餐对比和在线预约品鉴表单。',
  },
  {
    id: 'leo',
    name: 'Leo',
    roleEn: 'Architect',
    roleCn: '系统与数据架构',
    avatarBg: 'bg-indigo-100 dark:bg-indigo-900/60',
    avatarInk: 'text-indigo-700 dark:text-indigo-300',
    cardGrad: 'from-indigo-50 via-slate-50/60 to-transparent dark:from-indigo-950/50 dark:via-slate-900/20',
    summary: '规划组件目录树、Design Tokens 与云端 PostgreSQL 集合数据模型，兼顾可扩展与隔离安全。',
    deliverables: ['文件目录蓝图', 'Design Tokens', 'PG 数据集合模型'],
    samplePrompt:
      '帮我设计并实现一个多仓进销存与采购管理应用，重点做好库存 SKU 与出入库流水双集合结构设计，支持筛选与实时汇总。',
  },
  {
    id: 'alex',
    name: 'Alex',
    roleEn: 'Engineer',
    roleCn: '全栈流式编码',
    avatarBg: 'bg-emerald-100 dark:bg-emerald-900/60',
    avatarInk: 'text-emerald-700 dark:text-emerald-300',
    cardGrad: 'from-emerald-50 via-teal-50/60 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20',
    summary: '通过流式协议实时编写高质量 React 19 + TypeScript + Tailwind 代码，并接入标准云端 REST API。',
    deliverables: ['React 19 组件', '响应式交互 UI', '云端 REST 持久化'],
    samplePrompt:
      '打造一个极简个人记账应用，支持快捷录入收入/支出、分类筛选、动态结余汇总与 6 个月趋势图，数据持久化到云端集合 transactions。',
  },
  {
    id: 'sam',
    name: 'Sam',
    roleEn: 'QA & Self-Healer',
    roleCn: '编译自愈与排障',
    avatarBg: 'bg-amber-100 dark:bg-amber-900/60',
    avatarInk: 'text-amber-700 dark:text-amber-300',
    cardGrad: 'from-amber-50 via-orange-50/60 to-transparent dark:from-amber-950/50 dark:via-orange-950/20',
    summary: '接管 esbuild 编译报错与 iframe 运行期异常，定位根因后自动回传修复（最多 2 轮闭环）。',
    deliverables: ['编译错误自愈', '运行期异常捕获', 'Fix with AI'],
    samplePrompt:
      '创建一个带表单校验和状态流转的 B2B 客户线索 CRM，支持阶段推进、搜索过滤与转化率统计，确保所有边界输入都有安全处理。',
  },
];

export const EXTENSION_AGENTS: ReadonlyArray<AgentProfile> = [
  {
    id: 'nova',
    name: 'Nova',
    roleEn: 'Growth Analytics',
    roleCn: '数据分析 · 扩展位',
    isExtension: true,
    avatarBg: 'bg-slate-100 dark:bg-slate-800',
    avatarInk: 'text-slate-600 dark:text-slate-300',
    cardGrad: '',
    summary: '预留 GA4 事件追踪与转化漏斗分析插槽。',
    deliverables: ['GA4 预留'],
    samplePrompt: '',
  },
  {
    id: 'vega',
    name: 'Vega',
    roleEn: 'SEO & GEO',
    roleCn: 'SEO & GEO · 扩展位',
    isExtension: true,
    avatarBg: 'bg-slate-100 dark:bg-slate-800',
    avatarInk: 'text-slate-600 dark:text-slate-300',
    cardGrad: '',
    summary: '预留结构化元数据、llms.txt 与搜索优化插槽。',
    deliverables: ['SEO / GEO'],
    samplePrompt: '',
  },
];

function AgentIcon({ id, className }: { id: AgentProfile['id']; className?: string }) {
  switch (id) {
    case 'maya':
      return <Compass className={className} />;
    case 'leo':
      return <Code2 className={className} />;
    case 'alex':
      return <Bot className={className} />;
    case 'sam':
      return <ShieldCheck className={className} />;
    case 'nova':
      return <BarChart3 className={className} />;
    case 'vega':
      return <Globe className={className} />;
  }
}

export function HeroTeamCard({ onSelectAgent }: { onSelectAgent: (agent: AgentProfile) => void }) {
  const allMembers = [...CORE_AGENTS, ...EXTENSION_AGENTS];

  return (
    <div className="relative rounded-3xl border skin-border skin-surface p-5 sm:p-6 shadow-[0_24px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full skin-glow-bg blur-2xl" />

      <div className="relative flex items-baseline justify-between gap-2 pb-4 border-b skin-border">
        <div>
          <h3 className="font-editorial italic text-xl font-medium text-slate-900 dark:text-white">
            你的 AI 团队
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            点击任意核心专家查看分工或试用专长
          </p>
        </div>
        <span className="rounded-full border skin-border skin-muted px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
          4 核心 + 2 扩展位
        </span>
      </div>

      {/* 2x3 Interactive Grid */}
      <div className="relative mt-4 grid grid-cols-2 gap-2.5">
        {allMembers.map((member) => (
          <button
            key={member.id}
            type="button"
            onClick={() => onSelectAgent(member)}
            className={cn(
              'group flex items-start gap-2.5 rounded-2xl border skin-border p-3 text-left transition-all',
              member.isExtension
                ? 'border-dashed skin-muted opacity-80 hover:opacity-100'
                : 'skin-surface hover:-translate-y-0.5 hover:shadow-sm'
            )}
          >
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                member.avatarBg,
                member.avatarInk
              )}
            >
              <AgentIcon id={member.id} className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="font-editorial italic text-sm font-medium text-slate-900 dark:text-white">
                  {member.name}
                </span>
                {member.isExtension && (
                  <span className="rounded bg-black/5 px-1 py-0.5 text-[8.5px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-400">
                    预留
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {member.roleCn}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Bottom Pipeline Strip */}
      <div className="relative mt-4 rounded-xl border skin-border skin-muted px-3 py-2.5 flex items-center justify-between gap-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 overflow-x-auto">
        {['意图路由', '规划', '编码', '编译自愈', '泛域名发布'].map((step, idx, arr) => (
          <div key={step} className="flex items-center gap-1 shrink-0">
            <span className={cn(idx === 4 && 'skin-accent-text font-semibold')}>{step}</span>
            {idx < arr.length - 1 && <ArrowRight className="h-2.5 w-2.5 text-slate-400" />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgentMatrixSection({ onTryAgent }: { onTryAgent: (prompt: string) => void }) {
  return (
    <section id="agents" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-18 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          <Sparkles className="h-3.5 w-3.5" />
          Multi-Agent Team
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          一个提示词，整支多智能体团队立即协同开工
        </h2>
        <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400">
          告别单轮黑盒代码生成。Quark 在后台自动判定意图并调度分工明确的 4 位专家接力交付。
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {CORE_AGENTS.map((agent) => (
          <article
            key={agent.id}
            className="flex flex-col rounded-2xl border skin-border skin-surface overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className={cn('h-24 bg-gradient-to-br p-5 flex items-end justify-between', agent.cardGrad)}>
              <div>
                <p className="text-[10px] font-medium tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400">
                  {agent.roleEn}
                </p>
                <h3 className="font-editorial italic text-2xl font-medium text-slate-900 dark:text-white leading-tight">
                  {agent.name}
                </h3>
              </div>
              <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl shadow-xs', agent.avatarBg, agent.avatarInk)}>
                <AgentIcon id={agent.id} className="h-5 w-5" />
              </span>
            </div>

            <div className="flex flex-1 flex-col p-5 pt-3">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {agent.roleCn}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                {agent.summary}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {agent.deliverables.map((d) => (
                  <span
                    key={d}
                    className="rounded-md border skin-border skin-muted px-2 py-0.5 text-[10.5px] text-slate-600 dark:text-slate-300"
                  >
                    {d}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onTryAgent(agent.samplePrompt)}
                className="mt-4 pt-3 border-t skin-border flex items-center justify-between text-xs font-medium skin-accent-text hover:opacity-80 transition"
              >
                <span>用 {agent.name} 的专长试试构建</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Honest Growth Extension Slots Strip */}
      <div className="mt-5 rounded-2xl border border-dashed skin-border skin-muted px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <Wrench className="h-4 w-4 text-slate-400 shrink-0" />
          <span>
            <strong className="text-slate-800 dark:text-slate-100">增长扩展槽位：</strong>
            工作台「更多」菜单已预留插件接口，后续按需接入，当前阶段保持轻量专注。
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { icon: BarChart3, label: '数据分析 (GA4)' },
            { icon: Search, label: 'SEO' },
            { icon: Globe, label: 'GEO' },
            { icon: Megaphone, label: '投放落地页' },
          ].map((slot) => {
            const Icon = slot.icon;
            return (
              <span
                key={slot.label}
                className="inline-flex items-center gap-1 rounded-full border skin-border skin-surface px-2.5 py-1 text-[10.5px] text-slate-500 dark:text-slate-400"
              >
                <Icon className="h-3 w-3 opacity-70" />
                {slot.label}
                <span className="opacity-60">· 预留</span>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
