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
    expect(screen.getByText('导出 PDF')).toBeInTheDocument();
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
});
