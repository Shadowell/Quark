export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high' | 'xhigh';
export type StylePresetId = 'auto' | 'luxury' | 'flagship' | 'ev_future' | 'pro_cinema' | 'clean';
export type IntentRoute = 'ask' | 'patch' | 'build';
export type WorkbenchTab = 'preview' | 'code' | 'data' | 'versions' | 'more';
export type GrowthPluginId = 'analytics' | 'seo' | 'geo' | 'ads';

export interface PublicUser {
  id: string;
  email: string | null;
  isGuest: boolean;
  balanceUsd: number;
  totalSpentUsd: number;
  hasByok: boolean;
  byokMasked: string | null;
  createdAt: string;
}

export interface AuthMeResponse {
  user: PublicUser;
  guestFreeQuotaUsd: number;
  registeredBonusUsd: number;
}

export interface GeminiModelSpec {
  id: string;
  label: string;
  description: string;
  inputPricePer1M: number;
  outputPricePer1M: number;
  isDefault?: boolean;
}

export interface ThinkingLevelSpec {
  id: ThinkingLevel;
  label: string;
  description: string;
}

export interface StylePresetSpec {
  id: StylePresetId;
  label: string;
  description: string;
  promptHint?: string;
}

export interface ModelsResponse {
  provider: string;
  defaultModel: string;
  defaultThinkingLevel: ThinkingLevel;
  defaultStylePreset: StylePresetId;
  models: GeminiModelSpec[];
  thinkingLevels: ThinkingLevelSpec[];
  stylePresets: StylePresetSpec[];
}

export interface BillingPricingItem {
  id: string;
  label: string;
  inputPricePer1M: number;
  outputPricePer1M: number;
}

export interface UsageLogItem {
  id: string;
  projectId: string | null;
  agentName: string;
  model: string;
  thinkingLevel: string;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
  costUsd: number;
  billingSource: 'platform' | 'byok' | string;
  createdAt: string;
}

