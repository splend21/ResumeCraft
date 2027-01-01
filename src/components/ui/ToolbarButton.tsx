import * as Tooltip from '@radix-ui/react-tooltip';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tooltip: string;
  shortcut?: string;
  active?: boolean;
  children: ReactNode;
  preserveSelection?: boolean;
}

export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  function ToolbarButton(
    {
      tooltip,
      shortcut,
      active = false,
      disabled = false,
      preserveSelection = false,
      className,
      children,
      onMouseDown,
      ...props
    },
    ref,
  ) {
    return (
      <Tooltip.Root delayDuration={280}>
        <Tooltip.Trigger asChild>
          <button
            ref={ref}
            type="button"
            disabled={disabled}
            aria-label={tooltip}
            aria-pressed={active || undefined}
            onMouseDown={(e) => {
              if (preserveSelection) {
                e.preventDefault();
              }
              onMouseDown?.(e);
            }}
            className={cn(
              'relative inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium text-slate-700',
              'transition-colors transition-transform duration-150 ease-out',
              'hover:bg-slate-100 hover:text-slate-950 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50',
              'disabled:pointer-events-none disabled:opacity-35',
              active && 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-100/80 hover:text-blue-800',
              className,
            )}
            {...props}
          >
            {children}
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            side="bottom"
            sideOffset={6}
            className="z-[1000] flex items-center gap-1.5 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-md select-none"
          >
            <span>{tooltip}</span>
            {shortcut && (
              <kbd className="rounded bg-white/15 px-1 py-0.5 font-mono text-[10px] text-slate-200">
                {shortcut}
              </kbd>
            )}
            <Tooltip.Arrow className="fill-slate-900" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    );
  },
);
