import { useCallback, useEffect, useState } from 'react';
import type {
  GeminiModelSpec,
  ImageAttachment,
  ProjectSummary,
  PublicUser,
  StylePresetId,
  StylePresetSpec,
  ThinkingLevel,
  ThinkingLevelSpec,
} from './types';
import { api, isQuotaError } from './lib/api';
import { useSkin } from './lib/theme';
import { deriveProjectName } from './lib/utils';
import { AuthModal } from './components/AuthModal';
import { BillingModal } from './components/BillingModal';
import { HomeView } from './components/HomeView';
import { ToastContainer, type ToastItem } from './components/Toast';
import { WorkspaceView, type PendingInitialPrompt } from './components/WorkspaceView';

const FALLBACK_MODELS: GeminiModelSpec[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini 4 Helium',
    description: '均衡高速（默认）',
    inputPricePer1M: 0.5,
    outputPricePer1M: 3.0,
    isDefault: true,
  },
];

const FALLBACK_THINKING_LEVELS: ThinkingLevelSpec[] = [
  { id: 'minimal', label: 'Minimal', description: '极速低成本' },
  { id: 'low', label: 'Low', description: '轻度推理' },
  { id: 'medium', label: 'Medium', description: '均衡默认' },
  { id: 'high', label: 'High', description: '深入推理' },
  { id: 'xhigh', label: 'XHigh', description: '极致深度' },
];

const FALLBACK_STYLE_PRESETS: StylePresetSpec[] = [
  { id: 'auto', label: '自动', description: '智能匹配视觉风格' },
  { id: 'luxury', label: '高定奢品', description: '黑白衬线留白、安静奢华杂志风' },
  { id: 'flagship', label: '硬件旗舰', description: '钛白光影、工业级参数叙事' },
  { id: 'ev_future', label: '智能出行', description: '暗廊流体光感、预约试驾转化' },
  { id: 'pro_cinema', label: '黑金影像', description: '曜石黑银、香槟金精密强调' },
  { id: 'clean', label: '极简清新', description: '明亮留白、现代消费品牌' },
];

