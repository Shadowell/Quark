import { describe, expect, it } from 'vitest';
import {
  ALLOWED_ASSET_MIME_TYPES,
  createAssetRoutes,
  formatProjectAssetsForPrompt,
  sanitizeAssetFilename,
  type StoredAssetRecord,
} from '../routes/assets.js';

// Minimal valid 1x1 transparent PNG
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('sanitizeAssetFilename', () => {
  it('strips directory traversal and dangerous characters', () => {
    expect(sanitizeAssetFilename('../../etc/my logo@2x!.png', 'image/png', 0)).toBe(
      'my_logo_2x.png'
    );
    expect(sanitizeAssetFilename('C:\\Users\\demo\\qrcode.jpg', 'image/jpeg', 0)).toBe(
      'qrcode.jpg'
    );
    expect(sanitizeAssetFilename('..//..', 'image/webp', 2)).toBe('image-3.webp');
  });

  it('appends or replaces invalid extensions according to MIME type', () => {
    expect(sanitizeAssetFilename('logo.svg', 'image/png', 0)).toBe('logo.png');
    expect(sanitizeAssetFilename('miniprogram', 'image/jpeg', 1)).toBe('miniprogram.jpg');
    expect(sanitizeAssetFilename('banner.html', 'image/webp', 0)).toBe('banner.webp');
  });

  it('truncates excessively long filenames while preserving extension', () => {
    const longName = `${'a'.repeat(120)}.png`;
    const result = sanitizeAssetFilename(longName, 'image/png', 0);
    expect(result.length).toBeLessThanOrEqual(80);
    expect(result.endsWith('.png')).toBe(true);
  });
});

describe('formatProjectAssetsForPrompt', () => {
  it('handles empty list cleanly', () => {
    expect(formatProjectAssetsForPrompt([])).toContain('暂无');
  });

  it('distinguishes new-this-turn assets from historical assets with exact URLs', () => {
    const text = formatProjectAssetsForPrompt([
      {
        id: '11111111-1111-1111-1111-111111111111',
        filename: 'qr-new.png',
        mimeType: 'image/png',
        sizeBytes: 1234,
        url: 'https://quark.notenap.com/api/assets/11111111-1111-1111-1111-111111111111',
        isNewThisTurn: true,
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        filename: 'logo-old.webp',
        mimeType: 'image/webp',
        sizeBytes: 5678,
        url: 'https://quark.notenap.com/api/assets/22222222-2222-2222-2222-222222222222',
        isNewThisTurn: false,
      },
    ]);

    expect(text).toContain('本轮新上传');
    expect(text).toContain('历史已上传');
    expect(text).toContain('https://quark.notenap.com/api/assets/11111111-1111-1111-1111-111111111111');
    expect(text).toContain('qr-new.png');
    expect(text).toContain('logo-old.webp');
  });
});

describe('createAssetRoutes', () => {
  const validPngId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const badMimeId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const missingId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

  const store = new Map<string, StoredAssetRecord>([
    [
      validPngId,
      {
        id: validPngId,
        mimeType: 'image/png',
        dataBase64: TINY_PNG_BASE64,
        sizeBytes: Buffer.from(TINY_PNG_BASE64, 'base64').length,
      },
    ],
    [
      badMimeId,
      {
        id: badMimeId,
        mimeType: 'image/svg+xml',
        dataBase64: Buffer.from('<svg></svg>').toString('base64'),
        sizeBytes: 11,
      },
    ],
  ]);

  const app = createAssetRoutes(async (id) => store.get(id) ?? null);

  it('rejects non-UUID ids with 400 and missing ids with 404', async () => {
    const invalidRes = await app.request('/not-a-uuid');
    expect(invalidRes.status).toBe(400);

    const missingRes = await app.request(`/${missingId}`);
    expect(missingRes.status).toBe(404);
  });

  it('blocks disallowed MIME types (e.g., SVG/HTML XSS protection)', async () => {
    expect(ALLOWED_ASSET_MIME_TYPES.has('image/svg+xml')).toBe(false);
    expect(ALLOWED_ASSET_MIME_TYPES.has('text/html')).toBe(false);
    const res = await app.request(`/${badMimeId}`);
    expect(res.status).toBe(415);
  });

  it('serves exact binary PNG on GET with security/CORS/CORP headers and empty body on HEAD', async () => {
    const expectedBytes = Buffer.from(TINY_PNG_BASE64, 'base64');

    const getRes = await app.request(`/${validPngId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('content-type')).toBe('image/png');
    expect(getRes.headers.get('content-length')).toBe(String(expectedBytes.length));
    expect(getRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(getRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(getRes.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(getRes.headers.get('access-control-allow-origin')).toBe('*');

    const actualBytes = Buffer.from(await getRes.arrayBuffer());
    expect(actualBytes.equals(expectedBytes)).toBe(true);

    const headRes = await app.request(`/${validPngId}`, { method: 'HEAD' });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('content-type')).toBe('image/png');
    expect(headRes.headers.get('content-length')).toBe(String(expectedBytes.length));
    expect(headRes.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect((await headRes.arrayBuffer()).byteLength).toBe(0);
  });
});
