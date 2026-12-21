import path from 'node:path';
import * as esbuild from 'esbuild';

export interface VirtualFile {
  path: string;
  content: string;
}

export interface BundleOptions {
  projectId: string;
  appToken: string;
  apiBase?: string;
  title?: string;
  files: VirtualFile[];
}

export interface BundleErrorDetail {
  file: string;
  line: number;
  column: number;
  text: string;
}

export type BundleResult =
  | {
      ok: true;
      html: string;
      warnings: string[];
    }
  | {
      ok: false;
      error: string;
      errors: BundleErrorDetail[];
    };

const VIRTUAL_ENTRY_ID = '__quark_entry__.tsx';
const VIRTUAL_NAMESPACE = 'quark-vfs';

const IMPORT_MAP: Record<string, string> = {
  react: 'https://esm.sh/react@19.1.0',
  'react/': 'https://esm.sh/react@19.1.0/',
  'react/jsx-runtime': 'https://esm.sh/react@19.1.0/jsx-runtime',
  'react/jsx-dev-runtime': 'https://esm.sh/react@19.1.0/jsx-dev-runtime',
  'react-dom': 'https://esm.sh/react-dom@19.1.0',
  'react-dom/': 'https://esm.sh/react-dom@19.1.0/',
  'react-dom/client': 'https://esm.sh/react-dom@19.1.0/client?deps=react@19.1.0',
  'lucide-react': 'https://esm.sh/lucide-react@0.511.0?bundle&external=react&deps=react@19.1.0',
  recharts: 'https://esm.sh/recharts@2.15.3?bundle&external=react,react-dom&deps=react@19.1.0,react-dom@19.1.0',
  clsx: 'https://esm.sh/clsx@2.1.1',
  'tailwind-merge': 'https://esm.sh/tailwind-merge@3.3.0',
  'date-fns': 'https://esm.sh/date-fns@4.1.0',
  'framer-motion': 'https://esm.sh/framer-motion@12.43.0?bundle&external=react,react-dom&deps=react@19.1.0,react-dom@19.1.0',
};

export const SUPPORTED_PACKAGES = Object.keys(IMPORT_MAP).filter((k) => !k.endsWith('/'));

const EXACT_EXTERNALS = new Set(Object.keys(IMPORT_MAP));
const PREFIX_EXTERNALS = Object.keys(IMPORT_MAP).filter((k) => k.endsWith('/'));

function isExternalPackage(specifier: string): boolean {
  if (EXACT_EXTERNALS.has(specifier)) return true;
  return PREFIX_EXTERNALS.some((prefix) => specifier.startsWith(prefix));
}

function normalizeVirtualPath(filePath: string): string {
  return filePath.trim().replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '');
}

const RESOLVE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js', '.css', '.json', '.svg'];

function resolveInVirtualFs(
  specifier: string,
  importerPath: string,
  fileMap: Map<string, string>
): string | null {
  let candidateBase: string;
  if (specifier.startsWith('@/')) {
    candidateBase = `src/${specifier.slice(2)}`;
  } else if (specifier.startsWith('./') || specifier.startsWith('../')) {
    const baseDir = importerPath ? path.posix.dirname(importerPath) : '.';
    candidateBase = path.posix.normalize(path.posix.join(baseDir, specifier));
  } else if (specifier.startsWith('src/')) {
    candidateBase = path.posix.normalize(specifier);
  } else {
    return null;
  }

  if (candidateBase.startsWith('../')) return null;

  const normalized = normalizeVirtualPath(candidateBase);
  if (fileMap.has(normalized)) return normalized;

  for (const ext of RESOLVE_EXTENSIONS) {
    const withExt = `${normalized}${ext}`;
    if (fileMap.has(withExt)) return withExt;
  }

  for (const ext of RESOLVE_EXTENSIONS) {
    const indexFile = `${normalized}/index${ext}`;
    if (fileMap.has(indexFile)) return indexFile;
  }

  return null;
}

function loaderForPath(filePath: string): esbuild.Loader {
  const ext = path.posix.extname(filePath).toLowerCase();
  switch (ext) {
    case '.tsx':
      return 'tsx';
    case '.ts':
      return 'ts';
    case '.jsx':
      return 'jsx';
    case '.js':
      return 'js';
    case '.css':
      return 'css';
    case '.json':
      return 'json';
    case '.svg':
      return 'text';
    default:
      return 'text';
  }
}

/**
 * 去除 Tailwind Play CDN 运行时处理的指令，避免 esbuild CSS bundler 报错。
 */
function preprocessCss(css: string): string {
  return css
    .replace(/@import\s+(?:url\()?['"]tailwindcss(?:\/[^'"]*)?['"]\)?\s*;?/gi, '')
    .replace(/@tailwind\s+(?:base|components|utilities|variants)\s*;?/gi, '')
    .replace(/@theme\s*\{[\s\S]*?\}/gi, '');
}

function escapeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

function escapeInlineStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function extractTitleFromHtml(htmlContent?: string, fallback?: string): string {
  if (htmlContent) {
    const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(htmlContent);
    if (match && match[1]?.trim()) {
      return match[1].trim();
    }
  }
  return fallback?.trim() || 'Quark App';
}

function buildEntrySource(fileMap: Map<string, string>): string {
  const cssImport = fileMap.has('src/index.css') ? `import './src/index.css';\n` : '';
  return `import React from 'react';
import { createRoot } from 'react-dom/client';
${cssImport}import * as AppModule from './src/App';

const RootComponent: React.ComponentType | undefined =
  (AppModule as Record<string, unknown>).default as React.ComponentType | undefined ??
  (AppModule as Record<string, unknown>).App as React.ComponentType | undefined;

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class QuarkErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || String(error) };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    try {
      window.parent?.postMessage(
        {
          type: 'QUARK_RUNTIME_ERROR',
          payload: {
            message: error?.message || String(error),
            stack: [error?.stack || '', info?.componentStack || ''].filter(Boolean).join('\\n'),
            source: 'ReactErrorBoundary',
            timestamp: Date.now(),
          },
        },
        '*'
      );
    } catch {
      // ignore postMessage failures
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        {
          style: {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            padding: '24px',
            margin: '24px auto',
            maxWidth: '560px',
            borderRadius: '12px',
            border: '1px solid #fecaca',
            backgroundColor: '#fef2f2',
            color: '#991b1b',
          },
        },
        React.createElement('h2', { style: { fontSize: '16px', fontWeight: 600, marginBottom: '8px' } }, '应用渲染异常'),
        React.createElement('pre', { style: { fontSize: '13px', whiteSpace: 'pre-wrap', margin: 0 } }, this.state.message)
      );
    }
    return this.props.children;
  }
}

let rootEl = document.getElementById('root');
if (!rootEl) {
  rootEl = document.createElement('div');
  rootEl.id = 'root';
  document.body.appendChild(rootEl);
}

if (!RootComponent) {
  throw new Error('src/App.tsx must export a default component or named App component');
}

createRoot(rootEl).render(
  React.createElement(
    React.StrictMode,
    null,
    React.createElement(QuarkErrorBoundary, null, React.createElement(RootComponent))
  )
);
`;
}

