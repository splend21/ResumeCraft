import { useEffect, useState } from 'react';
import { PAGE_HEIGHT_MM, PAGE_WIDTH_MM, PX_PER_MM } from './pagination';

export const A4_WIDTH_PX = PAGE_WIDTH_MM * PX_PER_MM; // ≈ 793.7px
export const A4_HEIGHT_PX = PAGE_HEIGHT_MM * PX_PER_MM; // ≈ 1122.5px

/**
 * 视口宽度小于 A4 纸张时按比例计算自适应缩放比，供编辑画布与打印预览共同复用
 */
export function useA4ViewportScale(enabled = true): number {
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );

  useEffect(() => {
    if (!enabled) return;
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [enabled]);

  if (!enabled || viewportWidth >= A4_WIDTH_PX + 32) {
    return 1;
  }
  return Math.max(0.42, Number(((viewportWidth - 24) / A4_WIDTH_PX).toFixed(3)));
}
