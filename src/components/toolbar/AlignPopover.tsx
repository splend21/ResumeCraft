import * as Popover from '@radix-ui/react-popover';
import {
  AlignCenter,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignLeft,
  AlignRight,
  AlignStartVertical,
  AlignVerticalJustifyCenter,
  ChevronDown,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import type { AlignState, HorizontalAlign, VerticalAlign } from '../../types/resume';
import { ToolbarButton } from '../ui/ToolbarButton';

interface AlignPopoverProps {
  disabled: boolean;
  disabledReason?: string;
  align: AlignState;
  onApplyAlign: (target: HorizontalAlign | VerticalAlign) => void;
}

const HORIZONTAL_OPTIONS: { id: HorizontalAlign; label: string; icon: typeof AlignLeft }[] = [
  { id: 'hStart', label: '左对齐', icon: AlignLeft },
  { id: 'hCenter', label: '水平居中', icon: AlignCenter },
  { id: 'hEnd', label: '右对齐', icon: AlignRight },
];

const VERTICAL_OPTIONS: { id: VerticalAlign; label: string; icon: typeof AlignStartVertical }[] = [
  { id: 'vStart', label: '顶对齐', icon: AlignStartVertical },
  { id: 'vCenter', label: '垂直居中', icon: AlignVerticalJustifyCenter },
  { id: 'vEnd', label: '底对齐', icon: AlignEndVertical },
];

export function AlignPopover({ disabled, disabledReason, align, onApplyAlign }: AlignPopoverProps) {
  const hasCustomAlign = Boolean(align.horizontal || align.vertical);

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <ToolbarButton
          tooltip="对齐方式（水平 / 垂直可组合）"
          disabled={disabled}
          disabledReason={disabledReason}
          active={!disabled && hasCustomAlign}
          preserveSelection
          onClick={(e) => e.stopPropagation()}
        >
          <AlignHorizontalSpaceAround className="h-4 w-4" aria-hidden="true" />
          <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
        </ToolbarButton>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="center"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="ui-popover-motion z-[900] w-56 rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-xl shadow-slate-900/10"
        >
          <div>
            <p className="mb-1.5 px-1 text-[11px] font-medium text-slate-500">水平对齐</p>
            <div className="grid grid-cols-3 gap-1">
              {HORIZONTAL_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isActive = align.horizontal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onApplyAlign(opt.id)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
                      isActive
                        ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 border-t border-slate-100 pt-2.5">
            <p className="mb-1.5 px-1 text-[11px] font-medium text-slate-500">垂直对齐</p>
            <div className="grid grid-cols-3 gap-1">
              {VERTICAL_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isActive = align.vertical === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onApplyAlign(opt.id)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
                      isActive
                        ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
