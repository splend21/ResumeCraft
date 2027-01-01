import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_MARKDOWN_MODE, STORAGE_TEMPLATE_NUM, STORAGE_THEME_COLOR } from '../data/constants';
import { useResumeStore } from '../store/useResumeStore';

describe('useResumeStore - 状态管理与撤销重做', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useResumeStore.setState({
      layout: [
        {
          i: 'item_0',
          x: 0,
          y: 0,
          w: 24,
          h: 1,
          value: '# 初始标题',
          origin: '<section><h1>初始标题</h1></section>',
        },
      ],
      nextCount: 1,
      selectedId: null,
      isLayoutMode: false,
      mode: 'normal',
      templateNum: 1,
      themeColor: '#468CD4',
      past: [],
      future: [],
      pendingTemplateId: null,
    });
  });

  it('新增、复制、删除模块均支持 Undo / Redo 完整恢复', () => {
    const addRes = useResumeStore.getState().addGridItem();
    expect(addRes.ok).toBe(true);
    expect(useResumeStore.getState().layout).toHaveLength(2);

    const dupRes = useResumeStore.getState().duplicateSelectedItem();
    expect(dupRes.ok).toBe(true);
    expect(useResumeStore.getState().layout).toHaveLength(3);

    useResumeStore.getState().removeSelectedItem();
    expect(useResumeStore.getState().layout).toHaveLength(2);

    useResumeStore.getState().undo();
    expect(useResumeStore.getState().layout).toHaveLength(3);

    useResumeStore.getState().undo();
    expect(useResumeStore.getState().layout).toHaveLength(2);

    useResumeStore.getState().redo();
    expect(useResumeStore.getState().layout).toHaveLength(3);
  });

  it('请求切换模板后点击取消，不会提前改变当前模板编号', () => {
    useResumeStore.getState().requestTemplateSwitch(3);
    expect(useResumeStore.getState().templateNum).toBe(1);
    expect(useResumeStore.getState().pendingTemplateId).toBe(3);

    useResumeStore.getState().cancelTemplateSwitch();
    expect(useResumeStore.getState().templateNum).toBe(1);
    expect(useResumeStore.getState().pendingTemplateId).toBeNull();

    useResumeStore.getState().requestTemplateSwitch(0);
    useResumeStore.getState().confirmTemplateSwitch();
    expect(useResumeStore.getState().templateNum).toBe(0);
    expect(useResumeStore.getState().layout).toHaveLength(0);
    expect(window.localStorage.getItem(STORAGE_TEMPLATE_NUM)).toBe('0');
  });

  it('主题色与编辑模式均正确持久化至 localStorage', () => {
    useResumeStore.getState().setThemeColor('#0F766E');
    expect(window.localStorage.getItem(STORAGE_THEME_COLOR)).toBe('#0F766E');

    useResumeStore.getState().setMode('markdown');
    expect(window.localStorage.getItem(STORAGE_MARKDOWN_MODE)).toBe('true');
  });

  it('syncMarkdownToNormal 将 Markdown 字段同步渲染到普通模式 origin', () => {
    useResumeStore.getState().setMode('markdown');
    useResumeStore.getState().updateCellContent('item_0', '## 新标题[-C]', true);
    useResumeStore.getState().syncMarkdownToNormal();

    const updated = useResumeStore.getState().layout[0];
    expect(updated.origin).toContain('class="hCenter"');
    expect(updated.origin).toContain('<h2>新标题</h2>');
  });

  it('nudgeSelectedItem 与 resizeSelectedItem 支持网格边界约束与撤销', () => {
    useResumeStore.setState({
      layout: [
        {
          i: 'item_0',
          x: 2,
          y: 1,
          w: 10,
          h: 2,
          value: '测试',
          origin: '<section><p>测试</p></section>',
        },
      ],
      selectedId: 'item_0',
    });

    useResumeStore.getState().nudgeSelectedItem(2, 1);
    expect(useResumeStore.getState().layout[0]).toMatchObject({ x: 4, y: 2 });

    // 超出左/上边界时自动钳位至 0
    useResumeStore.getState().nudgeSelectedItem(-99, -99);
    expect(useResumeStore.getState().layout[0]).toMatchObject({ x: 0, y: 0 });

    // 宽高缩放最小值为 1，最大不超过 24 列
    useResumeStore.getState().resizeSelectedItem(30, 2);
    expect(useResumeStore.getState().layout[0]).toMatchObject({ w: 24, h: 4 });

    useResumeStore.getState().undo();
    expect(useResumeStore.getState().layout[0]).toMatchObject({ w: 10, h: 2 });
  });
});
