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
export const MAX_ROWS_PER_PAGE = Math.floor(
  (PAGE_CONTENT_HEIGHT_PX + GRID_MARGIN[1]) / ROW_UNIT_PX,
); // 42

interface PageBucket {
  startRow: number;
  endRow: number;
  items: ResumeItem[];
}

/**
 * 将布局按「整块不切割」策略分配到各 A4 页面：
 * - 普通块（高度 <= 单页 42 行）：按 y 升序放入当前页，放不下则连同其后内容整体搬迁到新页（Word 式自动分页）
 * - 单块高度超过单页上限的超高跨页块（如贯穿多页的侧栏竖线）：按各页行窗口自然切片延续，避免把首页拆空
 */
export function splitLayoutByPage(layout: ResumeItem[]): ResumeItem[][] {
  const maxHeight = PAGE_CONTENT_HEIGHT_PX;
  if (!layout || layout.length === 0) {
    return [[]];
  }

  const sorted = [...layout].sort((a, b) => a.y - b.y || a.x - b.x);
  const normalItems: ResumeItem[] = [];
  const tallItems: ResumeItem[] = [];

  for (const item of sorted) {
    const heightPx = item.h * ROW_UNIT_PX - GRID_MARGIN[1];
    if (heightPx > maxHeight) {
      tallItems.push(item);
    } else {
      normalItems.push(item);
    }
  }

  const buckets: PageBucket[] = [];

  if (normalItems.length > 0) {
    let currentItems: ResumeItem[] = [];
    let startRow = 0;

    for (const item of normalItems) {
      const heightPx = item.h * ROW_UNIT_PX - GRID_MARGIN[1];
      const topInPage = (item.y - startRow) * ROW_UNIT_PX;

      if (currentItems.length > 0 && topInPage + heightPx > maxHeight) {
        buckets.push({
          startRow,
          endRow: Math.min(startRow + MAX_ROWS_PER_PAGE, item.y),
          items: currentItems,
        });
        currentItems = [];
        startRow = item.y;
      }

      currentItems.push({
        ...item,
        y: item.y - startRow,
      });
    }

    if (currentItems.length > 0) {
      buckets.push({
        startRow,
        endRow: startRow + MAX_ROWS_PER_PAGE,
        items: currentItems,
      });
    }
  }

  // 将超高跨页块按每页实际行范围切分并合入对应页面（若超出末页则自动续页）
  for (const tall of tallItems) {
    const tallStart = tall.y;
    const tallEnd = tall.y + tall.h;

    if (buckets.length === 0) {
      buckets.push({
        startRow: tallStart,
        endRow: tallStart + MAX_ROWS_PER_PAGE,
        items: [],
      });
    }

    for (const bucket of buckets) {
      const overlapStart = Math.max(tallStart, bucket.startRow);
      const overlapEnd = Math.min(tallEnd, bucket.endRow);
      if (overlapEnd > overlapStart) {
        bucket.items.push({
          ...tall,
          y: overlapStart - bucket.startRow,
          h: overlapEnd - overlapStart,
        });
      }
    }

    let cursor = buckets[buckets.length - 1].endRow;
    while (tallEnd > cursor) {
      const nextEnd = cursor + MAX_ROWS_PER_PAGE;
      const overlapStart = Math.max(tallStart, cursor);
      const overlapEnd = Math.min(tallEnd, nextEnd);
      const pageItems: ResumeItem[] = [];
      if (overlapEnd > overlapStart) {
        pageItems.push({
          ...tall,
          y: overlapStart - cursor,
          h: overlapEnd - overlapStart,
        });
      }
      buckets.push({
        startRow: cursor,
        endRow: nextEnd,
        items: pageItems,
      });
      cursor = nextEnd;
    }
  }

  return buckets.length > 0 ? buckets.map((b) => b.items) : [[]];
}

/**
 * 计算当前布局导出 PDF 时的实际页数
 */
export function calcPageCount(layout: ResumeItem[]): number {
  return splitLayoutByPage(layout).length;
}
