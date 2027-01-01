import type {
  ActiveBlockFormat,
  AlignState,
  EditMode,
  HeadingLevel,
  HorizontalAlign,
  LineKind,
  VerticalAlign,
} from '../types/resume';
import {
  alignStateToClassName,
  extractAlignFromMarkdown,
  parseAlignClasses,
  sanitizeResumeHtml,
} from './markdown';

export interface FormatResult {
  content: string;
  error?: string;
}

/**
 * 在浏览器 DOMParser 中包装/解析普通模式的 <section> 元素
 */
function parseNormalDocument(originHtml: string): { doc: Document; section: HTMLElement } {
  const parser = new DOMParser();
  const safeInput = originHtml && originHtml.trim() ? originHtml : '<section> </section>';
  const doc = parser.parseFromString(safeInput, 'text/html');
  let section = doc.body.querySelector('section');
  if (!section) {
    section = doc.createElement('section');
    section.innerHTML = doc.body.innerHTML || ' ';
    doc.body.innerHTML = '';
    doc.body.appendChild(section);
  }
  return { doc, section };
}

function serializeSection(section: HTMLElement): string {
  const classAttr = section.className.trim() ? ` class="${section.className.trim()}"` : '';
  const inner = section.innerHTML || ' ';
  return `<section${classAttr}>${sanitizeResumeHtml(inner)}</section>`;
}

/**
 * 读取当前选中块的结构状态，用于在顶部工具栏高亮当前已激活的格式
 */
export function inspectBlockFormat(content: string, mode: EditMode): ActiveBlockFormat {
  if (mode === 'markdown') {
    const [raw, align] = extractAlignFromMarkdown(content ?? '');
    const trimmed = raw.trim();
    const hasBlockquote = trimmed.startsWith('>');
    const withoutQuote = hasBlockquote ? trimmed.replace(/^>\s*/, '') : trimmed;
    let heading: HeadingLevel = 'p';
    if (withoutQuote.startsWith('## ')) heading = 'h2';
    else if (withoutQuote.startsWith('# ')) heading = 'h1';
    const hasList = /^-\s+/.test(withoutQuote);
    return { heading, hasList, hasBlockquote, align };
  }

  const { section } = parseNormalDocument(content);
  const align = parseAlignClasses(section.className);
  const hasBlockquote = Boolean(section.querySelector('blockquote'));
  const hasList = Boolean(section.querySelector('ul > li'));
  let heading: HeadingLevel = 'p';
  if (section.querySelector('h1')) heading = 'h1';
  else if (section.querySelector('h2')) heading = 'h2';
  return { heading, hasList, hasBlockquote, align };
}

/**
 * 在指定文本范围内对选定片段执行标签包裹或取消包裹
 */
function wrapOrToggleInlineMarkdown(
  content: string,
  selectedText: string,
  marker: string,
): FormatResult {
  if (!selectedText) {
    return { content: `${content}${marker}${marker}` };
  }

  // 如果选中的就是已经被包裹好的文本（如 **foo**），则取消包裹
  const wrappedSelf = `${marker}${selectedText}${marker}`;
  const wrappedIdx = content.indexOf(wrappedSelf);
  if (wrappedIdx !== -1) {
    return {
      content:
        content.slice(0, wrappedIdx) +
        selectedText +
        content.slice(wrappedIdx + wrappedSelf.length),
    };
  }

  const idx = content.indexOf(selectedText);
  if (idx === -1) {
    return { content: `${content}${marker}${selectedText}${marker}` };
  }

  // 检查选中词两侧是否紧贴 marker
  const before = content.slice(Math.max(0, idx - marker.length), idx);
  const after = content.slice(idx + selectedText.length, idx + selectedText.length + marker.length);
  if (before === marker && after === marker) {
    return {
      content:
        content.slice(0, idx - marker.length) +
        selectedText +
        content.slice(idx + selectedText.length + marker.length),
    };
  }

  return {
    content:
      content.slice(0, idx) + marker + selectedText + marker + content.slice(idx + selectedText.length),
  };
}

/**
 * 在普通模式 HTML 中对选中纯文本执行内联标签包裹/切换（strong / code / a）
 */
