import { markdownToOriginHtml } from '../../lib/markdown';
import type { ResumeItem } from '../../types/resume';

export interface TemplateBlockSeed {
  x: number;
  y: number;
  w: number;
  h: number;
  value: string;
}

/**
 * 由精简的网格坐标与 Markdown 源文构造完整 ResumeItem 列表，
 * 自动同步生成可视化模式对应的 <section> HTML，保证双模式初始内容 100% 一致
 */
export function buildTemplateLayout(seeds: TemplateBlockSeed[]): ResumeItem[] {
  return seeds.map((seed, index) => ({
    i: `item_${index}`,
    x: seed.x,
    y: seed.y,
    w: seed.w,
    h: seed.h,
    moved: false,
    static: false,
    value: seed.value,
    origin: seed.value.trim() ? markdownToOriginHtml(seed.value) : '<section></section>',
  }));
}
