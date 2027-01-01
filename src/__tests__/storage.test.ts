import { describe, expect, it } from 'vitest';
import {
  exportLayoutAsMarkdown,
  parseImportedResumeJson,
  prepareLayout,
} from '../lib/storage';

describe('storage - 标准 JSON 导入导出', () => {
  it('正确解析纯数组 JSON 格式并自动补齐缺失的 origin', () => {
    const legacyJson = JSON.stringify([
      {
        i: 'item_5',
        x: 0,
        y: 0,
        w: 12,
        h: 2,
        value: '# 张三',
        origin: '<section><h1>张三</h1></section>',
      },
      {
        i: 'item_2',
        x: 0,
        y: 2,
        w: 24,
        h: 1,
        value: '**全栈工程师**',
      },
    ]);

    const res = parseImportedResumeJson(legacyJson);
    expect(res.layout).toHaveLength(2);
    expect(res.layout[1].origin).toContain('<strong>全栈工程师</strong>');

    const prepared = prepareLayout(res.layout);
    expect(prepared.layout.map((i) => i.i)).toEqual(['item_2', 'item_5']);
    expect(prepared.nextCount).toBe(6);
  });

  it('支持带 themeColor 和 mode 的包装 JSON 格式', () => {
    const wrapped = JSON.stringify({
      themeColor: '#0F766E',
      mode: 'markdown',
      layout: [{ i: 'item_0', x: 0, y: 0, w: 24, h: 1, value: 'Hi', origin: '<section><p>Hi</p></section>' }],
    });
    const res = parseImportedResumeJson(wrapped);
    expect(res.themeColor).toBe('#0F766E');
    expect(res.mode).toBe('markdown');
    expect(res.layout).toHaveLength(1);
  });

  it('损坏或非法的 JSON 抛出清晰中文错误', () => {
    expect(() => parseImportedResumeJson('{broken')).toThrow('JSON 文件格式损坏');
    expect(() => parseImportedResumeJson('{"foo":"bar"}')).toThrow('不符合简历数据结构');
  });

  it('导出纯 Markdown 按从上到下、从左到右阅读顺序排列', () => {
    const md = exportLayoutAsMarkdown(
      [
        { i: 'item_1', x: 0, y: 2, w: 24, h: 1, value: '- 成果 B', origin: '<section><ul><li>成果 B</li></ul></section>' },
        { i: 'item_0', x: 0, y: 0, w: 24, h: 2, value: '# 李四[-C]', origin: '<section><h1>李四</h1></section>' },
      ],
      'normal',
    );
    expect(md.trim()).toBe('# 李四\n\n- 成果 B');
  });
});
