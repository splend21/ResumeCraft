import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  ChevronDown,
  Heading2,
  ImagePlus,
  List,
  Minus,
  Plus,
  Type,
} from 'lucide-react';
import { toast } from 'sonner';
import { useResumeStore, type ModulePresetKind } from '../../store/useResumeStore';
import { ToolbarButton } from '../ui/ToolbarButton';

const PRESET_ITEMS: {
  kind: ModulePresetKind;
  label: string;
  desc: string;
  icon: typeof Type;
}[] = [
  { kind: 'section', label: '章节标题栏', desc: '带底线的主题色二级标题', icon: Heading2 },
  { kind: 'bullet', label: '经历要点行', desc: '无序列表条目，适合项目亮点', icon: List },
  { kind: 'text', label: '普通文本块', desc: '24 列整行标准正文模块', icon: Type },
  { kind: 'divider', label: '主题分割线', desc: '整行主题色水平分割线', icon: Minus },
  { kind: 'avatar', label: '照片 / 证件照', desc: '4×6 比例头像框，可双击换图', icon: ImagePlus },
];

export function AddModuleMenu() {
  const addGridItem = useResumeStore((s) => s.addGridItem);

  const handleInsert = (kind: ModulePresetKind, successHint?: string) => {
    const res = addGridItem(kind);
    if (!res.ok && res.error) {
      toast.error(res.error);
      return;
    }
    if (successHint) {
      toast.success(successHint);
    }
  };

  return (
    <div className="inline-flex items-center rounded-md" onClick={(e) => e.stopPropagation()}>
      <ToolbarButton
        tooltip="新增内容模块"
        onClick={() => handleInsert('text')}
        className="rounded-r-none pr-1.5"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span className="hidden text-xs font-medium lg:inline">新增模块</span>
      </ToolbarButton>

      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <ToolbarButton
            tooltip="快速插入预设模块（标题 / 列表 / 分割线 / 照片）"
            className="min-w-5 rounded-l-none px-1 text-slate-500 hover:text-slate-900"
          >
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </ToolbarButton>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={8}
            className="ui-popover-motion z-[900] w-56 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/10"
          >
            <DropdownMenu.Label className="px-2 py-1 text-[11px] font-medium text-slate-400">
              快速插入预设模块
            </DropdownMenu.Label>
            {PRESET_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenu.Item
                  key={item.kind}
                  onSelect={() => handleInsert(item.kind, `已插入「${item.label}」`)}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100"
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-800">{item.label}</p>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                  </div>
                </DropdownMenu.Item>
              );
            })}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
