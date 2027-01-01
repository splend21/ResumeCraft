import { create } from 'zustand';
import type { Layout } from 'react-grid-layout';
import {
  ADD_DEFAULT_HEIGHT,
  ADD_DEFAULT_WIDTH,
  ITEM_MAX_NUMS,
  MARK,
} from '../data/constants';
import { getTemplateLayout } from '../data/themes';
import { markdownToOriginHtml, originHtmlToMarkdown } from '../lib/markdown';
import type { TextSelectionRange } from '../lib/selection';
import {
  loadInitialStorage,
  prepareLayout,
  saveLayoutToStorage,
  saveModeToStorage,
  saveTemplateToStorage,
  saveThemeColorToStorage,
} from '../lib/storage';
import type { EditMode, ResumeItem } from '../types/resume';

const MAX_HISTORY = 50;

function cloneLayout(layout: ResumeItem[]): ResumeItem[] {
  return layout.map((item) => ({ ...item }));
}

function rectsOverlap(a: ResumeItem, b: ResumeItem): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * 将与指定移动/新插入模块碰撞的其他模块一次性向下推开，
 * 保证写入 Store 的布局本身无重叠，避免 react-grid-layout 二次回调压入重复撤销记录
 */
function resolveGridCollisions(layout: ResumeItem[], anchorId: string): ResumeItem[] {
  const items = cloneLayout(layout);
  const byId = new Map(items.map((item) => [item.i, item]));
  const queue: string[] = [anchorId];
  let guard = items.length * items.length + 16;

  while (queue.length > 0 && guard-- > 0) {
    const currentId = queue.shift()!;
    const mover = byId.get(currentId);
    if (!mover) continue;

    for (const other of items) {
      if (other.i === mover.i) continue;
      if (rectsOverlap(mover, other)) {
        const nextY = mover.y + mover.h;
        if (other.y < nextY) {
          other.y = nextY;
          queue.push(other.i);
        }
      }
    }
  }

  return items;
}

export type ModulePresetKind = 'text' | 'section' | 'bullet' | 'divider' | 'avatar';

export interface HistorySnapshot {
  layout: ResumeItem[];
  templateNum: number;
  selectedId?: string | null;
}

/**
 * 排版模式下撤销 / 重做优先保留（或从快照恢复）有效模块的选中态，避免连续微调与回退时频繁丢失选中；
 * 普通编辑模式仍退出编辑态，避免受控编辑器残留过期会话状态。
 */
function resolveSelectionAfterHistory(
  isLayoutMode: boolean,
  currentSelectedId: string | null,
  snapshotSelectedId: string | null | undefined,
  nextLayout: ResumeItem[],
): string | null {
  if (!isLayoutMode) return null;
  if (currentSelectedId && nextLayout.some((item) => item.i === currentSelectedId)) {
    return currentSelectedId;
  }
  if (snapshotSelectedId && nextLayout.some((item) => item.i === snapshotSelectedId)) {
    return snapshotSelectedId;
  }
  return null;
}

export interface ResumeStoreState {
  layout: ResumeItem[];
  nextCount: number;
  selectedId: string | null;
  isLayoutMode: boolean;
  /** 排版模式下是否常驻显示模块浅灰背景与边框（默认显示） */
  showLayoutCellBg: boolean;
  mode: EditMode;
  templateNum: number;
  themeColor: string;
  zoom: number;
  /** true 时渲染分页打印视图（可通过 ?print=1 或点击预览/导出 PDF 进入） */
  isPrintView: boolean;
  /** 是否自动触发 window.print()（打印预览时不自动弹对话框，直接导出 PDF 时自动弹） */
  autoTriggerPrint: boolean;
  /** 新建网格后用于通知画布自动滚动并聚焦 */
  recentlyAddedId: string | null;
  lastSavedAt: number;
  /** 最近一次写入 localStorage 是否因配额溢出或权限被拒而失败 */
  storageSaveFailed: boolean;

