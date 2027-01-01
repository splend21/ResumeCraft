import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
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
      mode: 'normal',
      templateNum: 1,
      themeColor: '#468CD4',
      zoom: 1,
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
});
