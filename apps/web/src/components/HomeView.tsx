import {
  ArrowDown,
  Check,
  Clock,
  ExternalLink,
  FolderOpen,
  Github,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  GeminiModelSpec,
  ImageAttachment,
  ProjectSummary,
  PublicUser,
  StylePresetId,
  StylePresetSpec,
  ThinkingLevel,
  ThinkingLevelSpec,
} from '../types';
import { QUICK_SCENARIO_PILLS, type ShowcaseTemplate } from '../data/showcaseTemplates';
import type { SkinId } from '../lib/skins';
import { cn, formatRelativeTime, formatUsd } from '../lib/utils';
import { AccountMenu } from './AccountMenu';
import { BalancePill } from './BalancePill';
import { Composer } from './Composer';
import { AgentMatrixSection, HeroTeamCard } from './HomeAgentRoster';
import {
  CompareTableSection,
  DarkEditorialFooter,
  FaqSection,
  FinalCtaBanner,
} from './HomeCompareFaq';
import {
  CapabilitiesSection,
  FlipMetricsSection,
  UseCasesSection,
  WhyQuarkSection,
} from './HomeSections';
import { QuarkLogo } from './QuarkLogo';
import { ShowcaseGallery } from './ShowcaseGallery';
import { SkinPicker } from './SkinPicker';

interface HomeViewProps {
  user: PublicUser | null;
  guestFreeQuotaUsd: number;
  projects: ProjectSummary[];
  loadingProjects: boolean;
  models: GeminiModelSpec[];
  model: string;
  onModelChange: (model: string) => void;
  thinkingLevels: ThinkingLevelSpec[];
  thinkingLevel: ThinkingLevel;
  onThinkingLevelChange: (level: ThinkingLevel) => void;
  stylePresets: StylePresetSpec[];
  stylePreset: StylePresetId;
  onStylePresetChange: (preset: StylePresetId) => void;
  skin: SkinId;
  onSkinChange: (skin: SkinId) => void;
  onStartProject: (prompt: string, attachments: ImageAttachment[], stylePreset: StylePresetId) => Promise<void>;
  onOpenProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => Promise<void>;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onOpenBilling: () => void;
  onLogout: () => void;
  onNotifyError: (msg: string) => void;
}

const NAV_LINKS = [
  { label: '智能体团队', href: '#agents' },
  { label: '精选模板', href: '#showcase' },
  { label: '效率对比', href: '#workflow' },
  { label: '场景用例', href: '#use-cases' },
  { label: '能力对比', href: '#compare' },
  { label: '常见问题', href: '#faq' },
];

