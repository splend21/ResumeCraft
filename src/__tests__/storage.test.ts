import { describe, expect, it, vi } from 'vitest';
import {
  compressImageFileToDataUrl,
  exportLayoutAsMarkdown,
  exportResumeBackupJson,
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

  it('导入 JSON 时自动净化 origin 中的恶意脚本与非法 data 链接', () => {
    const dirtyJson = JSON.stringify([
      {
        i: 'item_0',
        x: 0,
        y: 0,
        w: 24,
        h: 1,
        value: '安全文本',
        origin:
          '<section><p onclick="alert(1)"><script>evil()</script><a href="data:image/svg+xml;base64,PHN2Zz4=">link</a></p></section>',
      },
    ]);
    const parsed = parseImportedResumeJson(dirtyJson);
    expect(parsed.layout[0].origin).not.toContain('<script');
    expect(parsed.layout[0].origin).not.toContain('onclick');
    expect(parsed.layout[0].origin).not.toContain('data:image/svg+xml');
  });

  it('exportResumeBackupJson 导出含 themeColor 与 mode 的完整备份，且图片压缩拒绝非图片文件', async () => {
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    let capturedBlob: Blob | null = null;
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return 'blob:mock';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();

    try {
      const filename = exportResumeBackupJson(
        [{ i: 'item_0', x: 0, y: 0, w: 24, h: 1, value: 'Hi', origin: '<section><p>Hi</p></section>' }],
        '#0F766E',
        'markdown',
      );
      expect(filename).toMatch(/^resumecraft-.*\.json$/);
      expect(capturedBlob).not.toBeNull();
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(capturedBlob!);
      });
      const reimported = parseImportedResumeJson(text);
      expect(reimported.themeColor).toBe('#0F766E');
      expect(reimported.mode).toBe('markdown');
      expect(reimported.layout).toHaveLength(1);
    } finally {
      clickSpy.mockRestore();
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }

    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await expect(compressImageFileToDataUrl(txtFile)).rejects.toThrow('请选择有效的图片文件');

    const smallSvg = new File(['<svg></svg>'], 'avatar.svg', { type: 'image/svg+xml' });
    const dataUrl = await compressImageFileToDataUrl(smallSvg);
    expect(dataUrl).toMatch(/^data:image\/svg\+xml;base64,/);
  });
});
