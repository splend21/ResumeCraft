export type HorizontalAlign = 'hStart' | 'hCenter' | 'hEnd';
export type VerticalAlign = 'vStart' | 'vCenter' | 'vEnd';

export interface AlignState {
  horizontal: HorizontalAlign | null;
  vertical: VerticalAlign | null;
}

export type HeadingLevel = 'p' | 'h1' | 'h2';

export type LineKind =
  | 'H'
  | 'strongH'
  | 'colorH'
  | 'strongColorH'
  | 'V'
  | 'strongV'
  | 'colorV'
  | 'strongColorV';

export type EditMode = 'normal' | 'markdown';

/**
 * 简历单个网格模块数据，用于画布渲染、本地持久化与 JSON 备份导出
 */
export interface ResumeItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  moved?: boolean;
  static?: boolean;
  /** Markdown 模式源码 */
  value: string;
  /** 普通（可视化）模式 HTML，通常以 <section ...>...</section> 包裹 */
  origin: string;
}

/**
 * 网格块当前检测到的格式状态（用于顶部工具栏高亮反馈）
 */
export interface ActiveBlockFormat {
  heading: HeadingLevel;
  hasList: boolean;
  hasBlockquote: boolean;
  align: AlignState;
}

export interface TemplatePreset {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  layout: ResumeItem[];
  previewKind: 'blank' | 'classic' | 'sidebar-left' | 'timeline';
}

export interface ColorPreset {
  name: string;
  hex: string;
}
