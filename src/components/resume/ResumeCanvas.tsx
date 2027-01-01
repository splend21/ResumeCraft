import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import GridLayout, { type Layout } from 'react-grid-layout';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Copy,
  Eye,
  EyeOff,
  LayoutGrid,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { extractImageSrc } from '../../lib/formatters';
import {
  GRID_COLS,
  GRID_MARGIN,
  GRID_ROW_HEIGHT_PX,
  GRID_WIDTH_PX,
  PAGE_CONTENT_HEIGHT_MM,
  PAGE_CONTENT_WIDTH_MM,
  PAGE_PADDING_MM,
  PAGE_PADDING_X_MM,
  PAGE_WIDTH_MM,
} from '../../lib/pagination';
import { A4_WIDTH_PX, useA4ViewportScale } from '../../lib/useA4ViewportScale';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import { ResumeCellContent } from './ResumeCellContent';

export function ResumeCanvas() {
  const layout = useResumeStore((s) => s.layout);
  const selectedId = useResumeStore((s) => s.selectedId);
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const showLayoutCellBg = useResumeStore((s) => s.showLayoutCellBg);
  const mode = useResumeStore((s) => s.mode);
  const zoom = useResumeStore((s) => s.zoom);
  const recentlyAddedId = useResumeStore((s) => s.recentlyAddedId);

  const selectCell = useResumeStore((s) => s.selectCell);
  const toggleLayoutMode = useResumeStore((s) => s.toggleLayoutMode);
  const toggleLayoutCellBg = useResumeStore((s) => s.toggleLayoutCellBg);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);
  const updateGridPositions = useResumeStore((s) => s.updateGridPositions);
  const nudgeSelectedItem = useResumeStore((s) => s.nudgeSelectedItem);
  const resizeSelectedItem = useResumeStore((s) => s.resizeSelectedItem);
  const addGridItem = useResumeStore((s) => s.addGridItem);
  const duplicateSelectedItem = useResumeStore((s) => s.duplicateSelectedItem);
  const removeSelectedItem = useResumeStore((s) => s.removeSelectedItem);
  const clearRecentlyAdded = useResumeStore((s) => s.clearRecentlyAdded);
  const setPictureDialogOpen = useResumeStore((s) => s.setPictureDialogOpen);

  const canvasViewportRef = useRef<HTMLDivElement>(null);
  const scaledPaperRef = useRef<HTMLDivElement>(null);
  const [paperHeight, setPaperHeight] = useState<number | null>(null);

  const responsiveFitScale = useA4ViewportScale(true);
  const handleFinishEdit = useCallback(() => selectCell(null), [selectCell]);
  const handleNotifyError = useCallback((msg: string) => {
    toast.error(msg);
  }, []);

  // 同步测量缩放前的纸张高度，避免放大裁剪或缩小后底部产生大段空白
  useEffect(() => {
    const el = scaledPaperRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateHeight = () => {
      const h = el.offsetHeight;
      if (h > 0) setPaperHeight(h);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [layout.length, isLayoutMode]);

  // 画布区域支持 Ctrl/Cmd + 滚轮精细缩放
  useEffect(() => {
    const el = canvasViewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const { zoom: currentZoom, setZoom } = useResumeStore.getState();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      setZoom(currentZoom + step);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const effectiveScale = Number((zoom * responsiveFitScale).toFixed(3));

  const selectedItem = useMemo(
    () => (selectedId ? layout.find((item) => item.i === selectedId) ?? null : null),
    [layout, selectedId],
  );

  // 新增模块后自动平滑滚动到视口中央
  useEffect(() => {
    if (!recentlyAddedId) return;
    const el = document.getElementById(recentlyAddedId);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    clearRecentlyAdded();
  }, [recentlyAddedId, clearRecentlyAdded]);

  const handleLayoutChange = (nextLayout: Layout[]) => {
    updateGridPositions(nextLayout);
  };

  const handleAddFirstModule = () => {
    const res = addGridItem();
    if (!res.ok && res.error) {
      toast.error(res.error);
    }
  };

  const handleDuplicateSelected = () => {
    const res = duplicateSelectedItem();
    if (!res.ok && res.error) {
      toast.error(res.error);
    } else {
      toast.success('已复制当前模块');
    }
  };

  const handleRemoveSelected = () => {
    removeSelectedItem();
    toast.success('已删除模块', {
      action: {
        label: '撤销',
        onClick: () => useResumeStore.getState().undo(),
      },
    });
  };

  const handleCanvasContextMenu = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const store = useResumeStore.getState();
    const hasOpenDialog =
      store.isHelpOpen ||
      store.isLinkDialogOpen ||
      store.isPictureDialogOpen ||
      store.pendingTemplateId !== null;
    if (hasOpenDialog || store.isPrintView) return;

    store.toggleLayoutMode();
  };

  return (
    <div
      ref={canvasViewportRef}
      className="flex min-h-screen w-full overflow-x-auto px-3 pt-28 pb-24 sm:px-8"
      onContextMenu={handleCanvasContextMenu}
      onClick={() => {
        if (selectedId) selectCell(null);
      }}
    >
      {/* 排版模式顶部毛玻璃悬浮胶囊（固定悬浮于顶栏下方留白处，不推挤 A4 纸张、0 布局抖动且滚动常驻） */}
      {isLayoutMode && (
        <div
          role="region"
          aria-label="排版模式控制栏"
          className="no-print ui-float-in fixed top-[94px] left-1/2 z-[420] flex max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs text-slate-700 shadow-lg shadow-slate-900/10 backdrop-blur-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5 pl-1">
            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
            <strong className="font-semibold text-slate-900">排版模式已开启</strong>
            {selectedItem ? (
              <span className="hidden font-mono text-[11px] text-slate-500 tabular-nums sm:inline">
                · 列 {selectedItem.x + 1}-{selectedItem.x + selectedItem.w} · 第 {selectedItem.y + 1} 行 · {selectedItem.w}×{selectedItem.h}
              </span>
            ) : (
              <span className="hidden text-slate-500 sm:inline">
                · 悬停或点选模块拖拽微调
              </span>
            )}
          </div>

          {selectedItem && (
            <>
              <div className="h-3.5 w-px bg-slate-200" />
              <div
                className="flex items-center gap-0.5 text-slate-600"
                role="group"
                aria-label="选中模块精准微调"
              >
                <button
                  type="button"
                  aria-label="左移一列"
                  title="左移一列 (←)"
                  disabled={selectedItem.x <= 0}
                  onClick={() => nudgeSelectedItem(-1, 0)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="上移一行"
                  title="上移一行 (↑)"
                  disabled={selectedItem.y <= 0}
                  onClick={() => nudgeSelectedItem(0, -1)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="下移一行"
                  title="下移一行 (↓)"
                  onClick={() => nudgeSelectedItem(0, 1)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="右移一列"
                  title="右移一列 (→)"
                  disabled={selectedItem.x + selectedItem.w >= GRID_COLS}
                  onClick={() => nudgeSelectedItem(1, 0)}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <div className="mx-1 h-3.5 w-px bg-slate-200" />

                <span className="px-0.5 font-mono text-[10px] text-slate-400 select-none">宽</span>
                <button
                  type="button"
                  aria-label="减小宽度"
                  title="减小宽度 (Shift+←)"
                  disabled={selectedItem.w <= 1}
                  onClick={() => resizeSelectedItem(-1, 0)}
                  className="flex h-6 w-5 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <Minus className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="增加宽度"
                  title="增加宽度 (Shift+→)"
                  disabled={selectedItem.x + selectedItem.w >= GRID_COLS}
                  onClick={() => resizeSelectedItem(1, 0)}
                  className="flex h-6 w-5 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                </button>

                <span className="ml-0.5 px-0.5 font-mono text-[10px] text-slate-400 select-none">高</span>
                <button
                  type="button"
                  aria-label="减小高度"
                  title="减小高度 (Shift+↑)"
                  disabled={selectedItem.h <= 1}
                  onClick={() => resizeSelectedItem(0, -1)}
                  className="flex h-6 w-5 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none disabled:opacity-30"
                >
                  <Minus className="h-3 w-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="增加高度"
                  title="增加高度 (Shift+↓)"
                  onClick={() => resizeSelectedItem(0, 1)}
                  className="flex h-6 w-5 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                </button>

                <div className="mx-1 h-3.5 w-px bg-slate-200" />

                <button
                  type="button"
                  aria-label="删除选中模块"
                  title="删除模块 (Delete)"
                  onClick={handleRemoveSelected}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-2 focus-visible:ring-rose-500/50 focus-visible:outline-none"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          <div className="h-3.5 w-px bg-slate-200" />

          <button
            type="button"
            aria-pressed={showLayoutCellBg}
            title={showLayoutCellBg ? '隐藏静止模块的背景与边框' : '显示所有模块的背景与边框'}
            onClick={toggleLayoutCellBg}
            className={cn(
              'inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none',
              showLayoutCellBg
                ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/90 hover:bg-blue-100/80'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            {showLayoutCellBg ? (
              <Eye className="h-3 w-3" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3 w-3" aria-hidden="true" />
            )}
            <span>模块背景</span>
          </button>

          <button
            type="button"
            onClick={() => toggleLayoutMode(false)}
            className="ml-0.5 shrink-0 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white shadow-xs transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98]"
          >
            完成排版 (Esc)
          </button>
        </div>
      )}

      {/* 使用 mx-auto 替代 justify-center，防止内容超宽时左侧被推出视口外不可滚动 */}
      <div
        className="mx-auto shrink-0"
        style={{
          width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px`,
          height:
            paperHeight && effectiveScale !== 1
              ? `${Math.ceil(paperHeight * effectiveScale)}px`
              : undefined,
        }}
      >
        <div
          ref={scaledPaperRef}
          className="origin-top-left transition-transform duration-150 ease-out"
          style={{
            width: `${PAGE_WIDTH_MM}mm`,
            transform: effectiveScale === 1 ? undefined : `scale(${effectiveScale})`,
          }}
        >
          {/* 纸张主体：物理尺寸与打印 A4 100% 同步，编辑画布保持极致干净无红线 */}
          <main
            className={cn(
              'resume-paper-sheet relative rounded-[3px] border border-slate-900/10',
              'shadow-[0_1px_2px_rgba(15,23,42,0.06),0_14px_36px_-10px_rgba(15,23,42,0.14)]',
            )}
            style={{
              width: `${PAGE_CONTENT_WIDTH_MM + PAGE_PADDING_X_MM * 2}mm`,
              minHeight: `${PAGE_CONTENT_HEIGHT_MM + PAGE_PADDING_MM * 2}mm`,
              padding: `${PAGE_PADDING_MM}mm ${PAGE_PADDING_X_MM}mm`,
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && selectedId) {
                selectCell(null);
              }
            }}
          >
            {layout.length === 0 ? (
              <div
                className="flex min-h-[240mm] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <p className="text-base font-semibold text-slate-800">空白自由画布</p>
                <p className="mt-1.5 max-w-sm text-sm text-slate-500">
                  当前简历还没有模块。你可以添加第一个内容模块，或从顶部选择内置模板快速开始。
                </p>
                <button
                  type="button"
                  onClick={handleAddFirstModule}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  新增第一个模块
                </button>
              </div>
            ) : (
              <div className="relative">
                <GridLayout
                  className={cn(
                    'resume-grid-layout',
                    isLayoutMode ? 'is-layout-mode' : 'is-edit-interactive',
                    isLayoutMode && !showLayoutCellBg && 'hide-cell-bg',
                  )}
                  layout={layout}
                  cols={GRID_COLS}
                  rowHeight={GRID_ROW_HEIGHT_PX}
                  width={GRID_WIDTH_PX}
                  margin={GRID_MARGIN}
                  compactType={null}
                  isResizable={isLayoutMode}
                  isDraggable={isLayoutMode}
                  onDragStart={(_layout, oldItem) => {
                    if (oldItem?.i) selectCell(oldItem.i);
                  }}
                  onResizeStart={(_layout, oldItem) => {
                    if (oldItem?.i) selectCell(oldItem.i);
                  }}
                  onLayoutChange={handleLayoutChange}
                >
                  {layout.map((item) => {
                    const isSelected = !isLayoutMode && selectedId === item.i;
                    const isLayoutSelected = isLayoutMode && selectedId === item.i;
                    const cellContent = mode === 'markdown' ? item.value : item.origin;
                    const isImageCell = Boolean(extractImageSrc(cellContent, mode));
                    const placeFloatingBelow = item.y <= 1;

                    return (
                      <div
                        key={item.i}
                        id={item.i}
                        className={cn(
                          'resume-cell group',
                          isSelected && 'is-selected',
                          isLayoutSelected && 'is-layout-selected',
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (selectedId !== item.i) {
                            selectCell(item.i);
                          }
                        }}
                        onDoubleClick={(e) => {
                          if (isLayoutMode || mode !== 'normal' || !isImageCell) return;
                          e.stopPropagation();
                          selectCell(item.i);
                          setPictureDialogOpen(true);
                        }}
                      >
                        <ResumeCellContent
                          item={item}
                          mode={mode}
                          isSelected={isSelected}
                          isLayoutMode={isLayoutMode}
                          onCommitContent={updateCellContent}
                          onFinishEdit={handleFinishEdit}
                          onNotifyError={handleNotifyError}
                        />

                        {/* 排版模式选中时显示清晰坐标尺寸角标 */}
                        {isLayoutSelected && (
                          <span
                            className="no-print pointer-events-none absolute -top-5 left-0 z-30 rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap text-white shadow-xs tabular-nums"
                            aria-hidden="true"
                          >
                            {item.w}列×{item.h}行 · ({item.x + 1}, {item.y + 1})
                          </span>
                        )}

                        {/* 编辑态选中模块的就近悬浮快捷操作胶囊（不遮挡正文，顶行自动贴底显示） */}
                        {isSelected && (
                          <div
                            role="toolbar"
                            aria-label="当前模块快捷操作"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => e.stopPropagation()}
                            className={cn(
                              'no-print ui-float-in absolute right-0 z-[70] flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white/95 p-0.5 shadow-md shadow-slate-900/10 backdrop-blur-sm',
                              placeFloatingBelow ? '-bottom-8' : '-top-8',
                            )}
                          >
                            <span className="hidden px-1.5 font-mono text-[10px] text-slate-400 tabular-nums select-none sm:inline">
                              {item.w}×{item.h}
                            </span>
                            <button
                              type="button"
                              aria-label="排版微调此模块"
                              title="进入排版模式调整位置与宽高（也可在画布点击鼠标右键切换）"
                              onClick={() => toggleLayoutMode(true)}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                            >
                              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label="复制此模块"
                              title="复制当前模块 (Ctrl+D)"
                              onClick={handleDuplicateSelected}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label="删除此模块"
                              title="删除当前模块"
                              onClick={handleRemoveSelected}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-2 focus-visible:ring-rose-500/50 focus-visible:outline-none"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        {isImageCell && !isLayoutMode && (
                          <button
                            type="button"
                            aria-label="更换照片"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectCell(item.i);
                              setPictureDialogOpen(true);
                            }}
                            className={cn(
                              'no-print absolute inset-x-1.5 bottom-1.5 z-20 flex h-7 items-center justify-center gap-1 rounded-md',
                              'bg-slate-900/80 px-2 text-[11px] font-medium text-white shadow-sm backdrop-blur-[2px]',
                              'transition-opacity transition-colors duration-150 ease-out hover:bg-slate-900',
                              'focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none',
                              isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                            )}
                          >
                            <Camera className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>更换照片</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </GridLayout>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
