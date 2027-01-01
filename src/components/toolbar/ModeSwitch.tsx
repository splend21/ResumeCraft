import * as Popover from '@radix-ui/react-popover';
import { ArrowRightLeft, Code2, Eye } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import type { EditMode } from '../../types/resume';

export function ModeSwitch() {
  const mode = useResumeStore((s) => s.mode);
  const setMode = useResumeStore((s) => s.setMode);
  const syncMarkdownToNormal = useResumeStore((s) => s.syncMarkdownToNormal);
  const [syncOpen, setSyncOpen] = useState(false);

  const handleSwitch = (nextMode: EditMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    toast.success(
      nextMode === 'markdown'
        ? '已切换至 Markdown 源码模式（两种模式内容独立保存）'
        : '已切换至可视化普通模式（两种模式内容独立保存）',
    );
  };

  return (
    <div
      className="inline-flex h-8 shrink-0 items-center rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5"
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="编辑模式切换"
    >
      <button
        type="button"
        aria-pressed={mode === 'normal'}
        onClick={() => handleSwitch('normal')}
        className={cn(
          'inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none sm:px-2',
          mode === 'normal'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900',
        )}
      >
        <Eye className="hidden h-3.5 w-3.5 sm:inline" aria-hidden="true" />
        <span>可视化</span>
      </button>

      <button
        type="button"
        aria-pressed={mode === 'markdown'}
        onClick={() => handleSwitch('markdown')}
        className={cn(
          'inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none sm:px-2',
          mode === 'markdown'
            ? 'bg-white text-slate-900 shadow-xs'
            : 'text-slate-600 hover:text-slate-900',
        )}
      >
        <Code2 className="hidden h-3.5 w-3.5 sm:inline" aria-hidden="true" />
        <span>MD</span>
      </button>

      <Popover.Root open={syncOpen} onOpenChange={setSyncOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            title="双模式数据同步"
            aria-label="双模式数据同步"
            className="ml-0.5 inline-flex h-7 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
          >
            <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            className="ui-popover-motion z-[900] w-68 rounded-xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10"
          >
            <p className="text-xs font-semibold text-slate-900">双模式内容同步</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              可视化模式与 Markdown 模式各自独立存储，互不覆盖。如果你刚在 Markdown
              模式完成了编辑，可一键将其渲染结果同步至可视化模式。
            </p>
            <button
              type="button"
              onClick={() => {
                syncMarkdownToNormal();
                setSyncOpen(false);
                toast.success('已将 Markdown 内容同步至可视化模式（支持 Ctrl+Z 撤销）');
              }}
              className="mt-2.5 w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              同步 Markdown → 可视化模式
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
