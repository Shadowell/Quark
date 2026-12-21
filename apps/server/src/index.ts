import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { getEnv, isProd } from './config/env.js';
import { closeDb } from './db/index.js';
import { ensureSchema } from './db/migrate.js';
import { parseHostMatch } from './lib/domains.js';
import { appDataRoutes } from './routes/appData.js';
import { assetRoutes } from './routes/assets.js';
import { authRoutes } from './routes/auth.js';
import { billingRoutes } from './routes/billing.js';
import { chatRoutes } from './routes/chat.js';
import { healthRoutes } from './routes/health.js';
import { modelsRoutes } from './routes/models.js';
import { previewRoutes, servePublishedProject } from './routes/preview.js';
import { projectRoutes } from './routes/projects.js';
import { QuotaError } from './services/billing.js';

export function createApp(): Hono {
  const app = new Hono();

  app.use('*', logger());

  // 允许无 allow-same-origin 沙箱 iframe（Origin: null）通过 X-App-Token 跨域调用云端数据 API
  app.use(
    '/api/apps/*',
    cors({
      origin: '*',
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'X-App-Token'],
      maxAge: 600,
    })
  );

  app.route('/api', healthRoutes);
  app.route('/api/apps', appDataRoutes);
  app.route('/api/assets', assetRoutes);

  // 通配符发布子域名（<slug>.quark.notenap.com）与自定义域名分发
  // 位于 /api/apps/* 与 /api/health 之后、SPA 静态资源托管之前
  app.use('*', async (c, next) => {
    const reqPath = c.req.path;
    if (reqPath.startsWith('/api/')) {
      await next();
      return;
    }
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      await next();
      return;
    }
    const env = getEnv();
    const rawHost = c.req.header('x-forwarded-host') || c.req.header('host');
    const match = parseHostMatch(rawHost, env.PUBLISH_BASE_DOMAIN);
    if (match.kind === 'platform') {
      await next();
      return;
    }
    if (match.kind === 'subdomain') {
      return servePublishedProject(c, { kind: 'slug', value: match.slug });
    }
    return servePublishedProject(c, { kind: 'customDomain', value: match.domain });
  });

  app.route('/api', modelsRoutes);
  app.route('/api/auth', authRoutes);
  app.route('/api/billing', billingRoutes);
  app.route('/api/projects', projectRoutes);
  app.route('/api/projects', chatRoutes);
  app.route('/', previewRoutes);

  app.onError((err, c) => {
    if (err instanceof QuotaError) {
      return c.json({ code: err.code, message: err.message }, 402);
    }
    console.error('[Quark Server Error]', err);
    return c.json(
      {
        code: 'INTERNAL_ERROR',
        message: isProd() ? '服务器内部错误，请稍后重试' : err.message,
      },
      500
    );
  });

  app.notFound((c) => {
    if (c.req.path.startsWith('/api/')) {
      return c.json({ code: 'NOT_FOUND', message: '接口不存在' }, 404);
    }
    return c.text('Not Found', 404);
  });

  // 生产环境由单进程统一托管前端构建产物（SPA fallback）
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const webDistDir = resolve(currentDir, '../../web/dist');
  const indexHtmlPath = join(webDistDir, 'index.html');

  if (existsSync(indexHtmlPath)) {
    const indexHtml = readFileSync(indexHtmlPath, 'utf-8');
    app.use('/*', serveStatic({ root: webDistDir }));
    app.get('*', (c) => {
      if (c.req.path.startsWith('/api/')) {
        return c.json({ code: 'NOT_FOUND', message: '接口不存在' }, 404);
      }
      return c.html(indexHtml);
    });
  }

  return app;
}

const isMainModule =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const env = getEnv();
  const app = createApp();

  ensureSchema()
    .then(() => {
      console.log('[Quark] PostgreSQL schema ensured.');
      const server = serve(
        {
          fetch: app.fetch,
          port: env.PORT,
        },
        (info) => {
          console.log(`[Quark] Server listening on http://0.0.0.0:${info.port}`);
        }
      );

      const shutdown = async () => {
        server.close();
        await closeDb();
        process.exit(0);
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    })
    .catch((err) => {
      console.error('[Quark] Failed to initialize database schema:', err);
      process.exit(1);
    });
}
