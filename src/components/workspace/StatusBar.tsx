import { AlertTriangle, CheckCircle2, Layers, Minus, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { calcPageCount } from '../../lib/pagination';
import { formatShortcut, MOD_KEY } from '../../lib/platform';
import { useResumeStore } from '../../store/useResumeStore';

export function StatusBar() {
  const layout = useResumeStore((s) => s.layout);
  const zoom = useResumeStore((s) => s.zoom);
  const selectedId = useResumeStore((s) => s.selectedId);
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const lastSavedAt = useResumeStore((s) => s.lastSavedAt);
  const storageSaveFailed = useResumeStore((s) => s.storageSaveFailed);
  const setZoom = useResumeStore((s) => s.setZoom);

  const [justSaved, setJustSaved] = useState(false);
  const initialMountRef = useRef(true);
  const prevFailedRef = useRef(false);

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    if (storageSaveFailed) return;
    setJustSaved(true);
    const timer = window.setTimeout(() => setJustSaved(false), 900);
    return () => window.clearTimeout(timer);
  }, [lastSavedAt, storageSaveFailed]);

  useEffect(() => {
    if (storageSaveFailed && !prevFailedRef.current) {
      toast.error('本地存储空间不足或已被浏览器禁用，请立即通过「导入导出」保存 JSON 备份');
    }
    prevFailedRef.current = storageSaveFailed;
  }, [storageSaveFailed]);

  const pageCount = useMemo(() => calcPageCount(layout), [layout]);

  const selectedItem = useMemo(
    () => (selectedId ? layout.find((i) => i.i === selectedId) ?? null : null),
    [layout, selectedId],
  );

  return (
    <aside
      aria-label="简历状态与画布缩放"
      onClick={(e) => e.stopPropagation()}
      className="no-print fixed right-4 bottom-4 z-[450] flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/92 px-3.5 py-1.5 text-xs text-slate-600 shadow-lg shadow-slate-900/8 backdrop-blur-md"
    >
      {/* 自动保存指示（存储失败时明确告警，不再误报已保存） */}
      {storageSaveFailed ? (
        <div
          role="alert"
          title="本地存储写入失败（配额已满或隐私模式禁用），请尽快通过右上角「导入导出」保存 JSON 备份"
          className="flex items-center gap-1.5 font-medium text-rose-600"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">未保存（请导出 JSON）</span>
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'flex items-center gap-1.5 transition-colors duration-200',
            justSaved ? 'text-emerald-600' : 'text-emerald-700',
          )}
        >
          <CheckCircle2
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-200',
              justSaved && 'scale-115',
            )}
            aria-hidden="true"
          />
          <span className="hidden font-medium sm:inline">已自动保存</span>
        </div>
      )}

      <div className="h-3.5 w-px bg-slate-200" />

      {/* 页数与模块计数 */}
      <div className="flex items-center gap-1.5 font-medium text-slate-700 tabular-nums">
        <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span>共 {pageCount} 页</span>
        <span className="text-slate-300">·</span>
        <span>{layout.length} 模块</span>
      </div>

      {/* 当前选中模块坐标提示（编辑态与排版态均清晰展示） */}
      {selectedItem && (
        <>
          <div className="hidden h-3.5 w-px bg-slate-200 md:block" />
          <span className="hidden font-mono text-[11px] text-blue-600 tabular-nums md:inline">
            {isLayoutMode ? '排版选中 · ' : ''}列 {selectedItem.x + 1}-{selectedItem.x + selectedItem.w} · 高 {selectedItem.h} 行
          </span>
        </>
      )}

      <div className="h-3.5 w-px bg-slate-200" />

      {/* 画布缩放控制 */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label="缩小画布"
          title={`缩小画布 (${formatShortcut('-')})`}
          onClick={() => setZoom(zoom - 0.1)}
          disabled={zoom <= 0.6}
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
        >
          <Minus className="h-3 w-3" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label={`当前缩放 ${Math.round(zoom * 100)}%，点击重置为 100%`}
          title={`点击重置为 100% (${formatShortcut('0')}，或按住 ${MOD_KEY} 滚动滚轮缩放)`}
          onClick={() => setZoom(1)}
          className="min-w-[44px] rounded-full px-1.5 py-0.5 text-center font-mono text-[11px] font-medium text-slate-700 tabular-nums transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          aria-label="放大画布"
          title={`放大画布 (${formatShortcut('=')})`}
          onClick={() => setZoom(zoom + 0.1)}
          disabled={zoom >= 1.5}
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
        </button>

        {zoom !== 1 && (
          <button
            type="button"
            aria-label="重置画布缩放"
            title={`重置缩放为 100% (${formatShortcut('0')})`}
            onClick={() => setZoom(1)}
            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}
