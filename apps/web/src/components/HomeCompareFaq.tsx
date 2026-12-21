import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Minus,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { SKINS, type SkinId } from '../lib/skins';
import { cn } from '../lib/utils';
import { QuarkLogo } from './QuarkLogo';

/* ─── Compare Table (#compare) ─── */
const COMPARE_ROWS = [
  { label: '需求拆解与分工协作', quark: 'Maya → Leo → Alex → Sam 四角色状态机', other: '单次大 Prompt 混写，复杂页面易截断' },
  { label: '意图路由', quark: '自动判定 Ask / Patch / Build，零开关负担', other: '每轮全量重写，耗时且浪费额度' },
  { label: '实时预览与隔离', quark: '服务端 esbuild + 严格沙箱 iframe（无 allow-same-origin）', other: '依赖外部不稳定沙箱或本地运行' },
  { label: '云端数据持久化', quark: '内置云端 PostgreSQL 16 REST API', other: '多为纯静态页或内存假数据' },
  { label: '报错修复闭环', quark: '编译期自动修复 + 运行期一键 Fix with AI', other: '需要人工复制报错日志反复调试' },
  { label: '一键上线与域名', quark: '独立 *.quark.notenap.com + 自定义域名 DNS 校验', other: '需手动打包上传第三方托管' },
  { label: '计费透明与 BYOK', quark: '逐节点 Token 流水 + $10 体验 + 自带 Key', other: '不透明黑盒积分扣减' },
];

