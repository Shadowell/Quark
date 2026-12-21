import type { StylePresetId, ThinkingLevel } from '../config/models.js';
import { getStylePreset } from '../config/models.js';
import type { ProjectRow, UserRow } from '../db/schema.js';
import { QuotaError } from './billing.js';
import { bundleApp, SUPPORTED_PACKAGES, type BundleErrorDetail, type VirtualFile } from './bundler.js';
import {
  generateGeminiStream,
  generateGeminiText,
  type ImageAttachment,
} from './gemini.js';
import { mergeProjectFiles, parseSuggestionsText, StreamingQuarkParser } from './parser.js';
import { formatProjectAssetsForPrompt, type ProjectAssetInfo } from '../routes/assets.js';

export type IntentType = 'ask' | 'patch' | 'build';

export interface RouteDecisionPayload {
  intent: IntentType;
  reason: string;
}

export interface PlanCardPayload {
  summary: string;
  tasks: Array<{ id: string; title: string; status: 'pending' | 'in_progress' | 'done' }>;
  pages: string[];
}

export interface ArchCardPayload {
  files: Array<{ path: string; purpose: string }>;
  dataModel: Array<{ collection: string; fields: string[]; description?: string }>;
  designTokens: Record<string, string>;
}

export interface UsageUpdatePayload {
  agent: string;
  model: string;
  thinkingLevel: ThinkingLevel;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
  costUsd: number;
  balanceUsd: number;
  durationMs: number;
  billingSource: 'platform' | 'byok';
}

export interface StepRecord {
  agent: string;
  role: string;
  step: number;
  status: 'done' | 'error';
  summary: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
  costUsd: number;
  thoughts?: string;
}

export interface RuntimeErrorInput {
  message: string;
  source?: string;
  stack?: string;
}

export type SseEvent =
  | { event: 'route_decision'; data: RouteDecisionPayload }
  | {
      event: 'agent_start';
      data: { agent: 'Maya' | 'Leo' | 'Alex' | 'Sam'; role: 'PM' | 'Architect' | 'Engineer' | 'QA'; step: number };
    }
  | { event: 'agent_delta'; data: { agent: string; kind?: 'text' | 'thought'; chunk: string } }
  | { event: 'plan_card'; data: PlanCardPayload }
  | { event: 'arch_card'; data: ArchCardPayload }
  | { event: 'file_start'; data: { path: string } }
  | { event: 'file_done'; data: { path: string; bytes: number } }
  | { event: 'build_start'; data: { versionNum: number; attempt: number } }
  | { event: 'build_error'; data: { attempt: number; error: string; autoFixing: boolean } }
  | {
      event: 'build_success';
      data: { versionId: string; versionNum: number; previewUrl: string; summary: string; files: string[] };
    }
  | { event: 'suggestions'; data: { items: string[] } }
  | { event: 'usage_update'; data: UsageUpdatePayload }
  | {
      event: 'done';
      data: { projectId: string; versionId: string | null; totalCostUsd: number; intent: IntentType; summary: string };
    }
  | { event: 'error'; data: { code: string; message: string } };

export interface PersistVersionInput {
  versionNum: number;
  summary: string;
  files: VirtualFile[];
  bundleHtml: string | null;
  buildStatus: 'success' | 'error';
  buildError: string | null;
}

export interface PersistVersionResult {
  versionId: string;
  versionNum: number;
  previewUrl: string;
}

export interface RunMultiAgentParams {
  user: UserRow;
  project: ProjectRow;
  prompt: string;
  model: string;
  thinkingLevel: ThinkingLevel;
  stylePreset: StylePresetId;
  attachments?: ImageAttachment[];
  projectAssets?: ProjectAssetInfo[];
  runtimeError?: RuntimeErrorInput;
  existingFiles: VirtualFile[];
  recentMessages: Array<{ role: string; agentName: string | null; content: string }>;
  nextVersionNum: number;
  apiBase: string;
  emit: (event: SseEvent) => Promise<void>;
  persistVersion: (input: PersistVersionInput) => Promise<PersistVersionResult>;
  isAborted?: () => boolean;
}

export interface RunMultiAgentResult {
  intent: IntentType;
  reason: string;
  summary: string;
  totalCostUsd: number;
  steps: StepRecord[];
  planCard: PlanCardPayload | null;
  archCard: ArchCardPayload | null;
  changedFiles: string[];
  versionId: string | null;
  versionNum: number | null;
  previewUrl: string | null;
  buildStatus: 'success' | 'error' | null;
  buildError: string | null;
  suggestions: string[];
}

const MAX_AUTO_FIX_ROUNDS = 2;
const MAX_SNAPSHOT_CHARS = 90_000;

function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const candidates: string[] = [trimmed];

  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenceMatch?.[1]) {
    candidates.unshift(fenceMatch[1].trim());
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) {
    candidates.push(trimmed.slice(start, end + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as T;
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // try next candidate
    }
  }
  return null;
}

