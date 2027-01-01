import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { BookOpen, Keyboard, Sparkles, X } from 'lucide-react';
import {
  HELP_MARKDOWN_SYNTAX,
  HELP_RULES,
  HELP_SHORTCUTS,
  HELP_TIPS,
} from '../../data/constants';
import { useResumeStore } from '../../store/useResumeStore';

export function HelpDialog() {
  const isHelpOpen = useResumeStore((s) => s.isHelpOpen);
  const setHelpOpen = useResumeStore((s) => s.setHelpOpen);

  return (
    <Dialog.Root open={isHelpOpen} onOpenChange={setHelpOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="ui-overlay-motion fixed inset-0 z-[950] bg-slate-900/40 backdrop-blur-[2px]" />
        <Dialog.Content
          onClick={(e) => e.stopPropagation()}
          className="ui-dialog-motion fixed top-1/2 left-1/2 z-[960] flex max-h-[84vh] w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <Dialog.Title className="text-sm font-semibold text-slate-900">
                  使用帮助与排版指南
                </Dialog.Title>
                <Dialog.Description className="text-[11px] text-slate-500">
                  ResumeCraft · 自由网格多页 A4 简历工坊
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="关闭帮助弹窗"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Tabs.Root defaultValue="guide" className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-slate-100 px-6 pt-3">
              <Tabs.List className="flex gap-5">
                <Tabs.Trigger
                  value="guide"
                  className="inline-flex items-center gap-1.5 rounded-t border-b-2 border-transparent pb-2.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none data-[state=active]:border-blue-600 data-[state=active]:text-blue-600"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  核心说明与规则
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="shortcuts"
                  className="inline-flex items-center gap-1.5 rounded-t border-b-2 border-transparent pb-2.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none data-[state=active]:border-blue-600 data-[state=active]:text-blue-600"
                >
                  <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                  键盘快捷键
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="markdown"
                  className="inline-flex items-center gap-1.5 rounded-t border-b-2 border-transparent pb-2.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:outline-none data-[state=active]:border-blue-600 data-[state=active]:text-blue-600"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Markdown 语法速查
                </Tabs.Trigger>
              </Tabs.List>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <Tabs.Content value="guide" className="space-y-4">
                <div className="grid gap-3">
                  {HELP_TIPS.map((tip) => (
                    <div
                      key={tip.title}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                    >
                      <h3 className="text-xs font-semibold text-slate-900">{tip.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{tip.body}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-900">操作规则一览</h3>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                    {HELP_RULES.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ol>
                </div>
              </Tabs.Content>

              <Tabs.Content value="shortcuts">
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                  {HELP_SHORTCUTS.map((item) => (
                    <div
                      key={item.keys}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <span className="text-slate-700">{item.desc}</span>
                      <kbd className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                        {item.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </Tabs.Content>

              <Tabs.Content value="markdown" className="space-y-4">
                <p className="text-xs text-slate-600">
                  在 Markdown 模式下，可按从外到内的优先级组合语法（如{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-900">
                    &gt; ## `教育背景`[-C][+C]
                  </code>
                  ）。使用可视化模式时可直接通过顶部工具栏操作，无需手写语法。
                </p>

                <div className="overflow-hidden rounded-xl border border-slate-200/80">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3.5 py-2 font-semibold">样式名</th>
                        <th className="px-3.5 py-2 font-semibold">语法示例</th>
                        <th className="px-3.5 py-2 text-right font-semibold">优先级</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {HELP_MARKDOWN_SYNTAX.map((row) => (
                        <tr key={row.name} className="hover:bg-slate-50/60">
                          <td className="px-3.5 py-2 font-medium text-slate-800">{row.name}</td>
                          <td className="px-3.5 py-2 font-mono text-[11px] text-blue-700">
                            {row.syntax}
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono text-slate-500 tabular-nums">
                            {row.priority}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Tabs.Content>
            </div>
          </Tabs.Root>

          <div className="flex justify-end border-t border-slate-100 px-6 py-3">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-1 focus-visible:outline-none active:scale-[0.98]"
              >
                知道了
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
