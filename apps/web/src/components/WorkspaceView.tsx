import {
  ChevronLeft,
  Code2,
  Database,
  Download,
  Eye,
  History,
  LayoutGrid,
  Loader2,
  ReceiptText,
  Rocket,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import type {
  ArchCardData,
  ChatMessage,
  GeminiModelSpec,
  ImageAttachment,
  IntentRoute,
  PlanCardData,
  ProjectFileItem,
  ProjectSummary,
  PublicUser,
  RuntimeErrorPayload,
  StepTraceData,
  StylePresetId,
  StylePresetSpec,
  ThinkingLevel,
  ThinkingLevelSpec,
  VersionSummary,
  WorkbenchTab,
} from '../types';
import { api, isQuotaError, streamChat } from '../lib/api';
import type { SkinId } from '../lib/skins';
import { cn, formatUsd } from '../lib/utils';
import { AccountMenu } from './AccountMenu';
import { BalancePill } from './BalancePill';
import { ChatPane } from './ChatPane';
import { CodeEditorPane } from './CodeEditorPane';
import { DataPane } from './DataPane';
import { MorePluginsPane } from './MorePluginsPane';
import { PreviewPane } from './PreviewPane';
import { PublishPopover } from './PublishPopover';
import { PublishSuccessModal, type PublishSuccessPayload } from './PublishSuccessModal';
import { QuarkLogo } from './QuarkLogo';
import { SkinPicker } from './SkinPicker';
import { VersionsPane } from './VersionsPane';

export interface PendingInitialPrompt {
  projectId: string;
  prompt: string;
  attachments: ImageAttachment[];
  stylePreset: StylePresetId;
}

interface WorkspaceViewProps {
  projectId: string;
  user: PublicUser | null;
  guestFreeQuotaUsd: number;
  models: GeminiModelSpec[];
  model: string;
  onModelChange: (m: string) => void;
  thinkingLevels: ThinkingLevelSpec[];
  thinkingLevel: ThinkingLevel;
  onThinkingLevelChange: (lv: ThinkingLevel) => void;
  stylePresets: StylePresetSpec[];
  stylePreset: StylePresetId;
  onStylePresetChange: (preset: StylePresetId) => void;
  skin: SkinId;
  onSkinChange: (skin: SkinId) => void;
  pendingInitial: PendingInitialPrompt | null;
  onClearPendingInitial: () => void;
  onBackHome: () => void;
  onUsageCharged: (
    balanceUsd: number | undefined,
    costDeltaUsd: number,
    billingSource?: string
  ) => void;
  onQuotaExceeded: (message: string) => void;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onOpenBilling: () => void;
  onLogout: () => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

const EMPTY_TRACE = (): StepTraceData => ({
  steps: [],
  files: [],
  builds: [],
  usages: [],
  thoughts: '',
});

export function WorkspaceView({
  projectId,
  user,
  guestFreeQuotaUsd,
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
  pendingInitial,
  onClearPendingInitial,
  onBackHome,
  onUsageCharged,
  onQuotaExceeded,
  onOpenAuth,
  onOpenBilling,
  onLogout,
  onNotifySuccess,
  onNotifyError,
}: WorkspaceViewProps) {
  const [project, setProject] = useState<ProjectSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [loadingProject, setLoadingProject] = useState(true);

  const [activeTab, setActiveTab] = useState<WorkbenchTab>('preview');
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Code editor state
  const [files, setFiles] = useState<ProjectFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [savingFiles, setSavingFiles] = useState(false);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [codeBuildError, setCodeBuildError] = useState<string | null>(null);

  // Chat composer state
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const initialSentRef = useRef<string | null>(null);

  // Project inline rename
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  // Publish popover
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishSuccessData, setPublishSuccessData] = useState<PublishSuccessPayload | null>(null);
  const [publishStatus, setPublishStatus] = useState<{
    isPublished: boolean;
    hasUnpublishedChanges: boolean;
  }>({ isPublished: false, hasUnpublishedChanges: false });
  const publishWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!publishOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        publishWrapperRef.current &&
        !publishWrapperRef.current.contains(e.target as Node)
      ) {
        setPublishOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [publishOpen]);

  // Draggable split pane
  const [leftPercent, setLeftPercent] = useState(38);
  const [draggingDivider, setDraggingDivider] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeVersion = useMemo(() => {
    const targetId = selectedVersionId ?? project?.currentVersionId ?? versions[0]?.id ?? null;
    if (!targetId) return versions[0] ?? null;
    return versions.find((v) => v.id === targetId) ?? versions[0] ?? null;
  }, [selectedVersionId, project?.currentVersionId, versions]);

  const loadProject = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingProject(true);
      try {
        const res = await api.getProject(projectId);
        setProject(res.project);
        setNameDraft(res.project.name);
        setMessages(res.messages);
        setVersions(res.versions);
        setSelectedVersionId((prev) =>
          prev && res.versions.some((v) => v.id === prev)
            ? prev
            : res.project.currentVersionId ?? res.versions[0]?.id ?? null
        );
        // Extract latest suggestions from persisted messages if idle
        if (!silent) {
          const lastAgent = [...res.messages].reverse().find((m) => m.role === 'agent');
          const persistedSug = lastAgent?.metadata?.suggestions;
          if (Array.isArray(persistedSug) && persistedSug.length > 0) {
            setSuggestions(persistedSug.filter((s): s is string => typeof s === 'string'));
          }
        }
      } catch (err) {
        onNotifyError(err instanceof Error ? err.message : '加载项目失败');
      } finally {
        if (!silent) setLoadingProject(false);
      }
    },
    [projectId, onNotifyError]
  );

  useEffect(() => {
    void loadProject(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [loadProject]);

  const loadFilesForVersion = useCallback(
    async (versionId: string) => {
      setLoadingFiles(true);
      setCodeBuildError(null);
      try {
        const res = await api.getVersionFiles(projectId, versionId);
        setFiles(res.files ?? []);
        if (res.version?.buildError) {
          setCodeBuildError(res.version.buildError);
        }
        setSelectedFilePath((prev) => {
          if (prev && res.files.some((f) => f.path === prev)) return prev;
          return (
            res.files.find((f) => f.path === 'src/App.tsx')?.path ??
            res.files[0]?.path ??
            null
          );
        });
      } catch (err) {
        onNotifyError(err instanceof Error ? err.message : '加载源码文件失败');
      } finally {
        setLoadingFiles(false);
      }
    },
    [projectId, onNotifyError]
  );

  // Automatically load files when entering Code tab or switching activeVersion while on Code tab
  useEffect(() => {
    if (activeTab === 'code' && activeVersion?.id) {
      void loadFilesForVersion(activeVersion.id);
    }
  }, [activeTab, activeVersion?.id, loadFilesForVersion]);

  const handleSendChat = useCallback(
    async (
      overridePrompt?: string,
      opts?: {
        attachments?: ImageAttachment[];
        stylePreset?: StylePresetId;
        runtimeError?: RuntimeErrorPayload;
      }
    ) => {
      const text = (overridePrompt ?? prompt).trim();
      if (!text || isStreaming) return;

      const sendingAttachments = opts?.attachments ?? attachments;
      const sendingPreset = opts?.stylePreset ?? stylePreset;

      if (!overridePrompt) {
        setPrompt('');
        setAttachments([]);
      }
      setSuggestions([]);

      const userMsgId = `tmp-u-${Date.now()}`;
      const agentMsgId = `tmp-a-${Date.now() + 1}`;
      const stepStartedAt = new Map<string, number>();

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: 'user',
          agentName: null,
          content: text,
          metadata: null,
          createdAt: new Date().toISOString(),
          attachmentPreviews: sendingAttachments.map((a) => a.previewUrl),
        },
        {
          id: agentMsgId,
          role: 'agent',
          agentName: 'Quark',
          content: '',
          metadata: null,
          createdAt: new Date().toISOString(),
          isStreaming: true,
          liveTrace: EMPTY_TRACE(),
        },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const updateAgent = (updater: (msg: ChatMessage, trace: StepTraceData) => ChatMessage) => {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== agentMsgId) return m;
            const trace: StepTraceData = m.liveTrace
              ? {
                  ...m.liveTrace,
                  steps: [...m.liveTrace.steps],
                  files: [...m.liveTrace.files],
                  builds: [...m.liveTrace.builds],
                  usages: [...m.liveTrace.usages],
                }
              : EMPTY_TRACE();
            return updater(m, trace);
          })
        );
      };

      try {
        await streamChat({
          projectId,
          prompt: text,
          model,
          thinkingLevel,
          stylePreset: sendingPreset,
          attachments: sendingAttachments.map((a) => ({
            mimeType: a.mimeType,
            base64: a.data,
            name: a.name,
          })),
          runtimeError: opts?.runtimeError
            ? {
                message: opts.runtimeError.message,
                source: opts.runtimeError.source,
                stack: opts.runtimeError.stack,
              }
            : undefined,
          signal: controller.signal,
          onEvent: (event, data) => {
            switch (event) {
              case 'route_decision': {
                const intent = (data.intent as IntentRoute) || 'build';
                const reason = typeof data.reason === 'string' ? data.reason : undefined;
                updateAgent((m, trace) => {
                  trace.routeDecision = { intent, reason };
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'agent_start': {
                const agent = String(data.agent ?? 'Agent');
                const role = typeof data.role === 'string' ? data.role : undefined;
                const step = typeof data.step === 'number' ? data.step : undefined;
                stepStartedAt.set(agent, Date.now());
                updateAgent((m, trace) => {
                  trace.steps.push({ agent, role, step, startedAt: Date.now() });
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'agent_delta': {
                const chunk = typeof data.chunk === 'string' ? data.chunk : '';
                const kind = data.kind === 'thought' ? 'thought' : 'text';
                if (!chunk) break;
                updateAgent((m, trace) => {
                  if (kind === 'thought') {
                    trace.thoughts = (trace.thoughts || '') + chunk;
                    return { ...m, liveTrace: trace };
                  }
                  return {
                    ...m,
                    content: m.content + chunk,
                    liveTrace: trace,
                  };
                });
                break;
              }
              case 'plan_card': {
                const plan = data as unknown as PlanCardData;
                updateAgent((m, trace) => {
                  trace.planCard = plan;
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'arch_card': {
                const arch = data as unknown as ArchCardData;
                updateAgent((m, trace) => {
                  trace.archCard = arch;
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'file_start': {
                const path = String(data.path ?? '');
                if (!path) break;
                updateAgent((m, trace) => {
                  const idx = trace.files.findIndex((f) => f.path === path);
                  if (idx >= 0) {
                    trace.files[idx] = { ...trace.files[idx]!, status: 'writing' };
                  } else {
                    trace.files.push({ path, status: 'writing' });
                  }
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'file_done': {
                const path = String(data.path ?? '');
                const bytes = typeof data.bytes === 'number' ? data.bytes : undefined;
                if (!path) break;
                updateAgent((m, trace) => {
                  const idx = trace.files.findIndex((f) => f.path === path);
                  if (idx >= 0) {
                    trace.files[idx] = { path, status: 'done', bytes };
                  } else {
                    trace.files.push({ path, status: 'done', bytes });
                  }
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'build_start': {
                setIsBuilding(true);
                const versionNum =
                  typeof data.versionNum === 'number' ? data.versionNum : undefined;
                const attempt = typeof data.attempt === 'number' ? data.attempt : 1;
                updateAgent((m, trace) => {
                  trace.builds.push({ versionNum, attempt, status: 'building' });
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'build_error': {
                const attempt = typeof data.attempt === 'number' ? data.attempt : 1;
                const error = typeof data.error === 'string' ? data.error : '编译失败';
                const autoFixing = Boolean(data.autoFixing);
                if (!autoFixing) setIsBuilding(false);
                updateAgent((m, trace) => {
                  trace.builds.push({ attempt, status: 'error', error, autoFixing });
                  if (!autoFixing) trace.errorMessage = error;
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'build_success': {
                setIsBuilding(false);
                const versionId = String(data.versionId ?? '');
                const versionNum = typeof data.versionNum === 'number' ? data.versionNum : 1;
                const previewUrl =
                  typeof data.previewUrl === 'string' ? data.previewUrl : undefined;
                const summary = typeof data.summary === 'string' ? data.summary : '';

                updateAgent((m, trace) => {
                  trace.versionId = versionId;
                  trace.versionNum = versionNum;
                  trace.previewUrl = previewUrl;
                  trace.builds.push({ versionNum, attempt: 1, status: 'success' });
                  return {
                    ...m,
                    content: m.content || summary,
                    liveTrace: trace,
                  };
                });

                if (versionId) {
                  setSelectedVersionId(versionId);
                  setRefreshKey((k) => k + 1);
                  setVersions((prev) => {
                    const exists = prev.some((v) => v.id === versionId);
                    if (exists) {
                      return prev.map((v) =>
                        v.id === versionId
                          ? { ...v, buildStatus: 'success', buildError: null, summary: summary || v.summary }
                          : v
                      );
                    }
                    return [
                      {
                        id: versionId,
                        versionNum,
                        summary: summary || `构建版本 v${versionNum}`,
                        buildStatus: 'success',
                        buildError: null,
                        createdAt: new Date().toISOString(),
                      },
                      ...prev,
                    ];
                  });
                  setProject((prev) =>
                    prev ? { ...prev, currentVersionId: versionId } : prev
                  );
                  if (activeTab === 'code') {
                    void loadFilesForVersion(versionId);
                  }
                }
                break;
              }
              case 'suggestions': {
                const items = Array.isArray(data.items)
                  ? data.items.filter((x): x is string => typeof x === 'string')
                  : [];
                setSuggestions(items.slice(0, 3));
                break;
              }
              case 'usage_update': {
                const agent = String(data.agent ?? 'Agent');
                const costUsd = Number(data.costUsd ?? 0);
                const billingSource =
                  typeof data.billingSource === 'string' ? data.billingSource : undefined;
                const durationMs =
                  typeof data.durationMs === 'number'
                    ? data.durationMs
                    : stepStartedAt.has(agent)
                      ? Date.now() - stepStartedAt.get(agent)!
                      : undefined;
                const nextBalance =
                  typeof data.balanceUsd === 'number' ? data.balanceUsd : undefined;
                onUsageCharged(nextBalance, costUsd, billingSource);
                if (Number.isFinite(costUsd) && costUsd > 0) {
                  setProject((prev) =>
                    prev
                      ? {
                          ...prev,
                          totalSpentUsd:
                            Math.round(((prev.totalSpentUsd ?? 0) + costUsd) * 1_000_000) /
                            1_000_000,
                        }
                      : prev
                  );
                }
                updateAgent((m, trace) => {
                  trace.usages.push({
                    agent,
                    model: String(data.model ?? model),
                    thinkingLevel: String(data.thinkingLevel ?? thinkingLevel),
                    inputTokens: Number(data.inputTokens ?? 0),
                    outputTokens: Number(data.outputTokens ?? 0),
                    thoughtsTokens: Number(data.thoughtsTokens ?? 0),
                    costUsd,
                    durationMs,
                    billingSource,
                  });
                  return { ...m, liveTrace: trace };
                });
                break;
              }
              case 'done': {
                setIsBuilding(false);
                const totalCostUsd =
                  typeof data.totalCostUsd === 'number' ? data.totalCostUsd : undefined;
                const doneSummary = typeof data.summary === 'string' ? data.summary : '';
                const doneVersionId =
                  typeof data.versionId === 'string' ? data.versionId : undefined;
                updateAgent((m, trace) => {
                  if (totalCostUsd !== undefined) trace.totalCostUsd = totalCostUsd;
                  if (doneVersionId && !trace.versionId) trace.versionId = doneVersionId;
                  return {
                    ...m,
                    isStreaming: false,
                    content: m.content || doneSummary || '已完成本轮处理。',
                    liveTrace: trace,
                  };
                });
                break;
              }
              case 'error': {
                setIsBuilding(false);
                const code = String(data.code ?? 'ERROR');
                const message = String(data.message ?? '生成过程中发生错误');
                if (code === 'GUEST_QUOTA_EXCEEDED' || code === 'QUOTA_EXCEEDED') {
                  onQuotaExceeded(message);
                } else {
                  onNotifyError(message);
                }
                updateAgent((m, trace) => {
                  trace.errorMessage = message;
                  return { ...m, isStreaming: false, liveTrace: trace };
                });
                break;
              }
            }
          },
        });
      } catch (err) {
        setIsBuilding(false);
        if (err instanceof DOMException && err.name === 'AbortError') {
          updateAgent((m, trace) => ({
            ...m,
            isStreaming: false,
            content: m.content || '已停止生成。',
            liveTrace: trace,
          }));
        } else if (isQuotaError(err)) {
          // Remove empty optimistic assistant bubble and open Auth modal
          setMessages((prev) => prev.filter((m) => m.id !== agentMsgId));
          onQuotaExceeded(err.message);
        } else {
          const msg = err instanceof Error ? err.message : '请求失败，请重试';
          onNotifyError(msg);
          updateAgent((m, trace) => {
            trace.errorMessage = msg;
            return { ...m, isStreaming: false, liveTrace: trace };
          });
        }
      } finally {
        setIsStreaming(false);
        setIsBuilding(false);
        abortRef.current = null;
      }
    },
    [
      prompt,
      attachments,
      stylePreset,
      isStreaming,
      projectId,
      model,
      thinkingLevel,
      activeTab,
      loadFilesForVersion,
      onUsageCharged,
      onQuotaExceeded,
      onNotifyError,
    ]
  );

  // Trigger initial prompt automatically when coming from Home Hero Composer
  useEffect(() => {
    if (
      pendingInitial &&
      pendingInitial.projectId === projectId &&
      !loadingProject &&
      initialSentRef.current !== projectId
    ) {
      initialSentRef.current = projectId;
      const { prompt: initPrompt, attachments: initAtts, stylePreset: initPreset } = pendingInitial;
      onClearPendingInitial();
      void handleSendChat(initPrompt, { attachments: initAtts, stylePreset: initPreset });
    }
  }, [pendingInitial, projectId, loadingProject, onClearPendingInitial, handleSendChat]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRenameSubmit = async () => {
    setEditingName(false);
    const trimmed = nameDraft.trim();
    if (!trimmed || !project || trimmed === project.name) {
      setNameDraft(project?.name ?? '');
      return;
    }
    try {
      const res = await api.updateProject(projectId, { name: trimmed });
      setProject(res.project);
    } catch (err) {
      setNameDraft(project.name);
      onNotifyError(err instanceof Error ? err.message : '重命名失败');
    }
  };

  const handleSaveFiles = async (updatedFiles: ProjectFileItem[]) => {
    if (!activeVersion) return;
    setSavingFiles(true);
    setCodeBuildError(null);
    try {
      const res = await api.saveVersionFiles(projectId, activeVersion.id, updatedFiles);
      setFiles(updatedFiles);

      const savedVer = res.version;
      const forkedNewVersion = Boolean(savedVer && savedVer.id !== activeVersion.id);
      const isOk = Boolean(res.ok && savedVer?.buildStatus !== 'error');
      const errText = res.error || savedVer?.buildError || '编译失败';

      if (forkedNewVersion && savedVer) {
        const nextEntry: VersionSummary = {
          id: savedVer.id,
          versionNum: savedVer.versionNum,
          summary: savedVer.summary || `手动编辑代码（基于 v${activeVersion.versionNum}）`,
          buildStatus: isOk ? 'success' : 'error',
          buildError: isOk ? null : errText,
          createdAt: savedVer.createdAt || new Date().toISOString(),
        };

        setVersions((prev) => {
          const filtered = prev.filter((v) => v.id !== nextEntry.id);
          return [nextEntry, ...filtered].sort((a, b) => b.versionNum - a.versionNum);
        });
        setSelectedVersionId(nextEntry.id);

        if (isOk) {
          setProject((prev) =>
            prev ? { ...prev, currentVersionId: nextEntry.id } : prev
          );
          setRefreshKey((k) => k + 1);
          onNotifySuccess(
            `已保存为新版本 v${nextEntry.versionNum} 并刷新预览，点击右上角「更新」可同步到线上`
          );
        } else {
          setCodeBuildError(errText);
          onNotifyError(
            `已保存为草稿 v${nextEntry.versionNum}，但编译存在错误（线上版本未受影响）`
          );
        }
        return;
      }

      if (isOk) {
        setVersions((prev) =>
          prev.map((v) =>
            v.id === activeVersion.id ? { ...v, buildStatus: 'success', buildError: null } : v
          )
        );
        const syncedId = savedVer?.id ?? activeVersion.id;
        setProject((prev) =>
          prev && prev.currentVersionId !== syncedId
            ? { ...prev, currentVersionId: syncedId }
            : prev
        );
        setRefreshKey((k) => k + 1);
        onNotifySuccess('已保存并完成重编译，预览已刷新');
      } else {
        setCodeBuildError(errText);
        setVersions((prev) =>
          prev.map((v) =>
            v.id === activeVersion.id ? { ...v, buildStatus: 'error', buildError: errText } : v
          )
        );
        onNotifyError('保存成功，但编译存在错误');
      }
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '保存文件失败');
    } finally {
      setSavingFiles(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    try {
      const res = await api.restoreVersion(projectId, versionId);
      setSelectedVersionId(versionId);
      setProject((prev) =>
        prev ? { ...prev, currentVersionId: res.project?.currentVersionId ?? versionId } : prev
      );
      setRefreshKey((k) => k + 1);
      setActiveTab('preview');
      onNotifySuccess(`已回滚至版本 v${res.version?.versionNum ?? ''}`);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '回滚失败');
    }
  };

  // Keep publish status dot synced with loaded project metadata
  useEffect(() => {
    if (!project) return;
    const isPub = Boolean(project.publishedVersionId && project.publishedSlug);
    const hasChanges = Boolean(
      isPub && project.currentVersionId && project.currentVersionId !== project.publishedVersionId
    );
    setPublishStatus({ isPublished: isPub, hasUnpublishedChanges: hasChanges });
  }, [project]);

  const handleDownloadZip = () => {
    if (!activeVersion) return;
    const url = `/api/projects/${projectId}/export?versionId=${encodeURIComponent(activeVersion.id)}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project?.name || 'quark-app'}.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDividerMouseDown = (e: ReactMouseEvent) => {
    e.preventDefault();
    setDraggingDivider(true);
  };

  useEffect(() => {
    if (!draggingDivider) return;
    const onMove = (e: MouseEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPercent(Math.min(58, Math.max(28, pct)));
    };
    const onUp = () => setDraggingDivider(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingDivider]);

  const TABS: Array<{ id: WorkbenchTab; label: string; icon: typeof Eye }> = [
    { id: 'preview', label: 'Preview', icon: Eye },
    { id: 'code', label: 'Code', icon: Code2 },
    { id: 'data', label: 'Data', icon: Database },
    { id: 'versions', label: 'Versions', icon: History },
    { id: 'more', label: '更多', icon: LayoutGrid },
  ];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F8FA] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* 48px Top Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200/90 bg-white px-2.5 sm:px-3 dark:border-slate-800 dark:bg-[#0F141D] z-20">
        {/* Left: back home + inline editable project name */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-[34%]">
          <button
            type="button"
            onClick={onBackHome}
            title="返回首页"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg pl-1 pr-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            <QuarkLogo size={20} />
          </button>

          {editingName ? (
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => void handleRenameSubmit()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleRenameSubmit();
                if (e.key === 'Escape') {
                  setNameDraft(project?.name ?? '');
                  setEditingName(false);
                }
              }}
              className="h-7 min-w-0 flex-1 rounded-md border border-blue-400 bg-white px-2 text-xs font-semibold text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              title="点击重命名项目"
              className="min-w-0 truncate rounded-md px-1.5 py-1 text-xs font-semibold text-slate-900 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {project?.name || '加载中…'}
            </button>
          )}

          {project && (
            <button
              type="button"
              onClick={onOpenBilling}
              title="查看当前项目与账户的逐节点 Token / 费用流水"
              className="hidden sm:inline-flex h-6 shrink-0 items-center gap-1 rounded-full border skin-border skin-muted px-2 text-[10.5px] font-medium text-slate-600 transition hover:opacity-85 tabular-nums whitespace-nowrap dark:text-slate-300"
            >
              <ReceiptText className="h-3 w-3 opacity-70" />
              <span>已耗 {formatUsd(project.totalSpentUsd ?? 0)}</span>
            </button>
          )}
        </div>

        {/* Center: View Tabs */}
        <nav className="flex items-center rounded-lg border border-slate-200/90 bg-slate-50 p-0.5 dark:border-slate-700/80 dark:bg-slate-900 shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-md px-2 sm:px-2.5 text-xs font-medium transition',
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: theme toggle, balance pill, zip, publish, account */}
        <div className="flex items-center justify-end gap-1.5 shrink-0 flex-1 max-w-[38%]">
          <SkinPicker skin={skin} onChange={onSkinChange} compact />

          <div className="hidden xl:block">
            <BalancePill
              user={user}
              guestFreeQuotaUsd={guestFreeQuotaUsd}
              onClick={onOpenBilling}
              compact
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={!activeVersion}
            title="导出源码 ZIP 归档"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-35 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <div ref={publishWrapperRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setPublishOpen((v) => !v)}
              aria-expanded={publishOpen}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white transition hover:bg-blue-700"
            >
              {publishStatus.isPublished ? (
                <span
                  className={cn(
                    'h-2 w-2 rounded-full ring-2 ring-white/40',
                    publishStatus.hasUnpublishedChanges ? 'bg-amber-300' : 'bg-emerald-300'
                  )}
                />
              ) : (
                <Rocket className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {publishStatus.isPublished
                  ? publishStatus.hasUnpublishedChanges
                    ? '更新'
                    : '已发布'
                  : '发布'}
              </span>
            </button>

            <PublishPopover
              open={publishOpen}
              projectId={projectId}
              project={project}
              activeVersion={activeVersion}
              onClose={() => setPublishOpen(false)}
              onProjectPatch={(patch) =>
                setProject((prev) => (prev ? { ...prev, ...patch } : prev))
              }
              onNotifySuccess={onNotifySuccess}
              onNotifyError={onNotifyError}
              onStatusSummaryChange={setPublishStatus}
              onPublishSuccess={(payload) => {
                setPublishStatus({ isPublished: true, hasUnpublishedChanges: false });
                setPublishSuccessData(payload);
              }}
            />
          </div>

          <AccountMenu
            user={user}
            onOpenAuth={onOpenAuth}
            onOpenBilling={onOpenBilling}
            onLogout={onLogout}
          />
        </div>
      </header>

      {/* Main Split-Pane Workspace */}
      {loadingProject ? (
        <div className="flex flex-1 items-center justify-center text-slate-400 gap-2 text-xs">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>加载工作台…</span>
        </div>
      ) : (
        <div ref={containerRef} className="relative flex flex-1 overflow-hidden">
          {/* Overlay to prevent iframe swallowing pointer events while dragging divider */}
          {draggingDivider && <div className="absolute inset-0 z-30 cursor-col-resize" />}

          {/* Left Chat Pane (~38%) */}
          <div
            style={{ width: `${leftPercent}%` }}
            className="h-full shrink-0 overflow-hidden border-r border-slate-200/80 dark:border-slate-800"
          >
            <ChatPane
              messages={messages}
              suggestions={suggestions}
              currentVersionId={activeVersion?.id ?? null}
              prompt={prompt}
              onPromptChange={setPrompt}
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
              isStreaming={isStreaming}
              onSend={(override) => void handleSendChat(override)}
              onStop={handleStop}
              onPreviewVersion={(verId) => {
                setSelectedVersionId(verId);
                setRefreshKey((k) => k + 1);
                setActiveTab('preview');
              }}
              onSelectFile={(path, verId) => {
                if (verId && verId !== activeVersion?.id) {
                  setSelectedVersionId(verId);
                }
                setSelectedFilePath(path);
                setActiveTab('code');
              }}
              onFixBuildError={(error) => {
                void handleSendChat(`请修复以下编译错误：\n${error.slice(0, 800)}`, {
                  runtimeError: { message: error },
                });
              }}
              onNotifyError={onNotifyError}
            />
          </div>

          {/* Draggable Divider */}
          <div
            role="separator"
            aria-orientation="vertical"
            onMouseDown={handleDividerMouseDown}
            className={cn(
              'relative -ml-0.5 w-1 shrink-0 cursor-col-resize transition-colors z-10',
              draggingDivider
                ? 'bg-blue-500'
                : 'bg-transparent hover:bg-blue-400/70'
            )}
          />

          {/* Right Workbench Pane (~62%) */}
          <div className="min-w-0 flex-1 h-full overflow-hidden">
            {activeTab === 'preview' && (
              <PreviewPane
                projectId={projectId}
                version={activeVersion}
                refreshKey={refreshKey}
                isBuilding={isBuilding}
                onRefresh={() => setRefreshKey((k) => k + 1)}
                onFixRuntimeError={(err) => {
                  const detail = [
                    err.message,
                    err.source ? `at ${err.source}:${err.lineno ?? ''}:${err.colno ?? ''}` : '',
                    err.stack ? `\n${err.stack.slice(0, 600)}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  void handleSendChat(`请修复运行期报错：${err.message}`, {
                    runtimeError: {
                      message: detail,
                      source: err.source,
                      stack: err.stack,
                    },
                  });
                }}
              />
            )}

            {activeTab === 'code' && (
              <CodeEditorPane
                files={files}
                loading={loadingFiles}
                saving={savingFiles}
                selectedPath={selectedFilePath}
                onSelectPath={setSelectedFilePath}
                onSaveFiles={handleSaveFiles}
                buildError={codeBuildError}
                hasVersion={Boolean(activeVersion)}
              />
            )}

            {activeTab === 'data' && (
              <DataPane
                projectId={projectId}
                onNotifyError={onNotifyError}
                onNotifySuccess={onNotifySuccess}
              />
            )}

            {activeTab === 'versions' && (
              <VersionsPane
                versions={versions}
                currentVersionId={project?.currentVersionId ?? activeVersion?.id ?? null}
                publishedVersionId={project?.publishedVersionId ?? null}
                onPreview={(verId) => {
                  setSelectedVersionId(verId);
                  setRefreshKey((k) => k + 1);
                  setActiveTab('preview');
                }}
                onViewCode={(verId) => {
                  setSelectedVersionId(verId);
                  setActiveTab('code');
                }}
                onRestore={handleRestoreVersion}
              />
            )}

            {activeTab === 'more' && <MorePluginsPane />}
          </div>
        </div>
      )}

      <PublishSuccessModal
        data={publishSuccessData}
        onClose={() => setPublishSuccessData(null)}
      />
    </div>
  );
}
