import type { ImageAttachment } from '../types';

export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set<string>(['image/png', 'image/jpeg', 'image/webp']);

export function formatUsd(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return '$0.00';
  if (compact) {
    if (amount > 0 && amount < 0.01) return `$${amount.toFixed(4)}`;
    return `$${amount.toFixed(2)}`;
  }
  if (amount === 0) return '$0.00';
  if (amount < 0.0001) return `$${amount.toFixed(6)}`;
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function formatTokens(n?: number): string {
  if (!n || n <= 0) return '0';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function formatDuration(ms?: number): string {
  if (!ms || ms <= 0) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return '刚刚';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} 天前`;
  return new Date(iso).toLocaleDateString('zh-CN');
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function deriveProjectName(prompt: string): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '未命名应用';
  const stripped = cleaned.replace(/^(请帮我|帮我|生成一个|创建一个|做一个|制作一个|构建一个|设计一个|开发一个|写一个)\s*/, '');
  const title = (stripped || cleaned).slice(0, 28);
  return title.length < (stripped || cleaned).length ? `${title}…` : title;
}

export async function fileToImageAttachment(file: File): Promise<ImageAttachment> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(`仅支持 PNG / JPEG / WebP 图片格式（${file.name}）`);
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(`图片「${file.name}」超过 5MB 限制`);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('读取图片失败'));
      }
    };
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });

  const commaIndex = dataUrl.indexOf(',');
  const rawBase64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || 'reference.png',
    mimeType: file.type as ImageAttachment['mimeType'],
    data: rawBase64,
    size: file.size,
    previewUrl: dataUrl,
  };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'dir' | 'file';
  children?: FileTreeNode[];
}

export function buildFileTree(paths: string[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  const sorted = [...paths].sort((a, b) => a.localeCompare(b));

  for (const fullPath of sorted) {
    const parts = fullPath.split('/').filter(Boolean);
    let current = root;
    let acc = '';
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!;
      acc = acc ? `${acc}/${part}` : part;
      const isFile = i === parts.length - 1;
      let existing = current.find((node) => node.name === part && node.type === (isFile ? 'file' : 'dir'));
      if (!existing) {
        existing = {
          name: part,
          path: acc,
          type: isFile ? 'file' : 'dir',
          ...(isFile ? {} : { children: [] }),
        };
        current.push(existing);
      }
      if (!isFile && existing.children) {
        current = existing.children;
      }
    }
  }

  const sortNodes = (nodes: FileTreeNode[]): FileTreeNode[] =>
    nodes
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((node) => (node.children ? { ...node, children: sortNodes(node.children) } : node));

  return sortNodes(root);
}