export function CompareTableSection({ onStart }: { onStart: () => void }) {
  return (
    <section id="compare" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-18 scroll-mt-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          能力对比
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Quark 对比传统单轮 AI / 静态建站工具
        </h2>
      </div>

      <div className="overflow-x-auto rounded-3xl border skin-border skin-surface shadow-xs">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b skin-border">
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 w-[24%]">
                对比维度
              </th>
              <th className="px-6 py-4 text-left w-[42%] skin-accent-soft">
                <div className="inline-flex items-center gap-2">
                  <QuarkLogo size={20} />
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    Quark Studio
                  </span>
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 w-[34%]">
                传统单轮 AI / 静态建站工具
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row) => (
              <tr key={row.label} className="border-b skin-border last:border-b-0">
                <td className="px-6 py-4 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {row.label}
                </td>
                <td className="px-6 py-4 text-xs text-slate-800 dark:text-slate-100 skin-muted/50">
                  <div className="flex items-start gap-2">
                    <Check className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
                    <span className="leading-relaxed">{row.quark}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-start gap-2">
                    <Minus className="h-4 w-4 shrink-0 mt-0.5 text-slate-300 dark:text-slate-600" />
                    <span className="leading-relaxed">{row.other}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 text-center">
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-11 items-center gap-2 rounded-xl skin-accent-bg px-6 text-sm font-medium shadow-sm transition"
        >
          <span>免注册立即体验 ($10 额度)</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

/* ─── FAQ Accordion (#faq) ─── */
const FAQ_ITEMS = [
  {
    q: 'Quark 的多智能体团队是如何分工的？',
    a: '每次发送指令后，后端智能路由自动判断属于 ask（咨询问答）、patch（局部微调）还是 build（新建或大改动）。完整构建时由 Maya（PM 拆解需求）→ Leo（Architect 规划目录与数据集合）→ Alex（Engineer 流式编码）协同完成；编译报错或运行期报错则由 Sam（QA）接管定位与自动修复。',
  },
  {
    q: '免注册 $10 体验额度用完后，之前的项目会丢失吗？',
    a: '不会。首次访问会自动创建一个匿名访客账户并获赠 $10 额度。当额度耗尽触发提示时，原地注册邮箱账号即可无损保留所有项目、对话历史、版本快照与已发布链接，并额外获赠欢迎额度。',
  },
  {
    q: '生成的应用真的支持云端数据持久化吗？',
    a: '是的。每个项目拥有独立受限的 X-App-Token，生成应用通过标准 fetch 请求云端 REST API（/api/apps/:projectId/data/:collection），数据安全保存在云端 PostgreSQL 16 的 JSONB 表中，终端用户全程无需部署本地数据库。',
  },
  {
    q: '一键发布后获得的链接是什么？支持自定义域名吗？',
    a: '发布后立即获得独立 HTTPS 子域名（https://<前缀>.quark.notenap.com），支持在 Publish 弹层内编辑唯一前缀；同时也支持绑定自有域名，按指引添加 CNAME 或 A 记录后即可一键执行真实 DNS 校验。',
  },
  {
    q: 'Gemini 4 思考强度如何选择？支持 BYOK 自带 Key 吗？',
    a: '输入框提供 minimal / low / medium（默认）/ high / xhigh 五档思考强度。点击顶栏余额胶囊即可查看逐节点 Token/费用流水，或加密保存你自己的 Gemini API Key（AES-256-GCM 存储，永不回传明文），启用后调用不扣平台余额。',
  },
  {
    q: '我可以导出源代码并自行部署吗？',
    a: '可以。工作台顶栏提供一键导出 ZIP 图标，下载的压缩包是标准的 Vite + React 19 + Tailwind CSS 工程，你可以自由二次开发或托管到任意云平台。',
  },
  {
    q: '仓库如何持续集成与部署？',
    a: 'Quark 使用 GitHub Actions CI/CD 流水线（.github/workflows/deploy.yml）：每次推送到 main 分支会自动执行 typecheck、vitest 单元测试、前后端构建，通过后经 SSH 触发服务端容器增量更新与健康检查。',
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-18 scroll-mt-16">
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider skin-accent-text">
          FAQ
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          常见问题解答
        </h2>
      </div>

      <div className="rounded-2xl border skin-border skin-surface overflow-hidden">
        {FAQ_ITEMS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div
              key={item.q}
              className="border-b skin-border last:border-b-0"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                aria-expanded={open}
                className={cn(
                  'flex w-full items-center justify-between gap-4 px-6 py-4.5 text-left transition-colors',
                  open
                    ? 'skin-accent-soft'
                    : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                )}
              >
                <span
                  className={cn(
                    'text-sm sm:text-[15px] font-medium',
                    open ? 'font-semibold' : 'text-slate-900 dark:text-white'
                  )}
                >
                  {item.q}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200',
                    open ? 'rotate-180 skin-accent-text' : 'text-slate-400'
                  )}
                />
              </button>
              {open && (
                <div className="px-6 py-4 text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed border-t skin-border">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ─── Final CTA Banner ─── */
export function FinalCtaBanner({ onStart }: { onStart: () => void }) {
  return (
    <section className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 pb-16">
      <div className="relative overflow-hidden rounded-[2rem] border skin-border skin-surface px-6 py-16 sm:py-20 text-center shadow-sm">
        <div className="pointer-events-none absolute inset-0 skin-glow-bg opacity-90" />
        <span className="pointer-events-none absolute left-10 top-10 text-xl skin-accent-text opacity-45">✦</span>
        <span className="pointer-events-none absolute right-14 top-14 text-sm skin-accent-text opacity-35">✦</span>
        <span className="pointer-events-none absolute right-24 bottom-10 text-lg skin-accent-text opacity-40">✦</span>

        <div className="relative max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full skin-accent-soft px-3 py-1 text-[11px] font-medium mb-4">
            <Sparkles className="h-3 w-3" />
            Ready to build
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            让你的 Quark AI 团队立即开工
          </h2>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            无需注册即可体验 $10 额度。从一句需求出发，几分钟内收获可交互、可持久化、可分享的正式 Web 应用。
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex h-11 items-center gap-2 rounded-xl skin-accent-bg px-6 text-sm font-medium shadow-sm transition"
            >
              <span>立即开始构建</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href="https://github.com/Shadowell/Quark"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border skin-border skin-surface px-5 text-sm font-medium text-slate-700 transition hover:opacity-85 dark:text-slate-200"
            >
              <span>查看 GitHub 源码</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Dark Editorial Footer (#14161D) ─── */
export function DarkEditorialFooter({
  skin,
  onSkinChange,
  onScrollTop,
}: {
  skin: SkinId;
  onSkinChange: (skin: SkinId) => void;
  onScrollTop: () => void;
}) {
  const columns: Array<{
    title: string;
    links: Array<{ label: string; href: string; external?: boolean }>;
  }> = [
    {
      title: '产品能力',
      links: [
        { label: '智能体团队', href: '#agents' },
        { label: '效率对比', href: '#workflow' },
        { label: '核心差异', href: '#why' },
        { label: '全链路能力', href: '#capabilities' },
      ],
    },
    {
      title: '精选模板',
      links: [
        { label: '高端品牌官网', href: '#showcase' },
        { label: '跨境 D2C 独立站', href: '#showcase' },
        { label: 'ERP / CRM 系统', href: '#showcase' },
        { label: '效率与记账全栈', href: '#showcase' },
      ],
    },
    {
      title: '技术架构',
      links: [
        { label: '场景用例', href: '#use-cases' },
        { label: '能力对比表', href: '#compare' },
        { label: '常见问题 FAQ', href: '#faq' },
      ],
    },
    {
      title: '开源与部署',
      links: [
        { label: 'GitHub 仓库', href: 'https://github.com/Shadowell/Quark', external: true },
        { label: '泛域名在线体验', href: 'https://quark.notenap.com', external: true },
      ],
    },
  ];

  return (
    <footer className="bg-[#14161D] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 pt-14 pb-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-12 border-b border-white/10">
          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-semibold text-white tracking-wide mb-3.5">{col.title}</p>
              <ul className="space-y-2.5 text-xs text-slate-400">
                {col.links.map((lk) => (
                  <li key={lk.label}>
                    <a
                      href={lk.href}
                      {...(lk.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      className="hover:text-white transition"
                    >
                      {lk.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="font-editorial text-5xl sm:text-6xl font-semibold tracking-tight text-white/15 select-none leading-none">
              Quark
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 p-1">
              {SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={`切换皮肤：${s.name}`}
                  onClick={() => onSkinChange(s.id)}
                  className={cn(
                    'h-5 w-5 rounded-full border transition',
                    s.id === skin ? 'scale-110 border-white ring-2 ring-white/30' : 'border-white/25 opacity-75 hover:opacity-100'
                  )}
                  style={{ backgroundColor: s.swatches[2] }}
                />
              ))}
            </div>

            <span className="text-xs text-slate-400">
              内智外简 · 多智能体全栈应用构建平台
            </span>

            <button
              type="button"
              onClick={onScrollTop}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10 transition shrink-0"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>回到顶部</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
