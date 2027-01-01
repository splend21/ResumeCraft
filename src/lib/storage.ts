import {
  ADD_DEFAULT_HEIGHT,
  ADD_DEFAULT_WIDTH,
  DEFAULT_THEME_COLOR,
  MARK,
  STORAGE_LAYOUT,
  STORAGE_MARKDOWN_MODE,
  STORAGE_TEMPLATE_NUM,
  STORAGE_THEME_COLOR,
} from '../data/constants';
import { getTemplateLayout } from '../data/themes';
import type { EditMode, ResumeItem } from '../types/resume';
import { markdownToOriginHtml, originHtmlToMarkdown, parseOriginSection } from './markdown';

/**
 * 规范化单个网格项数据，确保坐标、尺寸与双模式字段合法
 */
export function normalizeResumeItem(raw: unknown, fallbackIndex: number): ResumeItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;

  const i =
    typeof item.i === 'string' && item.i.trim().length > 0
      ? item.i.trim()
      : `item${MARK}${fallbackIndex}`;
  const x = typeof item.x === 'number' && Number.isFinite(item.x) ? Math.max(0, Math.round(item.x)) : 0;
  const y = typeof item.y === 'number' && Number.isFinite(item.y) ? Math.max(0, Math.round(item.y)) : 0;
  const w =
    typeof item.w === 'number' && Number.isFinite(item.w)
      ? Math.max(1, Math.min(24, Math.round(item.w)))
      : ADD_DEFAULT_WIDTH;
  const h =
    typeof item.h === 'number' && Number.isFinite(item.h)
      ? Math.max(1, Math.round(item.h))
      : ADD_DEFAULT_HEIGHT;

  const rawValue = typeof item.value === 'string' ? item.value : '';
  const rawOrigin = typeof item.origin === 'string' ? item.origin : '';
  const sanitizedOrigin = (() => {
    if (rawOrigin.trim().length === 0) {
      return rawValue ? markdownToOriginHtml(rawValue) : '<section> </section>';
    }
    const parsed = parseOriginSection(rawOrigin);
    const classAttr = parsed.className ? ` class="${parsed.className}"` : '';
    return `<section${classAttr}>${parsed.innerHtml || ' '}</section>`;
  })();
  const origin = sanitizedOrigin;
  const value =
    rawValue.trim().length > 0
      ? rawValue
      : rawOrigin.trim().length > 0
        ? originHtmlToMarkdown(origin)
        : '';

  return {
    i,
    x,
    y,
    w,
    h,
    moved: Boolean(item.moved),
    static: Boolean(item.static),
    value,
    origin,
  };
}

/**
 * 计算排序后的布局和下一个安全的自增网格序号
 */
export function prepareLayout(rawLayout: ResumeItem[]): { layout: ResumeItem[]; nextCount: number } {
  if (!rawLayout || rawLayout.length === 0) {
    return { layout: [], nextCount: 0 };
  }

  const getIndexNum = (id: string): number => {
    const parts = id.split(MARK);
    const num = parseInt(parts[1] ?? '', 10);
    return Number.isNaN(num) ? 0 : num;
  };

  const sorted = [...rawLayout].sort((a, b) => getIndexNum(a.i) - getIndexNum(b.i));
  const maxIndex = sorted.reduce((acc, item) => Math.max(acc, getIndexNum(item.i)), -1);
  return {
    layout: sorted,
    nextCount: Math.max(maxIndex + 1, sorted.length),
  };
}

/**
 * 解析并校验导入的 JSON 字符串（支持纯数组格式与带主题色/模式信息的对象格式）
 */
export function parseImportedResumeJson(rawText: string): {
  layout: ResumeItem[];
  themeColor?: string;
  mode?: EditMode;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('JSON 文件格式损坏，无法解析，请确认选择了正确的简历备份文件');
  }

  let itemsRaw: unknown[];
  let themeColor: string | undefined;
  let mode: EditMode | undefined;

  if (Array.isArray(parsed)) {
    itemsRaw = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as Record<string, unknown>).layout)
  ) {
    const obj = parsed as Record<string, unknown>;
    itemsRaw = obj.layout as unknown[];
    if (typeof obj.themeColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.themeColor)) {
      themeColor = obj.themeColor;
    }
    if (obj.mode === 'markdown' || obj.mode === 'normal') {
      mode = obj.mode;
    }
  } else {
    throw new Error('文件内容不符合简历数据结构（应为包含网格模块的 JSON 数组）');
  }

  const seenIds = new Set<string>();
  const layout: ResumeItem[] = [];
  itemsRaw.forEach((raw, idx) => {
    const normalized = normalizeResumeItem(raw, idx);
    if (!normalized) return;
    let uniqueId = normalized.i;
    let suffix = 1;
    while (seenIds.has(uniqueId)) {
      uniqueId = `item${MARK}${itemsRaw.length + suffix++}`;
    }
    seenIds.add(uniqueId);
    layout.push({ ...normalized, i: uniqueId });
  });

  return { layout, themeColor, mode };
}

