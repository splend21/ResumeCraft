# ResumeCraft

现代化的 24 列自由网格简历排版工坊，支持所见即所得可视化编辑、Markdown 源码编辑与零配置多页 A4 高精度 PDF 导出。

**在线体验**：[https://splend21.github.io/ResumeCraft/](https://splend21.github.io/ResumeCraft/)

## 核心特性

- **多页 A4 精确分页与零配置 PDF 导出**
  - 编辑画布自由向下延伸，底部状态栏实时统计总页数与模块数量
  - 导出 PDF 采用「整块不切割」自动分页策略：标准 297mm A4 纸、12.5mm 上下页边距、272mm 内容窗口（42 行）；非末页垂直居中消除底部留白不对称，末页顶对齐符合简历惯例
  - 内置交互式「A4 分页预览」视图与 `?print=1` 直达打印入口，`@page A4 / margin 0` 无需在浏览器打印弹窗中手动调整边距
- **双模式自由编辑与精细排版**
  - 支持可视化模式与 Markdown 源码模式自由切换，并支持一键「同步 Markdown → 可视化」
  - 24 列网格自由拖拽定位与缩放（带辅助网格线与 50 步撤销 / 重做历史栈）
  - 独立水平 × 垂直 2×3 矩阵对齐、8 种可视化横竖分割线、10 套简历专业色板与自定义取色器（本地持久化）
  - 本地图片自动压缩转离线 Base64 DataURL 与 HTTPS 外链双模式，离线导出 PDF / JSON 永久有效
  - 内置 4 套精选版式模板（含空白自由画布、结构迷你预览图与切换前防丢失备份提醒）
  - 全套效率快捷键：`Ctrl/⌘+Z` 撤销、`Ctrl/⌘+Shift+Z` 重做、`Ctrl/⌘+B` 加粗、`Ctrl/⌘+P` 导出 PDF、`Alt+L` 切换排版模式、`Esc` 退出当前态
- **纯本地数据与多格式导入导出**
  - 数据实时自动保存至浏览器 `localStorage`，保护隐私无需登录
  - 支持导出 / 导入标准 JSON 简历备份与导出纯 Markdown (`.md`) 文档

## 技术栈

- **框架与构建**：React 19 + TypeScript 5 + Vite 6
- **状态管理**：Zustand 5
- **界面与样式**：Tailwind CSS v4 + Radix UI + Lucide Icons + Sonner
- **排版与解析**：`react-grid-layout` + `markdown-it` + `DOMPurify`
- **测试体系**：Vitest + Testing Library

## 快速开始

需要 Node.js 20+ 与 pnpm：

```bash
pnpm install
pnpm dev       # 启动本地开发服务器 (http://localhost:3000)
pnpm build     # TypeScript 类型检查 + 生产构建，产物输出至 build/
pnpm preview   # 本地预览生产构建 (http://localhost:3456)
pnpm test      # 运行 Vitest 单元测试与集成测试
```
