import { describe, expect, it } from 'vitest';
import {
  mergeProjectFiles,
  parseQuarkOutput,
  parseSuggestionsText,
  StreamingQuarkParser,
  validateProjectPath,
} from '../services/parser.js';

describe('validateProjectPath', () => {
  it('accepts valid paths under src/ and index.html', () => {
    expect(validateProjectPath('index.html')).toEqual({ valid: true, normalized: 'index.html' });
    expect(validateProjectPath('./src/App.tsx')).toEqual({ valid: true, normalized: 'src/App.tsx' });
    expect(validateProjectPath('src\\components\\Card.tsx')).toEqual({
      valid: true,
      normalized: 'src/components/Card.tsx',
    });
    expect(validateProjectPath('src/index.css')).toEqual({ valid: true, normalized: 'src/index.css' });
    expect(validateProjectPath('src/data/mock.json')).toEqual({
      valid: true,
      normalized: 'src/data/mock.json',
    });
  });

  it('rejects traversal, absolute paths, and disallowed locations/extensions', () => {
    expect(validateProjectPath('../etc/passwd').valid).toBe(false);
    expect(validateProjectPath('src/../package.json').valid).toBe(false);
    expect(validateProjectPath('/src/App.tsx').valid).toBe(false);
    expect(validateProjectPath('C:\\src\\App.tsx').valid).toBe(false);
    expect(validateProjectPath('package.json').valid).toBe(false);
    expect(validateProjectPath('src/evil.sh').valid).toBe(false);
    expect(validateProjectPath('src/.env').valid).toBe(false);
    expect(validateProjectPath('src/app\0.tsx').valid).toBe(false);
    expect(validateProjectPath('').valid).toBe(false);
    expect(validateProjectPath('src/').valid).toBe(false);
  });
});

describe('StreamingQuarkParser', () => {
  it('parses summary, multiple files, and suggestions across arbitrary chunk boundaries', async () => {
    const payload = [
      'Here is your app:\n',
      '<quark_summary>实现个人记账看板</quark_summary>\n',
      '<quark_file path="src/App.tsx">\nexport default function App() { return <div>Hi</div>; }\n</quark_file>\n',
      '<quark_file path=\'src/components/Total.tsx\'>\n```tsx\nexport function Total() { return <span>100</span>; }\n```\n</quark_file>\n',
      '<quark_suggestions>["增加分类筛选", "导出 CSV 报表", "支持月度预算"]</quark_suggestions>',
    ].join('');

    const started: string[] = [];
    const done: string[] = [];
    let summarySeen = '';
    let suggestionsSeen: string[] = [];

    const parser = new StreamingQuarkParser({
      onSummary: (s) => {
        summarySeen = s;
      },
      onFileStart: (p) => {
        started.push(p);
      },
      onFileDone: (f) => {
        done.push(f.path);
      },
      onSuggestions: (items) => {
        suggestionsSeen = items;
      },
    });

    // Feed 5 chars at a time to stress tag boundary splitting
    for (let i = 0; i < payload.length; i += 5) {
      await parser.feed(payload.slice(i, i + 5));
    }
    const result = await parser.flush();

    expect(summarySeen).toBe('实现个人记账看板');
    expect(result.summary).toBe('实现个人记账看板');
    expect(started).toEqual(['src/App.tsx', 'src/components/Total.tsx']);
    expect(done).toEqual(['src/App.tsx', 'src/components/Total.tsx']);
    expect(result.files).toHaveLength(2);
    expect(result.files[0]?.content).toContain('export default function App()');
    expect(result.files[1]?.content).toBe('export function Total() { return <span>100</span>; }');
    expect(suggestionsSeen).toEqual(['增加分类筛选', '导出 CSV 报表', '支持月度预算']);
    expect(result.rejectedFiles).toHaveLength(0);
  });

  it('blocks traversal paths inside <quark_file> without dropping subsequent valid files', async () => {
    const raw = `
<quark_file path="../secret.txt">bad</quark_file>
<quark_file path="src/server.sh">echo bad</quark_file>
<quark_file path="src/App.tsx">
export default function App() { return null; }
</quark_file>`;

    const result = await parseQuarkOutput(raw);
    expect(result.rejectedFiles).toHaveLength(2);
    expect(result.files).toHaveLength(1);
    expect(result.files[0]?.path).toBe('src/App.tsx');
  });

  it('ignores unclosed truncated <quark_file> tags on flush', async () => {
    const raw = `
<quark_summary>部分输出</quark_summary>
<quark_file path="src/App.tsx">
export default function App() { return <div>ok</div>; }
</quark_file>
<quark_file path="src/Broken.tsx">
export function Broken() { return <div>incomplete`;

    const result = await parseQuarkOutput(raw);
    expect(result.files).toHaveLength(1);
    expect(result.files[0]?.path).toBe('src/App.tsx');
  });
});

describe('parseSuggestionsText & mergeProjectFiles', () => {
  it('parses bullet list suggestions and caps at 3 items', () => {
    const items = parseSuggestionsText('1. 添加暗色主题\n- 增加搜索框\n* 支持排序\n4. 多余项');
    expect(items).toEqual(['添加暗色主题', '增加搜索框', '支持排序']);
  });

  it('merges patched files while preserving untouched base files', () => {
    const base = [
      { path: 'src/App.tsx', content: 'old app' },
      { path: 'src/components/Header.tsx', content: 'header' },
    ];
    const patch = [
      { path: './src/App.tsx', content: 'new app' },
      { path: 'src/components/Footer.tsx', content: 'footer' },
      { path: '../hack.ts', content: 'blocked' },
    ];

    const merged = mergeProjectFiles(base, patch);
    expect(merged).toEqual([
      { path: 'src/App.tsx', content: 'new app' },
      { path: 'src/components/Footer.tsx', content: 'footer' },
      { path: 'src/components/Header.tsx', content: 'header' },
    ]);
  });
});
