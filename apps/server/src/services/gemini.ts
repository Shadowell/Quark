import { GoogleGenAI, ThinkingLevel, type Part } from '@google/genai';
import { getEnv } from '../config/env.js';
import type { ThinkingLevel as QuarkThinkingLevel } from '../config/models.js';
import type { UserRow } from '../db/schema.js';
import { decryptSecret } from '../lib/crypto.js';
import { assertCanInvoke, recordUsageAndDeduct, type RecordUsageResult } from './billing.js';

export const ALLOWED_ATTACHMENT_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5MB

export interface ImageAttachment {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Pure base64 payload (without data URL prefix) */
  base64: string;
}

export interface GeminiUsage {
  inputTokens: number;
  outputTokens: number;
  thoughtsTokens: number;
}

export interface GeminiCallParams {
  user: UserRow;
  projectId?: string | null;
  agentName: string;
  model: string;
  thinkingLevel: QuarkThinkingLevel;
  systemInstruction: string;
  prompt: string;
  attachments?: ImageAttachment[];
  responseMimeType?: 'text/plain' | 'application/json';
}

export interface GeminiTextResult {
  text: string;
  thoughts: string;
  usage: GeminiUsage;
  billing: RecordUsageResult;
  billingSource: 'platform' | 'byok';
}

export interface GeminiStreamEvent {
  type: 'thought' | 'text';
  chunk: string;
}

const THINKING_LEVEL_MAP: Record<QuarkThinkingLevel, ThinkingLevel> = {
  minimal: ThinkingLevel.MINIMAL,
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
  xhigh: ThinkingLevel.XHIGH,
};

export function validateAttachments(attachments?: ImageAttachment[]): void {
  if (!attachments || attachments.length === 0) return;
  if (attachments.length > MAX_ATTACHMENTS) {
    throw new Error(`最多支持上传 ${MAX_ATTACHMENTS} 张参考图片`);
  }
  for (const att of attachments) {
    if (!ALLOWED_ATTACHMENT_MIMES.has(att.mimeType)) {
      throw new Error(`不支持的图片格式：${att.mimeType}（仅支持 PNG / JPEG / WebP）`);
    }
    const approxBytes = Math.floor((att.base64.length * 3) / 4);
    if (approxBytes > MAX_ATTACHMENT_BYTES) {
      throw new Error('单张参考图片不能超过 5MB');
    }
  }
}

function resolveApiKey(user: UserRow): { apiKey: string; billingSource: 'platform' | 'byok' } {
  if (user.byokApiKeyEnc) {
    const key = decryptSecret(user.byokApiKeyEnc);
    if (key.trim()) {
      return { apiKey: key.trim(), billingSource: 'byok' };
    }
  }
  const platformKey = getEnv().GEMINI_API_KEY.trim();
  if (!platformKey) {
    throw new Error('服务端未配置 GEMINI_API_KEY，请在环境变量中设置或在账户中配置 BYOK Key');
  }
  return { apiKey: platformKey, billingSource: 'platform' };
}

function buildParts(prompt: string, attachments?: ImageAttachment[]): Part[] {
  const parts: Part[] = [];
  if (attachments) {
    for (const att of attachments) {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.base64,
        },
      });
    }
  }
  parts.push({ text: prompt });
  return parts;
}

function extractUsage(metadata?: {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
}): GeminiUsage {
  return {
    inputTokens: metadata?.promptTokenCount ?? 0,
    outputTokens: metadata?.candidatesTokenCount ?? 0,
    thoughtsTokens: metadata?.thoughtsTokenCount ?? 0,
  };
}

/**
 * 单次非流式调用 Gemini 4（使用 thinkingConfig.thinkingLevel，严禁使用已废弃的 thinkingBudget）。
 */
export async function generateGeminiText(params: GeminiCallParams): Promise<GeminiTextResult> {
  assertCanInvoke(params.user);
  validateAttachments(params.attachments);

  const { apiKey, billingSource } = resolveApiKey(params.user);
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: params.model,
    contents: [{ role: 'user', parts: buildParts(params.prompt, params.attachments) }],
    config: {
      systemInstruction: params.systemInstruction,
      responseMimeType: params.responseMimeType,
      thinkingConfig: {
        thinkingLevel: THINKING_LEVEL_MAP[params.thinkingLevel],
        includeThoughts: true,
      },
    },
  });

  let text = '';
  let thoughts = '';
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.text) {
      if (part.thought) thoughts += part.text;
      else text += part.text;
    }
  }
  if (!text && response.text) {
    text = response.text;
  }

  const usage = extractUsage(response.usageMetadata);
  const billing = await recordUsageAndDeduct({
    userId: params.user.id,
    projectId: params.projectId ?? null,
    agentName: params.agentName,
    model: params.model,
    thinkingLevel: params.thinkingLevel,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    thoughtsTokens: usage.thoughtsTokens,
    billingSource,
  });

  return { text, thoughts, usage, billing, billingSource };
}

/**
 * 流式调用 Gemini 4，边生成边回调 thought/text chunk，结束后原子计费落库。
 */
export async function generateGeminiStream(
  params: GeminiCallParams,
  onEvent: (event: GeminiStreamEvent) => void | Promise<void>
): Promise<GeminiTextResult> {
  assertCanInvoke(params.user);
  validateAttachments(params.attachments);

  const { apiKey, billingSource } = resolveApiKey(params.user);
  const ai = new GoogleGenAI({ apiKey });

  const stream = await ai.models.generateContentStream({
    model: params.model,
    contents: [{ role: 'user', parts: buildParts(params.prompt, params.attachments) }],
    config: {
      systemInstruction: params.systemInstruction,
      responseMimeType: params.responseMimeType,
      thinkingConfig: {
        thinkingLevel: THINKING_LEVEL_MAP[params.thinkingLevel],
        includeThoughts: true,
      },
    },
  });

  let text = '';
  let thoughts = '';
  let lastUsage: GeminiUsage = { inputTokens: 0, outputTokens: 0, thoughtsTokens: 0 };

  for await (const chunk of stream) {
    const parts = chunk.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (!part.text) continue;
      if (part.thought) {
        thoughts += part.text;
        await onEvent({ type: 'thought', chunk: part.text });
      } else {
        text += part.text;
        await onEvent({ type: 'text', chunk: part.text });
      }
    }
    if (chunk.usageMetadata) {
      lastUsage = extractUsage(chunk.usageMetadata);
    }
  }

  const billing = await recordUsageAndDeduct({
    userId: params.user.id,
    projectId: params.projectId ?? null,
    agentName: params.agentName,
    model: params.model,
    thinkingLevel: params.thinkingLevel,
    inputTokens: lastUsage.inputTokens,
    outputTokens: lastUsage.outputTokens,
    thoughtsTokens: lastUsage.thoughtsTokens,
    billingSource,
  });

  return { text, thoughts, usage: lastUsage, billing, billingSource };
}