  // 撤销 / 重做历史栈（同步记录画布布局与模板编号，避免撤销切模板后按钮状态脱节）
  past: HistorySnapshot[];
  future: HistorySnapshot[];

  // 弹窗状态
  isHelpOpen: boolean;
  isLinkDialogOpen: boolean;
  linkSelectedText: string;
  linkSelectionRange: TextSelectionRange | null;
  isPictureDialogOpen: boolean;
  pendingTemplateId: number | null;

  // 核心动作
  selectCell: (id: string | null) => void;
  toggleLayoutMode: (force?: boolean) => void;
  toggleLayoutCellBg: () => void;
  setMode: (mode: EditMode) => void;
  setThemeColor: (color: string) => void;
  setZoom: (zoom: number) => void;

  // 布局与内容变更
  updateCellContent: (id: string, content: string, recordHistory?: boolean) => void;
  updateGridPositions: (gridLayout: Layout[]) => void;
  nudgeSelectedItem: (dx: number, dy: number) => void;
  resizeSelectedItem: (dw: number, dh: number) => void;
  addGridItem: (preset?: ModulePresetKind) => { ok: boolean; error?: string; id?: string };
  duplicateSelectedItem: () => { ok: boolean; error?: string; id?: string };
  removeSelectedItem: () => void;
  clearRecentlyAdded: () => void;

  // 模板与导入
  requestTemplateSwitch: (templateId: number) => void;
  cancelTemplateSwitch: () => void;
  confirmTemplateSwitch: () => void;
  importResumeData: (data: { layout: ResumeItem[]; themeColor?: string; mode?: EditMode }) => void;

  // 撤销 / 重做
  undo: () => void;
  redo: () => void;

  // 打印与预览
  enterPrintPreview: () => void;
  triggerPdfExport: () => void;
  exitPrintView: () => void;
  enterDirectPrintMode: () => void;

  // 弹窗控制
  setHelpOpen: (open: boolean) => void;
  openLinkDialog: (selectedText: string, selectionRange?: TextSelectionRange | null) => void;
  closeLinkDialog: () => void;
  setPictureDialogOpen: (open: boolean) => void;
}

const initial = loadInitialStorage();

