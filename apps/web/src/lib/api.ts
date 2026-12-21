import type {
  AppRecord,
  AuthMeResponse,
  BillingUsageResponse,
  ChatAttachmentPayload,
  CollectionInfo,
  DomainBindResponse,
  DomainVerifyResponse,
  ModelsResponse,
  ProjectDetailResponse,
  ProjectFileItem,
  ProjectSummary,
  PublicUser,
  PublishInfoResponse,
  PublishResultResponse,
  SSEEventHandler,
  StylePresetId,
  ThinkingLevel,
  VersionSummary,
} from '../types';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function isQuotaError(err: unknown): err is ApiError {
  return (
    err instanceof ApiError &&
    (err.status === 402 || err.code === 'GUEST_QUOTA_EXCEEDED' || err.code === 'QUOTA_EXCEEDED')
  );
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : null;

  if (!res.ok) {
    const code = (data && typeof data.code === 'string' && data.code) || `HTTP_${res.status}`;
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      (res.status === 402 ? '额度已用完，请注册或配置 BYOK' : `请求失败 (${res.status})`);
    throw new ApiError(res.status, code, message);
  }

  return data as T;
}

export const api = {
  getModels: () => requestJson<ModelsResponse>('/api/models'),

  getMe: () => requestJson<AuthMeResponse>('/api/auth/me'),

  register: (email: string, password: string) =>
    requestJson<{ user: PublicUser; claimedGuestData: boolean; bonusAddedUsd: number }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    ),

  login: (email: string, password: string) =>
    requestJson<{ user: PublicUser; migratedProjects: number }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    requestJson<{ ok: boolean; user: PublicUser }>('/api/auth/logout', {
      method: 'POST',
    }),

  saveByok: (apiKey: string | null) =>
    requestJson<{ user: PublicUser }>('/api/auth/byok', {
      method: 'PUT',
      body: JSON.stringify({ apiKey }),
    }),

  getBillingUsage: () => requestJson<BillingUsageResponse>('/api/billing/usage'),

  listProjects: () => requestJson<{ projects: ProjectSummary[] }>('/api/projects'),

  createProject: (name: string, description = '') =>
    requestJson<{ project: ProjectSummary }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),

  getProject: (id: string) => requestJson<ProjectDetailResponse>(`/api/projects/${id}`),

  updateProject: (id: string, patch: { name?: string; description?: string }) =>
    requestJson<{ project: ProjectSummary }>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteProject: (id: string) =>
    requestJson<{ ok: boolean; id: string }>(`/api/projects/${id}`, {
      method: 'DELETE',
    }),

  getVersionFiles: (projectId: string, versionId: string) =>
    requestJson<{ files: ProjectFileItem[]; version?: VersionSummary }>(
      `/api/projects/${projectId}/versions/${versionId}/files`
    ),

  saveVersionFiles: (projectId: string, versionId: string, files: ProjectFileItem[]) =>
    requestJson<{
      ok: boolean;
      createdNewVersion?: boolean;
      version?: Omit<VersionSummary, 'createdAt'> & {
        createdAt?: string;
        previewUrl?: string;
      };
      error?: string;
      errors?: string[];
    }>(`/api/projects/${projectId}/versions/${versionId}/files`, {
      method: 'PUT',
      body: JSON.stringify({ files }),
    }),

  restoreVersion: (projectId: string, versionId: string) =>
    requestJson<{
      ok: boolean;
      project: { id: string; currentVersionId: string | null };
      version: VersionSummary & { previewUrl?: string };
    }>(`/api/projects/${projectId}/versions/${versionId}/restore`, {
      method: 'POST',
    }),

  getPublishInfo: (projectId: string) =>
    requestJson<PublishInfoResponse>(`/api/projects/${projectId}/publish-info`),

  publishProject: (projectId: string, opts?: { versionId?: string; slug?: string }) =>
    requestJson<PublishResultResponse>(`/api/projects/${projectId}/publish`, {
      method: 'POST',
      body: JSON.stringify({
        ...(opts?.versionId ? { versionId: opts.versionId } : {}),
        ...(opts?.slug ? { slug: opts.slug } : {}),
      }),
    }),

  unpublishProject: (projectId: string) =>
    requestJson<{ ok: boolean }>(`/api/projects/${projectId}/publish`, {
      method: 'DELETE',
    }),

  bindDomain: (projectId: string, domain: string) =>
    requestJson<DomainBindResponse>(`/api/projects/${projectId}/domain`, {
      method: 'POST',
      body: JSON.stringify({ domain }),
    }),

  verifyDomain: (projectId: string) =>
    requestJson<DomainVerifyResponse>(`/api/projects/${projectId}/domain/verify`, {
      method: 'POST',
    }),

  unbindDomain: (projectId: string) =>
    requestJson<{ ok: boolean }>(`/api/projects/${projectId}/domain`, {
      method: 'DELETE',
    }),

  getCollections: async (projectId: string): Promise<CollectionInfo[]> => {
    const res = await requestJson<{
      projectId?: string;
      collections?: Array<CollectionInfo | string>;
    }>(`/api/projects/${projectId}/collections`);
    const list = Array.isArray(res.collections) ? res.collections : [];
    return list
      .map((item) =>
        typeof item === 'string'
          ? { name: item, count: 0 }
          : {
              name: item.name ?? (item as unknown as { collection?: string }).collection ?? '',
              count: Number(item.count ?? 0),
              lastUpdatedAt: item.lastUpdatedAt,
            }
      )
      .filter((item) => Boolean(item.name));
  },

  listRecords: (projectId: string, collection: string) =>
    requestJson<{ collection: string; records: AppRecord[] }>(
      `/api/apps/${projectId}/data/${encodeURIComponent(collection)}`
    ),

  deleteRecord: (projectId: string, collection: string, recordId: string) =>
    requestJson<{ ok: boolean; id: string }>(
      `/api/apps/${projectId}/data/${encodeURIComponent(collection)}/${encodeURIComponent(recordId)}`,
      { method: 'DELETE' }
    ),
};

