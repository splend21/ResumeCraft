import { describe, expect, it } from 'vitest';
import {
  alignStateToClassName,
  extractAlignFromMarkdown,
  markdownToOriginHtml,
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
});
