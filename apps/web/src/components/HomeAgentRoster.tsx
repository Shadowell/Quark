import {
  ArrowRight,
  BarChart3,
  Globe,
  Megaphone,
  Search,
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
  nameColor: string;
  avatarBg: string;
  avatarInk: string;
  cardGrad: string;
  cardHoverRing?: string;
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
    nameColor: 'text-rose-600 dark:text-rose-400',
    avatarBg: 'bg-rose-100/90 dark:bg-rose-950/70',
    avatarInk: 'text-rose-600 dark:text-rose-300',
    cardGrad: 'from-rose-50 via-pink-50/50 to-transparent dark:from-rose-950/50 dark:via-pink-950/20',
    cardHoverRing: 'hover:border-rose-300/80 dark:hover:border-rose-700/70',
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
    nameColor: 'text-indigo-600 dark:text-indigo-400',
    avatarBg: 'bg-indigo-100/90 dark:bg-indigo-950/70',
    avatarInk: 'text-indigo-600 dark:text-indigo-300',
    cardGrad: 'from-indigo-50 via-violet-50/50 to-transparent dark:from-indigo-950/50 dark:via-violet-950/20',
    cardHoverRing: 'hover:border-indigo-300/80 dark:hover:border-indigo-700/70',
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
    nameColor: 'text-blue-600 dark:text-blue-400',
    avatarBg: 'bg-blue-100/90 dark:bg-blue-950/70',
    avatarInk: 'text-blue-600 dark:text-blue-300',
    cardGrad: 'from-blue-50 via-sky-50/50 to-transparent dark:from-blue-950/50 dark:via-sky-950/20',
    cardHoverRing: 'hover:border-blue-300/80 dark:hover:border-blue-700/70',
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
    nameColor: 'text-amber-600 dark:text-amber-400',
    avatarBg: 'bg-amber-100/90 dark:bg-amber-950/70',
    avatarInk: 'text-amber-600 dark:text-amber-300',
    cardGrad: 'from-amber-50 via-orange-50/50 to-transparent dark:from-amber-950/50 dark:via-orange-950/20',
    cardHoverRing: 'hover:border-amber-300/80 dark:hover:border-amber-700/70',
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
    nameColor: 'text-teal-600 dark:text-teal-400',
    avatarBg: 'bg-teal-100/80 dark:bg-teal-950/60',
    avatarInk: 'text-teal-600 dark:text-teal-300',
    cardGrad: '',
    cardHoverRing: 'hover:border-teal-300/70 dark:hover:border-teal-700/60',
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
    nameColor: 'text-fuchsia-600 dark:text-fuchsia-400',
    avatarBg: 'bg-fuchsia-100/80 dark:bg-fuchsia-950/60',
    avatarInk: 'text-fuchsia-600 dark:text-fuchsia-300',
    cardGrad: '',
    cardHoverRing: 'hover:border-fuchsia-300/70 dark:hover:border-fuchsia-700/60',
    summary: '预留结构化元数据、llms.txt 与搜索优化插槽。',
    deliverables: ['SEO / GEO'],
    samplePrompt: '',
  },
];

