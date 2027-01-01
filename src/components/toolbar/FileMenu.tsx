import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  ChevronDown,
  Download,
  FileCode2,
  FileJson,
  FolderOpen,
  Printer,
  Upload,
} from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import {
  downloadTextFile,
  exportLayoutAsMarkdown,
  parseImportedResumeJson,
} from '../../lib/storage';
import { useResumeStore } from '../../store/useResumeStore';

export function FileMenu() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const layout = useResumeStore((s) => s.layout);
  const mode = useResumeStore((s) => s.mode);
  const importResumeData = useResumeStore((s) => s.importResumeData);
  const triggerPdfExport = useResumeStore((s) => s.triggerPdfExport);

  const handleSaveJson = () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const filename = `resumecraft-${stamp}.json`;
    // 导出标准 JSON 数组格式，便于备份与跨设备迁移
    downloadTextFile(filename, JSON.stringify(layout, null, 2), 'application/json;charset=utf-8');
    toast.success(`已导出本地备份：${filename}`);
  };

  const handleExportMarkdown = () => {
    const mdText = exportLayoutAsMarkdown(layout, mode);
    downloadTextFile('resume.md', mdText, 'text/markdown;charset=utf-8');
    toast.success('已导出纯 Markdown 文本：resume.md');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 重置 input 以便连续导入同名文件
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => {
      toast.error('读取文件失败，请重试');
    };
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = parseImportedResumeJson(text);
        importResumeData(parsed);
        toast.success(`成功导入 ${parsed.layout.length} 个简历模块（支持 Ctrl+Z 撤销）`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : '导入失败，请检查文件格式');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileChange}
      />

      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="导入导出"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-xs font-medium text-white shadow-xs transition-colors transition-transform hover:bg-slate-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 sm:px-3"
          >
            <FolderOpen className="h-3.5 w-3.5 text-slate-200" aria-hidden="true" />
            <span className="hidden sm:inline">导入导出</span>
            <ChevronDown className="h-3 w-3 text-slate-300" aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="ui-popover-motion z-[900] w-52 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <DropdownMenu.Item
              onSelect={triggerPdfExport}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-800 outline-none hover:bg-blue-50 hover:text-blue-700 focus:bg-blue-50 focus:text-blue-700"
            >
              <span className="flex items-center gap-2.5">
                <Printer className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span>导出 A4 PDF</span>
              </span>
              <kbd className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] font-normal text-slate-500">
                Ctrl+P
              </kbd>
            </DropdownMenu.Item>

            <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />

            <DropdownMenu.Item
              onSelect={handleSaveJson}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>保存 JSON 到本地</span>
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>从本地导入 JSON</span>
            </DropdownMenu.Item>

            <DropdownMenu.Item
              onSelect={handleExportMarkdown}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none hover:bg-slate-100 focus:bg-slate-100"
            >
              <FileCode2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>导出 Markdown (.md)</span>
            </DropdownMenu.Item>

            <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />

            <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] text-slate-400">
              <FileJson className="h-3 w-3" aria-hidden="true" />
              <span>标准 JSON 格式，随时本地备份</span>
            </div>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
