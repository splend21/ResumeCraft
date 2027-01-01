import type { ResumeItem, TemplatePreset } from '../../types/resume';
import { THEME_0_LAYOUT } from './theme0';
import { THEME_1_LAYOUT } from './theme1';
import { THEME_2_LAYOUT } from './theme2';
import { THEME_3_LAYOUT } from './theme3';

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 1,
    name: '经典研发模板',
    subtitle: '模板 1 · 经典单栏',
    description: '信息密度均衡，适合研发、技术、学术科研与通用校招/社招岗位',
    layout: THEME_1_LAYOUT,
    previewKind: 'classic',
  },
  {
    id: 2,
    name: '左侧栏算法模板',
    subtitle: '模板 2 · 左栏双列',
    description: '左侧展示个人资料与技能树，右侧重点呈现项目与竞赛经历',
    layout: THEME_2_LAYOUT,
    previewKind: 'sidebar-left',
  },
  {
    id: 3,
    name: '极简时间轴模板',
    subtitle: '模板 3 · 简洁无头像',
    description: '无照片极简结构，突出多年工作经历与项目沉淀，适合社招资深岗位',
    layout: THEME_3_LAYOUT,
    previewKind: 'timeline',
  },
  {
    id: 0,
    name: '空白自由画布',
    subtitle: '自定义 · 从零开始',
    description: '完全空白的 24 列自由网格画布，自由编排专属版式',
    layout: THEME_0_LAYOUT,
    previewKind: 'blank',
  },
];

export const TEMPLATES_BY_ID: Record<number, ResumeItem[]> = {
  0: THEME_0_LAYOUT,
  1: THEME_1_LAYOUT,
  2: THEME_2_LAYOUT,
  3: THEME_3_LAYOUT,
};

export function getTemplateLayout(templateId: number): ResumeItem[] {
  const layout = TEMPLATES_BY_ID[templateId] ?? THEME_1_LAYOUT;
  return layout.map((item) => ({ ...item }));
}