export function HomeView({
  user,
  guestFreeQuotaUsd,
  projects,
  loadingProjects,
  models,
  model,
  onModelChange,
  thinkingLevels,
  thinkingLevel,
  onThinkingLevelChange,
  stylePresets,
  stylePreset,
  onStylePresetChange,
  skin,
  onSkinChange,
  onStartProject,
  onOpenProject,
  onDeleteProject,
  onOpenAuth,
  onOpenBilling,
  onLogout,
  onNotifyError,
}: HomeViewProps) {
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<string>(NAV_LINKS[0]!.href);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.href.slice(1));
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveNav(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-88px 0px -55% 0px', threshold: 0.01 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    try {
      await onStartProject(trimmed, attachments, stylePreset);
      setPrompt('');
      setAttachments([]);
    } finally {
      setCreating(false);
    }
  };

  const scrollToHero = () => {
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      heroRef.current?.querySelector('textarea')?.focus();
    }, 360);
  };

  const fillAndScroll = (nextPrompt: string, nextPreset?: StylePresetId) => {
    setPrompt(nextPrompt);
    if (nextPreset) onStylePresetChange(nextPreset);
    scrollToHero();
  };

  const handleUseShowcase = (tpl: ShowcaseTemplate) => {
    fillAndScroll(tpl.prompt, tpl.stylePreset);
  };

  return (
    <div className="min-h-screen flex flex-col skin-bg text-slate-900 dark:text-slate-100">
      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 h-14 border-b skin-header backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between px-6 sm:px-8 lg:px-10 gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <QuarkLogo size={26} />
            <span className="text-[15px] font-semibold tracking-[-0.025em] text-slate-900 dark:text-white">
              Quark
            </span>
          </div>

          <nav className="hidden xl:flex items-center gap-2 xl:gap-3 text-[13px]">
            {NAV_LINKS.map((link) => {
              const isActive = activeNav === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setActiveNav(link.href)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 whitespace-nowrap transition-colors',
                    isActive
                      ? 'skin-accent-soft font-semibold'
                      : 'font-medium text-slate-600 hover:bg-black/[0.04] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  )}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="https://github.com/Shadowell/Quark"
              target="_blank"
              rel="noreferrer"
              title="GitHub 仓库"
              aria-label="GitHub 仓库"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border skin-border skin-surface text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              <Github className="h-3.5 w-3.5" />
            </a>
            <SkinPicker skin={skin} onChange={onSkinChange} />
            <BalancePill
              user={user}
              guestFreeQuotaUsd={guestFreeQuotaUsd}
              onClick={onOpenBilling}
            />
            <AccountMenu
              user={user}
              onOpenAuth={onOpenAuth}
              onOpenBilling={onOpenBilling}
              onLogout={onLogout}
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Asymmetric Two-Column Editorial Hero */}
        <section
          ref={heroRef}
          className="relative overflow-hidden studio-grid-bg border-b skin-border"
        >
          <div className="relative mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 py-14 sm:py-18 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.98fr] gap-10 lg:gap-12 items-center">
              {/* Left 58%: Positioning + Composer */}
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border skin-border skin-surface px-3 py-1 text-[11px] font-medium text-slate-600 shadow-2xs mb-5 dark:text-slate-300">
                  <Sparkles className="h-3 w-3 skin-accent-text" />
                  <span>Quark Multi-Agent Studio · 4 位全栈专家 + 增长扩展槽位 · 免注册送 $10</span>
                </div>

                <h1 className="text-3xl sm:text-[42px] xl:text-[48px] font-semibold tracking-tight text-slate-900 dark:text-white leading-[1.16]">
                  与你的{' '}
                  <span className="font-editorial italic font-medium skin-accent-text">
                    AI 智能体团队
                  </span>{' '}
                  一起，一句话构建、发布并演进 Web 应用
                </h1>

                <p className="mt-4 text-sm sm:text-[15px] text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                  描述想法或拖入参考截图，后端自动路由并调度 Maya、Leo、Alex、Sam 协作完成规划、编码、云端 PostgreSQL 持久化、编译自愈与泛域名发布。
                </p>

                <div className="mt-7 max-w-3xl">
                  <Composer
                    variant="hero"
                    value={prompt}
                    onChange={setPrompt}
                    attachments={attachments}
                    onAttachmentsChange={setAttachments}
                    models={models}
                    model={model}
                    onModelChange={onModelChange}
                    thinkingLevels={thinkingLevels}
                    thinkingLevel={thinkingLevel}
                    onThinkingLevelChange={onThinkingLevelChange}
                    stylePresets={stylePresets}
                    stylePreset={stylePreset}
                    onStylePresetChange={onStylePresetChange}
                    onSubmit={() => void handleSubmit()}
                    disabled={creating}
                    onNotifyError={onNotifyError}
                    autoFocus
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {QUICK_SCENARIO_PILLS.slice(0, 4).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => {
                        setPrompt(pill.prompt);
                        onStylePresetChange(pill.stylePreset);
                      }}
                      className="inline-flex items-center rounded-full border skin-border skin-surface px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:opacity-85 dark:text-slate-300"
                    >
                      {pill.label}
                    </button>
                  ))}
                  <a
                    href="#agents"
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium skin-accent-text hover:opacity-80 transition"
                  >
                    <span>了解智能体如何协作</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Right 42%: Floating AI Team Card */}
              <div className="min-w-0">
                <HeroTeamCard
                  onSelectAgent={(member) => {
                    if (member.isExtension) {
                      document.getElementById('agents')?.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      fillAndScroll(member.samplePrompt);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* My Projects Section (conditional) */}
        {(loadingProjects || projects.length > 0) && (
          <section className="mx-auto max-w-[1400px] px-6 sm:px-8 lg:px-10 pt-14 pb-2">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-slate-400" />
                我的项目
                {projects.length > 0 && (
                  <span className="rounded-full skin-muted border skin-border px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    {projects.length}
                  </span>
                )}
              </h2>
            </div>

            {loadingProjects ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 animate-pulse rounded-2xl border skin-border skin-surface"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project) => {
                  const isConfirming = confirmDeleteId === project.id;
                  const isLive = Boolean(project.publishedVersionId && project.publishedSlug);
                  return (
                    <div
                      key={project.id}
                      className="group flex flex-col justify-between rounded-2xl border skin-border skin-surface p-4 transition-all hover:shadow-md"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenProject(project.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenProject(project.id);
                          }
                        }}
                        className="flex-1 text-left focus:outline-none"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 group-hover:opacity-80 transition-opacity dark:text-slate-100 line-clamp-1">
                            {project.name}
                          </h3>
                          {isLive && (
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60">
                              已发布
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2.25rem] leading-relaxed">
                          {project.description || '点击进入工作台继续迭代构建'}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t skin-border pt-3">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                          <Clock className="h-3 w-3" />
                          <span>{formatRelativeTime(project.updatedAt)}</span>
                          {(project.totalSpentUsd ?? 0) > 0 && (
                            <span>· 已耗 {formatUsd(project.totalSpentUsd ?? 0)}</span>
                          )}
                        </span>

                        <div className="flex items-center gap-1">
                          {isLive && (
                            <a
                              href={project.publishedUrl || `/p/${project.publishedSlug}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="打开已发布页面"
                              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium skin-accent-text hover:opacity-80"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>访问</span>
                            </a>
                          )}

                          {isConfirming ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  void onDeleteProject(project.id);
                                }}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-red-600 px-2 text-[11px] font-medium text-white hover:bg-red-700"
                              >
                                <Check className="h-3 w-3" />
                                确认
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex h-7 items-center rounded-lg px-1.5 text-[11px] text-slate-500 hover:bg-black/5 dark:hover:bg-white/5"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(project.id)}
                              title="删除项目"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* #agents */}
        <AgentMatrixSection onTryAgent={(p) => fillAndScroll(p)} />

        {/* #showcase */}
        <div id="showcase" className="scroll-mt-16">
          <ShowcaseGallery onUsePrompt={handleUseShowcase} />
        </div>

        {/* #workflow (3D Flip Comparison Cards) */}
        <FlipMetricsSection />

        {/* #why (2x2 Bento) */}
        <WhyQuarkSection />

        {/* #use-cases (01~06) */}
        <UseCasesSection onSelectUseCase={(p, preset) => fillAndScroll(p, preset)} />

        {/* #capabilities (7 Cloud Full-Link Cards) */}
        <CapabilitiesSection />

        {/* #compare */}
        <CompareTableSection onStart={scrollToHero} />

        {/* #faq */}
        <FaqSection />

        {/* Final CTA Banner */}
        <FinalCtaBanner onStart={scrollToHero} />
      </main>

      {/* Dark Editorial Footer */}
      <DarkEditorialFooter
        skin={skin}
        onSkinChange={onSkinChange}
        onScrollTop={scrollToHero}
      />
    </div>
  );
}
