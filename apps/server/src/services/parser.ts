export interface ParsedFile {
  path: string;
  content: string;
  bytes: number;
}

export interface RejectedFile {
  rawPath: string;
  reason: string;
}

export interface ParseResult {
  summary: string;
  files: ParsedFile[];
  rejectedFiles: RejectedFile[];
  suggestions: string[];
}

export type PathValidationResult =
  | { valid: true; normalized: string }
  | { valid: false; reason: string };

const ALLOWED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.css',
  '.json',
  '.svg',
]);

const MAX_PATH_LENGTH = 160;
const MAX_FILE_BYTES = 512 * 1024; // 512KB safety guard per file

/**
 * 严格校验生成文件路径白名单与防穿越规则：
 * - 禁止空路径、控制字符、绝对路径、盘符前缀、.. 穿越段
 * - 仅允许 index.html 或 src/ 下合法扩展名文件
 */
export function validateProjectPath(rawPath: string): PathValidationResult {
  if (typeof rawPath !== 'string') {
    return { valid: false, reason: '路径必须是字符串' };
  }

  let normalized = rawPath.trim();
  if (!normalized) {
    return { valid: false, reason: '路径不能为空' };
  }
  if (/[\0\r\n\t]/.test(normalized)) {
    return { valid: false, reason: '路径包含非法控制字符' };
  }

  // Normalize Windows separators
  normalized = normalized.replace(/\\/g, '/');

  // Reject absolute paths and URL/drive prefixes before stripping ./
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return { valid: false, reason: '禁止使用绝对路径' };
  }

  // Strip leading ./ sequences
  while (normalized.startsWith('./')) {
    normalized = normalized.slice(2);
  }

  if (!normalized) {
    return { valid: false, reason: '路径不能为空' };
  }
  if (normalized.length > MAX_PATH_LENGTH) {
    return { valid: false, reason: '文件路径过长' };
  }
  if (normalized.startsWith('/') || normalized.endsWith('/')) {
    return { valid: false, reason: '路径格式不合法' };
  }

  const segments = normalized.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') {
      return { valid: false, reason: '禁止路径穿越（.. / . / 空段）' };
    }
    if (/[<>:"|?*]/.test(seg)) {
      return { valid: false, reason: '路径包含非法字符' };
    }
  }

  if (normalized === 'index.html') {
    return { valid: true, normalized: 'index.html' };
  }

  if (!normalized.startsWith('src/')) {
    return { valid: false, reason: '仅允许写入 index.html 或 src/ 目录下的文件' };
  }

  const lastDot = normalized.lastIndexOf('.');
  const lastSlash = normalized.lastIndexOf('/');
  if (lastDot <= lastSlash) {
    return { valid: false, reason: '文件缺少有效扩展名' };
  }

  const ext = normalized.slice(lastDot).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, reason: `不允许的文件扩展名：${ext}` };
  }

  return { valid: true, normalized };
}

/**
 * 若模型在 <quark_file> 内误包了整段 markdown 代码块围栏，安全剥离外层围栏。
 */
function stripOuterCodeFence(content: string): string {
  const trimmed = content.trim();
  const match = /^```[a-zA-Z0-9_-]*\r?\n([\s\S]*?)\r?\n```$/.exec(trimmed);
  if (match && match[1] !== undefined) {
    return match[1];
  }
  // Remove single leading/trailing blank line introduced by XML tag formatting
  let result = content;
  if (result.startsWith('\r\n')) result = result.slice(2);
  else if (result.startsWith('\n')) result = result.slice(1);
  if (result.endsWith('\r\n')) result = result.slice(0, -2);
  else if (result.endsWith('\n')) result = result.slice(0, -1);
  return result;
}

/**
 * 解析 <quark_suggestions> 内容，支持 JSON 字符串数组或逐行列表，最多保留 3 条。
 */
