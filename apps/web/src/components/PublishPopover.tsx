import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DomainVerifyResponse,
  ProjectSummary,
  PublishInfoResponse,
  VersionSummary,
} from '../types';
import { api, ApiError } from '../lib/api';
import { cn } from '../lib/utils';

const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/;
const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'app',
  'admin',
  'mail',
  'ftp',
  'cdn',
  'static',
  'preview',
  'p',
  'quark',
  'auth',
  'billing',
  'status',
]);

function validateSlugLocally(value: string): string | null {
  const s = value.trim().toLowerCase();
  if (!s) return '子域名前缀不能为空';
  if (s.length < 4 || s.length > 32) return '长度需在 4–32 个字符之间';
  if (!SLUG_REGEX.test(s)) return '仅支持小写字母、数字和短横线，且首尾为字母或数字';
  if (RESERVED_SLUGS.has(s)) return `「${s}」为系统保留前缀，请换一个`;
  return null;
}

interface PublishPopoverProps {
  open: boolean;
  projectId: string;
  project: ProjectSummary | null;
  activeVersion: VersionSummary | null;
  onClose: () => void;
  onProjectPatch: (patch: Partial<ProjectSummary>) => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
  onStatusSummaryChange?: (summary: {
    isPublished: boolean;
    hasUnpublishedChanges: boolean;
  }) => void;
  onPublishSuccess?: (payload: {
    url: string;
    fallbackPath?: string | null;
    slug: string;
    versionNum: number;
    isUpdate: boolean;
    customDomain?: string | null;
    customDomainVerified?: boolean;
  }) => void;
}

