import { useEffect, useMemo, useState } from 'react';
import GridLayout from 'react-grid-layout';
import { ArrowLeft, Printer } from 'lucide-react';
import {
  alignStateToClassName,
  parseMarkdown,
  parseOriginSection,
} from '../../lib/markdown';
import {
  GRID_COLS,
  GRID_MARGIN,
  GRID_ROW_HEIGHT_PX,
  GRID_WIDTH_PX,
  PAGE_HEIGHT_MM,
  PAGE_WIDTH_MM,
  PX_PER_MM,
  splitLayoutByPage,
} from '../../lib/pagination';
import { useResumeStore } from '../../store/useResumeStore';

const A4_WIDTH_PX = PAGE_WIDTH_MM * PX_PER_MM;
const A4_HEIGHT_PX = PAGE_HEIGHT_MM * PX_PER_MM;

interface PrintResumeProps {
  /** 是否通过 ?print=1 直达（无头测试/脚本打印时隐藏预览顶栏） */
  isDirectPrintQuery: boolean;
}

/**
 * 导出 PDF 时的只读分页视图：
 * - 布局按「整块不切割」策略分配到各 A4 页面（Word 式自动分页）
 * - 非最后一页垂直居中（消除整块搬迁留下的底部空隙不对称）
 * - 最后一页顶对齐（简历惯例，避免少量内容悬空在页面中部）
 * - 每页 @media print break-after: page 精确分页
 */
export function PrintResume({ isDirectPrintQuery }: PrintResumeProps) {
  const layout = useResumeStore((s) => s.layout);
  const mode = useResumeStore((s) => s.mode);
  const autoTriggerPrint = useResumeStore((s) => s.autoTriggerPrint);
  const exitPrintView = useResumeStore((s) => s.exitPrintView);

  const pages = useMemo(() => splitLayoutByPage(layout), [layout]);

  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );

  useEffect(() => {
    if (isDirectPrintQuery) return;
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isDirectPrintQuery]);

  const previewScale =
    !isDirectPrintQuery && viewportWidth < A4_WIDTH_PX + 32
      ? Math.max(0.42, Number(((viewportWidth - 24) / A4_WIDTH_PX).toFixed(3)))
      : 1;

  useEffect(() => {
    if (!autoTriggerPrint) return;
    let cancelled = false;

    // 等待字体与未加载完成的图片（最多 1500ms）就绪后再拉起打印对话框
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('.print-resume-pages img'));
    const imgPromises = imgs
      .filter((img) => !img.complete)
      .map(
        (img) =>
          new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          }),
      );

    const fontReady = document.fonts?.ready ?? Promise.resolve();
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 1500));

    Promise.race([Promise.all([fontReady, ...imgPromises]), timeout]).then(() => {
      if (!cancelled) {
        window.print();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [autoTriggerPrint]);

  useEffect(() => {
    const handleAfterPrint = () => {
      if (autoTriggerPrint) {
        exitPrintView();
      }
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, [autoTriggerPrint, exitPrintView]);

  return (
    <div className={isDirectPrintQuery ? 'w-full' : 'min-h-screen w-full pb-16'}>
      {/* 交互式打印预览控制条：?print=1 自动化模式与 @media print 均彻底隐藏 */}
      {!isDirectPrintQuery && (
        <header className="no-print sticky top-0 z-50 mb-6 flex min-h-14 w-full flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-4 py-2 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={exitPrintView}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              返回编辑
            </button>
            <div className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span className="text-sm font-semibold text-slate-900">A4 分页打印预览</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              共 {pages.length} 页 · A4 无边距整块分页
            </span>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98] sm:px-4"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            立即打印 / 另存为 PDF
          </button>
        </header>
      )}

      <div className="print-resume-pages">
        {pages.map((pageItems, pageIndex) => {
          const isLastPage = pageIndex === pages.length - 1;
          return (
            <div
              key={pageIndex}
              className="print-resume-page-slot flex flex-col items-center"
            >
              {!isDirectPrintQuery && pages.length > 1 && (
                <div className="no-print mb-1.5 text-[11px] font-medium text-slate-500 tabular-nums">
                  第 {pageIndex + 1} / {pages.length} 页
                </div>
              )}

              <div
                className="print-resume-scale-box"
                style={
                  previewScale === 1
                    ? undefined
                    : {
                        width: `${Math.round(A4_WIDTH_PX * previewScale)}px`,
                        height: `${Math.round(A4_HEIGHT_PX * previewScale)}px`,
                      }
                }
              >
                <div
                  className="print-resume-scale-inner origin-top-left"
                  style={previewScale === 1 ? undefined : { transform: `scale(${previewScale})` }}
                >
                  <div
                    className="print-resume-page resume-paper-sheet"
                    style={{
                      justifyContent: isLastPage ? 'flex-start' : 'center',
                    }}
                  >
                    <GridLayout
                      className="resume-grid-layout"
                      layout={pageItems}
                      cols={GRID_COLS}
                      rowHeight={GRID_ROW_HEIGHT_PX}
                      width={GRID_WIDTH_PX}
                      margin={GRID_MARGIN}
                      isDraggable={false}
                      isResizable={false}
                      compactType={null}
                    >
                      {pageItems.map((item) => {
                        let html = '';
                        let className = '';

                        if (mode === 'markdown') {
                          const [parsedHtml, align] = parseMarkdown(item.value);
                          html = parsedHtml;
                          className = alignStateToClassName(align);
                        } else {
                          const parsedOrigin = parseOriginSection(item.origin);
                          html = parsedOrigin.innerHtml;
                          className = parsedOrigin.className;
                        }

                        return (
                          <div key={item.i} id={`print-${item.i}`} className="resume-cell">
                            <section
                              className={className}
                              dangerouslySetInnerHTML={{ __html: html }}
                            />
                          </div>
                        );
                      })}
                    </GridLayout>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
