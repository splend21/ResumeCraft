import { describe, expect, it } from 'vitest';
import { TEMPLATE_PRESETS } from '../data/themes';
import { THEME_1_LAYOUT } from '../data/themes/theme1';
import {
  calcPageCount,
  PAGE_CONTENT_HEIGHT_MM,
  PAGE_CONTENT_HEIGHT_PX,
  PAGE_HEIGHT_MM,
  PAGE_PADDING_MM,
  ROW_UNIT_PX,
  splitLayoutByPage,
} from '../lib/pagination';
import type { ResumeItem } from '../types/resume';

function makeBlock(i: number, y: number, h = 1, x = 0, w = 24): ResumeItem {
  return {
    i: `item_${i}`,
    x,
    y,
    w,
    h,
    value: `line ${i}`,
    origin: `<section><p>line ${i}</p></section>`,
  };
}

describe('pagination - A4 整块搬迁分页算法', () => {
  it('保持与 A4 纸张严格的几何尺寸一致', () => {
    expect(PAGE_HEIGHT_MM).toBe(297);
    expect(PAGE_PADDING_MM).toBe(12.5);
    expect(PAGE_CONTENT_HEIGHT_MM).toBe(272);
    expect(ROW_UNIT_PX).toBe(24);
    expect(Math.floor(PAGE_CONTENT_HEIGHT_PX / ROW_UNIT_PX)).toBe(42);
  });

  it('空布局返回 1 个空页', () => {
    expect(splitLayoutByPage([])).toEqual([[]]);
    expect(calcPageCount([])).toBe(1);
  });

  it('全部内置模板均落在 1 页以内', () => {
    expect(calcPageCount(THEME_1_LAYOUT)).toBe(1);
    for (const preset of TEMPLATE_PRESETS) {
      expect(calcPageCount(preset.layout)).toBe(1);
    }
  });

  it('跨页大块完整搬迁到第 2 页，不切割，且后续块保持相对位置', () => {
    const items: ResumeItem[] = [];
    for (let i = 0; i < 40; i++) {
      items.push(makeBlock(i, i, 1));
    }
    // 高度 5 行的跨界块（40..45 超出 42 行窗口），应整体搬迁至第 2 页 y=0
    items.push(makeBlock(40, 40, 5));
    // 跟随块在原布局中 y=45，在新页应位于 y=5
    items.push(makeBlock(41, 45, 3));

    const pages = splitLayoutByPage(items);
    expect(pages).toHaveLength(2);
    expect(pages[0]).toHaveLength(40);
    expect(pages[1]).toHaveLength(2);
    expect(pages[1][0].i).toBe('item_40');
    expect(pages[1][0].y).toBe(0);
    expect(pages[1][1].i).toBe('item_41');
    expect(pages[1][1].y).toBe(5);
  });

  it('无序输入布局会先按 y 再按 x 排序后再分页', () => {
    const items = [makeBlock(2, 43, 2), makeBlock(1, 0, 2), makeBlock(3, 10, 2)];
    const pages = splitLayoutByPage(items);
    expect(pages).toHaveLength(2);
    expect(pages[0].map((it) => it.i)).toEqual(['item_1', 'item_3']);
    expect(pages[1].map((it) => it.i)).toEqual(['item_2']);
  });

  it('超高跨页竖线（超过 42 行）按各页行窗口切片延续，不把第 1 页拆空', () => {
    const items: ResumeItem[] = [
      makeBlock(0, 0, 7, 1, 4), // 头像
      makeBlock(1, 0, 50, 6, 1), // 贯穿两页的 50 行竖线
      makeBlock(2, 0, 2, 7, 17), // 第 1 页首行内容
      makeBlock(3, 40, 4, 7, 17), // 跨页块，触发换页（startRow = 40）
      makeBlock(4, 44, 4, 7, 17), // 第 2 页后续内容
    ];

    const pages = splitLayoutByPage(items);
    expect(pages).toHaveLength(2);
    // 第 1 页应同时包含头像、第 1 页正文以及第 1 段竖线（h=40）
    expect(pages[0].map((i) => i.i)).toContain('item_0');
    expect(pages[0].map((i) => i.i)).toContain('item_2');
    const linePage1 = pages[0].find((i) => i.i === 'item_1');
    expect(linePage1).toMatchObject({ y: 0, h: 40 });

    // 第 2 页应延续剩余竖线（h=10）与跨页正文
    const linePage2 = pages[1].find((i) => i.i === 'item_1');
    expect(linePage2).toMatchObject({ y: 0, h: 10 });
    expect(pages[1].map((i) => i.i)).toContain('item_3');
  });
});
