import * as Tooltip from '@radix-ui/react-tooltip';
import { useEffect, useMemo } from 'react';
import { Toaster } from 'sonner';
import { ConfirmTemplateDialog } from './components/dialogs/ConfirmTemplateDialog';
import { HelpDialog } from './components/dialogs/HelpDialog';
import { LinkDialog } from './components/dialogs/LinkDialog';
import { PictureDialog } from './components/dialogs/PictureDialog';
import { PrintResume } from './components/resume/PrintResume';
import { ResumeCanvas } from './components/resume/ResumeCanvas';
import { Navbar } from './components/toolbar/Navbar';
import { StatusBar } from './components/workspace/StatusBar';
import { useResumeStore } from './store/useResumeStore';

export function App() {
  const themeColor = useResumeStore((s) => s.themeColor);
  const isPrintView = useResumeStore((s) => s.isPrintView);
  const enterDirectPrintMode = useResumeStore((s) => s.enterDirectPrintMode);

  // 检查 URL 是否包含 ?print=1（供无头 Chrome 回归测试脚本与直接打印入口使用）
  const isDirectPrintQuery = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('print') === '1';
  }, []);

  // 1. 同步主题色至全局 CSS Custom Property
  useEffect(() => {
    document.documentElement.style.setProperty('--resume-theme-color', themeColor);
  }, [themeColor]);

  // 2. ?print=1 直达打印视图（不自动弹打印框）
  useEffect(() => {
    if (isDirectPrintQuery) {
      enterDirectPrintMode();
    }
  }, [isDirectPrintQuery, enterDirectPrintMode]);

  // 3. 全局快捷键与拖拽防护
  useEffect(() => {
    const handleDragStart = (e: DragEvent) => {
      // 允许 react-grid-layout 拖拽，但阻止浏览器原生图片/文本拖影干扰
      if ((e.target as HTMLElement | null)?.tagName === 'IMG') {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const store = useResumeStore.getState();
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      // Ctrl/Cmd + P 拦截并切换至专业多页 A4 分页导出
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        if (!store.isPrintView) {
          e.preventDefault();
          store.triggerPdfExport();
        }
        return;
      }

      // Esc 依次退出预览 / 排版模式 / 选中单元格
      if (e.key === 'Escape') {
        if (store.isPrintView && !isDirectPrintQuery) {
          store.exitPrintView();
          return;
        }
        if (store.isLayoutMode) {
          store.toggleLayoutMode(false);
          return;
        }
        if (store.selectedId) {
          store.selectCell(null);
        }
        return;
      }

      // Alt + L 快速切换排版模式
      if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        store.toggleLayoutMode();
        return;
      }

      // 非输入框焦点时的全局撤销/重做
      if (!isEditingInput && (e.ctrlKey || e.metaKey)) {
        const key = e.key.toLowerCase();
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          store.undo();
        } else if ((key === 'z' && e.shiftKey) || key === 'y') {
          e.preventDefault();
          store.redo();
        }
      }
    };

    window.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDirectPrintQuery]);

  const showPrintView = isPrintView || isDirectPrintQuery;

  return (
    <Tooltip.Provider delayDuration={300}>
      <div
        id="app"
        className={showPrintView ? 'min-h-screen w-full' : 'studio-canvas-bg min-h-screen w-full'}
      >
        {showPrintView ? (
          <PrintResume isDirectPrintQuery={isDirectPrintQuery} />
        ) : (
          <>
            <Navbar />
            <ResumeCanvas />
            <StatusBar />
          </>
        )}

        <HelpDialog />
        <LinkDialog />
        <PictureDialog />
        <ConfirmTemplateDialog />
        <Toaster
          position="bottom-left"
          richColors
          closeButton
          toastOptions={{
            className: 'no-print text-xs',
          }}
        />
      </div>
    </Tooltip.Provider>
  );
}

export default App;