function buildHtmlDocument(params: {
  title: string;
  jsCode: string;
  cssCode: string;
  projectId: string;
  appToken: string;
  apiBase: string;
}): string {
  const safeApiBase = params.apiBase.replace(/\/+$/, '');
  const importMapJson = escapeJsonForScript({ imports: IMPORT_MAP });

  const errorReporterScript = `(function(){
  function report(payload) {
    try {
      window.parent && window.parent.postMessage({ type: "QUARK_RUNTIME_ERROR", payload: payload }, "*");
    } catch (_) {}
  }
  window.addEventListener("error", function(event) {
    var err = event.error;
    report({
      message: event.message || (err && err.message) || "Unknown runtime error",
      source: event.filename || "",
      lineno: event.lineno || 0,
      colno: event.colno || 0,
      stack: (err && err.stack) || "",
      timestamp: Date.now()
    });
  });
  window.addEventListener("unhandledrejection", function(event) {
    var reason = event.reason;
    var msg = reason instanceof Error ? reason.message : String(reason);
    report({
      message: "Unhandled Promise Rejection: " + msg,
      source: "unhandledrejection",
      lineno: 0,
      colno: 0,
      stack: reason instanceof Error ? (reason.stack || "") : "",
      timestamp: Date.now()
    });
  });
})();`;

  const configScript = `(function(){
  var apiBase = ${escapeJsonForScript(safeApiBase)};
  try {
    if (typeof window !== "undefined" && window.location && /^https?:$/.test(window.location.protocol) && window.location.origin && window.location.origin !== "null") {
      apiBase = window.location.origin;
    }
  } catch (_) {}
  Object.defineProperty(window, "__QUARK_APP__", {
    value: Object.freeze({
      projectId: ${escapeJsonForScript(params.projectId)},
      appToken: ${escapeJsonForScript(params.appToken)},
      apiBase: apiBase
    }),
    writable: false,
    configurable: false,
    enumerable: true
  });
})();`;

  const styleBlock = params.cssCode.trim()
    ? `\n  <style>${escapeInlineStyle(params.cssCode)}</style>`
    : '';

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
  <script>${errorReporterScript}</script>
  <script>${configScript}</script>
  <script type="importmap">${importMapJson}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;600;700&family=Noto+Serif+SC:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;600;700&family=Noto+Serif+SC:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap" /></noscript>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    html, body, #root { min-height: 100%; }
    body { margin: 0; font-family: "Inter", "Noto Sans SC", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
    .font-serif { font-family: "Playfair Display", "Noto Serif SC", Georgia, "Times New Roman", serif; }
  </style>${styleBlock}
</head>
<body>
  <div id="root"></div>
  <script type="module">
${escapeInlineScript(params.jsCode)}
  </script>
</body>
</html>`;
}

function findEntryAppFile(fileMap: Map<string, string>): string | null {
  const candidates = ['src/App.tsx', 'src/App.ts', 'src/App.jsx', 'src/App.js'];
  for (const candidate of candidates) {
    if (fileMap.has(candidate)) return candidate;
  }
  return null;
}

/**
 * 在内存中通过 esbuild 虚拟文件系统将多文件 React 19 + TSX + CSS 打包为自包含 HTML。
 */
export async function bundleApp(options: BundleOptions): Promise<BundleResult> {
  const fileMap = new Map<string, string>();
  for (const file of options.files) {
    const normalized = normalizeVirtualPath(file.path);
    if (normalized) {
      fileMap.set(normalized, file.content);
    }
  }

  if (!findEntryAppFile(fileMap)) {
    const errorMsg = '缺少入口文件 src/App.tsx';
    return {
      ok: false,
      error: errorMsg,
      errors: [{ file: 'src/App.tsx', line: 1, column: 1, text: errorMsg }],
    };
  }

  const virtualFsPlugin: esbuild.Plugin = {
    name: 'quark-vfs',
    setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => {
        if (args.path === VIRTUAL_ENTRY_ID) {
          return { path: VIRTUAL_ENTRY_ID, namespace: VIRTUAL_NAMESPACE };
        }

        if (isExternalPackage(args.path)) {
          return { path: args.path, external: true };
        }

        const importer = args.importer === VIRTUAL_ENTRY_ID ? '' : args.importer;
        const resolved = resolveInVirtualFs(args.path, importer, fileMap);
        if (resolved) {
          return { path: resolved, namespace: VIRTUAL_NAMESPACE };
        }

        if (
          args.path.startsWith('./') ||
          args.path.startsWith('../') ||
          args.path.startsWith('@/') ||
          args.path.startsWith('src/')
        ) {
          return {
            errors: [
              {
                text: `找不到模块 "${args.path}"（引用自 ${importer || '入口'}）`,
              },
            ],
          };
        }

        return {
          errors: [
            {
              text: `不支持的依赖包 "${args.path}"。请仅使用预置包：${SUPPORTED_PACKAGES.join(', ')}`,
            },
          ],
        };
      });

      build.onLoad({ filter: /.*/, namespace: VIRTUAL_NAMESPACE }, (args) => {
        if (args.path === VIRTUAL_ENTRY_ID) {
          return {
            contents: buildEntrySource(fileMap),
            loader: 'tsx',
          };
        }

        const content = fileMap.get(args.path);
        if (content === undefined) {
          return {
            errors: [{ text: `虚拟文件不存在：${args.path}` }],
          };
        }

        const loader = loaderForPath(args.path);
        return {
          contents: loader === 'css' ? preprocessCss(content) : content,
          loader,
        };
      });
    },
  };

  try {
    const result = await esbuild.build({
      entryPoints: [VIRTUAL_ENTRY_ID],
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'browser',
      target: ['es2022'],
      jsx: 'automatic',
      outdir: 'out',
      treeShaking: true,
      minify: false,
      logLevel: 'silent',
      plugins: [virtualFsPlugin],
    });

    const jsOutput = result.outputFiles.find((f) => f.path.endsWith('.js'));
    const cssOutput = result.outputFiles.find((f) => f.path.endsWith('.css'));

    const title = extractTitleFromHtml(fileMap.get('index.html'), options.title);
    const html = buildHtmlDocument({
      title,
      jsCode: jsOutput?.text ?? '',
      cssCode: cssOutput?.text ?? '',
      projectId: options.projectId,
      appToken: options.appToken,
      apiBase: options.apiBase ?? '',
    });

    return {
      ok: true,
      html,
      warnings: result.warnings.map((w) => w.text),
    };
  } catch (err) {
    const buildFailure = err as esbuild.BuildFailure;
    const rawErrors = Array.isArray(buildFailure?.errors) ? buildFailure.errors : [];
    const errors: BundleErrorDetail[] =
      rawErrors.length > 0
        ? rawErrors.map((e) => ({
            file: e.location?.file || 'unknown',
            line: e.location?.line ?? 0,
            column: e.location?.column ?? 0,
            text: e.text,
          }))
        : [
            {
              file: 'unknown',
              line: 0,
              column: 0,
              text: err instanceof Error ? err.message : String(err),
            },
          ];

    const summary = errors
      .map((e) => (e.line > 0 ? `${e.file}:${e.line}:${e.column}: ${e.text}` : `${e.file}: ${e.text}`))
      .join('\n');

    return {
      ok: false,
      error: summary,
      errors,
    };
  }
}

export function buildErrorHtmlPage(title: string, errorMessage: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0f172a;
      color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      max-width: 680px;
      width: 100%;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 14px;
      padding: 24px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    h1 { font-size: 18px; margin: 0 0 12px; color: #f87171; }
    pre {
      margin: 0;
      padding: 14px;
      border-radius: 10px;
      background: #020617;
      color: #fecaca;
      font-size: 13px;
      line-height: 1.5;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <pre>${escapeHtml(errorMessage)}</pre>
  </div>
</body>
</html>`;
}
