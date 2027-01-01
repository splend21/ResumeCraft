import * as Popover from '@radix-ui/react-popover';
import { Check, Palette } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PRESETS } from '../../data/constants';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import { ToolbarButton } from '../ui/ToolbarButton';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export function ColorPicker() {
  const themeColor = useResumeStore((s) => s.themeColor);
  const setThemeColor = useResumeStore((s) => s.setThemeColor);
  const [customHex, setCustomHex] = useState(themeColor);
  const [hexError, setHexError] = useState<string | null>(null);

  const handleHexInput = (val: string) => {
    setCustomHex(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setHexError(null);
      return;
    }
    const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setThemeColor(normalized.toUpperCase());
      setHexError(null);
    } else if (hexError) {
      setHexError('请输入 6 位十六进制色值，如 #468CD4');
    }
  };

  const handleHexBlur = () => {
    const trimmed = customHex.trim();
    const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setHexError('请输入 6 位十六进制色值，如 #468CD4');
    } else {
      setCustomHex(normalized.toUpperCase());
      setHexError(null);
    }
  };

  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (open) {
          setCustomHex(themeColor);
          setHexError(null);
        }
      }}
    >
      <Popover.Trigger asChild>
        <ToolbarButton tooltip="主题颜色" onClick={(e) => e.stopPropagation()}>
          <Palette className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <span
            className="h-3 w-3 rounded-full border border-slate-900/15 shadow-inner"
            style={{ backgroundColor: themeColor }}
            aria-hidden="true"
          />
        </ToolbarButton>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="center"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
          className="ui-popover-motion z-[900] w-64 rounded-xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-900/10"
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
              const light = isLightHex(preset.hex);
              return (
                <button
                  key={preset.hex}
                  type="button"
                  title={preset.name}
                  aria-label={preset.name}
                  aria-pressed={active}
                  onClick={() => {
                    setThemeColor(preset.hex);
                    setCustomHex(preset.hex);
                    setHexError(null);
                  }}
                  className={cn(
                    'group relative flex h-8 w-full items-center justify-center rounded-lg border border-black/10 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95',
                    active && 'ring-2 ring-blue-500 ring-offset-2',
                  )}
                  style={{ backgroundColor: preset.hex }}
                >
                  {active && (
                    <Check
                      className={cn(
                        'h-3.5 w-3.5 drop-shadow-xs',
                        light ? 'text-slate-900' : 'text-white',
                      )}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-2">
              <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500/50">
                <input
                  type="color"
                  aria-label="自定义取色器"
                  value={themeColor}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setThemeColor(next);
                    setCustomHex(next);
                    setHexError(null);
                  }}
                  className="absolute -inset-2 h-12 w-12 cursor-pointer border-0 p-0"
                />
              </label>
              <input
                type="text"
                value={customHex}
                onChange={(e) => handleHexInput(e.target.value)}
                onBlur={handleHexBlur}
                placeholder="#468CD4"
                maxLength={7}
                aria-label="自定义十六进制颜色"
                aria-invalid={Boolean(hexError)}
                aria-describedby={hexError ? 'custom-hex-error' : undefined}
                className={cn(
                  'h-7 flex-1 rounded-md border px-2 font-mono text-xs text-slate-800 uppercase transition-colors focus:ring-2 focus:outline-none',
                  hexError
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
                )}
              />
            </div>
            {hexError && (
              <p id="custom-hex-error" role="alert" className="mt-1.5 text-[11px] text-rose-600">
                {hexError}
              </p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