export const useResumeStore = create<ResumeStoreState>((set, get) => {
  const commitLayout = (
    nextLayout: ResumeItem[],
    options: { recordHistory?: boolean; extra?: Partial<ResumeStoreState> } = {},
  ) => {
    const { recordHistory = true, extra = {} } = options;
    const current = get().layout;
    const saved = saveLayoutToStorage(nextLayout);
    set((state) => ({
      layout: nextLayout,
      lastSavedAt: saved ? Date.now() : state.lastSavedAt,
      storageSaveFailed: !saved,
      past: recordHistory
        ? [
            ...state.past.slice(-(MAX_HISTORY - 1)),
            {
              layout: cloneLayout(current),
              templateNum: state.templateNum,
              selectedId: state.selectedId,
            },
          ]
        : state.past,
      future: recordHistory ? [] : state.future,
      ...extra,
    }));
  };

  return {
    layout: initial.layout,
    nextCount: initial.nextCount,
    selectedId: null,
    isLayoutMode: false,
    showLayoutCellBg: true,
    mode: initial.mode,
    templateNum: initial.templateNum,
    themeColor: initial.themeColor,
    zoom: 1,
    isPrintView: false,
    autoTriggerPrint: false,
    recentlyAddedId: null,
    lastSavedAt: Date.now(),
    storageSaveFailed: false,

    past: [],
    future: [],

    isHelpOpen: false,
    isLinkDialogOpen: false,
    linkSelectedText: '',
    linkSelectionRange: null,
    isPictureDialogOpen: false,
    pendingTemplateId: null,

    selectCell: (id) => set({ selectedId: id }),

    toggleLayoutMode: (force) =>
      set((state) => {
        const next = typeof force === 'boolean' ? force : !state.isLayoutMode;
        return {
          isLayoutMode: next,
          // 进入排版模式保留当前选中模块以便直接微调，退出排版模式取消选中回归干净视图
          selectedId: next ? state.selectedId : null,
        };
      }),

    toggleLayoutCellBg: () =>
      set((state) => ({ showLayoutCellBg: !state.showLayoutCellBg })),

    setMode: (nextMode) => {
      const { mode: currentMode, layout } = get();
      saveModeToStorage(nextMode);

      if (currentMode === nextMode) {
        set({ mode: nextMode, selectedId: null });
        return;
      }

      // 切换模式时对历史旧版本可能遗留的不同步模块做一次按需无缝对齐（以切换前当前视图内容为准）
      let reconciled = false;
      const nextLayout = layout.map((item) => {
        const expectedOrigin = item.value.trim()
          ? markdownToOriginHtml(item.value)
          : '<section></section>';
        const normalizedOrigin = item.origin.trim().replace(/^<section>\s*<\/section>$/, '<section></section>');
        if (normalizedOrigin === expectedOrigin.trim()) {
          return item;
        }
        reconciled = true;
        if (currentMode === 'normal') {
          return {
            ...item,
            value: originHtmlToMarkdown(item.origin),
          };
        }
        return {
          ...item,
          origin: item.value.trim() ? markdownToOriginHtml(item.value) : '<section> </section>',
        };
      });

      let saved = true;
      if (reconciled) {
        saved = saveLayoutToStorage(nextLayout);
      }

      set({
        mode: nextMode,
        selectedId: null,
        ...(reconciled ? { layout: nextLayout, storageSaveFailed: !saved } : {}),
      });
    },

    setThemeColor: (color) => {
      saveThemeColorToStorage(color);
      set({ themeColor: color });
    },

    setZoom: (zoom) => set({ zoom: Math.max(0.6, Math.min(1.5, Number(zoom.toFixed(2)))) }),

    updateCellContent: (id, content, recordHistory = true) => {
      const { layout, mode } = get();
      const target = layout.find((item) => item.i === id);
      if (!target) return;

      const prevContent = mode === 'markdown' ? target.value : target.origin;
      if (prevContent === content) return;

      const nextLayout = layout.map((item) => {
        if (item.i !== id) return item;
        if (mode === 'markdown') {
          return {
            ...item,
            value: content,
            origin: content.trim() ? markdownToOriginHtml(content) : '<section> </section>',
          };
        }
        return {
          ...item,
          origin: content,
          value: originHtmlToMarkdown(content),
        };
      });

      commitLayout(nextLayout, { recordHistory });
    },

    updateGridPositions: (gridLayout) => {
      const { layout } = get();
      const posMap = new Map(gridLayout.map((g) => [g.i, g]));

      let changed = false;
      const nextLayout = layout.map((item) => {
        const nextPos = posMap.get(item.i);
        if (!nextPos) return item;
        if (
          item.x !== nextPos.x ||
          item.y !== nextPos.y ||
          item.w !== nextPos.w ||
          item.h !== nextPos.h
        ) {
          changed = true;
          return {
            ...item,
            x: nextPos.x,
            y: nextPos.y,
            w: nextPos.w,
            h: nextPos.h,
          };
        }
        return item;
      });

      if (!changed) {
        // 首次挂载确保 localStorage 写入初始快照
        if (!window.localStorage.getItem('layout')) {
          saveLayoutToStorage(layout);
        }
        return;
      }

      commitLayout(nextLayout, { recordHistory: true });
    },

    nudgeSelectedItem: (dx, dy) => {
      const { layout, selectedId } = get();
      if (!selectedId) return;
      const target = layout.find((item) => item.i === selectedId);
      if (!target) return;

      const nextX = Math.max(0, Math.min(24 - target.w, target.x + dx));
      const nextY = Math.max(0, target.y + dy);
      if (nextX === target.x && nextY === target.y) return;

      const movedLayout = layout.map((item) =>
        item.i === selectedId ? { ...item, x: nextX, y: nextY } : item,
      );
      commitLayout(resolveGridCollisions(movedLayout, selectedId), { recordHistory: true });
    },

    resizeSelectedItem: (dw, dh) => {
      const { layout, selectedId } = get();
      if (!selectedId) return;
      const target = layout.find((item) => item.i === selectedId);
      if (!target) return;

      const nextW = Math.max(1, Math.min(24 - target.x, target.w + dw));
      const nextH = Math.max(1, target.h + dh);
      if (nextW === target.w && nextH === target.h) return;

      const resizedLayout = layout.map((item) =>
        item.i === selectedId ? { ...item, w: nextW, h: nextH } : item,
      );
      commitLayout(resolveGridCollisions(resizedLayout, selectedId), { recordHistory: true });
    },

    addGridItem: (preset = 'text') => {
      const { layout, nextCount } = get();
      if (layout.length >= ITEM_MAX_NUMS) {
        return { ok: false, error: `最多支持 ${ITEM_MAX_NUMS} 个网格模块` };
      }

      const maxY = layout.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
      const id = `item${MARK}${nextCount}`;

      const presetConfigs: Record<
        ModulePresetKind,
        { x: number; w: number; h: number; value: string }
      > = {
        text: {
          x: 0,
          w: ADD_DEFAULT_WIDTH,
          h: ADD_DEFAULT_HEIGHT,
          value: '新模块内容',
        },
        section: {
          x: 0,
          w: 24,
          h: 1,
          value: '> ## `新章节标题`',
        },
        bullet: {
          x: 0,
          w: 24,
          h: 1,
          value: '- 在此处补充核心职责与量化成果',
        },
        divider: {
          x: 0,
          w: 24,
          h: 1,
          value: '`---`[+C]',
        },
        avatar: {
          x: 20,
          w: 4,
          h: 6,
          value: '![avatar](./avatars/avatar-1.svg)',
        },
      };

      const cfg = presetConfigs[preset];
      const newItem: ResumeItem = {
        i: id,
        x: cfg.x,
        y: maxY,
        w: cfg.w,
        h: cfg.h,
        moved: false,
        static: false,
        value: cfg.value,
        origin: markdownToOriginHtml(cfg.value),
      };

      const nextLayout = [...layout, newItem];
      commitLayout(nextLayout, {
        recordHistory: true,
        extra: {
          nextCount: nextCount + 1,
          selectedId: id,
          isLayoutMode: false,
          recentlyAddedId: id,
        },
      });
      return { ok: true, id };
    },

    duplicateSelectedItem: () => {
      const { layout, selectedId, nextCount } = get();
      if (!selectedId) {
        return { ok: false, error: '请先选中一个需要复制的模块' };
      }
      if (layout.length >= ITEM_MAX_NUMS) {
        return { ok: false, error: `最多支持 ${ITEM_MAX_NUMS} 个网格模块` };
      }
      const source = layout.find((item) => item.i === selectedId);
      if (!source) {
        return { ok: false, error: '未找到选中的模块' };
      }

      const id = `item${MARK}${nextCount}`;
      const copy: ResumeItem = {
        ...source,
        i: id,
        y: source.y + source.h,
      };
      const nextLayout = resolveGridCollisions([...layout, copy], id);
      commitLayout(nextLayout, {
        recordHistory: true,
        extra: {
          nextCount: nextCount + 1,
          selectedId: id,
          recentlyAddedId: id,
        },
      });
      return { ok: true, id };
    },

    removeSelectedItem: () => {
      const { layout, selectedId } = get();
      if (!selectedId) return;
      const nextLayout = layout.filter((item) => item.i !== selectedId);
      commitLayout(nextLayout, {
        recordHistory: true,
        extra: { selectedId: null },
      });
    },

    clearRecentlyAdded: () => set({ recentlyAddedId: null }),

    requestTemplateSwitch: (templateId) => set({ pendingTemplateId: templateId }),

    cancelTemplateSwitch: () => set({ pendingTemplateId: null }),

    confirmTemplateSwitch: () => {
      const { pendingTemplateId } = get();
      if (pendingTemplateId === null) return;
      const rawLayout = getTemplateLayout(pendingTemplateId);
      const { layout, nextCount } = prepareLayout(rawLayout);
      saveTemplateToStorage(pendingTemplateId);
      commitLayout(layout, {
        recordHistory: true,
        extra: {
          nextCount,
          templateNum: pendingTemplateId,
          pendingTemplateId: null,
          selectedId: null,
          isLayoutMode: false,
        },
      });
    },

    importResumeData: ({ layout, themeColor, mode }) => {
      const prepared = prepareLayout(layout);
      if (themeColor) {
        saveThemeColorToStorage(themeColor);
      }
      if (mode) {
        saveModeToStorage(mode);
      }
      commitLayout(prepared.layout, {
        recordHistory: true,
        extra: {
          nextCount: prepared.nextCount,
          selectedId: null,
          isLayoutMode: false,
          ...(themeColor ? { themeColor } : {}),
          ...(mode ? { mode } : {}),
        },
      });
    },

    undo: () => {
      const { past, layout, templateNum, future, isLayoutMode, selectedId } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      const saved = saveLayoutToStorage(previous.layout);
      if (previous.templateNum !== templateNum) {
        saveTemplateToStorage(previous.templateNum);
      }
      const nextSelectedId = resolveSelectionAfterHistory(
        isLayoutMode,
        selectedId,
        previous.selectedId,
        previous.layout,
      );
      set((state) => ({
        layout: previous.layout,
        templateNum: previous.templateNum,
        past: past.slice(0, -1),
        future: [
          { layout: cloneLayout(layout), templateNum, selectedId },
          ...future,
        ].slice(0, MAX_HISTORY),
        selectedId: nextSelectedId,
        lastSavedAt: saved ? Date.now() : state.lastSavedAt,
        storageSaveFailed: !saved,
      }));
    },

    redo: () => {
      const { future, layout, templateNum, past, isLayoutMode, selectedId } = get();
      if (future.length === 0) return;
      const next = future[0];
      const saved = saveLayoutToStorage(next.layout);
      if (next.templateNum !== templateNum) {
        saveTemplateToStorage(next.templateNum);
      }
      const nextSelectedId = resolveSelectionAfterHistory(
        isLayoutMode,
        selectedId,
        next.selectedId,
        next.layout,
      );
      set((state) => ({
        layout: next.layout,
        templateNum: next.templateNum,
        future: future.slice(1),
        past: [
          ...past,
          { layout: cloneLayout(layout), templateNum, selectedId },
        ].slice(-MAX_HISTORY),
        selectedId: nextSelectedId,
        lastSavedAt: saved ? Date.now() : state.lastSavedAt,
        storageSaveFailed: !saved,
      }));
    },

    enterPrintPreview: () =>
      set({
        selectedId: null,
        isLayoutMode: false,
        isPrintView: true,
        autoTriggerPrint: false,
      }),

    triggerPdfExport: () =>
      set({
        selectedId: null,
        isLayoutMode: false,
        isPrintView: true,
        autoTriggerPrint: true,
      }),

    exitPrintView: () =>
      set({
        isPrintView: false,
        autoTriggerPrint: false,
      }),

    enterDirectPrintMode: () =>
      set({
        selectedId: null,
        isLayoutMode: false,
        isPrintView: true,
        autoTriggerPrint: false,
      }),

    setHelpOpen: (open) => set({ isHelpOpen: open }),

    openLinkDialog: (selectedText, selectionRange = null) =>
      set({
        isLinkDialogOpen: true,
        linkSelectedText: selectedText,
        linkSelectionRange: selectionRange,
      }),

    closeLinkDialog: () =>
      set({
        isLinkDialogOpen: false,
        linkSelectedText: '',
        linkSelectionRange: null,
      }),

    setPictureDialogOpen: (open) => set({ isPictureDialogOpen: open }),
  };
});
