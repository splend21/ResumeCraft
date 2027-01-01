import { CheckCircle2, Layers, Minus, Plus, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { calcPageCount } from '../../lib/pagination';
import { useResumeStore } from '../../store/useResumeStore';

export function StatusBar() {
  const layout = useResumeStore((s) => s.layout);
  const zoom = useResumeStore((s) => s.zoom);
  const selectedId = useResumeStore((s) => s.selectedId);
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const setZoom = useResumeStore((s) => s.setZoom);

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
      {/* 自动保存指示 */}
      <div className="flex items-center gap-1.5 text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span className="hidden font-medium sm:inline">已自动保存</span>
      </div>

      <div className="h-3.5 w-px bg-slate-200" />

      {/* 页数与模块计数 */}
      <div className="flex items-center gap-1.5 font-medium text-slate-700 tabular-nums">
        <Layers className="h-3.5 w-3.5 text-slate-400" />
        <span>共 {pageCount} 页</span>
        <span className="text-slate-300">·</span>
        <span>{layout.length} 模块</span>
      </div>

      {/* 当前编辑模块坐标提示 */}
      {selectedItem && !isLayoutMode && (
        <>
          <div className="hidden h-3.5 w-px bg-slate-200 md:block" />
          <span className="hidden font-mono text-[11px] text-blue-600 tabular-nums md:inline">
            列 {selectedItem.x + 1}-{selectedItem.x + selectedItem.w} · 高 {selectedItem.h} 行
          </span>
        </>
      )}

      <div className="h-3.5 w-px bg-slate-200" />

      {/* 画布缩放控制 */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label="缩小画布"
          onClick={() => setZoom(zoom - 0.1)}
          disabled={zoom <= 0.6}
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 disabled:opacity-30"
        >
          <Minus className="h-3 w-3" />
        </button>

        <button
          type="button"
          title="点击重置为 100%"
          onClick={() => setZoom(1)}
          className="min-w-[44px] rounded-full px-1.5 py-0.5 text-center font-mono text-[11px] font-medium text-slate-700 tabular-nums transition-colors hover:bg-slate-100"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          aria-label="放大画布"
          onClick={() => setZoom(zoom + 0.1)}
          disabled={zoom >= 1.5}
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 disabled:opacity-30"
        >
          <Plus className="h-3 w-3" />
        </button>

        {zoom !== 1 && (
          <button
            type="button"
            aria-label="重置画布缩放"
            onClick={() => setZoom(1)}
            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>
    </aside>
  );
}
