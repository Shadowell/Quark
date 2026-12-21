import { describe, expect, it } from 'vitest';
import { assertCanInvoke, calculateCostUsd, QuotaError } from '../services/billing.js';

describe('billing helpers', () => {
  it('bills Gemini 4 thoughtsTokens at output token rate', () => {
    // gemini-helium: $0.50 / 1M input, $3.00 / 1M output+thoughts
    const cost = calculateCostUsd({
      model: 'gemini-helium',
      inputTokens: 1_000_000,
      outputTokens: 500_000,
      thoughtsTokens: 500_000,
      multiplier: 1.0,
    });
    expect(cost).toBe(3.5);
  });

  it('applies billing multiplier cleanly with 6 decimal precision', () => {
    const cost = calculateCostUsd({
      model: 'gemini-helium',
      inputTokens: 2000,
      outputTokens: 1000,
      thoughtsTokens: 500,
      multiplier: 2.0,
    });
    // base: (2000*0.5 + 1500*3.0) / 1e6 = 0.0055 -> *2 = 0.011
    expect(cost).toBe(0.011);
  });

  it('guards zero balance guests with 402 GUEST_QUOTA_EXCEEDED', () => {
    expect(() =>
      assertCanInvoke({ isGuest: true, balanceUsd: '0.000000', byokApiKeyEnc: null })
    ).toThrowError(QuotaError);

    try {
      assertCanInvoke({ isGuest: true, balanceUsd: '0.000000', byokApiKeyEnc: null });
    } catch (err) {
      expect(err).toBeInstanceOf(QuotaError);
      expect((err as QuotaError).status).toBe(402);
      expect((err as QuotaError).code).toBe('GUEST_QUOTA_EXCEEDED');
    }
  });

  it('guards zero balance registered users with 402 QUOTA_EXCEEDED', () => {
    try {
      assertCanInvoke({ isGuest: false, balanceUsd: '0.000000', byokApiKeyEnc: null });
      expect.fail('Expected QuotaError');
    } catch (err) {
      expect(err).toBeInstanceOf(QuotaError);
      expect((err as QuotaError).code).toBe('QUOTA_EXCEEDED');
    }
  });

  it('allows zero balance users when BYOK key is configured', () => {
    expect(() =>
      assertCanInvoke({ isGuest: false, balanceUsd: '0.000000', byokApiKeyEnc: 'enc-key' })
    ).not.toThrow();
    expect(() =>
      assertCanInvoke({ isGuest: true, balanceUsd: '10.000000', byokApiKeyEnc: null })
    ).not.toThrow();
  });
});
