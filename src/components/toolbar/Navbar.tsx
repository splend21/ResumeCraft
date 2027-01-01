import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Eye,
  FileText,
  HelpCircle,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Redo2,
  Undo2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { formatShortcut } from '../../lib/platform';
import { useResumeStore } from '../../store/useResumeStore';
import { ToolbarButton } from '../ui/ToolbarButton';
import { AddModuleMenu } from './AddModuleMenu';
import { ColorPicker } from './ColorPicker';
import { FileMenu } from './FileMenu';
import { FormatToolbar } from './FormatToolbar';
import { ModeSwitch } from './ModeSwitch';
import { TemplatePicker } from './TemplatePicker';

const GITHUB_PROFILE_URL = 'https://github.com/splend21';

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function Navbar() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);

  const toggleLayoutMode = useResumeStore((s) => s.toggleLayoutMode);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  const enterPrintPreview = useResumeStore((s) => s.enterPrintPreview);
  const setHelpOpen = useResumeStore((s) => s.setHelpOpen);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast.error('当前浏览器环境不支持全屏切换');
    }
  };

  return (
    <header
      className="no-print fixed top-0 right-0 left-0 z-[500] border-b border-slate-200/85 bg-white/95 backdrop-blur-md"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 第一层：左（品牌 + 模板 + 模式） / 右（等宽图标组 + 唯一深色主按钮） */}
      <div className="flex h-12 items-center justify-between gap-2 border-b border-slate-100/90 px-3 sm:px-4">
        {/* 左区：精炼单行品牌 + 模板选择 + 模式切换 */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="hidden text-[15px] font-bold tracking-[-0.02em] text-slate-900 sm:inline">
              ResumeCraft
            </span>
          </div>

          <div className="hidden h-4 w-px bg-slate-200/85 sm:block" />
          <TemplatePicker />
          <ModeSwitch />
        </div>

        {/* 右区：预览 / 全屏 / 帮助 / Github 纯图标组 + 唯一深色主按钮「导入导出」 */}
        <div className="flex shrink-0 items-center justify-end gap-1">
          <ToolbarButton
            tooltip="A4 多页分页预览"
            onClick={enterPrintPreview}
            className="hidden h-8 w-8 rounded-lg px-0 text-slate-500 hover:bg-slate-100 hover:text-slate-950 sm:inline-flex"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarButton
            tooltip={isFullscreen ? '退出全屏' : '全屏专注模式'}
            active={isFullscreen}
            onClick={handleToggleFullscreen}
            className="hidden h-8 w-8 rounded-lg px-0 text-slate-500 hover:bg-slate-100 hover:text-slate-950 sm:inline-flex"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </ToolbarButton>

          <ToolbarButton
            tooltip="使用帮助与快捷键"
            onClick={() => setHelpOpen(true)}
            className="hidden h-8 w-8 rounded-lg px-0 text-slate-500 hover:bg-slate-100 hover:text-slate-950 sm:inline-flex"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <Tooltip.Root delayDuration={240}>
            <Tooltip.Trigger asChild>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Github"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors transition-transform duration-150 ease-out hover:bg-slate-100 hover:text-slate-950 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
              >
                <GithubMark className="h-4 w-4" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="bottom"
                sideOffset={6}
                className="ui-popover-motion z-[1000] rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-md select-none"
              >
                Github
                <Tooltip.Arrow className="fill-slate-900" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>

          <div className="ml-1">
            <FileMenu />
          </div>
        </div>
      </div>

      {/* 第二层：居中排版与格式编辑工具栏（1024px+ 全量直出零滚动条，窄屏可流畅横滑） */}
      <div className="no-scrollbar flex h-10 w-full items-center justify-start overflow-x-auto bg-slate-50/85 px-2.5 md:justify-center">
        <div className="flex shrink-0 items-center gap-0.5">
          <ToolbarButton
            tooltip={
              isLayoutMode
                ? '退出排版模式（也可在画布点击右键退出）'
                : '开启排版模式（拖拽移动与缩放，也可在画布点击右键切换）'
            }
            shortcut="点击右键"
            active={isLayoutMode}
            onClick={() => toggleLayoutMode()}
            className={isLayoutMode ? 'shadow-xs' : undefined}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">排版模式</span>
          </ToolbarButton>

          <ColorPicker />

          <AddModuleMenu />

          <div className="mx-1.5 h-4 w-px bg-slate-200/90" />

          <ToolbarButton
            tooltip="撤销"
            shortcut={formatShortcut('Z')}
            disabled={!canUndo}
            disabledReason="暂无可撤销的操作"
            onClick={undo}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarButton
            tooltip="重做"
            shortcut={formatShortcut('Shift+Z')}
            disabled={!canRedo}
            disabledReason="暂无可重做的操作"
            onClick={redo}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolbarButton>

          <div className="mx-1.5 h-4 w-px bg-slate-200/90" />

          <FormatToolbar />

          {/* 窄屏补充快捷入口：分页预览与帮助 */}
          <div className="mx-1.5 h-4 w-px bg-slate-200/90 sm:hidden" />
          <ToolbarButton
            tooltip="A4 分页预览"
            onClick={enterPrintPreview}
            className="sm:hidden"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            tooltip="使用帮助与快捷键"
            onClick={() => setHelpOpen(true)}
            className="sm:hidden"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
        </div>
      </div>
    </header>
  );
}
