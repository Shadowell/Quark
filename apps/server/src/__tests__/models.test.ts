import { describe, expect, it } from 'vitest';
import {
  getModelPrice,
  getStylePreset,
  isValidStylePreset,
  isValidThinkingLevel,
  parseEnabledModels,
  STYLE_PRESETS,
  THINKING_LEVELS,
} from '../config/models.js';

describe('model registry', () => {
  it('exposes gemini-helium as default and all Gemini 4 choices', () => {
    const models = parseEnabledModels(
      'gemini-helium,gemini-4-hydrogen,gemini-4-carbon,gemini-4-neon',
      'gemini-helium'
    );
    expect(models.map((m) => m.id)).toEqual([
      'gemini-helium',
      'gemini-4-hydrogen',
      'gemini-4-carbon',
      'gemini-4-neon',
    ]);
    expect(models.find((m) => m.id === 'gemini-helium')?.isDefault).toBe(true);
    expect(models.find((m) => m.id === 'gemini-4-carbon')?.isDefault).toBe(false);
  });

  it('deduplicates and falls back cleanly for custom model ids', () => {
    const models = parseEnabledModels('gemini-helium, custom-gemini, gemini-helium', 'custom-gemini');
    expect(models).toHaveLength(2);
    expect(models[1]?.isDefault).toBe(true);
    expect(getModelPrice('custom-gemini').outputPricePer1M).toBeGreaterThan(0);
  });

  it('validates thinking levels and style presets', () => {
    expect(THINKING_LEVELS.map((l) => l.id)).toEqual(['minimal', 'low', 'medium', 'high', 'xhigh']);
    expect(isValidThinkingLevel('medium')).toBe(true);
    expect(isValidThinkingLevel('ultra')).toBe(false);

    expect(STYLE_PRESETS.map((p) => p.id)).toEqual([
      'auto',
      'luxury',
      'flagship',
      'ev_future',
      'pro_cinema',
      'clean',
    ]);
    expect(isValidStylePreset('luxury')).toBe(true);
    expect(isValidStylePreset('flagship')).toBe(true);
    expect(isValidStylePreset('ev_future')).toBe(true);
    expect(isValidStylePreset('pro_cinema')).toBe(true);
    expect(isValidStylePreset('clean')).toBe(true);
    expect(isValidStylePreset('unknown')).toBe(false);
    expect(getStylePreset('unknown').id).toBe('auto');
  });
});
