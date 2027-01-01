import { describe, expect, it } from 'vitest';
import { THEME_1_LAYOUT } from '../data/themes/theme1';
import { THEME_2_LAYOUT } from '../data/themes/theme2';
import { THEME_3_LAYOUT } from '../data/themes/theme3';
import {
  alignStateToClassName,
  extractAlignFromMarkdown,
  markdownToOriginHtml,
  originHtmlToMarkdown,
  parseMarkdown,
  parseOriginSection,
  sanitizeResumeHtml,
  solveLineHtml,
} from '../lib/markdown';

describe('markdown 解析与安全净化', () => {
  it('正确解析大小写混合的水平与垂直组合对齐标记', () => {
    const [cleaned, align] = extractAlignFromMarkdown('> ## `教育背景`[-c][+E]');
    expect(cleaned).toBe('> ## `教育背景`');
    expect(align).toEqual({ horizontal: 'hCenter', vertical: 'vEnd' });
    expect(alignStateToClassName(align)).toBe('hCenter vEnd');
  });

  it('正确解析全部 8 种横线与竖线', () => {
    expect(solveLineHtml('---')).toBe('<ins><hr></ins>');
    expect(solveLineHtml('**---**')).toBe('<strong><ins><hr></ins></strong>');
    expect(solveLineHtml('`---`')).toBe('<code><ins><hr></ins></code>');
    expect(solveLineHtml('**`---`**')).toBe('<strong><code><ins><hr></ins></code></strong>');
    expect(solveLineHtml('+++')).toBe('<mark><hr></mark>');
    expect(solveLineHtml('**+++**')).toBe('<strong><mark><hr></mark></strong>');
    expect(solveLineHtml('`+++`')).toBe('<code><mark><hr></mark></code>');
    expect(solveLineHtml('**`+++`**')).toBe('<strong><code><mark><hr></mark></code></strong>');
  });

  it('parseMarkdown 支持组合样式与对齐，并转成标准 origin HTML', () => {
    const [html, align] = parseMarkdown('> ## `项目经历`[-E][+C]');
    expect(html).toContain('<blockquote>');
    expect(html).toContain('<h2><code>项目经历</code></h2>');
    expect(align).toEqual({ horizontal: 'hEnd', vertical: 'vCenter' });

    const origin = markdownToOriginHtml('> ## `项目经历`[-E][+C]');
    expect(origin).toContain('<section class="hEnd vCenter">');
    expect(origin).toContain('<code>项目经历</code>');
  });

  it('sanitizeResumeHtml 防御 XSS 注入同时允许本地 Base64 图片', () => {
    const dirty = '<p onclick="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a></p>';
    const clean = sanitizeResumeHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');

    const imgHtml = '<p><img src="data:image/png;base64,iVBORw0KGgo=" alt="avatar"></p>';
    expect(sanitizeResumeHtml(imgHtml)).toContain('data:image/png;base64,');
  });

  it('parseOriginSection 正确解析已有双轴对齐 class', () => {
    const res = parseOriginSection('<section class="hCenter vEnd"><h1>张三</h1></section>');
    expect(res.align).toEqual({ horizontal: 'hCenter', vertical: 'vEnd' });
    expect(res.className).toBe('hCenter vEnd');
    expect(res.innerHtml).toContain('<h1>张三</h1>');
  });

  it('originHtmlToMarkdown 完整无损还原标题、样式、分割线、图片、链接、嵌套加粗主题色与对齐', () => {
    expect(
      originHtmlToMarkdown('<section class="hEnd vCenter"><blockquote><h2><code>项目经历</code></h2></blockquote></section>'),
    ).toBe('> ## `项目经历`[-E][+C]');

    expect(
      originHtmlToMarkdown('<section><p><code><strong>云原生研发</strong></code></p></section>'),
    ).toBe('**`云原生研发`**');

    expect(
      originHtmlToMarkdown('<section><ul><li>实现 <strong>高并发</strong> 网关</li></ul></section>'),
    ).toBe('- 实现 **高并发** 网关');

    expect(
      originHtmlToMarkdown('<section class="hCenter"><strong><code><mark><hr></mark></code></strong></section>'),
    ).toBe('**`+++`**[-C]');

    expect(
      originHtmlToMarkdown('<section><p><img src="./avatars/avatar-1.svg" alt="avatar"></p></section>'),
    ).toBe('![avatar](./avatars/avatar-1.svg)');

    expect(
      originHtmlToMarkdown('<section><p>查看 <a href="https://github.com/splend21">GitHub</a></p></section>'),
    ).toBe('查看 [GitHub](https://github.com/splend21)');
  });

  it('全部内置模板模块经过 originHtmlToMarkdown → markdownToOriginHtml 往返渲染保持语义等价', () => {
    const allItems = [...THEME_1_LAYOUT, ...THEME_2_LAYOUT, ...THEME_3_LAYOUT];
    for (const item of allItems) {
      if (!item.value.trim()) continue;
      const roundTrippedMd = originHtmlToMarkdown(item.origin);
      const roundTrippedHtml = markdownToOriginHtml(roundTrippedMd);
      expect(roundTrippedHtml).toBe(item.origin);
    }
  });
});
