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

  it('Markdown 与可视化模式编辑实时双向同步，无需手动同步', () => {
    // 1. Markdown 模式编辑实时同步到可视化 origin
    useResumeStore.getState().setMode('markdown');
    useResumeStore.getState().updateCellContent('item_0', '> ## `新标题`[-C]', true);

    const afterMdEdit = useResumeStore.getState().layout[0];
    expect(afterMdEdit.origin).toContain('class="hCenter"');
    expect(afterMdEdit.origin).toContain('<blockquote>');
    expect(afterMdEdit.origin).toContain('<h2><code>新标题</code></h2>');

    // 2. 可视化模式编辑实时同步回 Markdown value
    useResumeStore.getState().setMode('normal');
    useResumeStore
      .getState()
      .updateCellContent('item_0', '<section class="hEnd"><h1>可视化修改标题</h1></section>', true);

    const afterNormalEdit = useResumeStore.getState().layout[0];
    expect(afterNormalEdit.value).toBe('# 可视化修改标题[-E]');
  });

  it('setMode 切换时自动对齐老版本遗留的不同步数据（以切换前所见视图为准）', () => {
    useResumeStore.setState({
      mode: 'normal',
      layout: [
        {
          i: 'item_0',
          x: 0,
          y: 0,
          w: 24,
          h: 1,
          value: '# 旧模板标题',
          origin: '<section class="hCenter"><h2>用户改过的新标题</h2></section>',
        },
      ],
    });

    useResumeStore.getState().setMode('markdown');
    expect(useResumeStore.getState().layout[0].value).toBe('## 用户改过的新标题[-C]');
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

  it('addGridItem 支持按预设类型插入章节标题、分割线与照片框并同步双模式内容', () => {
    const secRes = useResumeStore.getState().addGridItem('section');
    expect(secRes.ok).toBe(true);
    const sectionItem = useResumeStore.getState().layout.find((i) => i.i === secRes.id);
    expect(sectionItem?.value).toBe('> ## `新章节标题`');
    expect(sectionItem?.origin).toContain('<blockquote>');
    expect(sectionItem?.origin).toContain('<h2><code>新章节标题</code></h2>');

    const avatarRes = useResumeStore.getState().addGridItem('avatar');
    expect(avatarRes.ok).toBe(true);
    const avatarItem = useResumeStore.getState().layout.find((i) => i.i === avatarRes.id);
    expect(avatarItem).toMatchObject({ x: 20, w: 4, h: 6 });
    expect(avatarItem?.origin).toContain('<img');
  });
});
