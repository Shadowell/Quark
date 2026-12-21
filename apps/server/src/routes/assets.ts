import { eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { projectAssets } from '../db/schema.js';

export const ALLOWED_ASSET_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

const VALID_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MAX_FILENAME_LENGTH = 80;

export interface ProjectAssetInfo {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  isNewThisTurn?: boolean;
}

export interface StoredAssetRecord {
  id: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
}

export type AssetLoader = (assetId: string) => Promise<StoredAssetRecord | null>;

const uuidSchema = z.string().uuid();

/**
 * 清洗用户上传图片文件名：剥离路径段与危险字符，限制长度并按 MIME 补全合法扩展名。
 */
export function sanitizeAssetFilename(
  name: string | undefined,
  mimeType: string,
  index: number
): string {
  const defaultExt = MIME_TO_EXT[mimeType] ?? '.png';
  const raw = typeof name === 'string' ? name.trim() : '';

  // Strip directory path segments (both POSIX and Windows)
  const basename = raw.split(/[\\/]/).pop() ?? '';
  // Remove control chars and keep safe characters (alnum, CJK, dot, underscore, hyphen)
  const cleaned = basename
    .replace(/[\0-\x1f\x7f]/g, '')
    .replace(/[^a-zA-Z0-9._\-\u4e00-\u9fa5]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '');

  if (!cleaned) {
    return `image-${index + 1}${defaultExt}`;
  }

  const lastDot = cleaned.lastIndexOf('.');
  let stem = lastDot > 0 ? cleaned.slice(0, lastDot) : cleaned;
  let ext = lastDot > 0 ? cleaned.slice(lastDot).toLowerCase() : '';

  if (!VALID_IMAGE_EXTS.has(ext)) {
    ext = defaultExt;
    stem = stem.replace(/\.+$/, '');
  }

  stem = stem.replace(/^[._-]+|[._-]+$/g, '') || `image-${index + 1}`;
  const maxStemLen = Math.max(1, MAX_FILENAME_LENGTH - ext.length);
  if (stem.length > maxStemLen) {
    stem = stem.slice(0, maxStemLen);
  }

  return `${stem}${ext}`;
}

/**
 * 将项目已上传的图片资源格式化为 Prompt 上下文，清晰区分本轮新增与历史资源。
 */
export function formatProjectAssetsForPrompt(assets: ProjectAssetInfo[]): string {
  if (!assets || assets.length === 0) {
    return '（当前项目暂无已上传图片资源）';
  }

  const formatLine = (asset: ProjectAssetInfo, idx: number) =>
    `${idx + 1}. url="${asset.url}" | filename="${asset.filename}" | mimeType="${asset.mimeType}" | size=${asset.sizeBytes}B`;

  const currentTurn = assets.filter((a) => a.isNewThisTurn);
  const historical = assets.filter((a) => !a.isNewThisTurn);

  const sections: string[] = [];
  if (currentTurn.length > 0) {
    sections.push(
      `【本轮新上传（优先嵌入使用）】\n${currentTurn.map(formatLine).join('\n')}`
    );
  }
  if (historical.length > 0) {
    sections.push(
      `【历史已上传（可复用）】\n${historical.map(formatLine).join('\n')}`
    );
  }
  return sections.join('\n\n');
}

async function defaultAssetLoader(assetId: string): Promise<StoredAssetRecord | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: projectAssets.id,
      mimeType: projectAssets.mimeType,
      dataBase64: projectAssets.dataBase64,
      sizeBytes: projectAssets.sizeBytes,
    })
    .from(projectAssets)
    .where(eq(projectAssets.id, assetId))
    .limit(1);
  return row ?? null;
}

export function createAssetRoutes(loader: AssetLoader = defaultAssetLoader): Hono {
  const router = new Hono();

  const handleAssetRequest = async (c: Context, isHead: boolean) => {
    const assetId = c.req.param('assetId');
    if (!assetId || !uuidSchema.safeParse(assetId).success) {
      return c.json({ code: 'INVALID_ID', message: '无效的资源 ID' }, 400);
    }

    const record = await loader(assetId);
    if (!record) {
      return c.json({ code: 'NOT_FOUND', message: '图片资源不存在' }, 404);
    }

    if (!ALLOWED_ASSET_MIME_TYPES.has(record.mimeType)) {
      return c.json({ code: 'UNSUPPORTED_MEDIA_TYPE', message: '不支持的图片资源类型' }, 415);
    }

    const buffer = Buffer.from(record.dataBase64, 'base64');
    const headers = new Headers({
      'Content-Type': record.mimeType,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Access-Control-Allow-Origin': '*',
    });

    if (isHead) {
      return new Response(null, { status: 200, headers });
    }
    return new Response(buffer, { status: 200, headers });
  };

  router.get('/:assetId', (c) => handleAssetRequest(c, false));
  router.on('HEAD', '/:assetId', (c) => handleAssetRequest(c, true));

  return router;
}

export const assetRoutes = createAssetRoutes();