function formatConversationContext(
  recentMessages: Array<{ role: string; agentName: string | null; content: string }>
): string {
  if (recentMessages.length === 0) return '（无历史对话）';
  return recentMessages
    .slice(-8)
    .map((m) => {
      const label = m.role === 'user' ? 'User' : m.agentName || m.role;
      const text = m.content.length > 600 ? `${m.content.slice(0, 600)}...` : m.content;
      return `[${label}]: ${text}`;
    })
    .join('\n');
}

function formatFilesSnapshot(files: VirtualFile[], maxTotalChars = MAX_SNAPSHOT_CHARS): string {
  if (files.length === 0) return '（当前项目暂无文件）';
  let used = 0;
  const parts: string[] = [];
  for (const file of files) {
    const header = `--- FILE: ${file.path} ---\n`;
    const room = maxTotalChars - used - header.length;
    if (room <= 200) {
      parts.push(`--- FILE: ${file.path} (omitted due to context budget) ---`);
      continue;
    }
    const content =
      file.content.length > room
        ? `${file.content.slice(0, room)}\n/* ... truncated ... */`
        : file.content;
    const block = `${header}${content}\n`;
    parts.push(block);
    used += block.length;
  }
  return parts.join('\n');
}

function roundUsd(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function buildAlexSystemPrompt(stylePreset: StylePresetId, mode: 'build' | 'patch' | 'fix'): string {
  const style = getStylePreset(stylePreset);
  const modeGuidance =
    mode === 'build'
      ? 'Output ALL files required for a complete, polished, working multi-file React 19 application.'
      : mode === 'patch'
        ? 'Output ONLY the 1–3 files that need to change to fulfill the user request. Untouched files are automatically inherited from the previous version snapshot.'
        : 'Fix the exact compile/runtime errors described below. Output ONLY the affected file(s) with complete corrected contents.';

  return `You are Alex, a principal React 19 + TypeScript + Tailwind CSS engineer inside Quark (a multi-agent web app builder).
${modeGuidance}

## Strict Technical Rules
1. Entry point: \`src/App.tsx\` MUST export a default React component (\`export default function App() { ... }\`).
2. Styling: Use Tailwind CSS utility classes directly in JSX. Optional custom CSS can go in \`src/index.css\`. Style direction: **${style.label}** — ${style.promptHint}
3. Allowed file paths ONLY: \`index.html\` or files under \`src/\` with extensions \`.ts\`, \`.tsx\`, \`.js\`, \`.jsx\`, \`.css\`, \`.json\`, \`.svg\`.
4. Allowed external npm imports ONLY: ${SUPPORTED_PACKAGES.join(', ')}. Do NOT import any other third-party package! Local imports may use relative paths (\`./...\`) or \`@/\` (mapped to \`src/\`).
5. **Cloud PostgreSQL Persistence (CRITICAL)**:
   - NEVER use \`window.quarkDB\` (it does not exist).
   - When the app needs persistent user data (todos, transactions, notes, bookings, inventory, scores, etc.), read the read-only runtime config injected into \`window\`:
     \`\`\`ts
     interface QuarkAppConfig { projectId: string; appToken: string; apiBase: string }
     const getAppConfig = (): QuarkAppConfig | null => (window as any).__QUARK_APP__ ?? null;
     \`\`\`
   - Call standard \`fetch\` against \`\${cfg.apiBase}/api/apps/\${cfg.projectId}/data/<collection>\` with headers \`{ 'Content-Type': 'application/json', 'X-App-Token': cfg.appToken }\`:
     - \`GET\` returns \`{ collection, records: Array<{ id: string; data: Record<string, any>; createdAt: string; updatedAt: string }> }\`
     - \`POST\` body is a plain JSON object (e.g. \`{ title, amount, category }\`), returns \`{ record: { id, data, createdAt, updatedAt } }\`
     - \`PUT /:recordId\` body is the updated plain JSON object, returns \`{ record }\`
     - \`DELETE /:recordId\` returns \`{ ok: true, id }\`
   - Always handle loading, empty, and error states gracefully with realistic Chinese UI copy.
   - If \`window.__QUARK_APP__\` is missing (unlikely), fall back gracefully to in-memory state without crashing.
6. Write clean, strict TypeScript with proper props/types, responsive layout (desktop/tablet/mobile), accessible contrast, and real interactive behavior (no dead placeholder buttons).
7. Avoid wrapping file contents in markdown code fences (\`\`\`) inside \`<quark_file>\`. Always close every tag completely.
8. User-facing copy inside the generated app, \`<quark_summary>\`, and \`<quark_suggestions>\` should be in **Simplified Chinese** (unless the user explicitly wrote in English).
9. **Uploaded User Image Assets (CRITICAL)**:
   - When the user uploads a QR code, mini-program code, Logo, product photo, cover image, or avatar and asks to place/replace/use it on the page, you **MUST** directly render \`<img src="<EXACT_URL>" alt="..." />\` using the EXACT URL provided under \`Project Uploaded Image Assets\`.
   - **NEVER** claim that a text-based code environment cannot read image bytes/pixel matrices.
   - **NEVER** redraw a QR code using fake SVG squares/rectangles.
   - **NEVER** overlay badges, corner tags, pills, or text on top of a QR code scanning area.
   - For QR codes and Logos, use \`object-contain\` inside a clean white quiet-zone container so phones can reliably scan them.
   - Only when the user provides a full-page screenshot or wireframe solely as layout inspiration should you treat it as visual reference instead of embedding the raw image.

## Flagship Editorial Landing Page Design Spec
When building a **brand website, product launch, luxury house, hardware flagship, EV, drone, camera, or consumer landing page**, elevate the design to magazine / keynote quality instead of a SaaS dashboard:
- **Full-Bleed Hero (\`min-h-[85vh]\`)**: Restrained translucent sticky top navbar (blur + hairline border, 3–5 concise links + 1 primary CTA). Dramatic headline scale contrast (\`text-5xl\`–\`text-7xl\`), crisp subline, vast breathing whitespace.
- **Typography Pairing**: For luxury/fashion/editorial moods use \`font-serif\` (\`"Playfair Display", "Noto Serif SC", Georgia, serif\`) with wide uppercase tracking for English labels; for hardware/EV/cinema use ultra-clean sans (\`"Inter", "Noto Sans SC", system-ui, sans-serif\`) with \`tracking-tight\` display headlines and \`tabular-nums\` specs.
- **Oversized Spec / Narrative Bands**: Present key metrics/craftsmanship as dramatic oversized typography strips separated by hairline dividers — NEVER cluttered dashboard charts or dense 4-up KPI card grids.
- **Atmospheric Visual Art Direction**: Craft rich, cohesive multi-layered CSS radial/linear studio lighting, subtle grain/grid geometry, and refined abstract/product-silhouette SVG compositions matching the selected style mood (NOT bare Lucide icons sitting inside flat gray boxes).
- **Interactive Finish / Color / Edition Switcher**: Provide a real clickable switcher (e.g. titanium finishes, couture editions, EV exterior paints, lens kits) that smoothly swaps visual mood, gradient lighting, specs, price, and copy.
- **Real Cloud-Backed Reservation / Test-Drive / RSVP Form**: Include a polished interactive reservation/booking/newsletter form that persists submissions via standard \`fetch\` to \`/api/apps/:projectId/data/<collection>\` (with confirmation state and optional ability to inspect submitted bookings count or recent confirmation code).

## Output Protocol (STRICT)
Respond using ONLY these XML-style tags:
<quark_summary>1-2 concise sentences summarizing what was built or updated.</quark_summary>
<quark_file path="src/App.tsx">
// complete file content here
</quark_file>
<quark_file path="src/components/Example.tsx">
// complete file content here
</quark_file>
<quark_suggestions>["简短下一步建议1", "简短下一步建议2", "简短下一步建议3"]</quark_suggestions>`;
}

/**
 * 轻量智能意图路由（ask / patch / build），避免用户手动切换模式开关。
 */
export async function classifyIntent(params: {
  user: UserRow;
  projectId: string;
  model: string;
  prompt: string;
  existingFileCount: number;
  hasAttachments: boolean;
  hasRuntimeError: boolean;
}): Promise<{ decision: RouteDecisionPayload; usage: UsageUpdatePayload | null; durationMs: number }> {
  if (params.hasRuntimeError) {
    return {
      decision: {
        intent: 'patch',
        reason: '检测到应用运行期错误，直接交由 Sam 诊断并由 Alex 修复',
      },
      usage: null,
      durationMs: 0,
    };
  }

  const startedAt = Date.now();
  try {
    const result = await generateGeminiText({
      user: params.user,
      projectId: params.projectId,
      agentName: 'Router',
      model: params.model,
      thinkingLevel: 'minimal',
      responseMimeType: 'application/json',
      systemInstruction: `Classify the user's message for Quark (AI React app builder) into exactly one intent:
- "ask": Pure question, explanation, architecture advice, or code review without asking to create/edit the app.
- "patch": Small targeted change (text/color/layout tweak, bug fix, add a single button/filter/modal, OR replacing/inserting an uploaded QR code, mini-program code, Logo, or image asset) on an EXISTING app (existingFileCount > 0).
- "build": Creating a new app from scratch, or major multi-page/data-model refactor.

Return STRICT JSON only: {"intent":"ask"|"patch"|"build","reason":"brief Chinese reason (<=30 chars)"}`,
      prompt: `Existing file count: ${params.existingFileCount}
Has reference image attachments: ${params.hasAttachments}
User message: ${params.prompt}`,
    });

    const durationMs = Date.now() - startedAt;
    if (result.billingSource === 'platform') {
      params.user.balanceUsd = String(result.billing.balanceUsd);
    }

    const parsed = extractJsonObject<{ intent?: string; reason?: string }>(result.text);
    let intent: IntentType =
      parsed?.intent === 'ask' || parsed?.intent === 'patch' || parsed?.intent === 'build'
        ? parsed.intent
        : params.existingFileCount === 0
          ? 'build'
          : 'patch';

    if (params.existingFileCount === 0 && intent === 'patch') {
      intent = 'build';
    }

    const defaultReason =
      intent === 'ask'
        ? '识别为咨询问答，直接回复不改动代码'
        : intent === 'build'
          ? '识别为新建/大型重构，启动多角色完整构建'
          : '识别为局部微调，直接增量更新受影响文件';

    const usage: UsageUpdatePayload = {
      agent: 'Router',
      model: params.model,
      thinkingLevel: 'minimal',
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      thoughtsTokens: result.usage.thoughtsTokens,
      costUsd: result.billing.costUsd,
      balanceUsd: result.billing.balanceUsd,
      durationMs,
      billingSource: result.billingSource,
    };

    return {
      decision: {
        intent,
        reason: parsed?.reason?.trim() || defaultReason,
      },
      usage,
      durationMs,
    };
  } catch (err) {
    if (err instanceof QuotaError) throw err;
    const fallbackIntent: IntentType = params.existingFileCount === 0 ? 'build' : 'patch';
    return {
      decision: {
        intent: fallbackIntent,
        reason: fallbackIntent === 'build' ? '默认启动完整构建流程' : '默认执行增量修改流程',
      },
      usage: null,
      durationMs: Date.now() - startedAt,
    };
  }
}

export async function runMultiAgentTurn(params: RunMultiAgentParams): Promise<RunMultiAgentResult> {
  const steps: StepRecord[] = [];
  let totalCostUsd = 0;
  let planCard: PlanCardPayload | null = null;
  let archCard: ArchCardPayload | null = null;
  let changedFilesSet = new Set<string>();
  let suggestions: string[] = [];
  let stepCounter = 0;

  const trackUsage = async (
    agent: string,
    role: string,
    stepNum: number,
    summary: string,
    durationMs: number,
    thinkingLevel: ThinkingLevel,
    result: {
      usage: { inputTokens: number; outputTokens: number; thoughtsTokens: number };
      billing: { costUsd: number; balanceUsd: number };
      billingSource: 'platform' | 'byok';
      thoughts?: string;
    },
    status: 'done' | 'error' = 'done'
  ) => {
    if (result.billingSource === 'platform') {
      params.user.balanceUsd = String(result.billing.balanceUsd);
    }
    totalCostUsd = roundUsd(totalCostUsd + result.billing.costUsd);

    await params.emit({
      event: 'usage_update',
      data: {
        agent,
        model: params.model,
        thinkingLevel,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        thoughtsTokens: result.usage.thoughtsTokens,
        costUsd: result.billing.costUsd,
        balanceUsd: result.billing.balanceUsd,
        durationMs,
        billingSource: result.billingSource,
      },
    });

    steps.push({
      agent,
      role,
      step: stepNum,
      status,
      summary,
      durationMs,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      thoughtsTokens: result.usage.thoughtsTokens,
      costUsd: result.billing.costUsd,
      thoughts: result.thoughts ? result.thoughts.slice(0, 2000) : undefined,
    });
  };

  const checkAborted = () => {
    if (params.isAborted?.()) {
      throw new Error('CLIENT_ABORTED');
    }
  };

  // 1. Smart Intent Router
  const routeResult = await classifyIntent({
    user: params.user,
    projectId: params.project.id,
    model: params.model,
    prompt: params.prompt,
    existingFileCount: params.existingFiles.length,
    hasAttachments: Boolean(params.attachments && params.attachments.length > 0),
    hasRuntimeError: Boolean(params.runtimeError),
  });

  if (routeResult.usage) {
    totalCostUsd = roundUsd(totalCostUsd + routeResult.usage.costUsd);
    await params.emit({ event: 'usage_update', data: routeResult.usage });
    steps.push({
      agent: 'Router',
      role: 'Router',
      step: 0,
      status: 'done',
      summary: `${routeResult.decision.intent}: ${routeResult.decision.reason}`,
      durationMs: routeResult.durationMs,
      inputTokens: routeResult.usage.inputTokens,
      outputTokens: routeResult.usage.outputTokens,
      thoughtsTokens: routeResult.usage.thoughtsTokens,
      costUsd: routeResult.usage.costUsd,
    });
  }

  await params.emit({ event: 'route_decision', data: routeResult.decision });
  const { intent, reason } = routeResult.decision;

  // 2. ASK path — answer directly without editing files or compiling
  if (intent === 'ask') {
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Alex', role: 'Engineer', step: stepCounter },
    });

    const startedAt = Date.now();
    let askPending = '';
    let askSuppressingSuggestions = false;
    const askResult = await generateGeminiStream(
      {
        user: params.user,
        projectId: params.project.id,
        agentName: 'Alex',
        model: params.model,
        thinkingLevel: params.thinkingLevel,
        attachments: params.attachments,
        systemInstruction: `You are Alex, a senior full-stack React & TypeScript engineer inside Quark.
Answer the user's question clearly and concisely in Simplified Chinese using clean Markdown.
Do NOT output <quark_file> tags since this is a consultation/Q&A turn.
At the very end, optionally include a single line:
<quark_suggestions>["可执行的下一步建议1", "可执行的下一步建议2"]</quark_suggestions>`,
        prompt: `Project: ${params.project.name}
Recent conversation:
${formatConversationContext(params.recentMessages)}

Current project files snapshot:
${formatFilesSnapshot(params.existingFiles, 30_000)}

User question:
${params.prompt}`,
      },
      async (evt) => {
        checkAborted();
        if (evt.type === 'thought') {
          await params.emit({
            event: 'agent_delta',
            data: { agent: 'Alex', kind: 'thought', chunk: evt.chunk },
          });
          return;
        }
        if (askSuppressingSuggestions) return;
        askPending += evt.chunk;
        const marker = '<quark_suggestions';
        const markerIdx = askPending.toLowerCase().indexOf(marker);
        if (markerIdx !== -1) {
          const safeText = askPending.slice(0, markerIdx);
          if (safeText) {
            await params.emit({
              event: 'agent_delta',
              data: { agent: 'Alex', kind: 'text', chunk: safeText },
            });
          }
          askPending = '';
          askSuppressingSuggestions = true;
          return;
        }
        // Hold back trailing prefix of "<quark_suggestions" if split across chunks
        const lowerPending = askPending.toLowerCase();
        let holdLen = 0;
        const maxHold = Math.min(lowerPending.length, marker.length - 1);
        for (let len = maxHold; len >= 1; len--) {
          if (lowerPending.endsWith(marker.slice(0, len))) {
            holdLen = len;
            break;
          }
        }
        const safeLen = askPending.length - holdLen;
        if (safeLen > 0) {
          const safeChunk = askPending.slice(0, safeLen);
          askPending = askPending.slice(safeLen);
          await params.emit({
            event: 'agent_delta',
            data: { agent: 'Alex', kind: 'text', chunk: safeChunk },
          });
        }
      }
    );

    if (askPending && !askSuppressingSuggestions) {
      await params.emit({
        event: 'agent_delta',
        data: { agent: 'Alex', kind: 'text', chunk: askPending },
      });
    }

    const suggMatch = /<quark_suggestions>([\s\S]*?)<\/quark_suggestions>/i.exec(askResult.text);
    const cleanReply = askResult.text
      .replace(/<quark_suggestions>[\s\S]*?<\/quark_suggestions>/gi, '')
      .trim();
    if (suggMatch?.[1]) {
      suggestions = parseSuggestionsText(suggMatch[1]);
    }
    if (suggestions.length === 0) {
      suggestions = ['根据以上建议直接优化当前应用', '检查现有页面交互并给出改进方案'];
    }

    await trackUsage(
      'Alex',
      'Engineer',
      stepCounter,
      '已完成咨询解答',
      Date.now() - startedAt,
      params.thinkingLevel,
      askResult
    );

    await params.emit({ event: 'suggestions', data: { items: suggestions } });
    await params.emit({
      event: 'done',
      data: {
        projectId: params.project.id,
        versionId: null,
        totalCostUsd,
        intent,
        summary: cleanReply,
      },
    });

    return {
      intent,
      reason,
      summary: cleanReply,
      totalCostUsd,
      steps,
      planCard: null,
      archCard: null,
      changedFiles: [],
      versionId: null,
      versionNum: null,
      previewUrl: null,
      buildStatus: null,
      buildError: null,
      suggestions,
    };
  }

  // 3. BUILD path — Maya (PM) -> Leo (Architect)
  if (intent === 'build') {
    checkAborted();
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Maya', role: 'PM', step: stepCounter },
    });

    const mayaStartedAt = Date.now();
    const style = getStylePreset(params.stylePreset);
    const mayaResult = await generateGeminiText({
      user: params.user,
      projectId: params.project.id,
      agentName: 'Maya',
      model: params.model,
      thinkingLevel: params.thinkingLevel,
      attachments: params.attachments,
      responseMimeType: 'application/json',
      systemInstruction: `You are Maya, a pragmatic Product Manager & Creative Director inside Quark.
Break down the user's web app request into a crisp MVP plan in Simplified Chinese.
Style preset selected: ${style.label} (${style.description}).
For brand websites, product launches, luxury houses, hardware flagships, EVs, drones, or consumer landing pages: plan a flagship editorial landing page structure (translucent sticky navbar, full-bleed min-h-[85vh] hero, oversized spec/narrative bands rather than cluttered dashboard grids, interactive finish/color/edition switcher, and a reservation/test-drive/RSVP flow persisted to Cloud PostgreSQL).
Respond with STRICT JSON ONLY:
{
  "summary": "一句话产品定位与核心价值",
  "pages": ["页面或模块1", "页面或模块2"],
  "tasks": [
    { "id": "t1", "title": "核心任务描述", "status": "done" }
  ]
}
Keep tasks concise (3–6 items).`,
      prompt: `Project: ${params.project.name}
Recent conversation:
${formatConversationContext(params.recentMessages)}

Project Uploaded Image Assets:
${formatProjectAssetsForPrompt(params.projectAssets ?? [])}

User request:
${params.prompt}`,
    });

    const mayaParsed = extractJsonObject<Partial<PlanCardPayload>>(mayaResult.text);
    planCard = {
      summary: mayaParsed?.summary?.trim() || params.prompt.slice(0, 120),
      pages: Array.isArray(mayaParsed?.pages)
        ? mayaParsed.pages.filter((p): p is string => typeof p === 'string').slice(0, 6)
        : ['主工作台'],
      tasks: Array.isArray(mayaParsed?.tasks)
        ? mayaParsed.tasks
            .filter((t) => t && typeof t.title === 'string')
            .slice(0, 6)
            .map((t, idx) => ({
              id: typeof t.id === 'string' && t.id ? t.id : `t${idx + 1}`,
              title: t.title,
              status: 'done' as const,
            }))
        : [{ id: 't1', title: '完成核心交互与数据持久化', status: 'done' }],
    };

    await params.emit({ event: 'plan_card', data: planCard });
    await trackUsage(
      'Maya',
      'PM',
      stepCounter,
      planCard.summary,
      Date.now() - mayaStartedAt,
      params.thinkingLevel,
      mayaResult
    );

    // Leo (Architect)
    checkAborted();
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Leo', role: 'Architect', step: stepCounter },
    });

    const leoStartedAt = Date.now();
    const leoResult = await generateGeminiText({
      user: params.user,
      projectId: params.project.id,
      agentName: 'Leo',
      model: params.model,
      thinkingLevel: params.thinkingLevel,
      responseMimeType: 'application/json',
      systemInstruction: `You are Leo, a principal frontend Architect inside Quark.
Design a clean, minimal multi-file React 19 + TypeScript + Tailwind CSS architecture based on Maya's plan.
If the app is a brand website, luxury house, hardware flagship, EV, drone, or launch landing page, structure cohesive editorial sections (sticky translucent navbar, full-bleed hero, oversized spec strip, interactive finish/color/edition switcher, layered lighting/SVG visual canvas, and cloud-backed reservation/test-drive/RSVP form). Set designTokens with cohesive font pairing (serif Playfair Display + Noto Serif SC for luxury, Inter + Noto Sans SC for flagship/ev/cinema/clean), surface, ink, and accent colors.
If the app stores user records, model them as Cloud PostgreSQL JSONB collections accessed via standard fetch to /api/apps/:projectId/data/:collection (NEVER mention window.quarkDB).
Respond with STRICT JSON ONLY:
{
  "files": [{ "path": "src/App.tsx", "purpose": "文件职责" }],
  "dataModel": [{ "collection": "tasks", "fields": ["title", "done"], "description": "集合说明" }],
  "designTokens": { "theme": "style summary", "primary": "#2563eb", "surface": "#ffffff" }
}
Limit files to 2–6 cohesive files under src/.`,
      prompt: `Plan from Maya:
${JSON.stringify(planCard, null, 2)}

User request:
${params.prompt}

Project Uploaded Image Assets:
${formatProjectAssetsForPrompt(params.projectAssets ?? [])}

Style preset: ${style.label} — ${style.promptHint}`,
    });

    const leoParsed = extractJsonObject<Partial<ArchCardPayload>>(leoResult.text);
    archCard = {
      files: Array.isArray(leoParsed?.files)
        ? leoParsed.files
            .filter((f) => f && typeof f.path === 'string')
            .slice(0, 8)
            .map((f) => ({ path: f.path, purpose: typeof f.purpose === 'string' ? f.purpose : '' }))
        : [{ path: 'src/App.tsx', purpose: '主应用与状态管理' }],
      dataModel: Array.isArray(leoParsed?.dataModel)
        ? leoParsed.dataModel
            .filter((d) => d && typeof d.collection === 'string')
            .slice(0, 5)
            .map((d) => ({
              collection: d.collection,
              fields: Array.isArray(d.fields)
                ? d.fields.filter((x): x is string => typeof x === 'string')
                : [],
              description: typeof d.description === 'string' ? d.description : undefined,
            }))
        : [],
      designTokens:
        leoParsed?.designTokens && typeof leoParsed.designTokens === 'object'
          ? (leoParsed.designTokens as Record<string, string>)
          : { style: style.label },
    };

    await params.emit({ event: 'arch_card', data: archCard });
    await trackUsage(
      'Leo',
      'Architect',
      stepCounter,
      `规划 ${archCard.files.length} 个源码文件`,
      Date.now() - leoStartedAt,
      params.thinkingLevel,
      leoResult
    );
  }

  // 4. Optional Sam (QA) diagnosis when fixing a runtime error from Preview toolbar
  let runtimeDiagnosis = '';
  if (params.runtimeError) {
    checkAborted();
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Sam', role: 'QA', step: stepCounter },
    });

    const samStartedAt = Date.now();
    const samResult = await generateGeminiText({
      user: params.user,
      projectId: params.project.id,
      agentName: 'Sam',
      model: params.model,
      thinkingLevel: 'low',
      responseMimeType: 'application/json',
      systemInstruction: `You are Sam, a sharp QA & debugging engineer. Diagnose the runtime error root cause and identify which file(s) to fix.
Return STRICT JSON: {"rootCause":"brief Chinese diagnosis","fixPlan":"concrete fix steps","files":["src/App.tsx"]}`,
      prompt: `Runtime Error:
Message: ${params.runtimeError.message}
Source: ${params.runtimeError.source || 'unknown'}
Stack:
${params.runtimeError.stack || '(none)'}

Current project files:
${formatFilesSnapshot(params.existingFiles, 50_000)}`,
    });

    const diag = extractJsonObject<{ rootCause?: string; fixPlan?: string; files?: string[] }>(
      samResult.text
    );
    runtimeDiagnosis = diag
      ? `根因：${diag.rootCause || params.runtimeError.message}\n修复方案：${diag.fixPlan || '修复报错位置'}\n涉及文件：${(diag.files || []).join(', ') || 'src/App.tsx'}`
      : `运行期报错：${params.runtimeError.message}`;

    await params.emit({
      event: 'agent_delta',
      data: { agent: 'Sam', kind: 'text', chunk: runtimeDiagnosis },
    });
    await trackUsage(
      'Sam',
      'QA',
      stepCounter,
      diag?.rootCause || '已定位运行期异常根因',
      Date.now() - samStartedAt,
      'low',
      samResult
    );
  }

  // 5. Alex (Engineer) streaming generation / patch
  const runAlexRound = async (
    mode: 'build' | 'patch' | 'fix',
    currentFiles: VirtualFile[],
    roundPrompt: string,
    includeAttachments: boolean
  ) => {
    checkAborted();
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Alex', role: 'Engineer', step: stepCounter },
    });

    const startedAt = Date.now();
    const parser = new StreamingQuarkParser({
      onFileStart: async (filePath) => {
        await params.emit({ event: 'file_start', data: { path: filePath } });
      },
      onFileDone: async (file) => {
        changedFilesSet.add(file.path);
        await params.emit({ event: 'file_done', data: { path: file.path, bytes: file.bytes } });
      },
      onSuggestions: async (items) => {
        if (items.length > 0) {
          suggestions = items;
        }
      },
    });

    const alexResult = await generateGeminiStream(
      {
        user: params.user,
        projectId: params.project.id,
        agentName: 'Alex',
        model: params.model,
        thinkingLevel: params.thinkingLevel,
        attachments: includeAttachments ? params.attachments : undefined,
        systemInstruction: buildAlexSystemPrompt(params.stylePreset, mode),
        prompt: roundPrompt,
      },
      async (evt) => {
        checkAborted();
        if (evt.type === 'thought') {
          await params.emit({
            event: 'agent_delta',
            data: { agent: 'Alex', kind: 'thought', chunk: evt.chunk },
          });
        } else {
          await parser.feed(evt.chunk);
        }
      }
    );

    const parsed = await parser.flush();
    if (parsed.suggestions.length > 0) {
      suggestions = parsed.suggestions;
    }

    const stepSummary =
      parsed.summary ||
      (parsed.files.length > 0
        ? `输出 ${parsed.files.length} 个文件：${parsed.files.map((f) => f.path).join(', ')}`
        : '未产出有效文件更新');

    await trackUsage(
      'Alex',
      'Engineer',
      stepCounter,
      stepSummary,
      Date.now() - startedAt,
      params.thinkingLevel,
      alexResult
    );

    return { parsed, mergedFiles: mergeProjectFiles(currentFiles, parsed.files) };
  };

  const alexPrompt =
    intent === 'build'
      ? `Project: ${params.project.name}
User request:
${params.prompt}

PM Plan (Maya):
${JSON.stringify(planCard, null, 2)}

Architecture (Leo):
${JSON.stringify(archCard, null, 2)}

Project Uploaded Image Assets:
${formatProjectAssetsForPrompt(params.projectAssets ?? [])}

${params.existingFiles.length > 0 ? `Existing files (you may refine or replace):\n${formatFilesSnapshot(params.existingFiles, 45_000)}` : 'This is a new project.'}

Generate the complete React 19 + TypeScript + Tailwind CSS application now.`
      : `Project: ${params.project.name}
Recent conversation:
${formatConversationContext(params.recentMessages)}

Project Uploaded Image Assets:
${formatProjectAssetsForPrompt(params.projectAssets ?? [])}

User request:
${params.prompt}
${runtimeDiagnosis ? `\nQA Diagnosis (Sam):\n${runtimeDiagnosis}\n` : ''}
Current project files snapshot:
${formatFilesSnapshot(params.existingFiles)}

Output ONLY the files that need to be modified or added.`;

  const initialRound = await runAlexRound(
    params.runtimeError ? 'fix' : intent === 'build' ? 'build' : 'patch',
    params.existingFiles,
    alexPrompt,
    true
  );

  let workingFiles = initialRound.mergedFiles;
  let finalSummary = initialRound.parsed.summary || `已完成 ${params.project.name} 的更新`;

  // 6. esbuild compile & Sam QA auto-fix loop (up to 2 auto-fix attempts)
  let buildAttempt = 1;
  let lastError = '';
  let lastErrorDetails: BundleErrorDetail[] = [];
  let bundleHtml: string | null = null;
  let buildSucceeded = false;

  while (true) {
    checkAborted();
    await params.emit({
      event: 'build_start',
      data: { versionNum: params.nextVersionNum, attempt: buildAttempt },
    });

    const bundleResult = await bundleApp({
      projectId: params.project.id,
      appToken: params.project.appToken,
      apiBase: params.apiBase,
      title: params.project.name,
      files: workingFiles,
    });

    if (bundleResult.ok) {
      bundleHtml = bundleResult.html;
      buildSucceeded = true;
      break;
    }

    lastError = bundleResult.error;
    lastErrorDetails = bundleResult.errors;

    const canAutoFix = buildAttempt <= MAX_AUTO_FIX_ROUNDS;
    await params.emit({
      event: 'build_error',
      data: {
        attempt: buildAttempt,
        error: lastError,
        autoFixing: canAutoFix,
      },
    });

    if (!canAutoFix) {
      break;
    }

    // Sam QA diagnosis
    checkAborted();
    stepCounter += 1;
    await params.emit({
      event: 'agent_start',
      data: { agent: 'Sam', role: 'QA', step: stepCounter },
    });

    const samStartedAt = Date.now();
    const samResult = await generateGeminiText({
      user: params.user,
      projectId: params.project.id,
      agentName: 'Sam',
      model: params.model,
      thinkingLevel: 'low',
      responseMimeType: 'application/json',
      systemInstruction: `You are Sam, a QA & build auto-fixer inside Quark.
Analyze the esbuild compile error(s) and produce a concise root-cause diagnosis for Alex to fix.
Return STRICT JSON ONLY:
{"rootCause":"brief Chinese explanation","fixPlan":"exact fix instruction","files":["src/App.tsx"]}`,
      prompt: `Compile error (attempt ${buildAttempt}):
${lastError}

Structured errors:
${JSON.stringify(lastErrorDetails, null, 2)}

Current files:
${formatFilesSnapshot(workingFiles, 65_000)}`,
    });

    const samParsed = extractJsonObject<{ rootCause?: string; fixPlan?: string; files?: string[] }>(
      samResult.text
    );
    const diagnosisText = samParsed
      ? `根因：${samParsed.rootCause || '编译错误'}\n修复方向：${samParsed.fixPlan || lastError}\n目标文件：${(samParsed.files || []).join(', ') || '请根据报错路径修复'}`
      : `请修复以下编译错误：\n${lastError}`;

    await params.emit({
      event: 'agent_delta',
      data: { agent: 'Sam', kind: 'text', chunk: diagnosisText },
    });
    await trackUsage(
      'Sam',
      'QA',
      stepCounter,
      samParsed?.rootCause || '定位编译错误并触发自动修复',
      Date.now() - samStartedAt,
      'low',
      samResult
    );

    // Alex auto-fix round
    const fixRound = await runAlexRound(
      'fix',
      workingFiles,
      `The previous esbuild compile failed (attempt ${buildAttempt}).

Exact esbuild error:
${lastError}

QA Diagnosis (Sam):
${diagnosisText}

Current project files snapshot:
${formatFilesSnapshot(workingFiles)}

Output ONLY the fixed file(s) using <quark_file path="...">...</quark_file>. Do NOT use unsupported npm packages.`,
      false
    );

    workingFiles = fixRound.mergedFiles;
    if (fixRound.parsed.summary) {
      finalSummary = fixRound.parsed.summary;
    }

    buildAttempt += 1;
  }

  // 7. Persist version snapshot
  const persisted = await params.persistVersion({
    versionNum: params.nextVersionNum,
    summary: finalSummary,
    files: workingFiles,
    bundleHtml: buildSucceeded ? bundleHtml : null,
    buildStatus: buildSucceeded ? 'success' : 'error',
    buildError: buildSucceeded ? null : lastError,
  });

  if (buildSucceeded) {
    await params.emit({
      event: 'build_success',
      data: {
        versionId: persisted.versionId,
        versionNum: persisted.versionNum,
        previewUrl: persisted.previewUrl,
        summary: finalSummary,
        files: Array.from(changedFilesSet),
      },
    });
  }

  if (suggestions.length === 0) {
    suggestions = buildSucceeded
      ? ['优化移动端布局与视觉留白细节', '增加筛选搜索与空状态提示', '补充数据导入导出或统计卡片']
      : ['检查并修复剩余的编译错误', '简化报错组件逻辑并重新构建'];
  }

  await params.emit({ event: 'suggestions', data: { items: suggestions } });
  await params.emit({
    event: 'done',
    data: {
      projectId: params.project.id,
      versionId: persisted.versionId,
      totalCostUsd,
      intent,
      summary: finalSummary,
    },
  });

  return {
    intent,
    reason,
    summary: finalSummary,
    totalCostUsd,
    steps,
    planCard,
    archCard,
    changedFiles: Array.from(changedFilesSet),
    versionId: persisted.versionId,
    versionNum: persisted.versionNum,
    previewUrl: persisted.previewUrl,
    buildStatus: buildSucceeded ? 'success' : 'error',
    buildError: buildSucceeded ? null : lastError,
    suggestions,
  };
}