function getProjectIdFromUrl(): string | null {
  const hashMatch = window.location.hash.match(/^#\/projects\/([0-9a-f-]{36})$/i);
  if (hashMatch) return hashMatch[1]!;
  const pathMatch = window.location.pathname.match(/^\/projects\/([0-9a-f-]{36})$/i);
  if (pathMatch) return pathMatch[1]!;
  return null;
}

export function App() {
  const { skin, setSkin } = useSkin();

  const [user, setUser] = useState<PublicUser | null>(null);
  const [guestFreeQuotaUsd, setGuestFreeQuotaUsd] = useState(10);
  const [registeredBonusUsd, setRegisteredBonusUsd] = useState(20);

  const [models, setModels] = useState<GeminiModelSpec[]>(FALLBACK_MODELS);
  const [thinkingLevels, setThinkingLevels] = useState<ThinkingLevelSpec[]>(FALLBACK_THINKING_LEVELS);
  const [stylePresets, setStylePresets] = useState<StylePresetSpec[]>(FALLBACK_STYLE_PRESETS);

  const [selectedModel, setSelectedModel] = useState('gemini-helium');
  const [selectedThinkingLevel, setSelectedThinkingLevel] = useState<ThinkingLevel>('medium');
  const [selectedStylePreset, setSelectedStylePreset] = useState<StylePresetId>('auto');

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(getProjectIdFromUrl);
  const [pendingInitial, setPendingInitial] = useState<PendingInitialPrompt | null>(null);

  // Modals
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    tab: 'login' | 'register';
    quotaNotice: string | null;
  }>({ open: false, tab: 'register', quotaNotice: null });
  const [billingOpen, setBillingOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const notifySuccess = useCallback((msg: string) => pushToast('success', msg), [pushToast]);
  const notifyError = useCallback((msg: string) => pushToast('error', msg), [pushToast]);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    try {
      const res = await api.listProjects();
      setProjects(res.projects);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : '加载项目列表失败');
    } finally {
      setLoadingProjects(false);
    }
  }, [notifyError]);

  // Bootstrap session + models + projects
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, modelsRes] = await Promise.all([api.getMe(), api.getModels()]);
        if (!active) return;
        setUser(meRes.user);
        setGuestFreeQuotaUsd(meRes.guestFreeQuotaUsd);
        setRegisteredBonusUsd(meRes.registeredBonusUsd);

        if (modelsRes.models?.length) {
          setModels(modelsRes.models);
          setSelectedModel(modelsRes.defaultModel || modelsRes.models[0]!.id);
        }
        if (modelsRes.thinkingLevels?.length) {
          setThinkingLevels(modelsRes.thinkingLevels);
          setSelectedThinkingLevel(modelsRes.defaultThinkingLevel || 'medium');
        }
        if (modelsRes.stylePresets?.length) {
          setStylePresets(modelsRes.stylePresets);
          setSelectedStylePreset(modelsRes.defaultStylePreset || 'auto');
        }
      } catch (err) {
        if (active) {
          notifyError(err instanceof Error ? err.message : '初始化服务连接失败');
        }
      }
      if (active) {
        await loadProjects();
      }
    })();

    return () => {
      active = false;
    };
  }, [loadProjects, notifyError]);

  // Sync browser back/forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      setActiveProjectId(getProjectIdFromUrl());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openProject = useCallback((projectId: string) => {
    window.location.hash = `/projects/${projectId}`;
    setActiveProjectId(projectId);
  }, []);

  const backHome = useCallback(() => {
    window.location.hash = '/';
    setActiveProjectId(null);
    void loadProjects();
  }, [loadProjects]);

  const handleStartProject = useCallback(
    async (prompt: string, attachments: ImageAttachment[], stylePreset: StylePresetId) => {
      try {
        const name = deriveProjectName(prompt);
        const res = await api.createProject(name, prompt.slice(0, 140));
        const created = res.project;
        setProjects((prev) => [created, ...prev]);
        setPendingInitial({
          projectId: created.id,
          prompt,
          attachments,
          stylePreset,
        });
        openProject(created.id);
      } catch (err) {
        if (isQuotaError(err)) {
          setAuthModal({ open: true, tab: 'register', quotaNotice: err.message });
        } else {
          notifyError(err instanceof Error ? err.message : '创建项目失败');
        }
      }
    },
    [openProject, notifyError]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      try {
        await api.deleteProject(projectId);
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
        notifySuccess('项目已删除');
      } catch (err) {
        notifyError(err instanceof Error ? err.message : '删除项目失败');
      }
    },
    [notifySuccess, notifyError]
  );

  const handleLogout = useCallback(async () => {
    try {
      const res = await api.logout();
      setUser(res.user);
      setActiveProjectId(null);
      window.location.hash = '/';
      await loadProjects();
      notifySuccess('已退出登录，已切换至独立访客会话');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : '退出登录失败');
    }
  }, [loadProjects, notifySuccess, notifyError]);

  const handleQuotaExceeded = useCallback((message: string) => {
    setAuthModal({
      open: true,
      tab: 'register',
      quotaNotice: message,
    });
  }, []);

  const handleUsageCharged = useCallback(
    (balanceUsd: number | undefined, costDeltaUsd: number, billingSource?: string) => {
      const round6 = (n: number) => Math.round(n * 1_000_000) / 1_000_000;
      const safeDelta = Number.isFinite(costDeltaUsd) && costDeltaUsd > 0 ? costDeltaUsd : 0;
      setUser((prev) => {
        if (!prev) return prev;
        const nextBalance =
          billingSource !== 'byok' && typeof balanceUsd === 'number'
            ? round6(balanceUsd)
            : prev.balanceUsd;
        const nextSpent = round6((prev.totalSpentUsd ?? 0) + safeDelta);
        return {
          ...prev,
          balanceUsd: nextBalance,
          totalSpentUsd: nextSpent,
        };
      });
    },
    []
  );

  return (
    <>
      {activeProjectId ? (
        <WorkspaceView
          projectId={activeProjectId}
          user={user}
          guestFreeQuotaUsd={guestFreeQuotaUsd}
          models={models}
          model={selectedModel}
          onModelChange={setSelectedModel}
          thinkingLevels={thinkingLevels}
          thinkingLevel={selectedThinkingLevel}
          onThinkingLevelChange={setSelectedThinkingLevel}
          stylePresets={stylePresets}
          stylePreset={selectedStylePreset}
          onStylePresetChange={setSelectedStylePreset}
          skin={skin}
          onSkinChange={setSkin}
          pendingInitial={pendingInitial}
          onClearPendingInitial={() => setPendingInitial(null)}
          onBackHome={backHome}
          onUsageCharged={handleUsageCharged}
          onQuotaExceeded={handleQuotaExceeded}
          onOpenAuth={(tab) => setAuthModal({ open: true, tab, quotaNotice: null })}
          onOpenBilling={() => setBillingOpen(true)}
          onLogout={() => void handleLogout()}
          onNotifySuccess={notifySuccess}
          onNotifyError={notifyError}
        />
      ) : (
        <HomeView
          user={user}
          guestFreeQuotaUsd={guestFreeQuotaUsd}
          projects={projects}
          loadingProjects={loadingProjects}
          models={models}
          model={selectedModel}
          onModelChange={setSelectedModel}
          thinkingLevels={thinkingLevels}
          thinkingLevel={selectedThinkingLevel}
          onThinkingLevelChange={setSelectedThinkingLevel}
          stylePresets={stylePresets}
          stylePreset={selectedStylePreset}
          onStylePresetChange={setSelectedStylePreset}
          skin={skin}
          onSkinChange={setSkin}
          onStartProject={handleStartProject}
          onOpenProject={openProject}
          onDeleteProject={handleDeleteProject}
          onOpenAuth={(tab) => setAuthModal({ open: true, tab, quotaNotice: null })}
          onOpenBilling={() => setBillingOpen(true)}
          onLogout={() => void handleLogout()}
          onNotifyError={notifyError}
        />
      )}

      <AuthModal
        open={authModal.open}
        initialTab={authModal.tab}
        quotaNotice={authModal.quotaNotice}
        isGuest={Boolean(user?.isGuest)}
        registeredBonusUsd={registeredBonusUsd}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false, quotaNotice: null }))}
        onAuthenticated={(nextUser, msg) => {
          setUser(nextUser);
          notifySuccess(msg);
          void loadProjects();
        }}
      />

      <BillingModal
        open={billingOpen}
        user={user}
        onClose={() => setBillingOpen(false)}
        onUserUpdated={setUser}
        onNotifySuccess={notifySuccess}
        onNotifyError={notifyError}
        onOpenRegister={() =>
          setAuthModal({ open: true, tab: 'register', quotaNotice: null })
        }
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
