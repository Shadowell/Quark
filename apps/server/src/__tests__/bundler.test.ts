import { describe, expect, it } from 'vitest';
import { bundleApp } from '../services/bundler.js';

describe('bundleApp', () => {
  it('compiles multi-file React 19 + TSX + CSS with @/ alias into self-contained HTML', async () => {
    const result = await bundleApp({
      projectId: '11111111-1111-1111-1111-111111111111',
      appToken: 'qapp_test_token_123',
      apiBase: 'https://quark.example.com/',
      title: '记账看板',
      files: [
        {
          path: 'index.html',
          content: '<!doctype html><html><head><title>我的记账看板</title></head><body><div id="root"></div></body></html>',
        },
        {
          path: 'src/index.css',
          content: '@import "tailwindcss";\n.card-accent { border-left: 3px solid #2563eb; }',
        },
        {
          path: 'src/components/Badge.tsx',
          content: `import { Check } from 'lucide-react';
export function Badge({ label }: { label: string }) {
  return <span className="card-accent"><Check size={14} />{label}</span>;
}`,
        },
        {
          path: 'src/App.tsx',
          content: `import { useState } from 'react';
import { Badge } from '@/components/Badge';

export default function App() {
  const [count, setCount] = useState(0);
  const literal = '</script><script>alert(1)</script>';
  return (
    <main data-test={literal}>
      <Badge label={\`已记录 \${count} 笔\`} />
      <button onClick={() => setCount((c) => c + 1)}>+1</button>
    </main>
  );
}`,
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.html).toContain('<title>我的记账看板</title>');
    expect(result.html).toContain('type="importmap"');
    expect(result.html).toContain('https://esm.sh/react@19.1.0');
    expect(result.html).toContain('https://esm.sh/lucide-react@0.511.0');
    const importMapMatch = /<script type="importmap">([\s\S]*?)<\/script>/.exec(result.html);
    expect(importMapMatch).not.toBeNull();
    const importMap = JSON.parse(importMapMatch![1]!) as { imports: Record<string, string> };
    expect(importMap.imports['lucide-react']).toBe(
      'https://esm.sh/lucide-react@0.511.0?bundle&external=react&deps=react@19.1.0'
    );
    expect(importMap.imports.recharts).toBe(
      'https://esm.sh/recharts@2.15.3?bundle&external=react,react-dom&deps=react@19.1.0,react-dom@19.1.0'
    );
    expect(importMap.imports['framer-motion']).toBe(
      'https://esm.sh/framer-motion@12.43.0?bundle&external=react,react-dom&deps=react@19.1.0,react-dom@19.1.0'
    );
    expect(result.html).toContain('https://cdn.tailwindcss.com');
    expect(result.html).toContain('QUARK_RUNTIME_ERROR');
    expect(result.html).toContain('__QUARK_APP__');
    expect(result.html).toContain('qapp_test_token_123');
    expect(result.html).toContain('https://quark.example.com');
    expect(result.html).toContain('.card-accent');
    // Must NEVER inject window.quarkDB
    expect(result.html).not.toContain('quarkDB');
    // Must escape closing script tag inside inlined bundle
    expect(result.html).toContain('<\\/script>');
  });

  it('supports named App export in src/App.tsx', async () => {
    const result = await bundleApp({
      projectId: '22222222-2222-2222-2222-222222222222',
      appToken: 'qapp_named',
      files: [
        {
          path: 'src/App.tsx',
          content: 'export function App() { return <h1>Named Export</h1>; }',
        },
      ],
    });
    expect(result.ok).toBe(true);
  });

  it('returns structured error details on TSX syntax errors', async () => {
    const result = await bundleApp({
      projectId: '33333333-3333-3333-3333-333333333333',
      appToken: 'qapp_broken',
      files: [
        {
          path: 'src/App.tsx',
          content: 'export default function App() { return <div>unclosed; }',
        },
      ],
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.error).toContain('src/App.tsx');
  });

  it('returns structured error when src/App.tsx is missing or imports unsupported packages', async () => {
    const missingEntry = await bundleApp({
      projectId: '44444444-4444-4444-4444-444444444444',
      appToken: 'qapp_missing',
      files: [{ path: 'src/Other.tsx', content: 'export const x = 1;' }],
    });
    expect(missingEntry.ok).toBe(false);

    const unsupportedPkg = await bundleApp({
      projectId: '55555555-5555-5555-5555-555555555555',
      appToken: 'qapp_badpkg',
      files: [
        {
          path: 'src/App.tsx',
          content: `import foo from 'non-existent-pkg';\nexport default function App() { return <div>{String(foo)}</div>; }`,
        },
      ],
    });
    expect(unsupportedPkg.ok).toBe(false);
    if (unsupportedPkg.ok) return;
    expect(unsupportedPkg.error).toContain('non-existent-pkg');
  });
});
