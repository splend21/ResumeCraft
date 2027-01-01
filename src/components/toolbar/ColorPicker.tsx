import * as Popover from '@radix-ui/react-popover';
import { Check, Palette } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PRESETS } from '../../data/constants';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import { ToolbarButton } from '../ui/ToolbarButton';

export function ColorPicker() {
  const themeColor = useResumeStore((s) => s.themeColor);
  const setThemeColor = useResumeStore((s) => s.setThemeColor);
  const [customHex, setCustomHex] = useState(themeColor);

  const handleHexInput = (val: string) => {
    setCustomHex(val);
    const normalized = val.startsWith('#') ? val : `#${val}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setThemeColor(normalized.toUpperCase());
    }
  };

  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (open) setCustomHex(themeColor);
      }}
    >
      <Popover.Trigger asChild>
        <ToolbarButton tooltip="主题颜色" onClick={(e) => e.stopPropagation()}>
          <Palette className="h-4 w-4 text-slate-600" />
          <span
            className="h-3 w-3 rounded-full border border-slate-900/15 shadow-inner"
            style={{ backgroundColor: themeColor }}
          />
        </ToolbarButton>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="center"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
          className="z-[900] w-64 rounded-xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-900/10"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">简历主题色</span>
            <span className="font-mono text-[11px] uppercase text-slate-500 tabular-nums">
              {themeColor}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-5 gap-2">
            {COLOR_PRESETS.map((preset) => {
              const active = preset.hex.toLowerCase() === themeColor.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  title={preset.name}
                  aria-label={preset.name}
                  onClick={() => {
                    setThemeColor(preset.hex);
                    setCustomHex(preset.hex);
                  }}
                  className={cn(
                    'group relative flex h-8 w-full items-center justify-center rounded-lg border border-black/10 transition-transform hover:scale-105 active:scale-95',
                    active && 'ring-2 ring-blue-500 ring-offset-2',
                  )}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && <Check className="h-3.5 w-3.5 text-white drop-shadow-xs" />}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
            <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-slate-200">
              <input
                type="color"
                aria-label="自定义取色器"
                value={themeColor}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase();
                  setThemeColor(next);
                  setCustomHex(next);
                }}
                className="absolute -inset-2 h-12 w-12 cursor-pointer border-0 p-0"
              />
            </label>
            <input
              type="text"
              value={customHex}
              onChange={(e) => handleHexInput(e.target.value)}
              placeholder="#468CD4"
              maxLength={7}
              aria-label="自定义十六进制颜色"
              className="h-7 flex-1 rounded-md border border-slate-200 px-2 font-mono text-xs text-slate-800 uppercase focus:border-blue-500 focus:outline-none"
            />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