export interface BillingUsageResponse {
  balanceUsd: number;
  totalSpentUsd: number;
  isGuest: boolean;
  guestFreeQuotaUsd: number;
  registeredBonusUsd: number;
  billingMultiplier: number;
  hasByok: boolean;
  pricing: BillingPricingItem[];
  logs: UsageLogItem[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  currentVersionId: string | null;
  publishedSlug: string | null;
  publishedVersionId: string | null;
  publishedUrl?: string | null;
  customDomain?: string | null;
  customDomainVerified?: boolean;
  totalSpentUsd?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublishSecurityItem {
  id: string;
  label: string;
  passed: boolean;
  detail?: string;
}

export interface PublishInfoResponse {
  isPublished: boolean;
  hasUnpublishedChanges: boolean;
  slug: string | null;
  suggestedSlug: string;
  publishBaseDomain: string;
  publishedUrl: string | null;
  fallbackPath: string | null;
  customDomain: string | null;
  customDomainVerified: boolean;
  dnsTargets: {
    cname: string;
    aRecord: string;
  };
  securityCheck: {
    passed: boolean;
    items: PublishSecurityItem[];
  };
}

export interface PublishResultResponse {
  ok: boolean;
  slug: string;
  versionId: string;
  url: string;
  fallbackUrl?: string;
  path: string;
}

export interface UploadedAssetRef {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
}

export interface DomainBindResponse {
  ok?: boolean;
  domain?: string;
  customDomain?: string;
  customDomainVerified?: boolean;
  dnsTargets?: {
    cname: string;
    aRecord: string;
  };
  expected?: {
    cname: string;
    aRecord: string;
  };
  message?: string;
}

export interface DomainVerifyResponse {
  verified: boolean;
  domain: string;
  foundCnames: string[];
  foundIps: string[];
  expected: {
    cname: string;
    aRecord: string;
  };
  message: string;
}

export interface VersionSummary {
  id: string;
  versionNum: number;
  summary: string;
  buildStatus: 'building' | 'success' | 'error' | string;
  buildError: string | null;
  createdAt: string;
}

export interface ProjectFileItem {
  path: string;
  content: string;
}

export interface ImageAttachment {
  id: string;
  name: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Raw base64 WITHOUT data URL prefix */
  data: string;
  size: number;
  previewUrl: string;
}

export interface ChatAttachmentPayload {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64: string;
  name?: string;
}

export interface PlanTask {
  id?: string;
  title: string;
  status?: string;
}

export interface PlanCardData {
  summary?: string;
  tasks?: PlanTask[];
  pages?: string[];
}

export interface ArchFileItem {
  path: string;
  purpose?: string;
}

export interface ArchCardData {
  files?: ArchFileItem[];
  dataModel?: unknown;
  designTokens?: unknown;
}

export interface StepFileEntry {
  path: string;
  status: 'writing' | 'done';
  bytes?: number;
}

export interface StepUsageEntry {
  agent: string;
  model: string;
  thinkingLevel: string;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
  costUsd: number;
  durationMs?: number;
  billingSource?: string;
}

export interface StepBuildEntry {
  versionNum?: number;
  attempt: number;
  status: 'building' | 'error' | 'success';
  error?: string;
  autoFixing?: boolean;
}

export interface StepTraceData {
  routeDecision?: {
    intent: IntentRoute;
    reason?: string;
  };
  steps: Array<{
    agent: string;
    role?: string;
    step?: number;
    startedAt?: number;
    durationMs?: number;
  }>;
  planCard?: PlanCardData;
  archCard?: ArchCardData;
  files: StepFileEntry[];
  builds: StepBuildEntry[];
  usages: StepUsageEntry[];
  thoughts?: string;
  totalCostUsd?: number;
  versionId?: string;
  versionNum?: number;
  previewUrl?: string;
  suggestions?: string[];
  errorMessage?: string;
}

export interface MessageMetadata {
  intent?: IntentRoute;
  intentReason?: string;
  routeDecision?: { intent: IntentRoute; reason?: string };
  planCard?: PlanCardData;
  archCard?: ArchCardData;
  files?: Array<string | { path: string; bytes?: number }>;
  versionId?: string;
  versionNum?: number;
  previewUrl?: string;
  totalCostUsd?: number;
  suggestions?: string[];
  usages?: StepUsageEntry[];
  thoughts?: string;
  attachmentCount?: number;
  attachments?: Array<{ name?: string; mimeType: string; data?: string }>;
  uploadedAssets?: UploadedAssetRef[];
  stylePreset?: StylePresetId;
  model?: string;
  thinkingLevel?: ThinkingLevel;
  buildError?: string;
  steps?: Array<{
    agent: string;
    role?: string;
    step?: number;
    model?: string;
    thinkingLevel?: string;
    inputTokens?: number;
    outputTokens?: number;
    thoughtsTokens?: number;
    costUsd?: number;
    durationMs?: number;
    billingSource?: string;
    thoughts?: string;
  }>;
  trace?: StepTraceData;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  projectId?: string;
  role: 'user' | 'agent' | 'system' | string;
  agentName: string | null;
  content: string;
  metadata: MessageMetadata | null;
  createdAt: string;
  /** Client-only live streaming flags */
  isStreaming?: boolean;
  liveTrace?: StepTraceData;
  attachmentPreviews?: string[];
}

export interface ProjectDetailResponse {
  project: ProjectSummary;
  messages: ChatMessage[];
  versions: VersionSummary[];
}

export interface CollectionInfo {
  name: string;
  count: number;
  lastUpdatedAt?: string;
}

export interface AppRecord {
  id: string;
  projectId: string;
  collection: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface RuntimeErrorPayload {
  message: string;
  source?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
}

export type SSEEventHandler = (event: string, data: Record<string, unknown>) => void;
