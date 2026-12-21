import {
  ArrowRight,
  Cpu,
  Database,
  GitBranch,
  Globe,
  History,
  KeyRound,
  Layers,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { StylePresetId } from '../types';
import { cn } from '../lib/utils';

/* ─── 3D Flip Comparison Metric Cards (#workflow) ─── */
const FLIP_METRICS = [
  {
    id: 'speed',
    quarkMetric: '3 分钟',
    traditionalMetric: '2–4 周',
    title: '从想法到上线链接',
    why: '自然语言直接生成可交互页面与真实数据层，省去漫长排期与跨角色沟通成本。',
    backTitle: '全自动三路智能路由',
    backDetail:
      '系统在每轮请求前自动判定 ask（纯问答）/ patch（局部微调）/ build（完整构建）：简单文案与样式调整直连 Alex 改写 1–2 个文件，既省时又节省 Token 成本。',
  },
  {
    id: 'setup',
    quarkMetric: '零本地配置',
    traditionalMetric: '10+ 项环境配置',
    title: '打开浏览器即可构建',
    why: '无需安装 Node、Docker、数据库或处理端口冲突，终端用户全程零部署负担。',
    backTitle: '服务端 esbuild 虚拟沙箱',
    backDetail:
      '后端在内存中组装虚拟文件系统并用 esbuild 实时打包 React 19 + TSX 为自包含 HTML，写入版本快照并在隔离 iframe 中毫秒级预览。',
  },
  {
    id: 'db',
    quarkMetric: '开箱即用 PG',
    traditionalMetric: '手写 CRUD 与鉴权',
    title: '天然具备云端持久化',
    why: '记账、待办、预约、ERP 与 CRM 应用刷新页面数据仍在，不再只是静态演示稿。',
    backTitle: '受限 Token 云端 REST API',
    backDetail:
      '每个项目签发独立 X-App-Token，生成应用通过标准 fetch 访问 /api/apps/:projectId/data/:collection，数据按项目与集合隔离存储于 PostgreSQL 16 JSONB。',
  },
  {
    id: 'heal',
    quarkMetric: '自动闭环修复',
    traditionalMetric: '人工逐行排错',
    title: '双闭环自愈保障可用',
    why: '遇到语法错误或运行期白屏无需懂报错堆栈，一键交给 Sam 定位根因并修复。',
    backTitle: '编译期 + 运行期双闭环',
    backDetail:
      '编译失败时 Sam 自动携带行号与报错回传 Alex 重试（最多 2 轮）；运行期通过隔离 postMessage 上报堆栈，点击「Fix with AI」即可触发精准修补。',
  },
];

export function FlipMetricsSection() {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const toggle = (id: string) =>
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <section id="workflow" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-18 scroll-mt-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
            <Zap className="h-3.5 w-3.5" />
            效率对比
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            为什么团队正在转向 Quark 构建方式
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          悬停或点击任意卡片翻转查看底层机制
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {FLIP_METRICS.map((item) => {
          const isFlipped = Boolean(flippedIds[item.id]);
          return (
            <div
              key={item.id}
              className="flip-perspective h-64 cursor-pointer"
              role="button"
              tabIndex={0}
              aria-pressed={isFlipped}
              onClick={() => toggle(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggle(item.id);
                }
              }}
            >
              <div className={cn('flip-card-inner', isFlipped && 'is-flipped')}>
                {/* Front Face */}
                <div className="flip-face rounded-2xl border skin-border skin-surface p-6 flex flex-col justify-between shadow-xs">
                  <div>
                    <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                      Quark 方式
                    </p>
                    <p className="font-editorial italic text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mt-2">
                      {item.quarkMetric}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400 line-through">
                      传统：{item.traditionalMetric}
                    </p>
                  </div>
                  <div className="border-t skin-border pt-3.5">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {item.why}
                    </p>
                  </div>
                </div>

                {/* Back Face */}
                <div className="flip-face flip-back rounded-2xl border skin-border skin-muted p-6 flex flex-col justify-between shadow-md">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full skin-accent-soft px-2.5 py-0.5 text-[10.5px] font-semibold">
                      底层机制
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                      {item.backTitle}
                    </h3>
                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.backDetail}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-medium skin-accent-text">
                    <RotateCw className="h-3 w-3" />
                    <span>← 返回统计</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ─── Why Quark 2x2 Bento (#why) ─── */
const WHY_ITEMS = [
  {
    badge: 'Maya · Leo · Alex · Sam',
    title: '整支分工团队，而非单轮对话',
    desc: '把需求拆解、架构设计、代码生成与编译修复拆解为 4 个独立角色状态机，避免单次巨型 Prompt 造成的架构混乱与输出截断。',
  },
  {
    badge: 'Ask / Patch / Build',
    title: '内智外简的自动意图路由',
    desc: '前端不堆砌繁琐的 Team / Fast / Plan 开关。后端根据指令自动决定解答、局部修补还是全量构建，兼顾速度、质量与成本。',
  },
  {
    badge: 'PG 16 · Wildcard HTTPS · ZIP',
    title: '真正可运行的云端全栈软件',
    desc: '发布即获得 *.quark.notenap.com 独立 HTTPS 域名，支持自定义域名 DNS 校验，数据直连云端 PostgreSQL 16，并随时导出标准 Vite 工程。',
  },
  {
    badge: '$10 体验 · 原地升级 · BYOK',
    title: '零门槛体验，透明按量计费',
    desc: '首次访问自动获得 $10 体验额度；注册时原有项目、版本与发布链接原地无损保留；也支持加密保存自带 Gemini API Key（BYOK）。',
  },
];

export function WhyQuarkSection() {
  return (
    <section id="why" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-14">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          <Sparkles className="h-3.5 w-3.5" />
          核心差异
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          为真实交付而设计，而不是一次性 Demo
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {WHY_ITEMS.map((item) => (
          <div
            key={item.title}
            className="rounded-3xl border skin-border skin-surface p-7 flex flex-col justify-between transition hover:shadow-sm"
          >
            <span className="inline-flex self-start items-center rounded-full skin-accent-soft px-3 py-1 text-[11px] font-medium">
              {item.badge}
            </span>
            <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
              {item.title}
            </h3>
            <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── 6 Numbered Use Cases (#use-cases) ─── */
interface UseCaseItem {
  num: string;
  title: string;
  desc: string;
  agents: string;
  preset: StylePresetId;
  prompt: string;
}

const USE_CASES: ReadonlyArray<UseCaseItem> = [
  {
    num: '01',
    title: '高端品牌官网',
    desc: '全屏影调 Hero、衬线宽字距排版与规格切换器，快速搭建杂志级品牌门面。',
    agents: 'Maya · Alex',
    preset: 'luxury',
    prompt:
      '为一家小众高定生活方式品牌构建杂志级品牌官网，含全屏影调 Hero、材质工艺叙事、典藏版本切换及私人沙龙预约表单（存入云端集合 bookings）。',
  },
  {
    num: '02',
    title: 'D2C 消费独立站',
    desc: '支持尺码/材质/订阅折扣联动计算、实时购物车抽屉与云端订单留资闭环。',
    agents: 'Maya · Leo · Alex',
    preset: 'clean',
    prompt:
      '构建精品消费品跨境 D2C 独立站，支持颜色/规格切换、套装立减计算、实时购物车增删结算与订单云端保存（orders 集合）。',
  },
  {
    num: '03',
    title: '企业 ERP 与 CRM',
    desc: '多仓 SKU 库存预警、一键出入库流水与 B2B 销售漏斗阶段推进工作台。',
    agents: 'Leo · Alex · Sam',
    preset: 'clean',
    prompt:
      '构建轻量企业进销存 ERP 与线索 CRM 综合工作台，包含库存低水位预警、出入库流水、客户商机阶段推进及云端数据保存。',
  },
  {
    num: '04',
    title: 'AI 与效率工具',
    desc: '配料分析、番茄钟、清单看板与交互式小工具，生成即用并支持跨设备访问。',
    agents: 'Maya · Alex',
    preset: 'clean',
    prompt:
      '设计一个清爽极简的 AI 效率与专注工具，包含核心交互区、示例快速切换与云端历史记录保存，适配桌面与移动端。',
  },
  {
    num: '05',
    title: '交互式数据看板',
    desc: 'KPI 汇总、趋势柱状图、分类过滤与实时录入联动重算，清爽高可读。',
    agents: 'Leo · Alex',
    preset: 'clean',
    prompt:
      '构建月度经营与收支分析看板，含核心 KPI 卡片、6 个月对比趋势图、筛选栏与实时记录录入功能，自动持久化到云端集合 metrics。',
  },
  {
    num: '06',
    title: '新品发布与预约页',
    desc: '发布会参数叙事带、外观版本选配器与全国试驾 / RSVP 预约收集表单。',
    agents: 'Maya · Alex · Sam',
    preset: 'flagship',
    prompt:
      '打造硬件新品发布会官方落地页，包含巨型参数叙事带、机身配色与版本选配器，以及首销预约表单（保存至云端集合 preorders）。',
  },
];

export function UseCasesSection({
  onSelectUseCase,
}: {
  onSelectUseCase: (prompt: string, preset: StylePresetId) => void;
}) {
  return (
    <section id="use-cases" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-18 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          <Layers className="h-3.5 w-3.5" />
          场景用例
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          从品牌门面到内部系统，覆盖高频真实场景
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {USE_CASES.map((uc) => (
          <div
            key={uc.num}
            className="flex flex-col rounded-2xl border skin-border skin-surface p-6 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="font-editorial italic text-4xl font-medium skin-accent-text leading-none">
              {uc.num}
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              {uc.title}
            </h3>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
              {uc.desc}
            </p>
            <div className="mt-5 pt-3.5 border-t skin-border flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">协作：{uc.agents}</span>
              <button
                type="button"
                onClick={() => onSelectUseCase(uc.prompt, uc.preset)}
                className="inline-flex items-center gap-1 text-xs font-medium skin-accent-text hover:opacity-80 transition"
              >
                <span>立即构建此场景</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── 7 Full-Link Cloud Capabilities (#capabilities) ─── */
const CAPABILITIES = [
  { icon: Cpu, title: 'Gemini 4 分级思考', desc: '原生支持 minimal → xhigh 五档 thinkingLevel 动态调节，兼顾响应速度与推理深度。' },
  { icon: Layers, title: '服务端 esbuild 虚拟沙箱', desc: '多文件 React 19 / TSX 内存实时打包为自包含 HTML，预览严格隔离零越权。' },
  { icon: Globe, title: '泛域名与自定义域名', desc: '发布即获 *.quark.notenap.com HTTPS 地址，支持绑定自有域名并执行真实 DNS 校验。' },
  { icon: Database, title: '内置云端 PostgreSQL 16', desc: 'JSONB 集合按项目严格隔离，生成应用直接通过标准 fetch 获得持久化能力。' },
  { icon: History, title: '版本快照与实时热编', desc: '每次构建写入不可变快照，内置暗色代码编辑器支持 Cmd/Ctrl+S 保存即重编译。' },
  { icon: KeyRound, title: '透明计费与 BYOK', desc: 'PostgreSQL 行锁原子扣费，展示逐节点 Token/费用流水，支持 AES-256-GCM 加密自带 Key。' },
  { icon: GitBranch, title: '源码 ZIP 与 Actions CI/CD', desc: '一键导出完整 Vite + Tailwind 工程，支持 GitHub Actions 自动化构建与部署上线。' },
];

export function CapabilitiesSection() {
  return (
    <section id="capabilities" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-14 scroll-mt-16">
      <div className="mb-9 max-w-xl">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          <ShieldCheck className="h-3.5 w-3.5" />
          全链路能力
        </span>
        <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          从提示词到生产域名，完整工程底座
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CAPABILITIES.map((cap, idx) => {
          const Icon = cap.icon;
          return (
            <div
              key={cap.title}
              className={cn(
                'rounded-2xl border skin-border skin-surface p-5 flex flex-col gap-3',
                idx === 6 && 'md:col-span-2 lg:col-span-1'
              )}
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl skin-accent-soft">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {cap.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {cap.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
