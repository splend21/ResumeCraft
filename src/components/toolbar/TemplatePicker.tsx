import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown, LayoutTemplate } from 'lucide-react';
import { useState } from 'react';
import { TEMPLATE_PRESETS } from '../../data/themes';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import type { TemplatePreset } from '../../types/resume';

function MiniTemplatePreview({ kind }: { kind: TemplatePreset['previewKind'] }) {
  if (kind === 'blank') {
    return (
      <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50">
        <span className="text-[9px] text-slate-400">空白</span>
      </div>
    );
  }
  if (kind === 'classic') {
    return (
      <div className="flex h-12 w-9 shrink-0 flex-col gap-1 rounded border border-slate-200 bg-white p-1">
        <div className="flex justify-between gap-1">
          <div className="flex flex-1 flex-col gap-0.5">
            <div className="h-1.5 w-4 rounded-xs bg-blue-500/80" />
            <div className="h-1 w-full rounded-xs bg-slate-200" />
          </div>
          <div className="h-3 w-2.5 rounded-xs bg-slate-300" />
        </div>
        <div className="h-0.5 w-full bg-slate-300" />
        <div className="h-1 w-full rounded-xs bg-slate-200" />
        <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
        <div className="h-0.5 w-full bg-slate-300" />
        <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
      </div>
    );
  }
  if (kind === 'sidebar-left') {
    return (
      <div className="flex h-12 w-9 shrink-0 gap-1 rounded border border-slate-200 bg-white p-1">
        <div className="flex w-2.5 flex-col gap-0.5 border-r border-blue-400/50 pr-0.5">
          <div className="h-2.5 w-2 rounded-xs bg-slate-300" />
          <div className="h-1 w-full rounded-xs bg-blue-500/70" />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <div className="h-1 w-3 rounded-xs bg-blue-500/80" />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
          <div className="h-1 w-3 rounded-xs bg-blue-500/80" />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-12 w-9 shrink-0 flex-col gap-1 rounded border border-slate-200 bg-white p-1">
      <div className="flex gap-1">
        <div className="h-2.5 w-2.5 rounded-xs bg-slate-800/80" />
        <div className="flex flex-1 flex-col gap-0.5">
          <div className="h-1 w-full rounded-xs bg-slate-300" />
          <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
        </div>
      </div>
      <div className="h-0.5 w-full bg-slate-400" />
      <div className="flex gap-1">
        <div className="h-1 w-2 rounded-xs bg-slate-300" />
        <div className="h-1 flex-1 rounded-xs bg-slate-200" />
      </div>
      <div className="flex gap-1">
        <div className="h-1 w-2 rounded-xs bg-slate-300" />
        <div className="h-1 flex-1 rounded-xs bg-slate-200" />
      </div>
    </div>
  );
}

export function TemplatePicker() {
  const [open, setOpen] = useState(false);
  const templateNum = useResumeStore((s) => s.templateNum);
  const requestTemplateSwitch = useResumeStore((s) => s.requestTemplateSwitch);

  const activeTemplate =
    TEMPLATE_PRESETS.find((t) => t.id === templateNum) ?? TEMPLATE_PRESETS[0];

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2 text-xs font-medium whitespace-nowrap text-slate-700 sm:px-2.5',
            'shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50',
          )}
        >
          <LayoutTemplate className="h-3.5 w-3.5 text-slate-500" />
          <span className="max-w-[76px] truncate">
            {activeTemplate.id === 0 ? '自定义' : `模板 ${activeTemplate.id}`}
          </span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          onClick={(e) => e.stopPropagation()}
          className="ui-popover-motion z-[900] w-80 rounded-xl border border-slate-200/90 bg-white p-2 shadow-xl shadow-slate-900/10"
        >
          <div className="px-2 py-1.5">
            <p className="text-xs font-semibold text-slate-900">选择简历模板</p>
            <p className="text-[11px] text-slate-500">切换模板前将弹出确认，支持先导出 JSON 备份</p>
          </div>
          <div className="mt-1 flex flex-col gap-1">
            {TEMPLATE_PRESETS.map((preset) => {
              const isCurrent = preset.id === templateNum;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => {
                    setOpen(false);
                    requestTemplateSwitch(preset.id);
                  }}
                  className={cn(
                    'flex items-start gap-2.5 rounded-lg p-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
                    isCurrent
                      ? 'bg-blue-50/80 ring-1 ring-inset ring-blue-200'
                      : 'hover:bg-slate-50',
                  )}
                >
                  <MiniTemplatePreview kind={preset.previewKind} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {preset.name}
                      </span>
                      {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">{preset.subtitle}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                      {preset.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
