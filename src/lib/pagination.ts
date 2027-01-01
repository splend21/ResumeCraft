import type { ResumeItem } from '../types/resume';

/**
 * 分页与 24 列网格几何常量（与编辑画布、打印视图严格保持同步）：
 * - A4 纸张：210mm × 297mm
 * - 左右页边距：11mm => 内容宽度 188mm（对应 GridLayout width = 710px）
 * - 上下页边距：12.5mm => 内容窗口高度 272mm（≈ 1028.03px，可容纳 42 整行）
 * - GridLayout 参数：cols = 24, rowHeight = 22, margin = [10, 2] => 每行步进 24px
 */
export const GRID_COLS = 24;
export const GRID_WIDTH_PX = 710;
export const GRID_ROW_HEIGHT_PX = 22;
export const GRID_MARGIN: [number, number] = [10, 2];
export const ROW_UNIT_PX = GRID_ROW_HEIGHT_PX + GRID_MARGIN[1]; // 24px

export const PX_PER_MM = 96 / 25.4;
export const PAGE_WIDTH_MM = 210;
export const PAGE_HEIGHT_MM = 297;
export const PAGE_PADDING_X_MM = 11;
export const PAGE_PADDING_MM = 12.5;
export const PAGE_CONTENT_WIDTH_MM = PAGE_WIDTH_MM - PAGE_PADDING_X_MM * 2; // 188mm
export const PAGE_CONTENT_HEIGHT_MM = PAGE_HEIGHT_MM - PAGE_PADDING_MM * 2; // 272mm
export const PAGE_CONTENT_HEIGHT_PX = PAGE_CONTENT_HEIGHT_MM * PX_PER_MM; // ≈ 1028.03px

/**
 * 将布局按「整块不切割」策略分配到各 A4 页面：
 * 按 y 升序（同 y 按 x 升序）放置网格块，当前页放不下的块连同其后内容整体移入新页，
 * 新页从该块所在行开始并保持块间相对位置（Word 式自动分页）。
 */
export function splitLayoutByPage(layout: ResumeItem[]): ResumeItem[][] {
  const maxHeight = PAGE_CONTENT_HEIGHT_PX;
  if (!layout || layout.length === 0) {
    return [[]];
  }

  const sorted = [...layout].sort((a, b) => a.y - b.y || a.x - b.x);
  const pages: ResumeItem[][] = [];
  let currentPage: ResumeItem[] = [];
  let startRow = 0;

  for (const item of sorted) {
    const heightPx = item.h * ROW_UNIT_PX - GRID_MARGIN[1];
    const topInPage = (item.y - startRow) * ROW_UNIT_PX;

    if (currentPage.length > 0 && topInPage + heightPx > maxHeight) {
      pages.push(currentPage);
      currentPage = [];
      startRow = item.y;
    }

    currentPage.push({
      ...item,
      y: item.y - startRow,
    });
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

/**
 * 计算当前布局导出 PDF 时的实际页数
 */
export function calcPageCount(layout: ResumeItem[]): number {
  return splitLayoutByPage(layout).length;
}
