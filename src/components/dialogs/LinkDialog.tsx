import * as Dialog from '@radix-ui/react-dialog';
import { Link2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { applyLink } from '../../lib/formatters';
import { useResumeStore } from '../../store/useResumeStore';

export function LinkDialog() {
  const isOpen = useResumeStore((s) => s.isLinkDialogOpen);
  const linkSelectedText = useResumeStore((s) => s.linkSelectedText);
  const selectedId = useResumeStore((s) => s.selectedId);
  const layout = useResumeStore((s) => s.layout);
  const mode = useResumeStore((s) => s.mode);
  const closeLinkDialog = useResumeStore((s) => s.closeLinkDialog);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);

  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLabel(linkSelectedText);
      setUrl('');
    }
  }, [isOpen, linkSelectedText]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      closeLinkDialog();
      return;
    }
    const item = layout.find((i) => i.i === selectedId);
    if (!item) {
      closeLinkDialog();
      return;
    }

    const currentContent = mode === 'markdown' ? item.value : item.origin;
    const res = applyLink(currentContent, mode, label, url);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    updateCellContent(selectedId, res.content, true);
    toast.success('已添加超链接');
    closeLinkDialog();
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeLinkDialog()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="fixed top-1/2 left-1/2 z-[960] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Link2 className="h-4 w-4" />
              </div>
              <Dialog.Title className="text-sm font-semibold text-slate-900">
                插入超链接
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="关闭"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-1.5 text-xs text-slate-500">
            为选中文本添加可点击链接，导出 PDF 后同样保留可点击跳转能力。
          </Dialog.Description>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="resume-link-label" className="block text-xs font-medium text-slate-700">
                显示文字
              </label>
              <input
                id="resume-link-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="例如：GitHub 主页 / 个人博客"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="resume-link-url" className="block text-xs font-medium text-slate-700">
                链接地址 (URL)
              </label>
              <input
                id="resume-link-url"
                type="text"
                autoFocus
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/yourname"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  取消
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                插入链接
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
