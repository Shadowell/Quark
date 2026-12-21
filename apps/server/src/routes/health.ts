import { Hono } from 'hono';
import { getPool } from '../db/index.js';

export const healthRoutes = new Hono();

healthRoutes.get('/health', async (c) => {
  try {
    await getPool().query('SELECT 1');
    return c.json({ ok: true, service: 'quark', database: 'postgresql' });
  } catch (err) {
    return c.json(
      {
        ok: false,
        service: 'quark',
        database: 'unreachable',
        error: err instanceof Error ? err.message : 'Unknown DB error',
      },
      503
    );
  }
});
