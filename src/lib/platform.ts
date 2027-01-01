/**
 * 检测当前是否运行在 Apple 平台（优先读取 userAgentData，回退 platform / userAgent）
 */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const raw = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(raw);
}

/** 当前操作系统的主修饰键显示名称（macOS 显示 ⌘，Windows / Linux 显示 Ctrl） */
export const MOD_KEY = isApplePlatform() ? '⌘' : 'Ctrl';

/** 格式化紧凑快捷键文本（如 formatShortcut('Z') => 'Ctrl+Z' 或 '⌘+Z'） */
export function formatShortcut(keys: string): string {
  return `${MOD_KEY}+${keys}`;
}
