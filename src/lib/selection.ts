import type { EditMode } from '../types/resume';

/**
 * 读取当前选中网格单元内用户高亮选中的文本（自动兼容 Markdown textarea 与普通模式 contentEditable）
 */
export function getActiveCellSelection(cellId: string | null, mode: EditMode): string {
  if (!cellId) return '';

  const cellEl = document.getElementById(cellId);
  if (!cellEl) return '';

  if (mode === 'markdown') {
    const textarea = cellEl.querySelector('textarea');
    if (textarea) {
      const start = textarea.selectionStart ?? 0;
      const end = textarea.selectionEnd ?? 0;
      if (end > start) {
        return textarea.value.slice(start, end);
      }
    }
    return '';
  }

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return '';
  const anchorNode = selection.anchorNode;
  if (anchorNode && !cellEl.contains(anchorNode)) {
    return '';
  }
  return selection.toString();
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
