import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { AlertCircle, ImagePlus, Link2, Loader2, Upload, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { toast } from 'sonner';
import { applyPicture, extractImageSrc } from '../../lib/formatters';
import { cn } from '../../lib/cn';
import { formatShortcut } from '../../lib/platform';
import { compressImageFileToDataUrl } from '../../lib/storage';
import { useResumeStore } from '../../store/useResumeStore';

export function PictureDialog() {
  const isOpen = useResumeStore((s) => s.isPictureDialogOpen);
  const selectedId = useResumeStore((s) => s.selectedId);
  const layout = useResumeStore((s) => s.layout);
  const mode = useResumeStore((s) => s.mode);
  const setPictureDialogOpen = useResumeStore((s) => s.setPictureDialogOpen);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);

  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [previewSrc, setPreviewSrc] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [urlLoadFailed, setUrlLoadFailed] = useState(false);

  const currentImageSrc = useMemo(() => {
    if (!selectedId) return null;
    const item = layout.find((i) => i.i === selectedId);
    if (!item) return null;
    return extractImageSrc(mode === 'markdown' ? item.value : item.origin, mode);
  }, [selectedId, layout, mode]);

  useEffect(() => {
    if (isOpen) {
      setPreviewSrc('');
      setUrlInput(
        currentImageSrc && /^https?:\/\//i.test(currentImageSrc) ? currentImageSrc : '',
      );
      setTab('upload');
      setIsDragOver(false);
      setInlineError(null);
      setUrlLoadFailed(false);
    }
  }, [isOpen, currentImageSrc]);

  const processImageFile = useCallback(async (file: File) => {
    setInlineError(null);
    setUrlLoadFailed(false);
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setPreviewSrc(dataUrl);
      setTab('upload');
    } catch (err) {
      const message = err instanceof Error ? err.message : '图片处理失败，请更换文件重试';
      setInlineError(message);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // 打开弹窗期间支持直接 Ctrl+V 粘贴剪贴板截图/照片上传
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void processImageFile(file);
            toast.success('已从剪贴板读取图片');
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, processImageFile]);

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImageFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processImageFile(file);
  };

  const handleConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      setPictureDialogOpen(false);
      return;
    }
    const item = layout.find((i) => i.i === selectedId);
    if (!item) {
      setPictureDialogOpen(false);
      return;
    }

    const src = tab === 'upload' ? previewSrc : urlInput.trim();
    if (!src) {
      setInlineError(
        tab === 'upload'
          ? `请先选择、拖拽或按 ${formatShortcut('V')} 粘贴一张本地图片`
          : '请输入有效的 https:// 图片外链地址',
      );
      return;
    }

    const currentContent = mode === 'markdown' ? item.value : item.origin;
    const res = applyPicture(currentContent, mode, src, 'avatar');
    if (res.error) {
      setInlineError(res.error);
      return;
    }

    updateCellContent(selectedId, res.content, true);
    toast.success(
      currentImageSrc
        ? '已替换模块照片（开启「排版模式」可调整尺寸）'
        : '已插入图片（开启「排版模式」可自由调整照片尺寸）',
    );
    setPictureDialogOpen(false);
  };

  const activePreview = tab === 'upload' ? previewSrc : urlInput.trim();

  return (
    <Dialog.Root open={isOpen} onOpenChange={setPictureDialogOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="ui-overlay-motion fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="ui-dialog-motion fixed top-1/2 left-1/2 z-[960] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl focus:outline-none"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              </div>
              <Dialog.Title className="text-sm font-semibold text-slate-900">
                插入图片 / 证件照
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
            本地图片会自动压缩并离线内嵌到简历中，无需外部图床，导出 PDF 与 JSON 永久有效。
          </Dialog.Description>

          <form onSubmit={handleConfirm} noValidate className="mt-4">
            <Tabs.Root
              value={tab}
              onValueChange={(v) => {
                setTab(v as 'upload' | 'url');
                setInlineError(null);
              }}
            >
              <Tabs.List className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                <Tabs.Trigger
                  value="upload"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  本地上传
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="url"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  图片链接
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="upload" className="mt-3.5">
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:ring-2 focus-within:ring-blue-500/50',
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50/70 hover:border-blue-300 hover:bg-blue-50/40',
                  )}
                >
                  {isProcessing ? (
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" aria-hidden="true" />
                  ) : (
                    <Upload className="h-6 w-6 text-slate-400" aria-hidden="true" />
                  )}
                  <span className="mt-2 text-xs font-medium text-slate-700">
                    {isProcessing
                      ? '正在压缩处理图片...'
                      : `点击、拖拽或按 ${formatShortcut('V')} 直接粘贴照片（PNG / JPG / WebP）`}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-400">
                    自动等比压缩为轻量离线数据，断网与导出 PDF 永久有效
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleFileSelect}
                  />
                </label>
              </Tabs.Content>

              <Tabs.Content value="url" className="mt-3.5">
                <label htmlFor="resume-pic-url" className="block text-xs font-medium text-slate-700">
                  图片外链地址 (HTTPS)
                </label>
                <input
                  id="resume-pic-url"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setInlineError(null);
                    setUrlLoadFailed(false);
                  }}
                  placeholder="https://example.com/avatar.jpg"
                  aria-invalid={Boolean(inlineError || urlLoadFailed)}
                  aria-describedby={inlineError ? 'resume-pic-error' : undefined}
                  className={cn(
                    'mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:ring-2 focus:outline-none',
                    inlineError || urlLoadFailed
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20',
                  )}
                />
              </Tabs.Content>
            </Tabs.Root>

            {inlineError && (
              <p
                id="resume-pic-error"
                role="alert"
                className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-rose-600"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{inlineError}</span>
              </p>
            )}

            {(activePreview || currentImageSrc) && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
                {urlLoadFailed && tab === 'url' && activePreview ? (
                  <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-500">
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                ) : (
                  <img
                    src={activePreview || currentImageSrc || ''}
                    alt="图片预览"
                    onLoad={() => setUrlLoadFailed(false)}
                    onError={() => {
                      if (tab === 'url' && activePreview) {
                        setUrlLoadFailed(true);
                      }
                    }}
                    className="h-16 w-14 shrink-0 rounded-md object-cover outline-1 -outline-offset-1 outline-black/10"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-800">
                    {urlLoadFailed && tab === 'url' && activePreview
                      ? '外链图片加载失败'
                      : activePreview
                        ? '新图片预览就绪'
                        : '当前模块照片'}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 truncate text-[11px]',
                      urlLoadFailed && tab === 'url' && activePreview
                        ? 'text-rose-600'
                        : 'text-slate-500',
                    )}
                  >
                    {urlLoadFailed && tab === 'url' && activePreview
                      ? '请检查图片地址与访问权限，或改用「本地上传」'
                      : activePreview
                        ? tab === 'upload'
                          ? '已转为离线内嵌图片数据'
                          : activePreview
                        : '选择新照片或输入链接即可一键替换'}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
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
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45"
              >
                {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{currentImageSrc ? '替换当前照片' : '插入到当前模块'}</span>
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
