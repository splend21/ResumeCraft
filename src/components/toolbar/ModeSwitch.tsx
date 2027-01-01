import { Code2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import type { EditMode } from '../../types/resume';

export function ModeSwitch() {
  const mode = useResumeStore((s) => s.mode);
  const setMode = useResumeStore((s) => s.setMode);

  const handleSwitch = (nextMode: EditMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    toast.success(
      nextMode === 'markdown'
        ? '已切换至 Markdown 源码模式（内容实时同步）'
        : '已切换至可视化模式（内容实时同步）',
    );
  };

  return (
    <div
      className="inline-flex h-8 shrink-0 items-center rounded-lg bg-slate-100/90 p-0.5"
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="编辑模式切换"
    >
      <button
        type="button"
        aria-pressed={mode === 'normal'}
        onClick={() => handleSwitch('normal')}
        className={cn(
          'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
          mode === 'normal'
            ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
            : 'text-slate-500 hover:text-slate-900',
        )}
      >
        <Eye
          className={cn(
            'hidden h-3.5 w-3.5 sm:inline',
            mode === 'normal' ? 'text-slate-700' : 'text-slate-400',
          )}
          aria-hidden="true"
        />
        <span>可视化</span>
      </button>

      <button
        type="button"
        aria-pressed={mode === 'markdown'}
        onClick={() => handleSwitch('markdown')}
        className={cn(
          'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
          mode === 'markdown'
            ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
            : 'text-slate-500 hover:text-slate-900',
        )}
      >
        <Code2
          className={cn(
            'hidden h-3.5 w-3.5 sm:inline',
            mode === 'markdown' ? 'text-slate-700' : 'text-slate-400',
          )}
          aria-hidden="true"
        />
        <span>MD</span>
      </button>
    </div>
  );
}
