import { afterEach, describe, expect, it } from 'vitest';
import { getActiveCellSelectionRange, insertPlainTextAtCursor } from '../lib/selection';

describe('selection - 选区精确偏移与纯文本粘贴', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    window.getSelection()?.removeAllRanges();
  });

  it('在 Markdown textarea 中读取第二个重复词的精确起止偏移', () => {
    const cell = document.createElement('div');
    cell.id = 'cell_md';
    const textarea = document.createElement('textarea');
    textarea.value = '熟悉 Go，擅长 Go 高并发';
    const secondPos = textarea.value.lastIndexOf('Go');
    textarea.selectionStart = secondPos;
    textarea.selectionEnd = secondPos + 2;
    cell.appendChild(textarea);
    document.body.appendChild(cell);

    const sel = getActiveCellSelectionRange('cell_md', 'markdown');
    expect(sel).toEqual({
      text: 'Go',
      range: { start: secondPos, end: secondPos + 2 },
    });
  });

  it('在普通模式 section 中读取第二个重复词的精确偏移并支持光标处插入纯文本', () => {
    const cell = document.createElement('div');
    cell.id = 'cell_normal';
    const section = document.createElement('section');
    const p = document.createElement('p');
    const textNode = document.createTextNode('熟悉 Go，擅长 Go 高并发');
    p.appendChild(textNode);
    section.appendChild(p);
    cell.appendChild(section);
    document.body.appendChild(cell);

    const secondPos = textNode.nodeValue!.lastIndexOf('Go');
    const range = document.createRange();
    range.setStart(textNode, secondPos);
    range.setEnd(textNode, secondPos + 2);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);

    const sel = getActiveCellSelectionRange('cell_normal', 'normal');
    expect(sel).toEqual({
      text: 'Go',
      range: { start: secondPos, end: secondPos + 2 },
    });

    insertPlainTextAtCursor('Rust');
    expect(section.textContent).toBe('熟悉 Go，擅长 Rust 高并发');
  });
});