export function PublishPopover({
  open,
  projectId,
  project,
  activeVersion,
  onClose,
  onProjectPatch,
  onNotifySuccess,
  onNotifyError,
  onStatusSummaryChange,
  onPublishSuccess,
}: PublishPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  const [info, setInfo] = useState<PublishInfoResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Subdomain prefix editing
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState('');
  const [slugError, setSlugError] = useState<string | null>(null);

  // Custom domain & DNS panel
  const [showDomainPanel, setShowDomainPanel] = useState(false);
  const [domainInput, setDomainInput] = useState('');
  const [bindingDomain, setBindingDomain] = useState(false);
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [unbindingDomain, setUnbindingDomain] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<DomainVerifyResponse | null>(null);

  // Security check expansion
  const [showSecurityItems, setShowSecurityItems] = useState(false);

  // Publish / Unpublish actions
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);

  // Copy states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  };

  const fetchInfo = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getPublishInfo(projectId);
      setInfo(data);
      const nextSlug = data.slug || data.suggestedSlug || '';
      setSlugDraft(nextSlug);
      setSlugError(null);
      setDomainInput(data.customDomain || '');
      if (data.customDomain) {
        setShowDomainPanel(true);
      }
      onStatusSummaryChange?.({
        isPublished: data.isPublished,
        hasUnpublishedChanges: data.hasUnpublishedChanges,
      });
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '加载发布信息失败');
    } finally {
      setLoading(false);
    }
  }, [projectId, onNotifyError, onStatusSummaryChange]);

  useEffect(() => {
    if (open) {
      setConfirmUnpublish(false);
      setVerifyResult(null);
      setDomainError(null);
      setEditingSlug(false);
      void fetchInfo();
    }
  }, [open, fetchInfo]);

  // Close on Escape key (outside click is handled by parent wrapping button + popover)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingSlug) {
          setEditingSlug(false);
          setSlugError(null);
          setSlugDraft(info?.slug || info?.suggestedSlug || '');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, editingSlug, info, onClose]);

  if (!open) return null;

  const baseDomain = info?.publishBaseDomain || 'quark.notenap.com';
  const currentSlug = (slugDraft || info?.slug || info?.suggestedSlug || '').trim().toLowerCase();
  const displayUrl = info?.publishedUrl || (currentSlug ? `https://${currentSlug}.${baseDomain}` : '');
  const isPublished = info?.isPublished ?? Boolean(project?.publishedVersionId);
  const hasUnpublishedChanges = info?.hasUnpublishedChanges ?? false;
  const canPublish = Boolean(activeVersion && activeVersion.buildStatus === 'success');
  const dnsTargets = info?.dnsTargets || { cname: baseDomain, aRecord: '' };
  const securityCheck = info?.securityCheck;
  const boundDomain = info?.customDomain ?? project?.customDomain ?? null;
  const boundDomainVerified = info?.customDomainVerified ?? project?.customDomainVerified ?? false;

  const handleSlugChange = (next: string) => {
    const normalized = next.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setSlugDraft(normalized);
    setSlugError(validateSlugLocally(normalized));
  };

  const handlePublish = async () => {
    if (!canPublish || publishing) return;
    const validationErr = validateSlugLocally(currentSlug);
    if (validationErr) {
      setEditingSlug(true);
      setSlugError(validationErr);
      return;
    }

    setPublishing(true);
    setSlugError(null);
    try {
      const res = await api.publishProject(projectId, {
        versionId: activeVersion!.id,
        slug: currentSlug,
      });
      setEditingSlug(false);
      const wasPublished = isPublished;
      onProjectPatch({
        publishedSlug: res.slug,
        publishedVersionId: res.versionId,
        publishedUrl: res.url,
      });
      onNotifySuccess(wasPublished ? '已更新发布' : `已发布至 ${res.url}`);
      if (onPublishSuccess) {
        onPublishSuccess({
          url: res.url,
          fallbackPath: res.path || info?.fallbackPath || `/p/${res.slug}`,
          slug: res.slug,
          versionNum: activeVersion!.versionNum,
          isUpdate: wasPublished,
          customDomain: boundDomain,
          customDomainVerified: boundDomainVerified,
        });
        onClose();
      } else {
        await fetchInfo();
      }
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'SLUG_TAKEN' || err.code === 'INVALID_SLUG')) {
        setEditingSlug(true);
        setSlugError(err.message);
      } else {
        onNotifyError(err instanceof Error ? err.message : '发布失败');
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (unpublishing) return;
    setUnpublishing(true);
    try {
      await api.unpublishProject(projectId);
      setConfirmUnpublish(false);
      onProjectPatch({
        publishedVersionId: null,
        publishedUrl: null,
      });
      onNotifySuccess('已取消发布，公网链接已停止访问（子域名前缀已为你保留）');
      await fetchInfo();
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '下线失败');
    } finally {
      setUnpublishing(false);
    }
  };

  const handleBindDomain = async () => {
    const cleaned = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!cleaned || bindingDomain) return;
    setBindingDomain(true);
    setDomainError(null);
    setVerifyResult(null);
    try {
      const res = await api.bindDomain(projectId, cleaned);
      const nextDomain = res.domain || res.customDomain || cleaned;
      setDomainInput(nextDomain);
      onProjectPatch({ customDomain: nextDomain, customDomainVerified: false });
      onNotifySuccess('已绑定自定义域名，请按下方记录配置 DNS 后验证');
      await fetchInfo();
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : '绑定域名失败');
    } finally {
      setBindingDomain(false);
    }
  };

  const handleVerifyDomain = async () => {
    if (verifyingDomain) return;
    setVerifyingDomain(true);
    setDomainError(null);
    try {
      const res = await api.verifyDomain(projectId);
      setVerifyResult(res);
      if (res.verified) {
        onProjectPatch({ customDomainVerified: true });
        onNotifySuccess('DNS 验证通过，自定义域名已生效');
        await fetchInfo();
      }
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : 'DNS 验证失败');
    } finally {
      setVerifyingDomain(false);
    }
  };

  const handleUnbindDomain = async () => {
    if (unbindingDomain) return;
    setUnbindingDomain(true);
    setDomainError(null);
    setVerifyResult(null);
    try {
      await api.unbindDomain(projectId);
      setDomainInput('');
      onProjectPatch({ customDomain: null, customDomainVerified: false });
      onNotifySuccess('已解绑自定义域名');
      await fetchInfo();
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : '解绑失败');
    } finally {
      setUnbindingDomain(false);
    }
  };

  const statusMeta = !isPublished
    ? { dot: 'bg-slate-400', label: '未发布', textTone: 'text-slate-600 dark:text-slate-300' }
    : hasUnpublishedChanges
      ? {
          dot: 'bg-amber-500',
          label: '有未发布更改',
          textTone: 'text-amber-700 dark:text-amber-300',
        }
      : {
          dot: 'bg-emerald-500',
          label: '已发布',
          textTone: 'text-emerald-700 dark:text-emerald-300',
        };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="发布设置"
      className="absolute right-0 top-full mt-2 w-[368px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200/90 bg-white shadow-[0_18px_48px_rgba(15,23,42,0.14)] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-[0_18px_48px_rgba(0,0,0,0.5)] z-50 overflow-hidden"
    >
      {/* Header Status Row */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn('h-2 w-2 rounded-full shrink-0', statusMeta.dot)} />
          <span className={cn('text-xs font-semibold', statusMeta.textTone)}>
            {loading && !info ? '加载中…' : statusMeta.label}
          </span>
          {activeVersion && (
            <span className="text-[11px] text-slate-400 tabular-nums">
              v{activeVersion.versionNum}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowDomainPanel((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40 shrink-0"
        >
          {boundDomain ? (
            <>
              <span>{showDomainPanel ? '收起域名' : '设置'}</span>
              <ChevronRight
                className={cn(
                  'h-3 w-3 transition-transform',
                  showDomainPanel && 'rotate-90'
                )}
              />
            </>
          ) : (
            <>
              <Plus className="h-3 w-3" />
              <span>添加域名</span>
            </>
          )}
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
        {/* Website URL Card */}
        <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              访问地址
            </span>
            {isPublished && !editingSlug && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void copyText('url', displayUrl)}
                  title="复制 URL"
                  className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-medium text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  {copiedKey === 'url' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>复制</span>
                    </>
                  )}
                </button>
                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="新窗口打开"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {editingSlug ? (
            <div className="space-y-1.5">
              <div
                className={cn(
                  'flex items-center rounded-lg border bg-white px-2 h-8 dark:bg-slate-900',
                  slugError
                    ? 'border-red-400 focus-within:ring-2 focus-within:ring-red-500/15'
                    : 'border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/15'
                )}
              >
                <input
                  autoFocus
                  value={slugDraft}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !slugError) {
                      setEditingSlug(false);
                    }
                  }}
                  maxLength={32}
                  placeholder="my-app"
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs text-slate-900 focus:outline-none dark:text-white"
                />
                <span className="shrink-0 font-mono text-[11px] text-slate-400 select-none">
                  .{baseDomain}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                {slugError ? (
                  <p className="text-[10.5px] text-red-600 dark:text-red-400 leading-snug">
                    {slugError}
                  </p>
                ) : (
                  <p className="text-[10.5px] text-slate-400">
                    小写字母/数字/短横线，4–32 位
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!slugError) setEditingSlug(false);
                  }}
                  className="text-[10.5px] font-medium text-blue-600 hover:underline dark:text-blue-400 shrink-0"
                >
                  完成
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Globe className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                {isPublished && displayUrl ? (
                  <a
                    href={displayUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="在新窗口打开访问"
                    className="font-mono text-xs font-medium text-slate-900 hover:text-blue-600 hover:underline dark:text-slate-100 dark:hover:text-blue-400 truncate transition-colors"
                  >
                    {currentSlug}
                    <span className="text-slate-400 font-normal">.{baseDomain}</span>
                  </a>
                ) : (
                  <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {currentSlug || 'loading'}
                    <span className="text-slate-400 font-normal">.{baseDomain}</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSlugError(null);
                  setEditingSlug(true);
                }}
                title="编辑子域名前缀"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          )}

          {isPublished && info?.fallbackPath && (
            <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[10.5px] text-slate-400">
              <span>备用路径</span>
              <a
                href={info.fallbackPath}
                target="_blank"
                rel="noreferrer"
                className="font-mono hover:text-blue-600 dark:hover:text-blue-400 transition truncate"
              >
                {info.fallbackPath}
              </a>
            </div>
          )}
        </div>

        {/* Custom Domain & DNS Verification Panel */}
        {showDomainPanel && (
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                自定义域名
              </span>
              {boundDomain && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                    boundDomainVerified
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60'
                      : 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60'
                  )}
                >
                  {boundDomainVerified ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      已验证
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3" />
                      待验证 DNS
                    </>
                  )}
                </span>
              )}
            </div>

            {!boundDomain ? (
              <div className="flex items-center gap-1.5">
                <input
                  value={domainInput}
                  onChange={(e) => {
                    setDomainInput(e.target.value);
                    setDomainError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleBindDomain();
                  }}
                  placeholder="app.example.com"
                  className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleBindDomain()}
                  disabled={!domainInput.trim() || bindingDomain}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 text-[11px] font-medium text-white transition hover:bg-slate-700 disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {bindingDomain && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>绑定</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900">
                <a
                  href={`https://${boundDomain}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs font-medium text-slate-800 hover:text-blue-600 truncate dark:text-slate-200 dark:hover:text-blue-400"
                >
                  {boundDomain}
                </a>
                <button
                  type="button"
                  onClick={() => void handleUnbindDomain()}
                  disabled={unbindingDomain}
                  title="解绑域名"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  {unbindingDomain ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                </button>
              </div>
            )}

            {/* DNS Record Guide */}
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 space-y-1.5 dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                请在你的 DNS 服务商添加以下任一条记录：
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 shrink-0">
                    CNAME
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    {dnsTargets.cname}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText('cname', dnsTargets.cname)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                  title="复制 CNAME 目标"
                >
                  {copiedKey === 'cname' ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                    A
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    {dnsTargets.aRecord}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText('arecord', dnsTargets.aRecord)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                  title="复制 A 记录 IP"
                >
                  {copiedKey === 'arecord' ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {boundDomain && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleVerifyDomain()}
                  disabled={verifyingDomain}
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCw className={cn('h-3 w-3', verifyingDomain && 'animate-spin')} />
                  <span>{verifyingDomain ? '验证中…' : '验证 DNS'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDomainPanel(false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="收起域名面板"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {verifyResult && (
              <div
                className={cn(
                  'rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed',
                  verifyResult.verified
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                )}
              >
                <p className="font-medium">{verifyResult.message}</p>
                {(verifyResult.foundCnames.length > 0 || verifyResult.foundIps.length > 0) && (
                  <p className="mt-1 font-mono text-[10px] opacity-80 break-all">
                    {verifyResult.foundCnames.length > 0
                      ? `CNAME: ${verifyResult.foundCnames.join(', ')} `
                      : ''}
                    {verifyResult.foundIps.length > 0
                      ? `A: ${verifyResult.foundIps.join(', ')}`
                      : ''}
                  </p>
                )}
              </div>
            )}

            {domainError && (
              <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] text-red-600 dark:bg-red-950/40 dark:text-red-300">
                {domainError}
              </p>
            )}
          </div>
        )}

        {/* Security Check Row */}
        <div className="rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSecurityItems((v) => !v)}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900"
          >
            <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
              {securityCheck?.passed === false ? (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              )}
              <span>
                {securityCheck?.passed === false ? '安全检查存在提醒' : '安全检查已完成'}
              </span>
            </span>
            {showSecurityItems ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>

          {showSecurityItems && securityCheck?.items && securityCheck.items.length > 0 && (
            <ul className="border-t border-slate-100 px-3 py-2 space-y-1.5 dark:border-slate-800">
              {securityCheck.items.map((item) => (
                <li key={item.id} className="flex items-start gap-2 text-[11px]">
                  {item.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-700 dark:text-slate-200">{item.label}</p>
                    {item.detail && (
                      <p className="text-[10.5px] text-slate-400 mt-0.5">{item.detail}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!canPublish && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            请先构建一个成功的版本后再发布。
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
        <div>
          {isPublished &&
            (confirmUnpublish ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleUnpublish()}
                  disabled={unpublishing}
                  className="inline-flex h-7 items-center gap-1 rounded-full bg-red-600 px-3 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {unpublishing && <Loader2 className="h-3 w-3 animate-spin" />}
                  确认取消发布
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmUnpublish(false)}
                  className="inline-flex h-7 items-center rounded-full px-2.5 text-[11px] text-slate-500 hover:bg-black/5 dark:text-slate-400 dark:hover:bg-white/10"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmUnpublish(true)}
                className="inline-flex h-8 items-center rounded-full border border-red-200/90 bg-red-50/90 px-3 text-xs font-medium text-red-600 transition hover:border-red-300 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950/80"
              >
                取消发布
              </button>
            ))}
        </div>

        <button
          type="button"
          onClick={() => void handlePublish()}
          disabled={!canPublish || publishing || Boolean(slugError)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-45"
        >
          {publishing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>
            {publishing
              ? '正在发布...'
              : isPublished
                ? '更新发布'
                : '发布'}
          </span>
        </button>
      </div>
    </div>
  );
}
