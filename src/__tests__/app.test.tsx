import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { PrintResume } from '../components/resume/PrintResume';
import { useResumeStore } from '../store/useResumeStore';
import { getTemplateLayout } from '../data/themes';
import { prepareLayout } from '../lib/storage';

describe('App - 工作台与打印视图集成测试', () => {
  beforeEach(() => {
    window.localStorage.clear();
    const { layout, nextCount } = prepareLayout(getTemplateLayout(1));
    useResumeStore.setState({
      layout,
      nextCount,
      selectedId: null,
      isLayoutMode: false,
      showLayoutCellBg: true,
      mode: 'normal',
      templateNum: 1,
      themeColor: '#468CD4',
      zoom: 1,
      storageSaveFailed: false,
      isPrintView: false,
      autoTriggerPrint: false,
      isHelpOpen: false,
      isLinkDialogOpen: false,
      isPictureDialogOpen: false,
      pendingTemplateId: null,
      past: [],
      future: [],
    });
  });

  it('正常渲染顶部工具栏、简历画布内容与底部状态栏', () => {
    render(<App />);
    expect(screen.getByText('ResumeCraft')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '导入导出' })).toBeInTheDocument();
    expect(screen.getByText('已自动保存')).toBeInTheDocument();
    expect(screen.getByText('共 1 页')).toBeInTheDocument();
  });

  it('支持切换 Markdown 模式、开启排版模式、进入分页预览并返回编辑', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'MD' }));
    expect(useResumeStore.getState().mode).toBe('markdown');

    fireEvent.click(screen.getByRole('button', { name: /开启排版模式/ }));
    expect(useResumeStore.getState().isLayoutMode).toBe(true);
    expect(screen.getByText('排版模式已开启')).toBeInTheDocument();

    const bgToggle = screen.getByRole('button', { name: '模块背景' });
    expect(bgToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(bgToggle);
    expect(bgToggle).toHaveAttribute('aria-pressed', 'false');
    expect(document.querySelector('.resume-grid-layout')).toHaveClass('hide-cell-bg');

    fireEvent.click(screen.getByRole('button', { name: /A4 多页分页预览/ }));
    expect(screen.getByText('A4 分页打印预览')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /返回编辑/ }));
    expect(screen.getByText('ResumeCraft')).toBeInTheDocument();
  });

  it('点击头像模块的「更换照片」快捷按钮可直接打开图片上传弹窗', () => {
    render(<App />);
    const replaceBtn = screen.getByRole('button', { name: '更换照片' });
    fireEvent.click(replaceBtn);
    expect(screen.getByText('插入图片 / 证件照')).toBeInTheDocument();
    expect(screen.getByText('当前模块照片')).toBeInTheDocument();
  });

  it('中文输入法组合态按 Enter 不会误退出编辑，结束组合后再按 Enter 正常退出', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'MD' }));
    const firstId = useResumeStore.getState().layout[0].i;
    const cellEl = document.getElementById(firstId);
    expect(cellEl).not.toBeNull();
    fireEvent.click(cellEl!);

    const textarea = screen.getByLabelText('编辑 Markdown 单元格内容');
    fireEvent.compositionStart(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(useResumeStore.getState().selectedId).toBe(firstId);

    fireEvent.compositionEnd(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(useResumeStore.getState().selectedId).toBeNull();
  });

  it('选中模块后可通过悬浮快捷栏进入排版模式并用单点微调按钮调整位置和高度', () => {
    render(<App />);
    const targetItem = useResumeStore.getState().layout[0];
    const cellEl = document.getElementById(targetItem.i);
    expect(cellEl).not.toBeNull();
    fireEvent.click(cellEl!);

    fireEvent.click(screen.getByRole('button', { name: '排版微调此模块' }));
    expect(useResumeStore.getState().isLayoutMode).toBe(true);
    expect(useResumeStore.getState().selectedId).toBe(targetItem.i);

    const prevY = useResumeStore.getState().layout[0].y;
    const prevH = useResumeStore.getState().layout[0].h;
    fireEvent.click(screen.getByRole('button', { name: '下移一行' }));
    fireEvent.click(screen.getByRole('button', { name: '增加高度' }));

    expect(useResumeStore.getState().layout[0].y).toBe(prevY + 1);
    expect(useResumeStore.getState().layout[0].h).toBe(prevH + 1);

    // 排版模式下按 Ctrl+Z 撤销后依然维持该模块选中态，可继续微调或重做
    fireEvent.keyDown(window, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(useResumeStore.getState().layout[0].h).toBe(prevH);
    expect(useResumeStore.getState().selectedId).toBe(targetItem.i);
    expect(screen.getByRole('button', { name: '增加高度' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'y', code: 'KeyY', ctrlKey: true });
    expect(useResumeStore.getState().layout[0].h).toBe(prevH + 1);
    expect(useResumeStore.getState().selectedId).toBe(targetItem.i);
  });

  it('插入超链接弹窗支持内联校验并在修正后清除错误', () => {
    render(<App />);
    const firstId = useResumeStore.getState().layout[0].i;
    const cellEl = document.getElementById(firstId);
    fireEvent.click(cellEl!);

    fireEvent.click(screen.getByRole('button', { name: '插入超链接' }));
    fireEvent.click(screen.getByRole('button', { name: '插入链接' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/请输入链接地址/);

    const urlInput = screen.getByLabelText(/^链接地址/);
    fireEvent.change(urlInput, { target: { value: 'javascript:alert(1)' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/链接协议不受支持/);

    fireEvent.change(urlInput, { target: { value: 'github.com/splend21' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(/https:\/\/github\.com\/splend21/)).toBeInTheDocument();
  });

  it('新建模块后打字编辑会记入撤销历史，按一次 Ctrl+Z 仅撤销文字而不删掉模块', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'MD' }));
    const initialCount = useResumeStore.getState().layout.length;

    fireEvent.click(screen.getByRole('button', { name: '新增内容模块' }));
    expect(useResumeStore.getState().layout).toHaveLength(initialCount + 1);

    const textarea = screen.getByLabelText('编辑 Markdown 单元格内容');
    fireEvent.change(textarea, { target: { value: '第一次输入的项目经历' } });
    fireEvent.change(textarea, { target: { value: '第一次输入的项目经历（继续补充）' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });

    // 按一次 Ctrl+Z 只撤销打字，新模块本身仍保留
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(initialCount + 1);
    const addedItem = useResumeStore.getState().layout[initialCount];
    expect(addedItem.value).toBe('新模块内容');

    // 再按一次 Ctrl+Z 才撤销新增模块
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(initialCount);
  });

  it('localStorage 写入失败时状态栏明确提示未保存告警', () => {
    render(<App />);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    try {
      fireEvent.click(screen.getByRole('button', { name: '新增内容模块' }));
      expect(screen.getByText('未保存（请导出 JSON）')).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });

  it('PrintResume 支持多页渲染并在 ?print=1 直达模式下隐藏预览顶栏', () => {
    useResumeStore.setState({
      layout: [
        { i: 'item_0', x: 0, y: 0, w: 24, h: 2, value: '# 第一页标题', origin: '<section><h1>第一页标题</h1></section>' },
        { i: 'item_1', x: 0, y: 45, w: 24, h: 2, value: '## 第二页内容', origin: '<section><h2>第二页内容</h2></section>' },
      ],
      isPrintView: true,
    });

    const { rerender } = render(<PrintResume isDirectPrintQuery={false} />);
    expect(screen.getByText('A4 分页打印预览')).toBeInTheDocument();
    expect(screen.getByText('第 1 / 2 页')).toBeInTheDocument();
    expect(screen.getByText('第 2 / 2 页')).toBeInTheDocument();

    rerender(<PrintResume isDirectPrintQuery={true} />);
    expect(screen.queryByText('A4 分页打印预览')).toBeNull();
    expect(screen.getByText('第一页标题')).toBeInTheDocument();
    expect(screen.getByText('第二页内容')).toBeInTheDocument();
  });

  it('画布内点击鼠标右键可切换排版模式并屏蔽默认右键菜单，Alt+L 不再生效', () => {
    render(<App />);
    const mainEl = screen.getByRole('main');

    // Alt+L 已被替换，不应切换排版模式
    fireEvent.keyDown(window, { key: 'l', altKey: true });
    expect(useResumeStore.getState().isLayoutMode).toBe(false);

    // 第一次点击右键：进入排版模式并拦截原生右键菜单
    const firstCtxAllowed = fireEvent.contextMenu(mainEl);
    expect(firstCtxAllowed).toBe(false);
    expect(useResumeStore.getState().isLayoutMode).toBe(true);

    // 第二次点击右键：退出排版模式并继续拦截原生右键菜单
    const secondCtxAllowed = fireEvent.contextMenu(mainEl);
    expect(secondCtxAllowed).toBe(false);
    expect(useResumeStore.getState().isLayoutMode).toBe(false);
  });

  it('从模板 1 切换至自定义后按 Ctrl+Z，画布与顶栏模板按钮状态同步恢复为模板 1', () => {
    render(<App />);
    const tplButton = screen.getByRole('button', { name: '选择简历模板' });
    expect(tplButton).toHaveTextContent('模板 1');

    act(() => {
      useResumeStore.getState().requestTemplateSwitch(0);
      useResumeStore.getState().confirmTemplateSwitch();
    });
    expect(tplButton).toHaveTextContent('自定义');

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(tplButton).toHaveTextContent('模板 1');
    expect(useResumeStore.getState().layout.length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(tplButton).toHaveTextContent('自定义');
    expect(useResumeStore.getState().layout).toHaveLength(0);
  });

  it('焦点位于 Markdown 与可视化单元格编辑态内时，直接按 Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y 均可撤销与重做', () => {
    render(<App />);
    const initialCount = useResumeStore.getState().layout.length;

    // 1. 可视化模式：新增模块后焦点留在 contentEditable 单元格内，直接 Ctrl+Z 撤销、Ctrl+Shift+Z 重做
    fireEvent.click(screen.getByRole('button', { name: '新增内容模块' }));
    expect(useResumeStore.getState().layout).toHaveLength(initialCount + 1);
    const editableCell = screen.getByLabelText('编辑简历单元格内容');

    fireEvent.keyDown(editableCell, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(initialCount);

    fireEvent.keyDown(window, { key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(initialCount + 1);

    // 2. Markdown 模式：焦点停留在单元格 textarea 内，直接按 Ctrl+Z 撤销、Ctrl+Y 重做
    fireEvent.click(screen.getByRole('button', { name: 'MD' }));
    const countBeforeMdAdd = useResumeStore.getState().layout.length;
    fireEvent.click(screen.getByRole('button', { name: '新增内容模块' }));
    expect(useResumeStore.getState().layout).toHaveLength(countBeforeMdAdd + 1);
    const textarea = screen.getByLabelText('编辑 Markdown 单元格内容');

    fireEvent.keyDown(textarea, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(countBeforeMdAdd);

    fireEvent.keyDown(window, { key: 'y', code: 'KeyY', ctrlKey: true });
    expect(useResumeStore.getState().layout).toHaveLength(countBeforeMdAdd + 1);
  });
});
