import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { ImagePlus, Link2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { toast } from 'sonner';
import { applyPicture, extractImageSrc } from '../../lib/formatters';
import { cn } from '../../lib/cn';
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
    }
  }, [isOpen, currentImageSrc]);

  const processImageFile = async (file: File) => {
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setPreviewSrc(dataUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '图片处理失败');
    } finally {
      setIsProcessing(false);
    }
  };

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
    const currentContent = mode === 'markdown' ? item.value : item.origin;
    const res = applyPicture(currentContent, mode, src, 'avatar');
    if (res.error) {
      toast.error(res.error);
      return;
    }

    updateCellContent(selectedId, res.content, true);
    toast.success('已插入图片（开启「排版模式」可自由调整照片尺寸）');
    setPictureDialogOpen(false);
  };

  const activePreview = tab === 'upload' ? previewSrc : urlInput.trim();

  return (
    <Dialog.Root open={isOpen} onOpenChange={setPictureDialogOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="fixed top-1/2 left-1/2 z-[960] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ImagePlus className="h-4 w-4" />
              </div>
              <Dialog.Title className="text-sm font-semibold text-slate-900">
                插入图片 / 证件照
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
            本地图片会自动压缩并离线内嵌到简历中，无需外部图床，导出 PDF 与 JSON 永久有效。
          </Dialog.Description>

          <form onSubmit={handleConfirm} className="mt-4">
            <Tabs.Root value={tab} onValueChange={(v) => setTab(v as 'upload' | 'url')}>
              <Tabs.List className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                <Tabs.Trigger
                  value="upload"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium text-slate-600 transition-colors data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  本地上传
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="url"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium text-slate-600 transition-colors data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <Link2 className="h-3.5 w-3.5" />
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
                    'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50/70 hover:border-blue-300 hover:bg-blue-50/40',
                  )}
                >
                  <Upload className="h-6 w-6 text-slate-400" />
                  <span className="mt-2 text-xs font-medium text-slate-700">
                    {isProcessing
                      ? '正在压缩处理图片...'
                      : '点击或拖拽本地照片到此处（PNG / JPG / WebP）'}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-400">
                    自动等比压缩为轻量离线数据，断网与导出 PDF 永久有效
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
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
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </Tabs.Content>
            </Tabs.Root>

            {(activePreview || currentImageSrc) && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
                <img
                  src={activePreview || currentImageSrc || ''}
                  alt="图片预览"
                  className="h-16 w-14 rounded-md object-cover outline-1 -outline-offset-1 outline-black/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-800">
                    {activePreview ? '新图片预览就绪' : '当前模块照片'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {activePreview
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
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  取消
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={!activePreview || isProcessing}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:pointer-events-none disabled:opacity-45"
              >
                插入到当前模块
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
