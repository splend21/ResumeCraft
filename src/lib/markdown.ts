import MarkdownIt from 'markdown-it';
import MarkdownItIns from 'markdown-it-ins';
import MarkdownItMark from 'markdown-it-mark';
import DOMPurify from 'dompurify';
import type { AlignState, HorizontalAlign, VerticalAlign } from '../types/resume';

const md = new MarkdownIt({
  html: false,
  breaks: false,
  linkify: false,
});
md.use(MarkdownItIns);
md.use(MarkdownItMark);

// 允许安全简历标签与图片 DataURL（用于离线本地上传头像）
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    'section',
    'p',
    'h1',
    'h2',
    'h3',
    'strong',
    'b',
    'em',
    'i',
    'code',
    'ins',
    'mark',
    'hr',
    'blockquote',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'br',
    'span',
  ],
  ALLOWED_ATTR: ['class', 'href', 'target', 'rel', 'src', 'alt', 'title'],
  ALLOWED_URI_REGEXP:
    /^(?:(?:https?|mailto|tel):|data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
};

export function sanitizeResumeHtml(html: string): string {
  if (!html) return '';
  return DOMPurify.sanitize(html, SANITIZE_CONFIG);
}

/**
 * 从 Markdown 字符串中解析并剥离对齐后缀 [-S/-C/-E] [+S/+C/+E]
 */
export function extractAlignFromMarkdown(itemValue: string): [string, AlignState] {
  const align: AlignState = {
    horizontal: null,
    vertical: null,
  };

  if (!itemValue) {
    return ['', align];
  }

  const reg = /\[([-+])([SCE])\]/gi;
  const cleaned = itemValue.replace(reg, (_match, axis: string, dir: string) => {
    const upperDir = dir.toUpperCase();
    if (axis === '-') {
      if (upperDir === 'S') align.horizontal = 'hStart';
      else if (upperDir === 'C') align.horizontal = 'hCenter';
      else if (upperDir === 'E') align.horizontal = 'hEnd';
    } else if (axis === '+') {
      if (upperDir === 'S') align.vertical = 'vStart';
      else if (upperDir === 'C') align.vertical = 'vCenter';
      else if (upperDir === 'E') align.vertical = 'vEnd';
    }
    return '';
  });

  return [cleaned, align];
}

/**
 * 匹配 8 种自定义分割线（横线 --- 与竖线 +++，可与加粗 ** 与主题色 ` 组合）
 */
export function solveLineHtml(value: string): string | null {
  const trimmed = value.trim();
  if (/\*\*`-[-]+-`\*\*/.test(trimmed)) {
    return '<strong><code><ins><hr></ins></code></strong>';
  }
  if (/\*\*`\+[+]+\+`\*\*/.test(trimmed)) {
    return '<strong><code><mark><hr></mark></code></strong>';
  }
  if (/\*\*-[-]+-\*\*/.test(trimmed)) {
    return '<strong><ins><hr></ins></strong>';
  }
  if (/\*\*\+[+]+\+\*\*/.test(trimmed)) {
    return '<strong><mark><hr></mark></strong>';
  }
  if (/`-[-]+-`/.test(trimmed)) {
    return '<code><ins><hr></ins></code>';
  }
  if (/`\+[+]+\+`/.test(trimmed)) {
    return '<code><mark><hr></mark></code>';
  }
  if (/^-[-]+-$/.test(trimmed) || /-[-]+-/.test(trimmed)) {
    return '<ins><hr></ins>';
  }
  if (/^\+[+]+\+$/.test(trimmed) || /\+[+]+\+/.test(trimmed)) {
    return '<mark><hr></mark>';
  }
  return null;
}

export function alignStateToClassName(align: AlignState): string {
  const classes: string[] = [];
  if (align.horizontal) classes.push(align.horizontal);
  if (align.vertical) classes.push(align.vertical);
  return classes.join(' ');
}

export function parseAlignClasses(className: string | null | undefined): AlignState {
  const align: AlignState = { horizontal: null, vertical: null };
  if (!className) return align;
  const tokens = className.split(/\s+/);
  for (const token of tokens) {
    if (token === 'hStart' || token === 'hCenter' || token === 'hEnd') {
      align.horizontal = token as HorizontalAlign;
    } else if (token === 'vStart' || token === 'vCenter' || token === 'vEnd') {
      align.vertical = token as VerticalAlign;
    }
  }
  return align;
}

/**
 * 将单个网格的 Markdown 源码渲染为 [净化后内部 HTML, 对齐状态]
 */
export function parseMarkdown(itemValue: string): [string, AlignState] {
  const [content, align] = extractAlignFromMarkdown(itemValue ?? '');
  const lineHtml = solveLineHtml(content);
  const rawHtml = lineHtml ?? md.render(content);
  return [sanitizeResumeHtml(rawHtml), align];
}

/**
 * 将 Markdown 源码转换为兼容普通模式的完整 <section ...>...</section> HTML
 */
export function markdownToOriginHtml(itemValue: string): string {
  const [innerHtml, align] = parseMarkdown(itemValue);
  const className = alignStateToClassName(align);
  const classAttr = className ? ` class="${className}"` : '';
  return `<section${classAttr}>${innerHtml}</section>`;
}

/**
 * 将普通模式 HTML（以 <section ...> 包裹）解析为 [净化后内部 HTML, section class 列表]
 */
export function parseOriginSection(originHtml: string): {
  innerHtml: string;
  align: AlignState;
  className: string;
} {
  if (!originHtml || !originHtml.trim()) {
    return {
      innerHtml: '',
      align: { horizontal: null, vertical: null },
      className: '',
    };
  }

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(originHtml, 'text/html');
    const section = doc.body.querySelector('section');
    if (section) {
      const align = parseAlignClasses(section.className);
      const className = alignStateToClassName(align);
      return {
        innerHtml: sanitizeResumeHtml(section.innerHTML),
        align,
        className,
      };
    }
  }

  // 兼容非 <section> 包裹的片段
  return {
    innerHtml: sanitizeResumeHtml(originHtml),
    align: { horizontal: null, vertical: null },
    className: '',
  };
}
