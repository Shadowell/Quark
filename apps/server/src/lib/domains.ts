import crypto from 'node:crypto';
import dns from 'node:dns/promises';

export const RESERVED_SUBDOMAIN_SLUGS = new Set([
  'www',
  'api',
  'app',
  'admin',
  'mail',
  'ftp',
  'cdn',
  'static',
  'preview',
  'p',
  'quark',
  'auth',
  'billing',
  'status',
]);

export const SUBDOMAIN_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/;
const FQDN_REGEX = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const IPV4_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const BASE36_CHARS = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * 生成 7 位小写字母/数字短前缀（如 1vzo6ts），满足 SUBDOMAIN_SLUG_REGEX。
 */
export function generateShortPrefix(length = 7): string {
  const safeLen = Math.max(4, Math.min(32, length));
  const bytes = crypto.randomBytes(safeLen);
  let out = '';
  for (let i = 0; i < safeLen; i++) {
    out += BASE36_CHARS[bytes[i]! % BASE36_CHARS.length];
  }
  return out;
}

export type SlugValidationResult =
  | { valid: true; slug: string }
  | { valid: false; code: 'INVALID_SLUG'; message: string };

export function validateSubdomainSlug(raw: string): SlugValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, code: 'INVALID_SLUG', message: '子域名前缀必须是字符串' };
  }
  const slug = raw.trim().toLowerCase();
  if (!SUBDOMAIN_SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      code: 'INVALID_SLUG',
      message: '子域名前缀需为 4–32 位小写字母、数字或连字符，且不能以连字符开头或结尾',
    };
  }
  if (RESERVED_SUBDOMAIN_SLUGS.has(slug)) {
    return {
      valid: false,
      code: 'INVALID_SLUG',
      message: `"${slug}" 为系统保留名称，请换一个前缀`,
    };
  }
  return { valid: true, slug };
}

export type DomainValidationResult =
  | { valid: true; domain: string }
  | { valid: false; code: 'INVALID_DOMAIN'; message: string };

export function validateCustomDomain(raw: string, publishBaseDomain: string): DomainValidationResult {
  if (typeof raw !== 'string') {
    return { valid: false, code: 'INVALID_DOMAIN', message: '域名必须是字符串' };
  }
  let domain = raw.trim().toLowerCase();
  if (!domain) {
    return { valid: false, code: 'INVALID_DOMAIN', message: '请输入自定义域名' };
  }
  if (domain.includes('://') || domain.includes('/') || domain.includes(':') || /\s/.test(domain)) {
    return {
      valid: false,
      code: 'INVALID_DOMAIN',
      message: '请输入纯域名（不要包含协议 https://、端口或路径）',
    };
  }
  domain = domain.replace(/\.+$/, '');
  if (!FQDN_REGEX.test(domain)) {
    return {
      valid: false,
      code: 'INVALID_DOMAIN',
      message: '域名格式无效，请输入完整域名（如 app.example.com）',
    };
  }

  const base = publishBaseDomain.trim().toLowerCase().replace(/\.+$/, '');
  if (domain === base || domain.endsWith(`.${base}`)) {
    return {
      valid: false,
      code: 'INVALID_DOMAIN',
      message: `自定义域名不能使用平台域名 ${base} 及其子域名，请在子域名前缀中修改`,
    };
  }

  return { valid: true, domain };
}

export function buildPublishedUrl(
  slug: string | null | undefined,
  protocol: string,
  publishBaseDomain: string
): string | null {
  if (!slug) return null;
  const proto = protocol.replace(/:\/\//g, '').trim() || 'https';
  const base = publishBaseDomain.trim().toLowerCase().replace(/\.+$/, '');
  return `${proto}://${slug}.${base}`;
}

export function normalizeHostHeader(rawHost: string | undefined): string | null {
  if (!rawHost) return null;
  let host = rawHost.split(',')[0]?.trim().toLowerCase() ?? '';
  if (!host) return null;
  if (host.startsWith('[')) {
    const closeIdx = host.indexOf(']');
    host = closeIdx !== -1 ? host.slice(0, closeIdx + 1) : host;
  } else {
    const colonIdx = host.indexOf(':');
    if (colonIdx !== -1) {
      host = host.slice(0, colonIdx);
    }
  }
  host = host.replace(/\.+$/, '');
  return host || null;
}

export type HostMatch =
  | { kind: 'platform' }
  | { kind: 'subdomain'; slug: string }
  | { kind: 'custom'; domain: string };

/**
 * 判断 HTTP Host 属于平台主站、通配符发布子域还是用户自定义域名。
 */
export function parseHostMatch(rawHost: string | undefined, publishBaseDomain: string): HostMatch {
  const host = normalizeHostHeader(rawHost);
  if (!host) return { kind: 'platform' };

  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host === '::1' ||
    IPV4_REGEX.test(host)
  ) {
    return { kind: 'platform' };
  }

  const base = publishBaseDomain.trim().toLowerCase().replace(/\.+$/, '');
  if (!base || host === base || host === `www.${base}`) {
    return { kind: 'platform' };
  }

  const suffix = `.${base}`;
  if (host.endsWith(suffix)) {
    const label = host.slice(0, -suffix.length);
    if (label && !label.includes('.')) {
      return { kind: 'subdomain', slug: label };
    }
    return { kind: 'custom', domain: host };
  }

  return { kind: 'custom', domain: host };
}

export function evaluateDnsMatch(params: {
  foundCnames: string[];
  foundIps: string[];
  publishBaseDomain: string;
  publishServerIp: string;
}): boolean {
  const base = params.publishBaseDomain.trim().toLowerCase().replace(/\.+$/, '');
  const expectedIp = params.publishServerIp.trim();

  const cnameMatched = params.foundCnames.some((raw) => {
    const cname = raw.trim().toLowerCase().replace(/\.+$/, '');
    return cname === base || cname.endsWith(`.${base}`);
  });
  if (cnameMatched) return true;

  const ipMatched = params.foundIps.some((ip) => ip.trim() === expectedIp);
  return ipMatched;
}

export interface DomainVerifyResult {
  verified: boolean;
  domain: string;
  foundCnames: string[];
  foundIps: string[];
  expected: {
    cname: string;
    aRecord: string;
  };
  message: string;
}

export async function verifyDomainDns(
  domain: string,
  publishBaseDomain: string,
  publishServerIp: string
): Promise<DomainVerifyResult> {
  const [cnameRes, ipv4Res] = await Promise.allSettled([
    dns.resolveCname(domain),
    dns.resolve4(domain),
  ]);

  const foundCnames =
    cnameRes.status === 'fulfilled'
      ? cnameRes.value.map((c) => c.trim().toLowerCase().replace(/\.+$/, ''))
      : [];
  const foundIps = ipv4Res.status === 'fulfilled' ? ipv4Res.value.map((ip) => ip.trim()) : [];

  const verified = evaluateDnsMatch({
    foundCnames,
    foundIps,
    publishBaseDomain,
    publishServerIp,
  });

  const message = verified
    ? 'DNS 验证通过，自定义域名已指向 Quark 服务器'
    : foundCnames.length === 0 && foundIps.length === 0
      ? `暂未解析到 DNS 记录，请添加 CNAME → ${publishBaseDomain} 或 A → ${publishServerIp} 后重试`
      : `当前解析记录与预期不符，请确认指向 CNAME → ${publishBaseDomain} 或 A → ${publishServerIp}`;

  return {
    verified,
    domain,
    foundCnames,
    foundIps,
    expected: {
      cname: publishBaseDomain,
      aRecord: publishServerIp,
    },
    message,
  };
}
