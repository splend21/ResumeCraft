import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bold,
  Check,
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
import { formatShortcut } from '../../lib/platform';
import { getActiveCellSelectionRange } from '../../lib/selection';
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
  const disabledReason = isLayoutMode
    ? '请先退出排版模式以编辑文字格式'
    : '请先点击画布中的任意模块';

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
    const sel = getActiveCellSelectionRange(selectedItem.i, mode);
    runFormat(applyBold(activeContent, mode, sel?.text ?? '', sel?.range));
  };

  const handleThemeBucket = () => {
    if (!selectedItem) return;
    const sel = getActiveCellSelectionRange(selectedItem.i, mode);
    runFormat(applyThemeBucket(activeContent, mode, sel?.text ?? '', sel?.range));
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
    const sel = getActiveCellSelectionRange(selectedItem.i, mode);
    openLinkDialog(sel?.text ?? '', sel?.range ?? null);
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
    toast.success('已删除模块', {
      action: {
        label: '撤销',
        onClick: () => useResumeStore.getState().undo(),
      },
    });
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
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <ToolbarButton
            tooltip="字号切换（正文 / 一级标题 / 二级标题）"
            disabled={disabled}
            disabledReason={disabledReason}
            active={!disabled && blockFormat.heading !== 'p'}
            preserveSelection
          >
            <Type className="h-4 w-4" aria-hidden="true" />
            <span className="hidden text-[11px] font-semibold xl:inline">{headingLabel}</span>
            <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
          </ToolbarButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="center"
            sideOffset={8}
            className="ui-popover-motion z-[900] w-40 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <DropdownMenu.Item
              onSelect={() => handleHeading('p')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <span className="flex items-center gap-1.5">
                <Check
                  className={`h-3.5 w-3.5 text-blue-600 ${blockFormat.heading === 'p' ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden="true"
                />
                <span>普通正文</span>
              </span>
              <span className="text-[11px] text-slate-400">3.8mm</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => handleHeading('h1')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <span className="flex items-center gap-1.5">
                <Check
                  className={`h-3.5 w-3.5 text-blue-600 ${blockFormat.heading === 'h1' ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden="true"
                />
                <span>一级标题</span>
              </span>
              <span className="text-[11px] font-normal text-slate-400">H1</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => handleHeading('h2')}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <span className="flex items-center gap-1.5">
                <Check
                  className={`h-3.5 w-3.5 text-blue-600 ${blockFormat.heading === 'h2' ? 'opacity-100' : 'opacity-0'}`}
                  aria-hidden="true"
                />
                <span>二级标题</span>
              </span>
              <span className="text-[11px] font-normal text-slate-400">H2</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {/* 加粗 */}
      <ToolbarButton
        tooltip="加粗选中文字"
        shortcut={formatShortcut('B')}
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={handleBold}
      >
        <Bold className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      {/* 无序列表 */}
      <ToolbarButton
        tooltip="切换无序列表"
        disabled={disabled}
        disabledReason={disabledReason}
        active={!disabled && blockFormat.hasList}
        preserveSelection
        onClick={handleList}
      >
        <List className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      {/* 模块底线（原下划线/blockquote） */}
      <ToolbarButton
        tooltip="模块底部分割线（标题下划线）"
        disabled={disabled}
        disabledReason={disabledReason}
        active={!disabled && blockFormat.hasBlockquote}
        preserveSelection
        onClick={handleBlockquote}
      >
        <Underline className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      {/* 油漆桶（主题色高亮） */}
      <ToolbarButton
        tooltip="为主题色高亮选中文字（油漆桶）"
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={handleThemeBucket}
      >
        <PaintBucket className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      {/* 插入链接 */}
      <ToolbarButton
        tooltip="插入超链接"
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={handleOpenLink}
      >
        <Link2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <div className="mx-1 h-4 w-px bg-slate-200/90" />

      {/* 水平 & 垂直对齐 */}
      <AlignPopover
        disabled={disabled}
        disabledReason={disabledReason}
        align={blockFormat.align}
        onApplyAlign={handleAlign}
      />

      {/* 横竖分割线 */}
      <LinePopover
        disabled={disabled}
        disabledReason={disabledReason}
        onApplyLine={handleLine}
      />

      {/* 图片上传 / 外链 */}
      <ToolbarButton
        tooltip="插入图片（支持本地上传与外链）"
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={() => setPictureDialogOpen(true)}
      >
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <div className="mx-1 h-4 w-px bg-slate-200/90" />

      {/* 复制当前模块 */}
      <ToolbarButton
        tooltip="复制当前模块"
        shortcut={formatShortcut('D')}
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={handleDuplicate}
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      </ToolbarButton>

      {/* 删除当前模块（禁用态保持中性灰避免突兀，激活后呈现玫瑰红警示） */}
      <ToolbarButton
        tooltip="删除当前模块"
        disabled={disabled}
        disabledReason={disabledReason}
        preserveSelection
        onClick={handleRemove}
        className={disabled ? undefined : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700'}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
    </div>
  );
}
