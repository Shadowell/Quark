import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  Folder,
  FolderOpen,
  Loader2,
  Save,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { ProjectFileItem } from '../types';
import { buildFileTree, cn, type FileTreeNode } from '../lib/utils';

interface CodeEditorPaneProps {
  files: ProjectFileItem[];
  loading: boolean;
  saving: boolean;
  selectedPath: string | null;
  onSelectPath: (path: string) => void;
  onSaveFiles: (files: ProjectFileItem[]) => Promise<void>;
  buildError?: string | null;
  hasVersion: boolean;
}

function FileTreeItem({
  node,
  depth,
  selectedPath,
  dirtyPaths,
  onSelect,
}: {
  node: FileTreeNode;
  depth: number;
  selectedPath: string | null;
  dirtyPaths: Set<string>;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(true);

  if (node.type === 'dir') {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{ paddingLeft: `${8 + depth * 12}px` }}
          className="flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[12px] text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
        >
          {open ? (
            <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
          ) : (
            <ChevronRight className="h-3 w-3 shrink-0 opacity-70" />
          )}
          {open ? (
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-400/80" />
          ) : (
            <Folder className="h-3.5 w-3.5 shrink-0 text-blue-400/80" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
        {open &&
          node.children?.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              dirtyPaths={dirtyPaths}
              onSelect={onSelect}
            />
          ))}
      </div>
    );
  }

  const isSelected = node.path === selectedPath;
  const isDirty = dirtyPaths.has(node.path);

  return (
    <button
      type="button"
      onClick={() => onSelect(node.path)}
      style={{ paddingLeft: `${22 + depth * 12}px` }}
      className={cn(
        'flex w-full items-center justify-between gap-1.5 rounded-md py-1 pr-2 text-left font-mono text-[11.5px] transition',
        isSelected
          ? 'bg-blue-500/20 text-blue-200'
          : 'text-slate-300 hover:bg-white/5 hover:text-white'
      )}
    >
      <span className="flex items-center gap-1.5 min-w-0">
        <FileCode2
          className={cn(
            'h-3.5 w-3.5 shrink-0',
            isSelected ? 'text-blue-400' : 'text-slate-500'
          )}
        />
        <span className="truncate">{node.name}</span>
      </span>
      {isDirty && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />}
    </button>
  );
}

/**
 * Always-dark high-contrast code workbench with Cmd/Ctrl+S save & live recompile.
 */
export function CodeEditorPane({
  files,
  loading,
  saving,
  selectedPath,
  onSelectPath,
  onSaveFiles,
  buildError,
  hasVersion,
}: CodeEditorPaneProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync drafts when source files change from server (new version / restore)
  useEffect(() => {
    const map: Record<string, string> = {};
    for (const f of files) map[f.path] = f.content;
    setDrafts(map);
  }, [files]);

  const originalMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const f of files) m.set(f.path, f.content);
    return m;
  }, [files]);

  const dirtyPaths = useMemo(() => {
    const set = new Set<string>();
    for (const f of files) {
      if (drafts[f.path] !== undefined && drafts[f.path] !== f.content) {
        set.add(f.path);
      }
    }
    return set;
  }, [files, drafts]);

  const tree = useMemo(() => buildFileTree(files.map((f) => f.path)), [files]);
  const activePath =
    selectedPath && drafts[selectedPath] !== undefined
      ? selectedPath
      : files[0]?.path ?? null;
  const activeContent = activePath ? (drafts[activePath] ?? originalMap.get(activePath) ?? '') : '';
  const lineCount = useMemo(() => activeContent.split('\n').length, [activeContent]);

  const handleSave = async () => {
    if (saving || dirtyPaths.size === 0) return;
    const updatedFiles = files.map((f) => ({
      path: f.path,
      content: drafts[f.path] ?? f.content,
    }));
    await onSaveFiles(updatedFiles);
  };

  // Global Cmd/Ctrl+S handler inside editor pane
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextValue = `${activeContent.slice(0, start)}  ${activeContent.slice(end)}`;
      if (activePath) {
        setDrafts((prev) => ({ ...prev, [activePath]: nextValue }));
        requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = start + 2;
        });
      }
    }
  };

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    await navigator.clipboard.writeText(activeContent).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!hasVersion) {
    return (
      <div className="flex h-full items-center justify-center bg-[#0D1117] text-slate-400 text-xs">
        暂无源码文件，先在左侧对话生成应用
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#0D1117] text-slate-100 overflow-hidden">
      {/* File Tree */}
      <aside className="w-52 shrink-0 border-r border-[#21262D] bg-[#161B22] flex flex-col">
        <div className="flex h-10 items-center justify-between border-b border-[#21262D] px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span>文件</span>
          <span className="tabular-nums text-slate-500">{files.length}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-1.5 code-scroll">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : (
            tree.map((node) => (
              <FileTreeItem
                key={node.path}
                node={node}
                depth={0}
                selectedPath={activePath}
                dirtyPaths={dirtyPaths}
                onSelect={onSelectPath}
              />
            ))
          )}
        </div>
      </aside>

      {/* Editor Surface */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Tab Bar */}
        <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[#21262D] bg-[#161B22] px-3">
          <div className="flex items-center gap-2 min-w-0 font-mono text-[12px] text-slate-200">
            <FileCode2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
            <span className="truncate">{activePath || '未选择文件'}</span>
            {activePath && dirtyPaths.has(activePath) && (
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-sans text-[10px] font-medium text-amber-300">
                未保存
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!activePath}
              title="复制当前文件"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#30363D] bg-[#21262D] px-2 text-[11px] text-slate-300 transition hover:bg-[#30363D] disabled:opacity-40"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? '已复制' : '复制'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || dirtyPaths.size === 0}
              title="保存并重新编译 (Cmd/Ctrl+S)"
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-medium transition',
                dirtyPaths.size > 0
                  ? 'bg-blue-600 text-white hover:bg-blue-500'
                  : 'border border-[#30363D] bg-[#21262D] text-slate-500'
              )}
            >
              {saving ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Save className="h-3 w-3" />
              )}
              <span>{saving ? '编译中…' : '保存'}</span>
            </button>
          </div>
        </div>

        {/* Monospace Editor Body */}
        <div className="relative flex flex-1 overflow-hidden">
          {/* Line Numbers Gutter */}
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="w-12 shrink-0 select-none overflow-hidden border-r border-[#21262D] bg-[#0D1117] py-3 pr-2.5 text-right font-mono text-[12px] leading-[1.6] text-slate-600 tabular-nums"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          <textarea
            ref={textareaRef}
            value={activeContent}
            onChange={(e) => {
              if (!activePath) return;
              setDrafts((prev) => ({ ...prev, [activePath]: e.target.value }));
            }}
            onKeyDown={handleEditorKeyDown}
            onScroll={handleScroll}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            disabled={!activePath || loading}
            className="flex-1 resize-none bg-[#0D1117] px-3.5 py-3 font-mono text-[12px] leading-[1.6] text-[#E6EDF3] caret-blue-400 focus:outline-none code-scroll whitespace-pre overflow-auto selection:bg-blue-500/30"
          />
        </div>

        {/* Compile error footer */}
        {buildError && (
          <div className="shrink-0 border-t border-red-900/70 bg-red-950/60 px-3 py-2 text-[11px] text-red-300 flex items-start gap-2">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-red-400" />
            <pre className="whitespace-pre-wrap break-all font-mono max-h-24 overflow-y-auto flex-1">
              {buildError}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
