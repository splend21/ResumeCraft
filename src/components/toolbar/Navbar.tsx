import {
  Eye,
  FileText,
  HelpCircle,
  LayoutGrid,
  Plus,
  Printer,
  Redo2,
  Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useResumeStore } from '../../store/useResumeStore';
import { ToolbarButton } from '../ui/ToolbarButton';
import { ColorPicker } from './ColorPicker';
import { FileMenu } from './FileMenu';
import { FormatToolbar } from './FormatToolbar';
import { ModeSwitch } from './ModeSwitch';
import { TemplatePicker } from './TemplatePicker';

export function Navbar() {
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);

  const toggleLayoutMode = useResumeStore((s) => s.toggleLayoutMode);
  const addGridItem = useResumeStore((s) => s.addGridItem);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  const enterPrintPreview = useResumeStore((s) => s.enterPrintPreview);
  const triggerPdfExport = useResumeStore((s) => s.triggerPdfExport);
  const setHelpOpen = useResumeStore((s) => s.setHelpOpen);

  const handleAddGrid = () => {
    const res = addGridItem();
    if (!res.ok && res.error) {
      toast.error(res.error);
    }
  };

  return (
    <header
      className="no-print fixed top-0 right-0 left-0 z-[500] border-b border-slate-200/85 bg-white/95 backdrop-blur-md"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 第一层：文档级主导航（品牌、模板、模式切换、预览、导入导出、导出 PDF） */}
      <div className="flex h-12 items-center justify-between gap-2 border-b border-slate-100 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <div className="flex shrink-0 items-center gap-2 pr-0.5 sm:pr-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <FileText className="h-4 w-4" />
            </div>
            <div className="hidden flex-col leading-none sm:flex">
              <span className="text-[13px] font-bold tracking-tight text-slate-900">
                ResumeCraft
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-slate-400">
                自由网格简历工坊
              </span>
            </div>
          </div>

          <div className="hidden h-4 w-px bg-slate-200 sm:block" />
          <TemplatePicker />
          <ModeSwitch />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <ToolbarButton
            tooltip="使用帮助与快捷键"
            onClick={() => setHelpOpen(true)}
            className="hidden sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarButton
            tooltip="A4 多页分页预览"
            onClick={enterPrintPreview}
            className="hidden border border-slate-200/90 bg-white px-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:inline-flex"
          >
            <Eye className="h-3.5 w-3.5 text-slate-600" />
            <span className="hidden md:inline">预览</span>
          </ToolbarButton>

          <FileMenu />

          <button
            type="button"
            onClick={triggerPdfExport}
            aria-label="导出 PDF"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white shadow-xs transition-colors transition-transform hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 sm:px-3"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">导出 PDF</span>
          </button>
        </div>
      </div>

      {/* 第二层：居中排版与格式编辑工具栏（1024px+ 全量直出零滚动条，窄屏可流畅横滑） */}
      <div className="no-scrollbar flex h-10 w-full items-center justify-start overflow-x-auto bg-slate-50/85 px-2.5 md:justify-center">
        <div className="flex shrink-0 items-center gap-0.5">
          <ToolbarButton
            tooltip={isLayoutMode ? '退出排版模式' : '开启排版模式（拖拽移动与缩放）'}
            shortcut="Alt+L"
            active={isLayoutMode}
            onClick={() => toggleLayoutMode()}
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="text-xs font-medium">排版模式</span>
          </ToolbarButton>

          <ColorPicker />

          <ToolbarButton tooltip="新增内容模块" onClick={handleAddGrid}>
            <Plus className="h-4 w-4" />
            <span className="hidden text-xs font-medium lg:inline">新增模块</span>
          </ToolbarButton>

          <div className="mx-1.5 h-4 w-px bg-slate-200/90" />

          <ToolbarButton
            tooltip="撤销"
            shortcut="Ctrl+Z"
            disabled={!canUndo}
            disabledReason="暂无可撤销的操作"
            onClick={undo}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarButton
            tooltip="重做"
            shortcut="Ctrl+Shift+Z"
            disabled={!canRedo}
            disabledReason="暂无可重做的操作"
            onClick={redo}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolbarButton>

          <div className="mx-1.5 h-4 w-px bg-slate-200/90" />

          <FormatToolbar />

          {/* 窄屏补充快捷入口：分页预览 */}
          <div className="mx-1.5 h-4 w-px bg-slate-200/90 sm:hidden" />
          <ToolbarButton
            tooltip="A4 分页预览"
            onClick={enterPrintPreview}
            className="sm:hidden"
          >
            <Eye className="h-4 w-4" />
          </ToolbarButton>
        </div>
      </div>
    </header>
  );
}