function wrapOrToggleInlineNormal(
  originHtml: string,
  selectedText: string,
  tagName: 'strong' | 'code',
  conflictMessage: string,
): FormatResult {
  if (!selectedText) {
    return { content: originHtml, error: '请先在单元格内选中一段文本' };
  }

  const { section } = parseNormalDocument(originHtml);

  // 检查是否刚好选中了某个同名标签的完整文本 -> 触发取消包裹（Toggle）
  const existingTags = Array.from(section.querySelectorAll(tagName));
  for (const el of existingTags) {
    if (el.textContent === selectedText) {
      const parent = el.parentNode;
      if (parent) {
        while (el.firstChild) {
          parent.insertBefore(el.firstChild, el);
        }
        parent.removeChild(el);
        return { content: serializeSection(section) };
      }
    }
  }

  // 否则在 HTML 字符串中安全查找文本节点进行包裹
  const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  let textNode: Text | null = walker.nextNode() as Text | null;
  while (textNode) {
    const val = textNode.nodeValue ?? '';
    const idx = val.indexOf(selectedText);
    if (idx !== -1) {
      // 如果已在同名标签内，不重复包裹
      if (textNode.parentElement?.closest(tagName)) {
        return { content: serializeSection(section) };
      }
      const before = val.slice(0, idx);
      const after = val.slice(idx + selectedText.length);
      const doc = section.ownerDocument;
      const frag = doc.createDocumentFragment();
      if (before) frag.appendChild(doc.createTextNode(before));
      const wrapper = doc.createElement(tagName);
      wrapper.textContent = selectedText;
      frag.appendChild(wrapper);
      if (after) frag.appendChild(doc.createTextNode(after));
      textNode.parentNode?.replaceChild(frag, textNode);
      return { content: serializeSection(section) };
    }
    textNode = walker.nextNode() as Text | null;
  }

  return { content: originHtml, error: conflictMessage };
}

/**
 * 1. 字号切换：普通正文 (p) / 一级标题 (h1) / 二级标题 (h2)
 */