/**
 * 从 localStorage 加载初始状态
 */
export function loadInitialStorage(): {
  layout: ResumeItem[];
  nextCount: number;
  templateNum: number;
  mode: EditMode;
  themeColor: string;
} {
  let templateNum = 1;
  let mode: EditMode = 'normal';
  let themeColor = DEFAULT_THEME_COLOR;

  try {
    const storedTpl = window.localStorage.getItem(STORAGE_TEMPLATE_NUM);
    if (storedTpl !== null) {
      const parsedTpl = parseInt(storedTpl, 10);
      if (!Number.isNaN(parsedTpl) && parsedTpl >= 0 && parsedTpl <= 3) {
        templateNum = parsedTpl;
      } else if (parsedTpl === 4) {
        templateNum = 3;
      }
    }

    const storedMd = window.localStorage.getItem(STORAGE_MARKDOWN_MODE);
    mode = storedMd === 'true' ? 'markdown' : 'normal';

    const storedColor = window.localStorage.getItem(STORAGE_THEME_COLOR);
    if (storedColor && /^#[0-9a-fA-F]{3,8}$/.test(storedColor)) {
      themeColor = storedColor;
    }

    const storedLayout = window.localStorage.getItem(STORAGE_LAYOUT);
    if (storedLayout) {
      const { layout } = parseImportedResumeJson(storedLayout);
      const prepared = prepareLayout(layout);
      return {
        ...prepared,
        templateNum,
        mode,
        themeColor,
      };
    }
  } catch {
    // localStorage 异常或旧数据损坏时安全回退默认模板
  }

  const prepared = prepareLayout(getTemplateLayout(templateNum));
  return {
    ...prepared,
    templateNum,
    mode,
    themeColor,
  };
}

export function saveLayoutToStorage(layout: ResumeItem[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_LAYOUT, JSON.stringify(layout));
    return true;
  } catch {
    return false;
  }
}

export function saveModeToStorage(mode: EditMode): void {
  try {
    window.localStorage.setItem(STORAGE_MARKDOWN_MODE, mode === 'markdown' ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function saveTemplateToStorage(templateNum: number): void {
  try {
    window.localStorage.setItem(STORAGE_TEMPLATE_NUM, String(templateNum));
  } catch {
    // ignore
  }
}

export function saveThemeColorToStorage(color: string): void {
  try {
    window.localStorage.setItem(STORAGE_THEME_COLOR, color);
  } catch {
    // ignore
  }
}

/**
 * 触发浏览器下载文本文件
 */
export function downloadTextFile(fileName: string, content: string, mimeType = 'application/json;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 统一导出完整简历 JSON 备份（包含 layout、themeColor 与 mode，兼容老版本纯数组导入）
 */
export function exportResumeBackupJson(
  layout: ResumeItem[],
  themeColor: string,
  mode: EditMode,
  prefix = 'resumecraft',
): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `${prefix}-${stamp}.json`;
  const payload = {
    layout,
    themeColor,
    mode,
  };
  downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  return filename;
}

/**
 * 将当前简历布局导出为纯 Markdown 文本（按行、列自然阅读顺序排列）
 */
export function exportLayoutAsMarkdown(layout: ResumeItem[], mode: EditMode): string {
  const sorted = [...layout].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: string[] = [];

  for (const item of sorted) {
    let text = '';
    if (mode === 'markdown' && item.value.trim()) {
      text = item.value.replace(/\[[-+][SCE]\]/gi, '').trim();
    } else if (item.origin.trim()) {
      const converted = originHtmlToMarkdown(item.origin).replace(/\[[-+][SCE]\]/gi, '').trim();
      text = converted || item.value.replace(/\[[-+][SCE]\]/gi, '').trim();
    } else if (item.value.trim()) {
      text = item.value.replace(/\[[-+][SCE]\]/gi, '').trim();
    }
    if (text) {
      lines.push(text);
    }
  }

  return lines.join('\n\n') + '\n';
}

/**
 * 将本地上传的图片文件使用 Canvas 自动等比压缩为轻量 DataURL（离线可用，可随 JSON 一起备份）
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 480,
  quality = 0.86,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('请选择有效的图片文件（PNG / JPG / WebP）'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片文件失败'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      // SVG 或极小图片直接使用原 DataURL
      if (file.type === 'image/svg+xml' || file.size < 45 * 1024) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        if (file.type === 'image/png') {
          const pngUrl = canvas.toDataURL('image/png');
          // 若 PNG 压缩后体积仍偏大，填充白底转为高质量 JPEG 以避免占满 localStorage 配额
          if (pngUrl.length <= 140 * 1024) {
            resolve(pngUrl);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', 0.88));
          return;
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
