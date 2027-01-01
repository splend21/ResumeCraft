import { memo, useEffect, useMemo, useRef } from 'react';
import { applyBold } from '../../lib/formatters';
import {
  alignStateToClassName,
  parseMarkdown,
  parseOriginSection,
  sanitizeResumeHtml,
} from '../../lib/markdown';
import { getActiveCellSelectionRange, insertPlainTextAtCursor } from '../../lib/selection';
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

export const ResumeCellContent = memo(function ResumeCellContent({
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
  // 单次编辑会话内首次输入记入撤销历史，避免每个字母占满历史栈同时确保 Ctrl+Z 可撤销打字
  const hasRecordedEditSessionRef = useRef(false);

  // 按当前模式按需解析，避免未激活模式重复执行 DOMParser / markdown-it / DOMPurify
  const parsedOrigin = useMemo(
    () => (mode === 'normal' ? parseOriginSection(item.origin) : null),
    [mode, item.origin],
  );

  const parsedMarkdown = useMemo(() => {
    if (mode !== 'markdown') return null;
    const [html, align] = parseMarkdown(item.value);
    return { html, className: alignStateToClassName(align) };
  }, [mode, item.value]);

  // 退出选中或切换单元格/模式时重置编辑会话历史标记
  useEffect(() => {
    if (!isSelected) {
      hasRecordedEditSessionRef.current = false;
    }
  }, [isSelected, item.i, mode]);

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
    if (!isSelected || mode !== 'normal' || !parsedOrigin) {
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
  }, [isSelected, mode, item.origin, parsedOrigin]);

  const commitTyping = (nextContent: string) => {
    const shouldRecord = !hasRecordedEditSessionRef.current;
    hasRecordedEditSessionRef.current = true;
    onCommitContent(item.i, nextContent, shouldRecord);
  };

  const handleShortcutBold = () => {
    const sel = getActiveCellSelectionRange(item.i, mode);
    const current = mode === 'markdown' ? item.value : item.origin;
    const res = applyBold(current, mode, sel?.text ?? '', sel?.range);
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
          commitTyping(singleLine);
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
  if (isSelected && mode === 'normal' && !isLayoutMode && parsedOrigin) {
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
          commitTyping(nextOrigin);
        }}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData('text/plain').replace(/[\r\n]+/g, ' ');
          insertPlainTextAtCursor(text);
          const inner = sanitizeResumeHtml(e.currentTarget.innerHTML);
          const classAttr = parsedOrigin.className ? ` class="${parsedOrigin.className}"` : '';
          const nextOrigin = `<section${classAttr}>${inner || ' '}</section>`;
          lastTypedOriginRef.current = nextOrigin;
          hasRecordedEditSessionRef.current = true;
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
  const displayHtml = mode === 'markdown' ? (parsedMarkdown?.html ?? '') : (parsedOrigin?.innerHtml ?? '');
  const displayClass =
    mode === 'markdown' ? (parsedMarkdown?.className ?? '') : (parsedOrigin?.className ?? '');

  return (
    <section
      className={displayClass}
      dangerouslySetInnerHTML={{ __html: displayHtml }}
    />
  );
});
