import { MOD_KEY } from '../lib/platform';
import type { ColorPreset } from '../types/resume';

export const ADD_DEFAULT_WIDTH = 24;
export const ADD_DEFAULT_HEIGHT = 1;

export const MARK = '_';
export const ITEM_MAX_NUMS = 300;

/** 本地持久化存储键名 */
export const STORAGE_LAYOUT = 'layout';
export const STORAGE_TEMPLATE_NUM = 'templateNum';
export const STORAGE_MARKDOWN_MODE = 'markdownMode';
export const STORAGE_THEME_COLOR = 'resumeThemeColor';

export const DEFAULT_THEME_COLOR = '#468CD4';

export const COLOR_PRESETS: ColorPreset[] = [
  { name: '经典科技蓝', hex: '#468CD4' },
  { name: '深邃海军蓝', hex: '#1E40AF' },
  { name: '沉稳青石绿', hex: '#0F766E' },
  { name: '高级炭墨黑', hex: '#18181B' },
  { name: '石板高级灰', hex: '#475569' },
  { name: '学院勃艮第', hex: '#9F1239' },
  { name: '温暖琥珀棕', hex: '#B45309' },
  { name: '典雅紫罗兰', hex: '#6D28D9' },
  { name: '现代珊瑚红', hex: '#DC2626' },
  { name: '翡翠森林绿', hex: '#15803D' },
];

export const HELP_TIPS = [
  {
    title: '本地自动保存与备份',
    body: '所有编辑内容实时保存在当前浏览器的本地存储（localStorage）中，清除浏览器缓存可能导致数据丢失。建议每次重要修改后通过右上角「导入导出 → 保存 JSON 到本地」导出至本地硬盘。',
  },
  {
    title: '多页 A4 自动分页与零配置导出',
    body: '画布高度随内容自由延展，不受单页限制。导出 PDF 时会自动按 297mm A4 纸与 12.5mm 上下边距进行「整块不切割」自动分页：非末页内容垂直居中消除底部留白不对称，末页顶对齐符合简历规范；Chrome 打印对话框默认设置即可直接另存为 PDF。',
  },
  {
    title: '可视化模式与 Markdown 模式',
    body: '可视化模式与 Markdown 模式共用同一份内容并实时双向同步：在任意一侧修改文字、样式、对齐、分割线或图片，切换至另一模式都会立即同步生效，无需手动转换。',
  },
];

export const HELP_RULES = [
  '单击任意简历模块即可进入内容编辑，顶部工具栏会自动高亮当前模块样式并激活格式按钮。',
  '点击顶部「排版模式」按钮，或在画布任意位置点击鼠标右键即可切换开启 / 退出拖拽移动与缩放。',
  '网格单元格默认单行/固定高度排版，按 Enter 键确认完成编辑，按 Escape 键退出编辑或退出排版模式。',
  '水平对齐（左/中/右）与垂直对齐（上/中/下）支持独立自由组合。',
  '插入图片支持本地图片上传（自动压缩为离线 Base64，导出 JSON 时一并保存）或直接粘贴图片外链。',
  `支持 ${MOD_KEY} + Z 撤销与 ${MOD_KEY} + Shift + Z / ${MOD_KEY} + Y 重做，误操作随时可回退。`,
  `支持直接按 ${MOD_KEY} + P 或通过右上角「导入导出 → 导出 A4 PDF」进入高质量多页打印流程。`,
];

export const HELP_SHORTCUTS = [
  { keys: `${MOD_KEY} + Z`, desc: '撤销上一步修改' },
  { keys: `${MOD_KEY} + Shift + Z / ${MOD_KEY} + Y`, desc: '重做修改' },
  { keys: `${MOD_KEY} + B`, desc: '编辑中将选中文字加粗/取消加粗' },
  { keys: `${MOD_KEY} + D`, desc: '快速复制当前选中的模块' },
  { keys: `${MOD_KEY} + P`, desc: '导出高质量多页 A4 PDF' },
  { keys: `${MOD_KEY} + +/-/0`, desc: `放大、缩小或重置简历画布比例（也支持 ${MOD_KEY} + 滚轮）` },
  { keys: '点击鼠标右键', desc: '画布内快速切换「排版模式」开启 / 退出' },
  { keys: '方向键 / Shift + 方向键', desc: '排版模式下选中模块后微调位置 / 调整宽高' },
  { keys: 'Enter', desc: '完成当前网格编辑并保存（兼容中文输入法回车上屏）' },
  { keys: 'Esc', desc: '退出当前编辑 / 退出排版模式 / 退出预览' },
];

export const HELP_MARKDOWN_SYNTAX = [
  { name: '下划线（底线）', syntax: '> test', priority: '6' },
  { name: '普通正文', syntax: 'test', priority: '5' },
  { name: '一级标题', syntax: '# test', priority: '5' },
  { name: '二级标题', syntax: '## test', priority: '5' },
  { name: '加粗', syntax: '**test**', priority: '4' },
  { name: '主题色高亮', syntax: '`test`', priority: '3' },
  { name: '水平对齐', syntax: '左 [-S] · 中 [-C] · 右 [-E]', priority: '2' },
  { name: '垂直对齐', syntax: '上 [+S] · 中 [+C] · 下 [+E]', priority: '1' },
  { name: '无序列表', syntax: '- test', priority: '-' },
  { name: '横线 / 竖线', syntax: '--- / +++（可套 ** 与 `）', priority: '-' },
  { name: '图片', syntax: '![avatar](https://...)', priority: '-' },
  { name: '链接', syntax: '[名称](https://...)', priority: '-' },
];
