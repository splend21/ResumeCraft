import { useEffect, useRef } from 'react';
import { applyBold } from '../../lib/formatters';
import {
  alignStateToClassName,
  parseMarkdown,
  parseOriginSection,
  sanitizeResumeHtml,
} from '../../lib/markdown';
import { getActiveCellSelection, insertPlainTextAtCursor } from '../../lib/selection';
import type { EditMode, ResumeItem } from '../../types/resume';

interface ResumeCellContentProps {
  item: ResumeItem;
  mode: EditMode;
  isSelected: boolean;
  isLayoutMode: boolean;
  onCommitContent: (id: string, content: string, recordHistory?: boolean) => void;
  onFinishEdit: () => void;
  onNotifyError: (message: string) => void;
}

export function ResumeCellContent({
  item,
  mode,
  isSelected,
  isLayoutMode,
  onCommitContent,
  onFinishEdit,
  onNotifyError,
}: ResumeCellContentProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editableSectionRef = useRef<HTMLElement>(null);
  // 跟踪中文/日韩文输入法组合态，避免按 Enter 确认候选词时误退出单元格编辑
  const isComposingRef = useRef(false);
  // 记录最后一次由本组件内部用户输入产生的 origin，用来区分外部工具栏格式化更新与用户自身打字
  const lastTypedOriginRef = useRef<string | null>(null);

  const parsedOrigin = parseOriginSection(item.origin);
  const [mdHtml, mdAlign] = parseMarkdown(item.value);
  const mdAlignClass = alignStateToClassName(mdAlign);

  // Markdown 模式选中进入编辑时自动聚焦 textarea
  useEffect(() => {
    if (isSelected && mode === 'markdown' && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [isSelected, mode]);

  // 普通模式选中进入编辑，或外部工具栏修改了当前单元格 origin 时同步 DOM
  useEffect(() => {
    if (!isSelected || mode !== 'normal') {
      lastTypedOriginRef.current = null;
      return;
    }

    const el = editableSectionRef.current;
    if (!el) return;

    if (lastTypedOriginRef.current !== item.origin) {
      el.innerHTML = parsedOrigin.innerHtml || ' ';
      lastTypedOriginRef.current = item.origin;
    }

    if (document.activeElement !== el) {
      el.focus();
    }
  }, [isSelected, mode, item.origin, parsedOrigin.innerHtml]);

  const handleShortcutBold = () => {
    const selectedText = getActiveCellSelection(item.i, mode);
    const current = mode === 'markdown' ? item.value : item.origin;
    const res = applyBold(current, mode, selectedText);
    if (res.error) {
      onNotifyError(res.error);
      return;
    }
    onCommitContent(item.i, res.content, true);
  };

  // Markdown 编辑态：干净可靠的源码输入框
  if (isSelected && mode === 'markdown' && !isLayoutMode) {
    return (
      <textarea
        ref={textareaRef}
        className="resume-md-editor"
        value={item.value}
        aria-label="编辑 Markdown 单元格内容"
        placeholder="输入 Markdown 内容，按 Enter 完成..."
        onClick={(e) => e.stopPropagation()}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
        }}
        onChange={(e) => {
          const singleLine = e.target.value.replace(/[\r\n]+/g, ' ');
          onCommitContent(item.i, singleLine, false);
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            handleShortcutBold();
            return;
          }
          if (e.nativeEvent.isComposing || isComposingRef.current || e.keyCode === 229) {
            return;
          }
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onFinishEdit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onFinishEdit();
          }
        }}
      />
    );
  }

  // 普通模式编辑态：contentEditable section，光标零跳动
  if (isSelected && mode === 'normal' && !isLayoutMode) {
    return (
      <section
        ref={editableSectionRef}
        className={parsedOrigin.className}
        contentEditable
        suppressContentEditableWarning
        aria-label="编辑简历单元格内容"
        onClick={(e) => e.stopPropagation()}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
        }}
        onInput={(e) => {
          const inner = sanitizeResumeHtml(e.currentTarget.innerHTML);
          const classAttr = parsedOrigin.className ? ` class="${parsedOrigin.className}"` : '';
          const nextOrigin = `<section${classAttr}>${inner || ' '}</section>`;
          lastTypedOriginRef.current = nextOrigin;
          onCommitContent(item.i, nextOrigin, false);
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData('text/plain').replace(/[\r\n]+/g, ' ');
          insertPlainTextAtCursor(text);
          const inner = sanitizeResumeHtml(e.currentTarget.innerHTML);
          const classAttr = parsedOrigin.className ? ` class="${parsedOrigin.className}"` : '';
          const nextOrigin = `<section${classAttr}>${inner || ' '}</section>`;
          lastTypedOriginRef.current = nextOrigin;
          onCommitContent(item.i, nextOrigin, true);
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            handleShortcutBold();
            return;
          }
          if (e.nativeEvent.isComposing || isComposingRef.current || e.keyCode === 229) {
            return;
          }
          const plain = (e.currentTarget.innerText ?? '').replace(/[\r\n]/g, '');
          if (e.key === 'Backspace' && plain.trim() === '') {
            e.preventDefault();
            return;
          }
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onFinishEdit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onFinishEdit();
          }
        }}
      />
    );
  }

  // 只读渲染态（未选中，或处于排版模式）
  const displayHtml = mode === 'markdown' ? mdHtml : parsedOrigin.innerHtml;
  const displayClass = mode === 'markdown' ? mdAlignClass : parsedOrigin.className;

  return (
    <section
      className={displayClass}
      dangerouslySetInnerHTML={{ __html: displayHtml }}
    />
  );
}
