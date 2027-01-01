import MarkdownIt from 'markdown-it';
import DOMPurify from 'dompurify';
import type { AlignState, HorizontalAlign, VerticalAlign } from '../types/resume';

const md = new MarkdownIt({
  html: false,
  breaks: false,
  linkify: false,
});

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

let purifyHookRegistered = false;

function ensurePurifyHooks(): void {
  if (purifyHookRegistered) return;
  purifyHookRegistered = true;
  // data:image/* 仅允许用于 <img> 离线内嵌，禁止 <a> 标签携带 data: 协议（防止 SVG 脚本链接）
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href') ?? '';
      if (/^\s*data:/i.test(href)) {
        node.removeAttribute('href');
      }
    }
  });
}

export function sanitizeResumeHtml(html: string): string {
  if (!html) return '';
  ensurePurifyHooks();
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
 * 匹配 8 种自定义分割线（仅整格本身为横线 --- 或竖线 +++ 语法时生效，避免误吞正文）
 */
export function solveLineHtml(value: string): string | null {
  const trimmed = value.trim();
  if (/^\*\*`-{3,}`\*\*$/.test(trimmed)) {
    return '<strong><code><ins><hr></ins></code></strong>';
  }
  if (/^\*\*`\+{3,}`\*\*$/.test(trimmed)) {
    return '<strong><code><mark><hr></mark></code></strong>';
  }
  if (/^\*\*-{3,}\*\*$/.test(trimmed)) {
    return '<strong><ins><hr></ins></strong>';
  }
  if (/^\*\*\+{3,}\*\*$/.test(trimmed)) {
    return '<strong><mark><hr></mark></strong>';
  }
  if (/^`-{3,}`$/.test(trimmed)) {
    return '<code><ins><hr></ins></code>';
  }
  if (/^`\+{3,}`$/.test(trimmed)) {
    return '<code><mark><hr></mark></code>';
  }
  if (/^-{3,}$/.test(trimmed)) {
    return '<ins><hr></ins>';
  }
  if (/^\+{3,}$/.test(trimmed)) {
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

export function buildAlignSuffix(align: AlignState): string {
  let suffix = '';
  if (align.horizontal === 'hStart') suffix += '[-S]';
  else if (align.horizontal === 'hCenter') suffix += '[-C]';
  else if (align.horizontal === 'hEnd') suffix += '[-E]';

  if (align.vertical === 'vStart') suffix += '[+S]';
  else if (align.vertical === 'vCenter') suffix += '[+C]';
  else if (align.vertical === 'vEnd') suffix += '[+E]';
  return suffix;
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

function wrapInlineMarker(content: string, marker: string): string {
  if (!content.trim()) return content;
  const leading = content.match(/^\s*/)?.[0] ?? '';
  const trailing = content.match(/\s*$/)?.[0] ?? '';
  const core = content.trim();
  if (core.startsWith(marker) && core.endsWith(marker) && core.length > marker.length * 2) {
    return content;
  }
  return `${leading}${marker}${core}${marker}${trailing}`;
}

function wrapInlineCode(raw: string): string {
  if (!raw.trim()) return raw;
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.trim();
  if (!core.includes('`')) {
    return `${leading}\`${core}\`${trailing}`;
  }
  const padded = core.startsWith('`') || core.endsWith('`') ? ` ${core} ` : core;
  return `${leading}\`\`${padded}\`\`${trailing}`;
}

const BLOCK_TAGS = new Set(['p', 'div', 'h1', 'h2', 'h3', 'blockquote', 'ul', 'ol', 'li']);

function serializeInlineOrBlockChildren(parent: Element): string {
  const parts: string[] = [];
  const hasBlockChild = Array.from(parent.children).some((child) =>
    BLOCK_TAGS.has(child.tagName.toLowerCase()),
  );

  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.nodeValue ?? '').replace(/\u00A0/g, ' ');
      // 块级容器里由 HTML 格式化/markdown-it 产生的纯换行空白节点跳过
      if (hasBlockChild && /^[\s\r\n]+$/.test(text)) {
        continue;
      }
      parts.push(text.replace(/[\r\n]+/g, ' '));
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      parts.push(serializeDomElement(child as Element));
    }
  }

  return hasBlockChild ? parts.map((p) => p.trim()).filter(Boolean).join(' ') : parts.join('');
}

function serializeDomElement(el: Element): string {
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') return ' ';

  if (tag === 'img') {
    const src = el.getAttribute('src')?.trim() ?? '';
    if (!src) return '';
    const alt = (el.getAttribute('alt') ?? 'avatar').replace(/[[\]]/g, '');
    return `![${alt}](${src})`;
  }

  if (tag === 'a') {
    const href = el.getAttribute('href')?.trim() ?? '';
    const label = serializeInlineOrBlockChildren(el).trim();
    if (!href) return label;
    return `[${label || href}](${href})`;
  }

  if (tag === 'strong' || tag === 'b') {
    return wrapInlineMarker(serializeInlineOrBlockChildren(el), '**');
  }

  if (tag === 'em' || tag === 'i') {
    return wrapInlineMarker(serializeInlineOrBlockChildren(el), '*');
  }

  if (tag === 'code') {
    // 若用户先套了主题色 <code> 再套了加粗 <strong>，将 ** 提升至反引号外层以符合 Markdown 语法
    const strongChild = el.querySelector('strong, b');
    const rawText = (el.textContent ?? '').replace(/\u00A0/g, ' ').replace(/[\r\n]+/g, ' ');
    if (strongChild && (strongChild.textContent ?? '').trim() === rawText.trim() && rawText.trim()) {
      return wrapInlineMarker(wrapInlineCode(rawText), '**');
    }
    return wrapInlineCode(rawText);
  }

  if (tag === 'h1') {
    const inner = serializeInlineOrBlockChildren(el).trim();
    return inner ? `# ${inner}` : '';
  }

  if (tag === 'h2') {
    const inner = serializeInlineOrBlockChildren(el).trim();
    return inner ? `## ${inner}` : '';
  }

  if (tag === 'h3') {
    const inner = serializeInlineOrBlockChildren(el).trim();
    return inner ? `### ${inner}` : '';
  }

  if (tag === 'blockquote') {
    const inner = serializeInlineOrBlockChildren(el).trim();
    return inner ? `> ${inner}` : '';
  }

  if (tag === 'ul' || tag === 'ol') {
    const items = Array.from(el.children)
      .filter((child) => child.tagName.toLowerCase() === 'li')
      .map((li) => {
        const inner = serializeInlineOrBlockChildren(li).trim();
        return inner ? `- ${inner}` : '';
      })
      .filter(Boolean);
    return items.join(' ');
  }

  if (tag === 'li') {
    const inner = serializeInlineOrBlockChildren(el).trim();
    return inner ? `- ${inner}` : '';
  }

  return serializeInlineOrBlockChildren(el);
}

/**
 * 将普通（可视化）模式的 <section ...>...</section> HTML 无损转换回 ResumeCraft Markdown 源码
 * 覆盖全部 12 种专属样式（标题、加粗、主题色、底线、列表、8 种横竖分割线、双轴对齐、图片、链接）
 */
export function originHtmlToMarkdown(originHtml: string): string {
  if (!originHtml || !originHtml.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    return originHtml.replace(/<[^>]+>/g, '').trim();
  }

  const { innerHtml, align } = parseOriginSection(originHtml);
  const alignSuffix = buildAlignSuffix(align);

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<section>${innerHtml}</section>`, 'text/html');
  const section = doc.body.querySelector('section');
  if (!section) return alignSuffix;

  // 1. 优先还原 8 种自定义横竖分割线
  const hr = section.querySelector('hr');
  if (hr) {
    const isVertical = Boolean(hr.closest('mark') || section.querySelector('mark'));
    const isThemed = Boolean(hr.closest('code'));
    const isStrong = Boolean(hr.closest('strong, b'));
    let line = isVertical ? '+++' : '---';
    if (isThemed) line = `\`${line}\``;
    if (isStrong) line = `**${line}**`;
    return `${line}${alignSuffix}`;
  }

  // 2. 递归还原块级与行内 Markdown 语法
  const body = serializeInlineOrBlockChildren(section).trim();
  if (!body) {
    return alignSuffix;
  }
  return `${body}${alignSuffix}`;
}
