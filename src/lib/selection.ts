import type { EditMode } from '../types/resume';

export interface TextSelectionRange {
  start: number;
  end: number;
}

export interface ActiveCellSelection {
  text: string;
  range: TextSelectionRange;
}

/**
 * 计算普通模式 <section> 内当前 DOM 选区对应的纯文本字符起止偏移，用于重复词精准定位
 */
function getNormalSectionSelectionRange(section: HTMLElement): ActiveCellSelection | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const domRange = selection.getRangeAt(0);
  if (
    !section.contains(domRange.startContainer) ||
    !section.contains(domRange.endContainer)
  ) {
    return null;
  }

  const text = selection.toString();
  if (!text) return null;

  const preRange = domRange.cloneRange();
  preRange.selectNodeContents(section);
  preRange.setEnd(domRange.startContainer, domRange.startOffset);
  const start = preRange.toString().length;
  const end = start + text.length;

  return { text, range: { start, end } };
}

/**
 * 读取当前选中网格单元内用户高亮选中的文本及精确字符偏移（兼容 Markdown 与可视化模式）
 */
export function getActiveCellSelectionRange(
  cellId: string | null,
  mode: EditMode,
): ActiveCellSelection | null {
  if (!cellId) return null;

  const cellEl = document.getElementById(cellId);
  if (!cellEl) return null;

  if (mode === 'markdown') {
    const textarea = cellEl.querySelector('textarea');
    if (textarea) {
      const start = textarea.selectionStart ?? 0;
      const end = textarea.selectionEnd ?? 0;
      if (end > start) {
        return {
          text: textarea.value.slice(start, end),
          range: { start, end },
        };
      }
    }
    return null;
  }

  const section = cellEl.querySelector('section');
  if (section) {
    const precise = getNormalSectionSelectionRange(section);
    if (precise) return precise;
  }

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const anchorNode = selection.anchorNode;
  if (anchorNode && !cellEl.contains(anchorNode)) {
    return null;
  }
  const text = selection.toString();
  if (!text) return null;
  return { text, range: { start: 0, end: text.length } };
}

/**
 * 读取当前选中网格单元内用户高亮选中的文本
 */
export function getActiveCellSelection(cellId: string | null, mode: EditMode): string {
  return getActiveCellSelectionRange(cellId, mode)?.text ?? '';
}

/**
 * 使用现代 Selection / Range API 在光标处插入纯文本（替代已废弃的 document.execCommand）
 */
export function insertPlainTextAtCursor(text: string): void {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.setEndAfter(textNode);
  selection.removeAllRanges();
  selection.addRange(range);
}
