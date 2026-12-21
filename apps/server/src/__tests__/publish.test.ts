import { describe, expect, it } from 'vitest';
import {
  buildPublishedUrl,
  evaluateDnsMatch,
  generateShortPrefix,
  normalizeHostHeader,
  parseHostMatch,
  RESERVED_SUBDOMAIN_SLUGS,
  validateCustomDomain,
  validateSubdomainSlug,
} from '../lib/domains.js';
import { resolveManualSavePlan } from '../routes/chat.js';
import { bundleApp } from '../services/bundler.js';

describe('subdomain slug generation & validation', () => {
  it('generates valid 7-char lowercase alphanumeric prefixes', () => {
    for (let i = 0; i < 20; i++) {
      const slug = generateShortPrefix();
      expect(slug).toMatch(/^[a-z0-9]{7}$/);
      expect(validateSubdomainSlug(slug)).toEqual({ valid: true, slug });
    }
  });

  it('accepts valid custom prefixes and normalizes case', () => {
    expect(validateSubdomainSlug('My-App-2026')).toEqual({ valid: true, slug: 'my-app-2026' });
    expect(validateSubdomainSlug('1vzo6ts')).toEqual({ valid: true, slug: '1vzo6ts' });
    expect(validateSubdomainSlug('ab12')).toEqual({ valid: true, slug: 'ab12' });
  });

  it('rejects invalid formats and edge hyphens', () => {
    expect(validateSubdomainSlug('abc').valid).toBe(false); // too short (<4)
    expect(validateSubdomainSlug('-abc1').valid).toBe(false);
    expect(validateSubdomainSlug('abc1-').valid).toBe(false);
    expect(validateSubdomainSlug('foo_bar').valid).toBe(false);
    expect(validateSubdomainSlug('foo.bar').valid).toBe(false);
    expect(validateSubdomainSlug('a'.repeat(33)).valid).toBe(false);
  });

  it('rejects all reserved subdomain words', () => {
    for (const word of RESERVED_SUBDOMAIN_SLUGS) {
      const res = validateSubdomainSlug(word);
      // Either caught by length (<4 like www/api/app/p/ftp/cdn) or reserved word list
      expect(res.valid).toBe(false);
    }
    const adminRes = validateSubdomainSlug('admin');
    expect(adminRes.valid).toBe(false);
    if (!adminRes.valid) {
      expect(adminRes.code).toBe('INVALID_SLUG');
      expect(adminRes.message).toContain('保留');
    }
  });
});

