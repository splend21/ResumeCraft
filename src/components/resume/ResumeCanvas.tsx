import { useEffect, useState } from 'react';
import GridLayout, { type Layout } from 'react-grid-layout';
import { toast } from 'sonner';
import { Camera, Plus } from 'lucide-react';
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
  PX_PER_MM,
} from '../../lib/pagination';
import { cn } from '../../lib/cn';
import { useResumeStore } from '../../store/useResumeStore';
import { ResumeCellContent } from './ResumeCellContent';

const A4_WIDTH_PX = PAGE_WIDTH_MM * PX_PER_MM; // ≈ 793.7px

export function ResumeCanvas() {
  const layout = useResumeStore((s) => s.layout);
  const selectedId = useResumeStore((s) => s.selectedId);
  const isLayoutMode = useResumeStore((s) => s.isLayoutMode);
  const mode = useResumeStore((s) => s.mode);
  const zoom = useResumeStore((s) => s.zoom);
  const recentlyAddedId = useResumeStore((s) => s.recentlyAddedId);

  const selectCell = useResumeStore((s) => s.selectCell);
  const updateCellContent = useResumeStore((s) => s.updateCellContent);
  const updateGridPositions = useResumeStore((s) => s.updateGridPositions);
  const addGridItem = useResumeStore((s) => s.addGridItem);
  const clearRecentlyAdded = useResumeStore((s) => s.clearRecentlyAdded);
  const setPictureDialogOpen = useResumeStore((s) => s.setPictureDialogOpen);

  // 视口宽度小于 A4 纸张时自动按比例缩放适配，确保窄屏与移动端也能完整浏览整页简历
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const responsiveFitScale =
    viewportWidth < A4_WIDTH_PX + 32
      ? Math.max(0.42, (viewportWidth - 24) / A4_WIDTH_PX)
      : 1;
  const effectiveScale = Number((zoom * responsiveFitScale).toFixed(3));

  // 新增模块后自动平滑滚动到视口中央
  useEffect(() => {
    if (!recentlyAddedId) return;
    const el = document.getElementById(recentlyAddedId);
    if (el) {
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

  return (
    <div
      className="flex min-h-screen w-full overflow-x-auto px-3 pt-28 pb-24 sm:px-8"
      onClick={() => {
        if (selectedId) selectCell(null);
      }}
    >
      {/* 使用 mx-auto 替代 justify-center，防止内容超宽时左侧被推出视口外不可滚动 */}
      <div
        className="mx-auto shrink-0"
        style={{
          width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px`,
        }}
      >
        <div
          className="origin-top-left transition-transform duration-150 ease-out"
          style={{
            width: `${PAGE_WIDTH_MM}mm`,
            transform: effectiveScale === 1 ? undefined : `scale(${effectiveScale})`,
          }}
        >
          {/* 排版模式浮动提示条 */}
          {isLayoutMode && (
            <div
              className="no-print mb-3 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/95 px-3.5 py-2 text-xs text-blue-800 shadow-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <span>
                <strong>排版模式已开启</strong>：拖动任意模块调整位置，拖拽模块右下角手柄调整宽高。
              </span>
              <button
                type="button"
                onClick={() => useResumeStore.getState().toggleLayoutMode(false)}
                className="ml-4 shrink-0 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-700"
              >
                完成排版 (Esc)
              </button>
            </div>
          )}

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
                  className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  新增第一个模块
                </button>
              </div>
            ) : (
              <div className={cn('relative', isLayoutMode && 'layout-grid-guides')}>
                <GridLayout
                  className={cn(
                    'resume-grid-layout',
                    isLayoutMode ? 'is-layout-mode' : 'is-edit-interactive',
                  )}
                  layout={layout}
                  cols={GRID_COLS}
                  rowHeight={GRID_ROW_HEIGHT_PX}
                  width={GRID_WIDTH_PX}
                  margin={GRID_MARGIN}
                  isResizable={isLayoutMode}
                  isDraggable={isLayoutMode}
                  onLayoutChange={handleLayoutChange}
                >
                  {layout.map((item) => {
                    const isSelected = !isLayoutMode && selectedId === item.i;
                    const cellContent = mode === 'markdown' ? item.value : item.origin;
                    const isImageCell = Boolean(extractImageSrc(cellContent, mode));

                    return (
                      <div
                        key={item.i}
                        id={item.i}
                        className={cn('resume-cell group', isSelected && 'is-selected')}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isLayoutMode) return;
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
                          onFinishEdit={() => selectCell(null)}
                          onNotifyError={(msg) => toast.error(msg)}
                        />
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
                            <Camera className="h-3 w-3 shrink-0" />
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
