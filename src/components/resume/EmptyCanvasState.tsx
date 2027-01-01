import { LayoutGrid, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PAGE_CONTENT_HEIGHT_MM } from '../../lib/pagination';
import { useResumeStore } from '../../store/useResumeStore';

export function EmptyCanvasState() {
  const addGridItem = useResumeStore((s) => s.addGridItem);

  const handleAddFirst = () => {
    const res = addGridItem('text');
    if (!res.ok && res.error) {
      toast.error(res.error);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-slate-50/40 px-8 text-center"
      style={{
        minHeight: `${PAGE_CONTENT_HEIGHT_MM}mm`,
        backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/90 bg-white text-slate-700 shadow-xs">
        <LayoutGrid className="h-5 w-5" aria-hidden="true" />
      </div>

      <p className="mt-4 text-[15px] font-semibold tracking-tight text-slate-900">空白自由画布</p>
      <p className="mt-1 text-xs text-slate-400">添加第一个模块，或从顶部选择模板开始</p>

      <button
        type="button"
        onClick={handleAddFirst}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white shadow-xs transition-colors transition-transform hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        新增第一个模块
      </button>
    </div>
  );
}