export function applyHeading(content: string, mode: EditMode, level: HeadingLevel): FormatResult {
  if (mode === 'markdown') {
    const [body, align] = extractAlignFromMarkdown(content);
    const trimmed = body.trimStart();
    const quotePrefix = trimmed.startsWith('> ') ? '> ' : trimmed.startsWith('>') ? '> ' : '';
    const withoutQuote = quotePrefix ? trimmed.replace(/^>\s*/, '') : trimmed;
    const stripped = withoutQuote.replace(/^#{1,6}\s+/, '');
    const headingPrefix = level === 'h1' ? '# ' : level === 'h2' ? '## ' : '';
    const alignSuffix = buildAlignSuffix(align);
    return { content: `${quotePrefix}${headingPrefix}${stripped}${alignSuffix}` };
  }

  const { section } = parseNormalDocument(content);
  const blockquote = section.querySelector('blockquote');
  const container: HTMLElement = blockquote ?? section;
  const existingHeading = container.querySelector('h1, h2, p');
  const innerHtml = existingHeading ? existingHeading.innerHTML : container.innerHTML;

  if (level === 'h1') {
    container.innerHTML = `<h1>${innerHtml}</h1>`;
  } else if (level === 'h2') {
    container.innerHTML = `<h2>${innerHtml}</h2>`;
  } else {
    container.innerHTML = `<p>${innerHtml}</p>`;
  }

  return { content: serializeSection(section) };
}

/**
 * 2. 加粗
 */
export function applyBold(content: string, mode: EditMode, selectedText: string): FormatResult {
  if (mode === 'markdown') {
    return wrapOrToggleInlineMarkdown(content, selectedText, '**');
  }
  return wrapOrToggleInlineNormal(
    content,
    selectedText,
    'strong',
    '选中文本跨越了多个样式标签，请尽量只选中纯文本段落后再加粗',
  );
}

/**
 * 3. 油漆桶（主题色高亮）
 */
export function applyThemeBucket(
  content: string,
  mode: EditMode,
  selectedText: string,
): FormatResult {
  if (mode === 'markdown') {
    return wrapOrToggleInlineMarkdown(content, selectedText, '`');
  }
  return wrapOrToggleInlineNormal(
    content,
    selectedText,
    'code',
    '选中文本跨越了多个样式标签，请尽量只选中纯文本段落后再应用主题色',
  );
}

/**
 * 4. 列表切换
 */
export function toggleList(content: string, mode: EditMode): FormatResult {
  if (mode === 'markdown') {
    const trimmed = content.trimStart();
    if (/^-\s+/.test(trimmed)) {
      return { content: trimmed.replace(/^-\s+/, '') };
    }
    return { content: `- ${content}` };
  }

  const { section } = parseNormalDocument(content);
  const existingLi = section.querySelector('ul > li');
  if (existingLi) {
    const inner = existingLi.innerHTML;
    section.innerHTML = `<p>${inner}</p>`;
  } else {
    const p = section.querySelector(':scope > p');
    const inner = p ? p.innerHTML : section.innerHTML;
    section.innerHTML = `<ul><li>${inner}</li></ul>`;
  }
  return { content: serializeSection(section) };
}

/**
 * 5. 下划线 / 模块标题底线切换（Blockquote）
 */
export function toggleBlockquote(content: string, mode: EditMode): FormatResult {
  if (mode === 'markdown') {
    const trimmed = content.trimStart();
    if (/^>\s*/.test(trimmed)) {
      return { content: trimmed.replace(/^>\s*/, '') };
    }
    return { content: `> ${content}` };
  }

  const { section } = parseNormalDocument(content);
  const existingBq = section.querySelector('blockquote');
  if (existingBq) {
    section.innerHTML = existingBq.innerHTML;
  } else {
    section.innerHTML = `<blockquote>${section.innerHTML}</blockquote>`;
  }
  return { content: serializeSection(section) };
}

/**
 * 6. 对齐设置（支持水平与垂直独立自由组合）
 */
export function applyAlign(
  content: string,
  mode: EditMode,
  target: HorizontalAlign | VerticalAlign,
): FormatResult {
  const isHorizontal = target === 'hStart' || target === 'hCenter' || target === 'hEnd';

  if (mode === 'markdown') {
    const [body, align] = extractAlignFromMarkdown(content);
    const nextAlign: AlignState = {
      horizontal: isHorizontal ? (target as HorizontalAlign) : align.horizontal,
      vertical: isHorizontal ? align.vertical : (target as VerticalAlign),
    };
    return { content: `${body}${buildAlignSuffix(nextAlign)}` };
  }

  const { section } = parseNormalDocument(content);
  const current = parseAlignClasses(section.className);
  const nextAlign: AlignState = {
    horizontal: isHorizontal ? (target as HorizontalAlign) : current.horizontal,
    vertical: isHorizontal ? current.vertical : (target as VerticalAlign),
  };
  section.className = alignStateToClassName(nextAlign);
  return { content: serializeSection(section) };
}

function buildAlignSuffix(align: AlignState): string {
  let suffix = '';
  if (align.horizontal === 'hStart') suffix += '[-S]';
  else if (align.horizontal === 'hCenter') suffix += '[-C]';
  else if (align.horizontal === 'hEnd') suffix += '[-E]';

  if (align.vertical === 'vStart') suffix += '[+S]';
  else if (align.vertical === 'vCenter') suffix += '[+C]';
  else if (align.vertical === 'vEnd') suffix += '[+E]';
  return suffix;
}

const LINE_MAP: Record<LineKind, { md: string; html: string }> = {
  H: { md: '---', html: '<ins><hr></ins>' },
  strongH: { md: '**---**', html: '<strong><ins><hr></ins></strong>' },
  colorH: { md: '`---`', html: '<code><ins><hr></ins></code>' },
  strongColorH: { md: '**`---`**', html: '<strong><code><ins><hr></ins></code></strong>' },
  V: { md: '+++', html: '<mark><hr></mark>' },
  strongV: { md: '**+++**', html: '<strong><mark><hr></mark></strong>' },
  colorV: { md: '`+++`', html: '<code><mark><hr></mark></code>' },
  strongColorV: { md: '**`+++`**', html: '<strong><code><mark><hr></mark></code></strong>' },
};

/**
 * 7. 插入 8 种横线 / 竖线（保留已有对齐方式）
 */
export function applyLine(content: string, mode: EditMode, kind: LineKind): FormatResult {
  const entry = LINE_MAP[kind];
  if (mode === 'markdown') {
    const [, align] = extractAlignFromMarkdown(content);
    return { content: `${entry.md}${buildAlignSuffix(align)}` };
  }

  const { section } = parseNormalDocument(content);
  section.innerHTML = entry.html;
  return { content: serializeSection(section) };
}

/**
 * 8. 插入链接（规范化 URL，防止 javascript: 协议注入）
 */
export function normalizeLinkUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return null;
  }
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function applyLink(
  content: string,
  mode: EditMode,
  selectedText: string,
  rawUrl: string,
): FormatResult {
  const url = normalizeLinkUrl(rawUrl);
  if (!url) {
    return { content, error: '请输入有效的链接地址（支持 https://、mailto: 等）' };
  }

  const label = selectedText.trim() || url;

  if (mode === 'markdown') {
    if (selectedText && content.includes(selectedText)) {
      const idx = content.indexOf(selectedText);
      return {
        content:
          content.slice(0, idx) +
          `[${selectedText}](${url})` +
          content.slice(idx + selectedText.length),
      };
    }
    return { content: `${content}[${label}](${url})` };
  }

  const { section } = parseNormalDocument(content);
  const doc = section.ownerDocument;

  if (selectedText) {
    const walker = doc.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    let textNode: Text | null = walker.nextNode() as Text | null;
    while (textNode) {
      const val = textNode.nodeValue ?? '';
      const idx = val.indexOf(selectedText);
      if (idx !== -1) {
        const before = val.slice(0, idx);
        const after = val.slice(idx + selectedText.length);
        const frag = doc.createDocumentFragment();
        if (before) frag.appendChild(doc.createTextNode(before));
        const a = doc.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = selectedText;
        frag.appendChild(a);
        if (after) frag.appendChild(doc.createTextNode(after));
        textNode.parentNode?.replaceChild(frag, textNode);
        return { content: serializeSection(section) };
      }
      textNode = walker.nextNode() as Text | null;
    }
  }

  // 未找到选中文本时，直接追加到末尾
  const target = section.querySelector('p') ?? section;
  const a = doc.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = label;
  target.appendChild(a);
  return { content: serializeSection(section) };
}

