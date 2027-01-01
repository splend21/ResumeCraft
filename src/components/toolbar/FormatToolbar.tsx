import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bold,
  ChevronDown,
  Copy,
  ImagePlus,
  Link2,
  List,
  PaintBucket,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';
import {
  applyAlign,
  applyBold,
  applyHeading,
  applyLine,
  applyThemeBucket,
  inspectBlockFormat,
  toggleBlockquote,
  toggleList,
} from '../../lib/formatters';
import { getActiveCellSelection } from '../../lib/selection';
import { useResumeStore } from '../../store/useResumeStore';
import type { HeadingLevel, HorizontalAlign, LineKind, VerticalAlign } from '../../types/resume';
import { ToolbarButton } from '../ui/ToolbarButton';
import { AlignPopover } from './AlignPopover';
import { LinePopover } from './LinePopover';

export function FormatToolbar() {
  const layout = useResumeStore((s) => s.layout);
  const selectedId = useResumeStore((s) => s.selectedId);
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const mode = useResumeStore((s) => s.mode);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);
  const duplicateSelectedItem = useResumeStore((s) => s.duplicateSelectedItem);
  const removeSelectedItem = useResumeStore((s) => s.removeSelectedItem);
  const openLinkDialog = useResumeStore((s) => s.openLinkDialog);
  const setPictureDialogOpen = useResumeStore((s) => s.setPictureDialogOpen);

  const selectedItem = useMemo(
    () => (selectedId ? layout.find((item) => item.i === selectedId) ?? null : null),
    [layout, selectedId],
  );

  const disabled = !selectedItem || isLayoutMode;

  const activeContent = selectedItem
    ? mode === 'markdown'
      ? selectedItem.value
      : selectedItem.origin
    : '';

  const blockFormat = useMemo(
    () =>
      selectedItem
        ? inspectBlockFormat(activeContent, mode)
        : {
            heading: 'p' as HeadingLevel,
            hasList: false,
            hasBlockquote: false,
            align: { horizontal: null, vertical: null },
          },
    [selectedItem, activeContent, mode],
  );

  const runFormat = (res: { content: string; error?: string }) => {
    if (!selectedItem) return;
    if (res.error) {
      toast.error(res.error);
      return;
    }
    updateCellContent(selectedItem.i, res.content, true);
  };

  const handleHeading = (level: HeadingLevel) => {
    if (!selectedItem) return;
    runFormat(applyHeading(activeContent, mode, level));
  };

  const handleBold = () => {
    if (!selectedItem) return;
    const selectedText = getActiveCellSelection(selectedItem.i, mode);
    runFormat(applyBold(activeContent, mode, selectedText));
  };

  const handleThemeBucket = () => {
    if (!selectedItem) return;
    const selectedText = getActiveCellSelection(selectedItem.i, mode);
    runFormat(applyThemeBucket(activeContent, mode, selectedText));
  };

  const handleList = () => {
    if (!selectedItem) return;
    runFormat(toggleList(activeContent, mode));
  };

  const handleBlockquote = () => {
    if (!selectedItem) return;
    runFormat(toggleBlockquote(activeContent, mode));
  };

  const handleAlign = (target: HorizontalAlign | VerticalAlign) => {
    if (!selectedItem) return;
    runFormat(applyAlign(activeContent, mode, target));
  };

  const handleLine = (kind: LineKind) => {
    if (!selectedItem) return;
    runFormat(applyLine(activeContent, mode, kind));
  };

  const handleOpenLink = () => {
    if (!selectedItem) return;
    const selectedText = getActiveCellSelection(selectedItem.i, mode);
    openLinkDialog(selectedText);
  };

  const handleDuplicate = () => {
    const res = duplicateSelectedItem();
    if (!res.ok && res.error) {
      toast.error(res.error);
    } else {
      toast.success('已复制当前模块');
    }
  };

  const handleRemove = () => {
    removeSelectedItem();
    toast.success('已删除模块（可按 Ctrl+Z 撤销）');
  };

  const headingLabel =
    blockFormat.heading === 'h1' ? 'H1' : blockFormat.heading === 'h2' ? 'H2' : '正文';

  return (
    <div
      className="flex items-center gap-0.5"
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="单元格格式化工具"
    >
      {/* 字号切换 */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <ToolbarButton
            tooltip="字号切换（正文 / 一级标题 / 二级标题）"
            disabled={disabled}
            active={!disabled && blockFormat.heading !== 'p'}
            preserveSelection
          >
            <Type className="h-4 w-4" />
            <span className="hidden text-[11px] font-semibold xl:inline">{headingLabel}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </ToolbarButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="center"
            sideOffset={8}
            className="z-[900] w-36 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <DropdownMenu.Item
              onSelect={() => handleHeading('p')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none hover:bg-slate-100"
            >
              <span>普通正文</span>
              <span className="text-[11px] text-slate-400">3.8mm</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => handleHeading('h1')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100"
            >
              <span>一级标题</span>
              <span className="text-[11px] font-normal text-slate-400">H1</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => handleHeading('h2')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none hover:bg-slate-100"
            >
              <span>二级标题</span>
              <span className="text-[11px] font-normal text-slate-400">H2</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {/* 加粗 */}
      <ToolbarButton
        tooltip="加粗选中文字"
        shortcut="Ctrl+B"
        disabled={disabled}
        preserveSelection
        onClick={handleBold}
      >
        <Bold className="h-4 w-4" />
      </ToolbarButton>

      {/* 无序列表 */}
      <ToolbarButton
        tooltip="切换无序列表"
        disabled={disabled}
        active={!disabled && blockFormat.hasList}
        preserveSelection
        onClick={handleList}
      >
        <List className="h-4 w-4" />
      </ToolbarButton>

      {/* 模块底线（原下划线/blockquote） */}
      <ToolbarButton
        tooltip="模块底部分割线（标题下划线）"
        disabled={disabled}
        active={!disabled && blockFormat.hasBlockquote}
        preserveSelection
        onClick={handleBlockquote}
      >
        <Underline className="h-4 w-4" />
      </ToolbarButton>

      {/* 油漆桶（主题色高亮） */}
      <ToolbarButton
        tooltip="为主题色高亮选中文字（油漆桶）"
        disabled={disabled}
        preserveSelection
        onClick={handleThemeBucket}
      >
        <PaintBucket className="h-4 w-4" />
      </ToolbarButton>

      {/* 插入链接 */}
      <ToolbarButton
        tooltip="插入超链接"
        disabled={disabled}
        preserveSelection
        onClick={handleOpenLink}
      >
        <Link2 className="h-4 w-4" />
      </ToolbarButton>

      {/* 水平 & 垂直对齐 */}
      <AlignPopover disabled={disabled} align={blockFormat.align} onApplyAlign={handleAlign} />

      {/* 横竖分割线 */}
      <LinePopover disabled={disabled} onApplyLine={handleLine} />

      {/* 图片上传 / 外链 */}
      <ToolbarButton
        tooltip="插入图片（支持本地上传与外链）"
        disabled={disabled}
        preserveSelection
        onClick={() => setPictureDialogOpen(true)}
      >
        <ImagePlus className="h-4 w-4" />
      </ToolbarButton>

      <div className="mx-1 h-4 w-px bg-slate-200" />

      {/* 复制当前模块 */}
      <ToolbarButton
        tooltip="复制当前模块"
        disabled={disabled}
        preserveSelection
        onClick={handleDuplicate}
      >
        <Copy className="h-3.5 w-3.5" />
      </ToolbarButton>

      {/* 删除当前模块 */}
      <ToolbarButton
        tooltip="删除当前模块"
        disabled={disabled}
        preserveSelection
        onClick={handleRemove}
        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
      >
        <Trash2 className="h-4 w-4" />
      </ToolbarButton>
    </div>
  );
}
