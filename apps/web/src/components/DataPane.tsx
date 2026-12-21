import { Database, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AppRecord, CollectionInfo } from '../types';
import { api } from '../lib/api';
import { cn, formatDateTime } from '../lib/utils';

interface DataPaneProps {
  projectId: string;
  onNotifyError: (msg: string) => void;
  onNotifySuccess: (msg: string) => void;
}

export function DataPane({ projectId, onNotifyError, onNotifySuccess }: DataPaneProps) {
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [records, setRecords] = useState<AppRecord[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [search, setSearch] = useState('');
  const [clearing, setClearing] = useState(false);

  const fetchCollections = useCallback(async () => {
    setLoadingCollections(true);
    try {
      const list = await api.getCollections(projectId);
      setCollections(list);
      setSelected((prev) =>
        prev && list.some((c) => c.name === prev) ? prev : list[0]?.name ?? null
      );
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '加载数据集合失败');
    } finally {
      setLoadingCollections(false);
    }
  }, [projectId, onNotifyError]);

  const fetchRecords = useCallback(
    async (collectionName: string) => {
      setLoadingRecords(true);
      try {
        const res = await api.listRecords(projectId, collectionName);
        setRecords(res.records ?? []);
      } catch (err) {
        onNotifyError(err instanceof Error ? err.message : '加载集合记录失败');
      } finally {
        setLoadingRecords(false);
      }
    },
    [projectId, onNotifyError]
  );

  useEffect(() => {
    void fetchCollections();
  }, [fetchCollections]);

  useEffect(() => {
    if (selected) {
      void fetchRecords(selected);
    } else {
      setRecords([]);
    }
  }, [selected, fetchRecords]);

  const handleDeleteRecord = async (recordId: string) => {
    if (!selected) return;
    try {
      await api.deleteRecord(projectId, selected, recordId);
      setRecords((prev) => prev.filter((r) => r.id !== recordId));
      setCollections((prev) =>
        prev.map((c) =>
          c.name === selected ? { ...c, count: Math.max(0, c.count - 1) } : c
        )
      );
      onNotifySuccess('已删除记录');
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '删除记录失败');
    }
  };

  const handleClearCollection = async () => {
    if (!selected || records.length === 0 || clearing) return;
    if (!window.confirm(`确定清空集合「${selected}」中的全部 ${records.length} 条记录？`)) {
      return;
    }
    setClearing(true);
    try {
      for (const rec of records) {
        await api.deleteRecord(projectId, selected, rec.id);
      }
      onNotifySuccess(`已清空集合「${selected}」`);
      await fetchCollections();
      await fetchRecords(selected);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : '清空集合失败');
    } finally {
      setClearing(false);
    }
  };

  const filteredRecords = search.trim()
    ? records.filter((rec) =>
        JSON.stringify(rec.data).toLowerCase().includes(search.trim().toLowerCase())
      )
    : records;

  return (
    <div className="flex h-full bg-white dark:bg-[#0D1117]">
      {/* Collections sidebar */}
      <aside className="w-48 shrink-0 border-r border-slate-200/80 bg-[#FAFAFB] flex flex-col dark:border-slate-800 dark:bg-[#0B0F17]">
        <div className="flex h-10 items-center justify-between border-b border-slate-200/80 px-3 dark:border-slate-800">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            数据集合
          </span>
          <button
            type="button"
            onClick={() => void fetchCollections()}
            title="刷新集合列表"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loadingCollections && 'animate-spin')} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {loadingCollections ? (
            <div className="flex items-center justify-center py-8 text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : collections.length === 0 ? (
            <p className="px-2.5 py-6 text-center text-[11px] text-slate-400 leading-relaxed">
              暂无集合数据
            </p>
          ) : (
            collections.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => setSelected(col.name)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition',
                  selected === col.name
                    ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                )}
              >
                <span className="truncate font-mono text-[11.5px]">{col.name}</span>
                <span className="rounded-full bg-slate-200/70 px-1.5 py-0.5 text-[10px] text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-400">
                  {col.count}
                </span>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Records main pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-3 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Database className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
              {selected ? `PostgreSQL · ${selected}` : '云端 PostgreSQL JSONB 数据'}
            </span>
          </div>

          {selected && (
            <div className="flex items-center gap-1.5">
              <div className="relative hidden sm:block">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="筛选 JSON…"
                  className="h-7 w-36 rounded-lg border border-slate-200 bg-slate-50 pl-6 pr-2 text-[11px] text-slate-700 focus:border-blue-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchRecords(selected)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="刷新记录"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loadingRecords && 'animate-spin')} />
              </button>
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearCollection()}
                  disabled={clearing}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-red-200 px-2 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清空</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-3">
          {!selected ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 mb-3">
                <Database className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                暂无云端应用数据
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                生成的应用通过标准 <code className="font-mono">/api/apps/:projectId/data/:collection</code> 接口将数据持久化在云端 PostgreSQL 16 的 JSONB 表中，零本地部署。
              </p>
            </div>
          ) : loadingRecords ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filteredRecords.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              {search.trim() ? '没有匹配的记录' : '当前集合为空'}
            </p>
          ) : (
            <div className="space-y-2">
              {filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="group rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <code className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {rec.id}
                      </code>
                      <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                        {formatDateTime(rec.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRecord(rec.id)}
                      title="删除该条记录"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 opacity-80 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-white border border-slate-200/70 p-2.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:bg-[#0D1117] dark:border-slate-800 dark:text-slate-200">
                    {JSON.stringify(rec.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