export function parseSuggestionsText(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  let candidates: string[] = [];

  // Try JSON array extraction first
  const jsonStart = trimmed.indexOf('[');
  const jsonEnd = trimmed.lastIndexOf(']');
  if (jsonStart !== -1 && jsonEnd > jsonStart) {
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1)) as unknown;
      if (Array.isArray(parsed)) {
        candidates = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim());
      }
    } catch {
      // Fall through to line parsing
    }
  }

  if (candidates.length === 0) {
    candidates = trimmed
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\d.)、\s]+/, '').trim())
      .map((line) => line.replace(/^["']|["']$/g, '').trim());
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of candidates) {
    if (!item || item.length > 80 || seen.has(item)) continue;
    seen.add(item);
    result.push(item);
    if (result.length >= 3) break;
  }
  return result;
}

export interface StreamingParserCallbacks {
  onSummary?: (summary: string) => void | Promise<void>;
  onFileStart?: (path: string) => void | Promise<void>;
  onFileChunk?: (path: string, chunk: string) => void | Promise<void>;
  onFileDone?: (file: ParsedFile) => void | Promise<void>;
  onFileRejected?: (rawPath: string, reason: string) => void | Promise<void>;
  onSuggestions?: (items: string[]) => void | Promise<void>;
}

type ParserState =
  | { mode: 'idle' }
  | { mode: 'summary'; content: string }
  | { mode: 'suggestions'; content: string }
  | { mode: 'file'; path: string; valid: boolean; content: string; skippedBytes: number };

const OPEN_TAG_PATTERN =
  /<(quark_summary|quark_suggestions|quark_file)(?:\s+path\s*=\s*(?:"([^"]*)"|'([^']*)'))?\s*>/i;

const CLOSE_SUMMARY_TAG = '</quark_summary>';
const CLOSE_SUGGESTIONS_TAG = '</quark_suggestions>';
const CLOSE_FILE_TAG = '</quark_file>';

/**
 * 计算 buffer 末尾可能属于未闭合标签的前缀长度，避免跨 chunk 切割导致识别失败。
 */
function findPotentialTagTailLength(buffer: string, marker: string): number {
  const lowerBuf = buffer.toLowerCase();
  const lowerMarker = marker.toLowerCase();
  const maxCheck = Math.min(lowerBuf.length, lowerMarker.length - 1);
  for (let len = maxCheck; len >= 1; len--) {
    if (lowerBuf.endsWith(lowerMarker.slice(0, len))) {
      return len;
    }
  }
  return 0;
}

/**
 * 流式增量解析 Alex 输出协议：
 * - <quark_summary>...</quark_summary>
 * - <quark_file path="...">...</quark_file>
 * - <quark_suggestions>...</quark_suggestions>
 */
export class StreamingQuarkParser {
  private buffer = '';
  private state: ParserState = { mode: 'idle' };
  private readonly callbacks: StreamingParserCallbacks;

  summary = '';
  readonly files: ParsedFile[] = [];
  readonly rejectedFiles: RejectedFile[] = [];
  suggestions: string[] = [];

  constructor(callbacks: StreamingParserCallbacks = {}) {
    this.callbacks = callbacks;
  }

  async feed(chunk: string): Promise<void> {
    if (!chunk) return;
    this.buffer += chunk;
    await this.process(false);
  }

  async flush(): Promise<ParseResult> {
    await this.process(true);
    // Finalize non-file summary if it arrived without closing tag
    if (this.state.mode === 'summary' && this.state.content.trim()) {
      this.summary = this.state.content.trim();
      await this.callbacks.onSummary?.(this.summary);
      this.state = { mode: 'idle' };
    }
    return this.getResult();
  }

  getResult(): ParseResult {
    // Deduplicate files by path (last write wins if LLM re-emits the same file)
    const fileMap = new Map<string, ParsedFile>();
    for (const file of this.files) {
      fileMap.set(file.path, file);
    }
    return {
      summary: this.summary,
      files: Array.from(fileMap.values()),
      rejectedFiles: [...this.rejectedFiles],
      suggestions: [...this.suggestions],
    };
  }

  private async process(isFlush: boolean): Promise<void> {
    while (this.buffer.length > 0) {
      if (this.state.mode === 'idle') {
        const match = OPEN_TAG_PATTERN.exec(this.buffer);
        if (!match) {
          if (isFlush) {
            this.buffer = '';
          } else {
            // Keep trailing text starting from the last '<' in case a tag spans chunks
            const lastLt = this.buffer.lastIndexOf('<');
            if (lastLt === -1) {
              this.buffer = '';
            } else if (this.buffer.length - lastLt < 260) {
              this.buffer = this.buffer.slice(lastLt);
            } else {
              this.buffer = '';
            }
          }
          return;
        }

        const tagName = match[1]!.toLowerCase();
        const afterTag = this.buffer.slice(match.index + match[0].length);
        this.buffer = afterTag;

        if (tagName === 'quark_summary') {
          this.state = { mode: 'summary', content: '' };
        } else if (tagName === 'quark_suggestions') {
          this.state = { mode: 'suggestions', content: '' };
        } else if (tagName === 'quark_file') {
          const rawPath = match[2] ?? match[3] ?? '';
          const check = validateProjectPath(rawPath);
          if (!check.valid) {
            this.rejectedFiles.push({ rawPath, reason: check.reason });
            await this.callbacks.onFileRejected?.(rawPath, check.reason);
            this.state = { mode: 'file', path: rawPath, valid: false, content: '', skippedBytes: 0 };
          } else {
            this.state = {
              mode: 'file',
              path: check.normalized,
              valid: true,
              content: '',
              skippedBytes: 0,
            };
            await this.callbacks.onFileStart?.(check.normalized);
          }
        }
        continue;
      }

      const closeTag =
        this.state.mode === 'summary'
          ? CLOSE_SUMMARY_TAG
          : this.state.mode === 'suggestions'
            ? CLOSE_SUGGESTIONS_TAG
            : CLOSE_FILE_TAG;

      const closeIdx = this.buffer.toLowerCase().indexOf(closeTag);
      if (closeIdx !== -1) {
        const piece = this.buffer.slice(0, closeIdx);
        this.buffer = this.buffer.slice(closeIdx + closeTag.length);

        if (this.state.mode === 'summary') {
          this.state.content += piece;
          this.summary = this.state.content.trim();
          await this.callbacks.onSummary?.(this.summary);
        } else if (this.state.mode === 'suggestions') {
          this.state.content += piece;
          const items = parseSuggestionsText(this.state.content);
          if (items.length > 0) {
            this.suggestions = items;
            await this.callbacks.onSuggestions?.(items);
          }
        } else if (this.state.mode === 'file') {
          if (this.state.valid) {
            this.state.content += piece;
            if (piece) {
              await this.callbacks.onFileChunk?.(this.state.path, piece);
            }
            const cleanContent = stripOuterCodeFence(this.state.content);
            const bytes = Buffer.byteLength(cleanContent, 'utf8');
            if (bytes <= MAX_FILE_BYTES) {
              const parsed: ParsedFile = {
                path: this.state.path,
                content: cleanContent,
                bytes,
              };
              this.files.push(parsed);
              await this.callbacks.onFileDone?.(parsed);
            } else {
              const reason = '单文件大小超过 512KB 上限';
              this.rejectedFiles.push({ rawPath: this.state.path, reason });
              await this.callbacks.onFileRejected?.(this.state.path, reason);
            }
          }
        }

        this.state = { mode: 'idle' };
        continue;
      }

      // No closing tag yet
      if (isFlush) {
        if (this.state.mode === 'summary') {
          this.state.content += this.buffer;
        } else if (this.state.mode === 'suggestions') {
          this.state.content += this.buffer;
        }
        this.buffer = '';
        return;
      }

      const holdLen = findPotentialTagTailLength(this.buffer, closeTag);
      const safeLen = this.buffer.length - holdLen;
      if (safeLen <= 0) {
        return;
      }

      const safeChunk = this.buffer.slice(0, safeLen);
      this.buffer = this.buffer.slice(safeLen);

      if (this.state.mode === 'file') {
        if (this.state.valid) {
          this.state.content += safeChunk;
          await this.callbacks.onFileChunk?.(this.state.path, safeChunk);
        } else {
          this.state.skippedBytes += safeChunk.length;
        }
      } else {
        this.state.content += safeChunk;
      }
    }
  }
}

export async function parseQuarkOutput(fullText: string): Promise<ParseResult> {
  const parser = new StreamingQuarkParser();
  await parser.feed(fullText);
  return parser.flush();
}

/**
 * 合并基础版本文件快照与本轮增量修改文件，未出现在增量输出中的文件自动继承。
 */
export function mergeProjectFiles(
  baseFiles: ReadonlyArray<{ path: string; content: string }>,
  updatedFiles: ReadonlyArray<{ path: string; content: string }>
): Array<{ path: string; content: string }> {
  const merged = new Map<string, string>();
  for (const file of baseFiles) {
    const check = validateProjectPath(file.path);
    if (check.valid) {
      merged.set(check.normalized, file.content);
    }
  }
  for (const file of updatedFiles) {
    const check = validateProjectPath(file.path);
    if (check.valid) {
      merged.set(check.normalized, file.content);
    }
  }
  return Array.from(merged.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, content]) => ({ path, content }));
}
