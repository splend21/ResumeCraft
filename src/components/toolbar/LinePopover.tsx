import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Minus } from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import type { LineKind } from '../../types/resume';
import { ToolbarButton } from '../ui/ToolbarButton';

interface LinePopoverProps {
  disabled: boolean;
  disabledReason?: string;
  onApplyLine: (kind: LineKind) => void;
}

const LINE_OPTIONS: {
  kind: LineKind;
  label: string;
  direction: 'h' | 'v';
  thick: boolean;
  themed: boolean;
}[] = [
  { kind: 'H', label: '细横线', direction: 'h', thick: false, themed: false },
  { kind: 'strongH', label: '加粗横线', direction: 'h', thick: true, themed: false },
  { kind: 'colorH', label: '主题色横线', direction: 'h', thick: false, themed: true },
  { kind: 'strongColorH', label: '加粗主题色横线', direction: 'h', thick: true, themed: true },
  { kind: 'V', label: '细竖线', direction: 'v', thick: false, themed: false },
  { kind: 'strongV', label: '加粗竖线', direction: 'v', thick: true, themed: false },
  { kind: 'colorV', label: '主题色竖线', direction: 'v', thick: false, themed: true },
  { kind: 'strongColorV', label: '加粗主题色竖线', direction: 'v', thick: true, themed: true },
];

export function LinePopover({ disabled, disabledReason, onApplyLine }: LinePopoverProps) {
  const themeColor = useResumeStore((s) => s.themeColor);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <ToolbarButton
          tooltip="插入分割线（横线 / 竖线）"
          disabled={disabled}
          disabledReason={disabledReason}
          preserveSelection
          onClick={(e) => e.stopPropagation()}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
          <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
        </ToolbarButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="center"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
          className="ui-popover-motion z-[900] w-48 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
        >
          <DropdownMenu.Label className="px-2 py-1 text-[11px] font-medium text-slate-400">
            水平分割线
          </DropdownMenu.Label>
          {LINE_OPTIONS.filter((o) => o.direction === 'h').map((opt) => (
            <DropdownMenu.Item
              key={opt.kind}
              onSelect={() => onApplyLine(opt.kind)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <span>{opt.label}</span>
              <span
                className="w-10 rounded-full"
                style={{
                  height: opt.thick ? '3px' : '1px',
                  backgroundColor: opt.themed ? themeColor : '#0f172a',
                }}
              />
            </DropdownMenu.Item>
          ))}

          <DropdownMenu.Separator className="my-1.5 h-px bg-slate-100" />

          <DropdownMenu.Label className="px-2 py-1 text-[11px] font-medium text-slate-400">
            垂直分割线
          </DropdownMenu.Label>
          {LINE_OPTIONS.filter((o) => o.direction === 'v').map((opt) => (
            <DropdownMenu.Item
              key={opt.kind}
              onSelect={() => onApplyLine(opt.kind)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <span>{opt.label}</span>
              <span className="flex h-4 w-10 items-center justify-center">
                <span
                  className="h-4 rounded-full"
                  style={{
                    width: opt.thick ? '3px' : '1px',
                    backgroundColor: opt.themed ? themeColor : '#0f172a',
                  }}
                />
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
