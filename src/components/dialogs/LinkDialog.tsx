import * as Dialog from '@radix-ui/react-dialog';
import { Link2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { applyLink, normalizeLinkUrl } from '../../lib/formatters';
import { useResumeStore } from '../../store/useResumeStore';

export function LinkDialog() {
  const isOpen = useResumeStore((s) => s.isLinkDialogOpen);
  const linkSelectedText = useResumeStore((s) => s.linkSelectedText);
  const linkSelectionRange = useResumeStore((s) => s.linkSelectionRange);
  const selectedId = useResumeStore((s) => s.selectedId);
  const layout = useResumeStore((s) => s.layout);
  const mode = useResumeStore((s) => s.mode);
  const closeLinkDialog = useResumeStore((s) => s.closeLinkDialog);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);

  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLabel(linkSelectedText);
      setUrl('');
      setUrlError(null);
    }
  }, [isOpen, linkSelectedText]);

  const validateUrl = (raw: string): string | null => {
    if (!raw.trim()) {
      return '请输入链接地址（如 https://github.com/yourname 或 mailto:you@example.com）';
    }
    if (!normalizeLinkUrl(raw)) {
      return '链接协议不受支持，请使用 https://、http://、mailto: 或 tel:';
    }
    return null;
  };

  const handleUrlChange = (val: string) => {
    setUrl(val);
    if (urlError) {
      setUrlError(validateUrl(val));
    }
  };

  const handleUrlBlur = () => {
    if (!url.trim()) return;
    setUrlError(validateUrl(url));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateUrl(url);
    if (err) {
      setUrlError(err);
      urlInputRef.current?.focus();
      return;
    }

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
    const res = applyLink(currentContent, mode, label, url, linkSelectionRange);
    if (res.error) {
      setUrlError(res.error);
      urlInputRef.current?.focus();
      return;
    }
    updateCellContent(selectedId, res.content, true);
    toast.success('已添加超链接');
    closeLinkDialog();
  };

  const trimmedUrl = url.trim();
  const normalizedPreview = trimmedUrl ? normalizeLinkUrl(trimmedUrl) : null;
  const showAutoPrefixHint =
    Boolean(normalizedPreview) &&
    !urlError &&
    trimmedUrl !== normalizedPreview &&
    !/^(https?:\/\/|mailto:|tel:)/i.test(trimmedUrl);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeLinkDialog()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ui-overlay-motion fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="ui-dialog-motion fixed top-1/2 left-1/2 z-[960] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl focus:outline-none"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Link2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <Dialog.Title className="text-sm font-semibold text-slate-900">
                插入超链接
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="关闭"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-1.5 text-xs text-slate-500">
            为选中文本添加可点击链接，导出 PDF 后同样保留可点击跳转能力。
          </Dialog.Description>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="resume-link-label"
                className="block text-xs font-medium text-slate-700"
              >
                显示文字
                <span className="ml-1 font-normal text-slate-400">（选填，留空时默认显示 URL）</span>
              </label>
              <input
                id="resume-link-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="例如：GitHub 主页 / 个人博客"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="resume-link-url" className="block text-xs font-medium text-slate-700">
                链接地址 (URL) <span className="text-rose-500" aria-hidden="true">*</span>
              </label>
              <input
                ref={urlInputRef}
                id="resume-link-url"
                type="text"
                autoFocus
                required
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                onBlur={handleUrlBlur}
                placeholder="https://github.com/yourname"
                aria-invalid={Boolean(urlError)}
                aria-describedby={
                  urlError
                    ? 'resume-link-url-error'
                    : showAutoPrefixHint
                      ? 'resume-link-url-hint'
                      : undefined
                }
                className={cn(
                  'mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:ring-2 focus:outline-none',
                  urlError
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
                )}
              />
              {urlError ? (
                <p
                  id="resume-link-url-error"
                  role="alert"
                  className="mt-1.5 text-[11px] font-medium text-rose-600"
                >
                  {urlError}
                </p>
              ) : showAutoPrefixHint ? (
                <p id="resume-link-url-hint" className="mt-1.5 truncate text-[11px] text-slate-500">
                  将自动补全协议为：<span className="font-mono text-slate-700">{normalizedPreview}</span>
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                >
                  取消
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98]"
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