export interface StreamChatParams {
  projectId: string;
  prompt: string;
  model: string;
  thinkingLevel: ThinkingLevel;
  stylePreset: StylePresetId;
  attachments?: ChatAttachmentPayload[];
  runtimeError?: { message: string; source?: string; stack?: string };
  signal?: AbortSignal;
  onEvent: SSEEventHandler;
}

export async function streamChat({
  projectId,
  prompt,
  model,
  thinkingLevel,
  stylePreset,
  attachments,
  runtimeError,
  signal,
  onEvent,
}: StreamChatParams): Promise<void> {
  const res = await fetch(`/api/projects/${projectId}/chat`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      prompt,
      model,
      thinkingLevel,
      stylePreset,
      ...(attachments && attachments.length > 0
        ? {
            attachments: attachments.map((a) => ({
              mimeType: a.mimeType,
              base64: a.base64,
              ...(a.name ? { name: a.name } : {}),
            })),
          }
        : {}),
      ...(runtimeError ? { runtimeError } : {}),
    }),
    signal,
  });

  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : null;
    const code = (data && typeof data.code === 'string' && data.code) || `HTTP_${res.status}`;
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      (res.status === 402
        ? '免费体验额度已用完，注册即可保留当前项目并继续使用'
        : `请求失败 (${res.status})`);
    throw new ApiError(res.status, code, message);
  }

  if (!res.body) {
    throw new ApiError(500, 'NO_STREAM', '服务端未返回事件流');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return;
    const joined = dataLines.join('\n');
    try {
      const parsed = JSON.parse(joined) as Record<string, unknown>;
      onEvent(eventName, parsed);
    } catch {
      onEvent(eventName, { raw: joined });
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIdx = buffer.search(/\r?\n\r?\n/);
    while (sepIdx !== -1) {
      const rawBlock = buffer.slice(0, sepIdx);
      const matchLen = buffer.slice(sepIdx).startsWith('\r\n\r\n') ? 4 : 2;
      buffer = buffer.slice(sepIdx + matchLen);
      if (rawBlock.trim()) {
        dispatchBlock(rawBlock);
      }
      sepIdx = buffer.search(/\r?\n\r?\n/);
    }
  }

  if (buffer.trim()) {
    dispatchBlock(buffer);
  }
}