describe('host parsing & custom domain validation', () => {
  const baseDomain = 'quark.notenap.com';

  it('strips ports and classifies platform vs subdomain vs custom domains', () => {
    expect(normalizeHostHeader('1VZO6TS.QUARK.NOTENAP.COM:443')).toBe('1vzo6ts.quark.notenap.com');
    expect(normalizeHostHeader('localhost:3001')).toBe('localhost');

    expect(parseHostMatch('quark.notenap.com', baseDomain)).toEqual({ kind: 'platform' });
    expect(parseHostMatch('quark.notenap.com:443', baseDomain)).toEqual({ kind: 'platform' });
    expect(parseHostMatch('www.quark.notenap.com', baseDomain)).toEqual({ kind: 'platform' });
    expect(parseHostMatch('127.0.0.1:3001', baseDomain)).toEqual({ kind: 'platform' });
    expect(parseHostMatch('localhost:3001', baseDomain)).toEqual({ kind: 'platform' });

    expect(parseHostMatch('1vzo6ts.quark.notenap.com', baseDomain)).toEqual({
      kind: 'subdomain',
      slug: '1vzo6ts',
    });
    expect(parseHostMatch('my-tracker.quark.notenap.com:443', baseDomain)).toEqual({
      kind: 'subdomain',
      slug: 'my-tracker',
    });

    expect(parseHostMatch('app.example.com', baseDomain)).toEqual({
      kind: 'custom',
      domain: 'app.example.com',
    });
    expect(parseHostMatch('a.b.quark.notenap.com', baseDomain)).toEqual({
      kind: 'custom',
      domain: 'a.b.quark.notenap.com',
    });
  });

  it('validates custom domain FQDN and forbids platform base/subdomains', () => {
    expect(validateCustomDomain(' App.Example.COM. ', baseDomain)).toEqual({
      valid: true,
      domain: 'app.example.com',
    });
    expect(validateCustomDomain('https://app.example.com', baseDomain).valid).toBe(false);
    expect(validateCustomDomain('app.example.com/path', baseDomain).valid).toBe(false);
    expect(validateCustomDomain('quark.notenap.com', baseDomain).valid).toBe(false);
    expect(validateCustomDomain('sub.quark.notenap.com', baseDomain).valid).toBe(false);
    expect(validateCustomDomain('not-a-domain', baseDomain).valid).toBe(false);
  });

  it('evaluates CNAME and A record DNS verification matches', () => {
    expect(
      evaluateDnsMatch({
        foundCnames: ['quark.notenap.com.'],
        foundIps: [],
        publishBaseDomain: 'quark.notenap.com',
        publishServerIp: '203.0.113.10',
      })
    ).toBe(true);

    expect(
      evaluateDnsMatch({
        foundCnames: ['edge.quark.notenap.com'],
        foundIps: [],
        publishBaseDomain: 'quark.notenap.com',
        publishServerIp: '203.0.113.10',
      })
    ).toBe(true);

    expect(
      evaluateDnsMatch({
        foundCnames: [],
        foundIps: ['203.0.113.10'],
        publishBaseDomain: 'quark.notenap.com',
        publishServerIp: '203.0.113.10',
      })
    ).toBe(true);

    expect(
      evaluateDnsMatch({
        foundCnames: ['other.host.com'],
        foundIps: ['1.2.3.4'],
        publishBaseDomain: 'quark.notenap.com',
        publishServerIp: '203.0.113.10',
      })
    ).toBe(false);
  });

  it('builds published wildcard URL cleanly', () => {
    expect(buildPublishedUrl('1vzo6ts', 'https', 'quark.notenap.com')).toBe(
      'https://1vzo6ts.quark.notenap.com'
    );
    expect(buildPublishedUrl(null, 'https', 'quark.notenap.com')).toBeNull();
  });

  it('bundler prefers window.location.origin when on http(s) and falls back cleanly', async () => {
    const res = await bundleApp({
      projectId: '99999999-9999-9999-9999-999999999999',
      appToken: 'qapp_tok',
      apiBase: 'https://quark.notenap.com',
      files: [{ path: 'src/App.tsx', content: 'export default function App() { return <div>ok</div>; }' }],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.html).toContain('window.location.origin !== "null"');
    expect(res.html).toContain('apiBase = window.location.origin');
    expect(res.html).toContain('https://quark.notenap.com');
  });
});

describe('resolveManualSavePlan', () => {
  it('forks a new version and advances currentVersionId when saving edits on a published version that builds cleanly', () => {
    const plan = resolveManualSavePlan({
      publishedVersionId: 'ver-1',
      currentVersionId: 'ver-1',
      targetVersionId: 'ver-1',
      targetVersionNum: 1,
      buildOk: true,
    });
    expect(plan).toEqual({
      forkNewVersion: true,
      updateCurrentVersionId: true,
      summary: '手动编辑代码（基于 v1）',
    });
  });

  it('forks a draft version without advancing currentVersionId when editing a published version fails to compile', () => {
    const plan = resolveManualSavePlan({
      publishedVersionId: 'ver-1',
      currentVersionId: 'ver-1',
      targetVersionId: 'ver-1',
      targetVersionNum: 1,
      buildOk: false,
    });
    expect(plan).toEqual({
      forkNewVersion: true,
      updateCurrentVersionId: false,
      summary: '手动编辑代码（基于 v1）',
    });
  });

  it('updates unpublished draft versions in place and syncs currentVersionId only on successful build', () => {
    expect(
      resolveManualSavePlan({
        publishedVersionId: 'ver-1',
        currentVersionId: 'ver-1',
        targetVersionId: 'ver-2',
        targetVersionNum: 2,
        buildOk: true,
      })
    ).toEqual({
      forkNewVersion: false,
      updateCurrentVersionId: true,
      summary: null,
    });

    expect(
      resolveManualSavePlan({
        publishedVersionId: 'ver-1',
        currentVersionId: 'ver-1',
        targetVersionId: 'ver-2',
        targetVersionNum: 2,
        buildOk: false,
      })
    ).toEqual({
      forkNewVersion: false,
      updateCurrentVersionId: false,
      summary: null,
    });

    expect(
      resolveManualSavePlan({
        publishedVersionId: null,
        currentVersionId: 'ver-2',
        targetVersionId: 'ver-2',
        targetVersionNum: 2,
        buildOk: true,
      })
    ).toEqual({
      forkNewVersion: false,
      updateCurrentVersionId: false,
      summary: null,
    });
  });
});
