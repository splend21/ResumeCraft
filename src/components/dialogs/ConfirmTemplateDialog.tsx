import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, Download } from 'lucide-react';
import { toast } from 'sonner';
import { TEMPLATE_PRESETS } from '../../data/themes';
import { formatShortcut } from '../../lib/platform';
import { exportResumeBackupJson } from '../../lib/storage';
import { useResumeStore } from '../../store/useResumeStore';

export function ConfirmTemplateDialog() {
  const pendingTemplateId = useResumeStore((s) => s.pendingTemplateId);
  const layout = useResumeStore((s) => s.layout);
  const themeColor = useResumeStore((s) => s.themeColor);
  const mode = useResumeStore((s) => s.mode);
  const cancelTemplateSwitch = useResumeStore((s) => s.cancelTemplateSwitch);
  const confirmTemplateSwitch = useResumeStore((s) => s.confirmTemplateSwitch);

  const isOpen = pendingTemplateId !== null;
  const target = TEMPLATE_PRESETS.find((t) => t.id === pendingTemplateId);

  const handleBackupFirst = () => {
    const filename = exportResumeBackupJson(layout, themeColor, mode, 'resumecraft-backup');
    toast.success(`已先导出当前简历备份：${filename}`);
  };

  const handleConfirm = () => {
    confirmTemplateSwitch();
    toast.success(`已切换至「${target?.name ?? '新模板'}」`, {
      action: {
        label: '撤销恢复',
        onClick: () => useResumeStore.getState().undo(),
      },
    });
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && cancelTemplateSwitch()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ui-overlay-motion fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="ui-dialog-motion fixed top-1/2 left-1/2 z-[960] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl focus:outline-none"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <Dialog.Title className="text-sm font-semibold text-slate-900">
                确认切换至「{target?.name ?? '目标模板'}」？
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-relaxed text-slate-600">
                切换模板将会用新模板覆盖当前画布内容（切换后也可通过 {formatShortcut('Z')} 撤销，但建议先导出一份本地 JSON 备份）。
              </Dialog.Description>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackupFirst}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              先导出备份
            </button>

            <div className="flex items-center gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                >
                  取消
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98]"
              >
                确定切换
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
