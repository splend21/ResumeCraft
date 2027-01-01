import * as Tooltip from '@radix-ui/react-tooltip';
import { useEffect, useMemo } from 'react';
import { Toaster, toast } from 'sonner';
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
      const targetEl = e.target instanceof Element ? e.target : null;
      const targetHtmlEl = e.target instanceof HTMLElement ? e.target : null;
      const isInsideResumeCell = Boolean(targetEl?.closest('.resume-cell'));
      const isEditingInput = Boolean(
        targetHtmlEl &&
          (targetHtmlEl.tagName === 'INPUT' ||
            targetHtmlEl.tagName === 'TEXTAREA' ||
            targetHtmlEl.isContentEditable),
      );
      // 外部表单输入框（如取色器/弹窗内的 input）保留浏览器原生撤销，画布单元格内统一走 Store 撤销栈
      const isExternalInput = isEditingInput && !isInsideResumeCell;
      const hasOpenDialog =
        store.isHelpOpen ||
        store.isLinkDialogOpen ||
        store.isPictureDialogOpen ||
        store.pendingTemplateId !== null;

      const lowerKey = e.key.toLowerCase();
      const isP = lowerKey === 'p' || e.code === 'KeyP';
      const isZ = lowerKey === 'z' || e.code === 'KeyZ';
      const isY = lowerKey === 'y' || e.code === 'KeyY';
      const isD = lowerKey === 'd' || e.code === 'KeyD';

      // Ctrl/Cmd + P 拦截并切换至专业多页 A4 分页导出
      if ((e.ctrlKey || e.metaKey) && isP) {
        if (!store.isPrintView && !hasOpenDialog) {
          e.preventDefault();
          store.triggerPdfExport();
        }
        return;
      }

      if (hasOpenDialog) return;

      // Ctrl/Cmd + =/-/0 控制简历画布缩放（避免破坏浏览器固定栏比例）
      if ((e.ctrlKey || e.metaKey) && !store.isPrintView) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          store.setZoom(store.zoom + 0.1);
          return;
        }
        if (e.key === '-') {
          e.preventDefault();
          store.setZoom(store.zoom - 0.1);
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          store.setZoom(1);
          return;
        }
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

      // 排版模式键盘替代微调（WCAG 2.2 dragging-alternative）：方向键移动，Shift+方向键缩放，Delete 删除
      if (!isEditingInput && !store.isPrintView && store.isLayoutMode && store.selectedId) {
        const deltaMap: Record<string, [number, number]> = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        };
        const delta = deltaMap[e.key];
        if (delta) {
          e.preventDefault();
          if (e.shiftKey) {
            store.resizeSelectedItem(delta[0], delta[1]);
          } else {
            store.nudgeSelectedItem(delta[0], delta[1]);
          }
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          store.removeSelectedItem();
          toast.success('已删除模块', {
            action: {
              label: '撤销',
              onClick: () => useResumeStore.getState().undo(),
            },
          });
          return;
        }
      }

      // 画布与单元格内均支持全局撤销/重做与快捷复制（仅避开外部独立表单输入框、Alt 组合键与输入法组合态）
      if (
        !isExternalInput &&
        !e.isComposing &&
        !e.altKey &&
        !store.isPrintView &&
        (e.ctrlKey || e.metaKey)
      ) {
        if (isZ && !e.shiftKey) {
          e.preventDefault();
          store.undo();
        } else if ((isZ && e.shiftKey) || isY) {
          e.preventDefault();
          store.redo();
        } else if (isD && store.selectedId) {
          e.preventDefault();
          const res = store.duplicateSelectedItem();
          if (!res.ok && res.error) {
            toast.error(res.error);
          } else {
            toast.success('已复制当前模块');
          }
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
