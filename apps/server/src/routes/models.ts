import { Hono } from 'hono';
import { getEnv } from '../config/env.js';
import { parseEnabledModels, STYLE_PRESETS, THINKING_LEVELS } from '../config/models.js';

export const modelsRoutes = new Hono();

modelsRoutes.get('/models', (c) => {
  const env = getEnv();
  const models = parseEnabledModels(env.ENABLED_GEMINI_MODELS, env.DEFAULT_MODEL);
  return c.json({
    provider: 'google-gemini',
    defaultModel: env.DEFAULT_MODEL,
    defaultThinkingLevel: env.DEFAULT_THINKING_LEVEL,
    defaultStylePreset: 'auto',
    models,
    thinkingLevels: THINKING_LEVELS,
    stylePresets: STYLE_PRESETS,
  });
});