function AgentIcon({ id, className }: { id: AgentProfile['id']; className?: string }) {
  const baseProps = {
    viewBox: '0 0 40 40',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (id) {
    case 'maya':
      // 玫红主题：简洁短波波头 + 侧分刘海女生
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#E11D48" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 后发（圆润波波头） */}
          <rect x="9.5" y="9" width="21" height="19" rx="10" fill="#4C1D3D" />
          {/* 脸部 */}
          <circle cx="20" cy="19.5" r="8.5" fill="#FDE4CF" />
          {/* 侧分刘海 */}
          <path d="M11.5 17.5c1-5.8 5-8.5 9.5-8.5 4.2 0 7.2 2.4 7.5 6.8-2.6-.2-5.2-1.4-7-3.4-1.8 2.8-5.4 4.6-10 5.1Z" fill="#4C1D3D" />
          {/* 腮红 */}
          <circle cx="15.3" cy="21.5" r="1.4" fill="#FDA4AF" opacity="0.65" />
          <circle cx="24.7" cy="21.5" r="1.4" fill="#FDA4AF" opacity="0.65" />
          {/* 眼睛与微笑 */}
          <circle cx="16.8" cy="19.6" r="1.2" fill="#1E293B" />
          <circle cx="23.2" cy="19.6" r="1.2" fill="#1E293B" />
          <path d="M17.8 22.8c1.3 1.2 3.1 1.2 4.4 0" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'leo':
      // 靛蓝主题：利落短发 + 极简圆框眼镜男生
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#4F46E5" />
          {/* 领口 */}
          <path d="M16.5 29 20 33l3.5-4" fill="#EEF2FF" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 耳朵 */}
          <circle cx="11.4" cy="19.8" r="2" fill="#FDE4CF" />
          <circle cx="28.6" cy="19.8" r="2" fill="#FDE4CF" />
          {/* 脸部 */}
          <circle cx="20" cy="19.2" r="8.5" fill="#FDE4CF" />
          {/* 利落短发 */}
          <path d="M11.3 18.2c0-5.8 3.7-9.7 9-9.7 5.1 0 8.5 3.6 8.4 9.5-1.4-2.8-3.8-4.4-7.6-4.4-4 0-7.2 1.7-9.8 4.6Z" fill="#1E1B4B" />
          {/* 圆框眼镜 */}
          <circle cx="16.5" cy="19.5" r="2.8" stroke="#312E81" strokeWidth="1.4" fill="rgba(255,255,255,0.35)" />
          <circle cx="23.5" cy="19.5" r="2.8" stroke="#312E81" strokeWidth="1.4" fill="rgba(255,255,255,0.35)" />
          <path d="M19.3 19.5h1.4" stroke="#312E81" strokeWidth="1.4" strokeLinecap="round" />
          {/* 眼睛与微笑 */}
          <circle cx="16.5" cy="19.5" r="1.05" fill="#1E293B" />
          <circle cx="23.5" cy="19.5" r="1.05" fill="#1E293B" />
          <path d="M18 23.4c1.2.95 2.8.95 4 0" stroke="#1E293B" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
    case 'alex':
      // 钴蓝主题：头戴式蓝色耳机 + 清爽刘海工程师
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#2563EB" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 耳机头梁 */}
          <path d="M10.5 19.5a9.5 9.5 0 0 1 19 0" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" />
          {/* 脸部 */}
          <circle cx="20" cy="19.5" r="8.4" fill="#FDE4CF" />
          {/* 清爽刘海 */}
          <path d="M11.6 17.5c.8-5.2 4.3-8.2 8.8-8.2 4.3 0 7.4 2.8 8 8-2.3-2.2-4.6-2.9-7.4-2.3-2.6.5-6 1.2-9.4 2.5Z" fill="#0F172A" />
          {/* 耳机耳罩 */}
          <rect x="8.8" y="16.8" width="3.6" height="6.2" rx="1.8" fill="#1D4ED8" />
          <rect x="27.6" y="16.8" width="3.6" height="6.2" rx="1.8" fill="#1D4ED8" />
          {/* 眼睛与微笑 */}
          <circle cx="16.8" cy="19.8" r="1.2" fill="#1E293B" />
          <circle cx="23.2" cy="19.8" r="1.2" fill="#1E293B" />
          <path d="M17.8 23.1c1.3 1.1 3.1 1.1 4.4 0" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'sam':
      // 琥珀橙主题：鸭舌帽质检守护者
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#D97706" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 耳朵 */}
          <circle cx="11.5" cy="20.2" r="2" fill="#FDE4CF" />
          <circle cx="28.5" cy="20.2" r="2" fill="#FDE4CF" />
          {/* 脸部 */}
          <circle cx="20" cy="20" r="8.4" fill="#FDE4CF" />
          {/* 帽冠 */}
          <path d="M11.3 16.5c.3-5.2 4-8.4 8.7-8.4 4.7 0 8.4 3.2 8.7 8.4H11.3Z" fill="#D97706" />
          {/* 帽檐 */}
          <path d="M10.5 16.3h19c1.2 0 1.6 1.8.2 2.1H10.3c-1.4-.3-1-2.1.2-2.1Z" fill="#B45309" />
          {/* 帽扣 */}
          <circle cx="20" cy="8.2" r="1.1" fill="#B45309" />
          {/* 眼睛与微笑 */}
          <circle cx="16.8" cy="20.6" r="1.2" fill="#1E293B" />
          <circle cx="23.2" cy="20.6" r="1.2" fill="#1E293B" />
          <path d="M17.8 23.8c1.3 1.15 3.1 1.15 4.4 0" stroke="#1E293B" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'nova':
      // 青碧主题：高丸子头数据分析师
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#0D9488" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 高丸子头 */}
          <circle cx="20" cy="8.2" r="4.3" fill="#134E4A" />
          {/* 发圈 */}
          <path d="M16.5 11.4c1.2-.7 5.8-.7 7 0" stroke="#14B8A6" strokeWidth="1.6" strokeLinecap="round" />
          {/* 脸部 */}
          <circle cx="20" cy="19.8" r="8.4" fill="#FDE4CF" />
          {/* 齐弧刘海 */}
          <path d="M11.6 18c.8-5.1 4.2-7.8 8.4-7.8s7.6 2.7 8.4 7.8c-2.6-2-5.4-3-8.4-3s-5.8 1-8.4 3Z" fill="#134E4A" />
          {/* 腮红 */}
          <circle cx="15.3" cy="21.8" r="1.3" fill="#FDA4AF" opacity="0.55" />
          <circle cx="24.7" cy="21.8" r="1.3" fill="#FDA4AF" opacity="0.55" />
          {/* 眼睛与微笑 */}
          <circle cx="16.8" cy="20" r="1.15" fill="#1E293B" />
          <circle cx="23.2" cy="20" r="1.15" fill="#1E293B" />
          <path d="M17.9 23.2c1.2 1.1 3 1.1 4.2 0" stroke="#1E293B" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
    case 'vega':
      // 品紫主题：微斜贝雷帽 + 柔和中发探索专家
      return (
        <svg {...baseProps}>
          {/* 肩部 */}
          <path d="M6 40c1-7 6.5-11 14-11s13 4 14 11H6Z" fill="#C026D3" />
          {/* 颈部 */}
          <rect x="17" y="25" width="6" height="6" rx="2" fill="#F6D0B1" />
          {/* 柔和中发 */}
          <rect x="9.8" y="12" width="20.4" height="17" rx="9" fill="#581C87" />
          {/* 脸部 */}
          <circle cx="20" cy="20" r="8.3" fill="#FDE4CF" />
          {/* 微斜贝雷帽 */}
          <g transform="rotate(-11 20 12.5)">
            <ellipse cx="20" cy="11.8" rx="10.2" ry="4.4" fill="#C026D3" />
            <circle cx="20.5" cy="7.2" r="1.2" fill="#A21CAF" />
          </g>
          {/* 腮红 */}
          <circle cx="15.3" cy="21.9" r="1.3" fill="#F5D0FE" opacity="0.85" />
          <circle cx="24.7" cy="21.9" r="1.3" fill="#F5D0FE" opacity="0.85" />
          {/* 眼睛与微笑 */}
          <circle cx="16.8" cy="20.2" r="1.15" fill="#1E293B" />
          <circle cx="23.2" cy="20.2" r="1.15" fill="#1E293B" />
          <path d="M17.9 23.4c1.2 1.05 3 1.05 4.2 0" stroke="#1E293B" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
  }
}

export function HeroTeamCard({ onSelectAgent }: { onSelectAgent: (agent: AgentProfile) => void }) {
  const allMembers = [...CORE_AGENTS, ...EXTENSION_AGENTS];

  return (
    <div className="relative rounded-3xl border skin-border skin-surface p-5 sm:p-6 shadow-[0_24px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full skin-glow-bg blur-2xl" />

      <div className="relative flex items-baseline justify-between gap-2 pb-4 border-b skin-border">
        <div>
          <h3 className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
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
              member.cardHoverRing,
              member.isExtension
                ? 'border-dashed skin-muted opacity-85 hover:opacity-100'
                : 'skin-surface hover:-translate-y-0.5 hover:shadow-sm'
            )}
          >
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-xl transition-transform group-hover:scale-105',
                member.avatarBg,
                member.avatarInk
              )}
            >
              <AgentIcon id={member.id} className="h-full w-full" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className={cn('text-[14.5px] font-bold tracking-tight', member.nameColor)}>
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
            className={cn(
              'flex flex-col rounded-2xl border skin-border skin-surface overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md',
              agent.cardHoverRing
            )}
          >
            <div className={cn('h-24 bg-gradient-to-br p-5 flex items-end justify-between', agent.cardGrad)}>
              <div>
                <p className="text-[10px] font-medium tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400">
                  {agent.roleEn}
                </p>
                <h3 className={cn('text-[22px] font-bold tracking-tight leading-tight', agent.nameColor)}>
                  {agent.name}
                </h3>
              </div>
              <span
                className={cn(
                  'flex h-11 w-11 shrink-0 items-end justify-center overflow-hidden rounded-xl shadow-xs',
                  agent.avatarBg,
                  agent.avatarInk
                )}
              >
                <AgentIcon id={agent.id} className="h-full w-full" />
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
