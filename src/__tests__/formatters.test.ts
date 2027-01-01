import { describe, expect, it } from 'vitest';
import {
  applyAlign,
  applyBold,
  applyHeading,
  applyLine,
  applyLink,
  applyPicture,
  applyThemeBucket,
  extractImageSrc,
  inspectBlockFormat,
  normalizeLinkUrl,
  toggleBlockquote,
  toggleList,
} from '../lib/formatters';

describe('formatters - 可视化与 Markdown 双模式格式化引擎', () => {
  it('普通模式切换列表生成合法闭合的 <ul><li> 标签', () => {
    const res1 = toggleList('<section><p>蓝桥杯二等奖</p></section>', 'normal');
    expect(res1.content).toBe('<section><ul><li>蓝桥杯二等奖</li></ul></section>');

    const res2 = toggleList(res1.content, 'normal');
    expect(res2.content).toBe('<section><p>蓝桥杯二等奖</p></section>');
  });

  it('水平对齐与垂直对齐在双模式下均可独立叠加而不互相覆盖', () => {
    const step1 = applyAlign('<section><p>标题</p></section>', 'normal', 'hCenter');
    const step2 = applyAlign(step1.content, 'normal', 'vEnd');
    expect(step2.content).toContain('class="hCenter vEnd"');

    const md1 = applyAlign('## 标题', 'markdown', 'hEnd');
    const md2 = applyAlign(md1.content, 'markdown', 'vCenter');
    expect(md2.content).toBe('## 标题[-E][+C]');
  });

  it('字号切换支持 p / h1 / h2 且保留外层 blockquote 与对齐', () => {
    const res = applyHeading('<section class="hCenter"><blockquote><p>工作经历</p></blockquote></section>', 'normal', 'h2');
    expect(res.content).toContain('class="hCenter"');
    expect(res.content).toContain('<blockquote><h2>工作经历</h2></blockquote>');

    const md = applyHeading('> 教育背景[-C]', 'markdown', 'h2');
    expect(md.content).toBe('> ## 教育背景[-C]');
  });

  it('加粗与油漆桶支持施加与取消（Toggle）', () => {
    const bold1 = applyBold('<section><p>前端工程师</p></section>', 'normal', '前端');
    expect(bold1.content).toBe('<section><p><strong>前端</strong>工程师</p></section>');
    const bold2 = applyBold(bold1.content, 'normal', '前端');
    expect(bold2.content).toBe('<section><p>前端工程师</p></section>');

    const color1 = applyThemeBucket('熟悉 React 开发', 'markdown', 'React');
    expect(color1.content).toBe('熟悉 `React` 开发');
    const color2 = applyThemeBucket(color1.content, 'markdown', 'React');
    expect(color2.content).toBe('熟悉 React 开发');
  });

  it('下划线 blockquote 支持双模式开关切换', () => {
    const n1 = toggleBlockquote('<section><h2>技能</h2></section>', 'normal');
    expect(n1.content).toContain('<blockquote><h2>技能</h2></blockquote>');
    const n2 = toggleBlockquote(n1.content, 'normal');
    expect(n2.content).not.toContain('<blockquote>');

    const m1 = toggleBlockquote('## 技能', 'markdown');
    expect(m1.content).toBe('> ## 技能');
    const m2 = toggleBlockquote(m1.content, 'markdown');
    expect(m2.content).toBe('## 技能');
  });

  it('插入分割线保留原有对齐信息', () => {
    const n = applyLine('<section class="vCenter"><p>old</p></section>', 'normal', 'strongColorH');
    expect(n.content).toBe('<section class="vCenter"><strong><code><ins><hr></ins></code></strong></section>');

    const m = applyLine('old[-C]', 'markdown', 'colorV');
    expect(m.content).toBe('`+++`[-C]');
  });

  it('插入链接自动补全 https:// 并拦截危险协议', () => {
    expect(normalizeLinkUrl('github.com/demo')).toBe('https://github.com/demo');
    expect(normalizeLinkUrl('javascript:alert(1)')).toBeNull();

    const ok = applyLink('<section><p>访问我的 GitHub 主页</p></section>', 'normal', 'GitHub', 'github.com/demo');
    expect(ok.content).toContain('href="https://github.com/demo"');
    expect(ok.content).toContain('>GitHub</a>');

    const bad = applyLink('<section><p>test</p></section>', 'normal', 'test', 'javascript:void(0)');
    expect(bad.error).toBeTruthy();
  });

  it('插入图片支持 Base64 DataURL 与 HTTPS 外链并拒绝非法协议', () => {
    const ok = applyPicture('<section></section>', 'normal', 'data:image/jpeg;base64,/9j/4AAQ', 'avatar');
    expect(ok.content).toContain('<img src="data:image/jpeg;base64,/9j/4AAQ" alt="avatar">');

    const bad = applyPicture('<section></section>', 'markdown', 'javascript:alert(1)');
    expect(bad.error).toBeTruthy();
  });

  it('extractImageSrc 正确识别双模式中的图片地址', () => {
    expect(extractImageSrc('![avatar](./avatars/avatar-1.svg)', 'markdown')).toBe('./avatars/avatar-1.svg');
    expect(
      extractImageSrc('<section><p><img src="./avatars/avatar-2.svg" alt="avatar"></p></section>', 'normal'),
    ).toBe('./avatars/avatar-2.svg');
    expect(extractImageSrc('<section><p>普通文本</p></section>', 'normal')).toBeNull();
  });

  it('inspectBlockFormat 准确检测当前块激活格式', () => {
    const fmtNormal = inspectBlockFormat(
      '<section class="hCenter vCenter"><blockquote><h2>标题</h2></blockquote></section>',
      'normal',
    );
    expect(fmtNormal).toEqual({
      heading: 'h2',
      hasList: false,
      hasBlockquote: true,
      align: { horizontal: 'hCenter', vertical: 'vCenter' },
    });

    const fmtMd = inspectBlockFormat('- 熟练掌握 TypeScript[-S]', 'markdown');
    expect(fmtMd.hasList).toBe(true);
    expect(fmtMd.align.horizontal).toBe('hStart');
  });

  it('重复词传入精确选区偏移时仅修改目标出现位置，且列表切字号不生成非法嵌套', () => {
    const mdSource = '熟悉 Go 语言，具备高并发 Go 服务经验';
    const secondIdx = mdSource.lastIndexOf('Go');
    const mdBold = applyBold(mdSource, 'markdown', 'Go', { start: secondIdx, end: secondIdx + 2 });
    expect(mdBold.content).toBe('熟悉 Go 语言，具备高并发 **Go** 服务经验');

    const normalSource = '<section><p>熟悉 Go 语言，具备高并发 Go 服务经验</p></section>';
    const normalBold = applyBold(normalSource, 'normal', 'Go', {
      start: secondIdx,
      end: secondIdx + 2,
    });
    expect(normalBold.content).toBe(
      '<section><p>熟悉 Go 语言，具备高并发 <strong>Go</strong> 服务经验</p></section>',
    );

    const normalLink = applyLink(
      normalSource,
      'normal',
      'Go',
      'https://go.dev',
      { start: secondIdx, end: secondIdx + 2 },
    );
    expect(normalLink.content).toContain('熟悉 Go 语言，具备高并发 <a ');
    expect(normalLink.content).toContain('>Go</a> 服务经验');

    const listToH2 = applyHeading('<section><ul><li>核心项目亮点</li></ul></section>', 'normal', 'h2');
    expect(listToH2.content).toBe('<section><h2>核心项目亮点</h2></section>');

    // applyPicture 使用 DOM API，含引号的 URL 不会注入额外 HTML 属性
    const quotedPic = applyPicture('<section></section>', 'normal', 'https://example.com/a.png" title="injected');
    expect(quotedPic.content).not.toContain('title="injected"');
  });
});