/**
 * 9. 插入图片（支持本地压缩后的 Base64 DataURL 与 HTTPS 外链）
 */
export function applyPicture(
  content: string,
  mode: EditMode,
  imageSrc: string,
  alt = 'avatar',
): FormatResult {
  const safeSrc = imageSrc.trim();
  if (!safeSrc) {
    return { content, error: '图片地址不能为空' };
  }
  if (
    !/^(https?:\/\/|\.?\/|data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,)/i.test(safeSrc)
  ) {
    return { content, error: '仅支持 https:// 图片外链、本地资源路径或本地上传图片' };
  }

  if (mode === 'markdown') {
    const [, align] = extractAlignFromMarkdown(content);
    return { content: `![${alt}](${safeSrc})${buildAlignSuffix(align)}` };
  }

  const { section } = parseNormalDocument(content);
  const safeAlt = alt.replace(/"/g, '&quot;');
  section.innerHTML = `<p><img src="${safeSrc}" alt="${safeAlt}"></p>`;
  return { content: serializeSection(section) };
}

/**
 * 提取当前单元格中的图片地址（用于识别图片/头像模块及弹窗预览回显）
 */
export function extractImageSrc(content: string, mode: EditMode): string | null {
  if (!content) return null;

  if (mode === 'markdown') {
    const match = content.match(/!\[[^\]]*\]\(([^)\s]+)\)/);
    return match?.[1] ?? null;
  }

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(content, 'text/html');
    const img = doc.body.querySelector('img');
    const src = img?.getAttribute('src')?.trim();
    return src || null;
  }

  const fallback = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  return fallback?.[1] ?? null;
}
