# ResumeCraft

现代化的 24 列自由网格简历排版工坊，支持所见即所得可视化编辑、Markdown 源码编辑与零配置多页 A4 高精度 PDF 导出。

**在线体验**：[https://splend21.github.io/ResumeCraft/](https://splend21.github.io/ResumeCraft/)

## 核心特性

- **多页 A4 精确分页与零配置 PDF 导出**
  - 编辑画布自由向下延伸，底部状态栏实时统计总页数与模块数量
  - 导出 PDF 采用「整块不切割」自动分页策略：标准 297mm A4 纸、12.5mm 上下页边距、272mm 内容窗口（42 行）；非末页垂直居中消除底部留白不对称，末页顶对齐符合简历惯例
  - 内置交互式「A4 分页预览」视图与 `?print=1` 直达打印入口，`@page A4 / margin 0` 无需在浏览器打印弹窗中手动调整边距
- **双模式自由编辑与精细排版**
  - 支持可视化模式与 Markdown 源码模式实时双向同步，自由切换无缝衔接
  - 24 列网格自由拖拽定位与缩放（常驻柔和模块边界、支持显隐模块背景与 50 步撤销 / 重做历史栈）
  - 独立水平 × 垂直 2×3 矩阵对齐、8 种可视化横竖分割线、10 套简历专业色板与自定义取色器（本地持久化）
  - 本地图片自动压缩转离线 Base64 DataURL 与 HTTPS 外链双模式，离线导出 PDF / JSON 永久有效
  - 内置 4 套精选版式模板（含空白自由画布、结构迷你预览图与切换前防丢失备份提醒）
  - 全套效率快捷键（按系统自动显示 `Ctrl` / `⌘`）：`Ctrl/⌘+Z` 撤销、`Ctrl/⌘+Shift+Z` / `Ctrl/⌘+Y` 重做、`Ctrl/⌘+B` 加粗、`Ctrl/⌘+D` 复制模块、`Ctrl/⌘+P` 导出 PDF、画布点击鼠标右键切换排版模式、`Esc` 退出当前态
- **纯本地数据与多格式导入导出**
  - 数据实时自动保存至浏览器 `localStorage`，保护隐私无需登录
  - 支持导出 / 导入标准 JSON 简历备份与导出纯 Markdown (`.md`) 文档

## AI 写简历技能（Agent Skill）

仓库内置开箱即用的 Agent Skill [`skill/resumecraft-writer/`](./skill/resumecraft-writer/)，面向中文技术 / 研发 / 算法岗位，帮助 AI 直接生成**零重叠、零文字截断、精准控页且可直接导入 ResumeCraft 的标准 JSON 简历**：

- **适用场景**：口述经历从零写简历、按目标岗位 JD 定向 STAR 量化改写（严禁编造虚假数据）、旧 PDF / Word / Markdown 简历迁移排版、已有 ResumeCraft JSON 精修 / 缩页 / 切换版式或换色。
- **内置 3 套实测骨架**：经典单栏（`classic`）、左栏双列（`sidebar`）、无头像极简时间轴（`timeline`），严格对齐 ResumeCraft 24 列 × 42 行/页几何规范与扩展 Markdown 语法。
- **确定性自检闭环**：自带零第三方依赖的 Python 校验脚本 `scripts/validate_resume.py`，每次生成自动校验 Schema、矩形碰撞、像素宽截断风险与 42 行 A4 分页仿真（同时支持将本地证件照编码为 Base64 DataURL 离线嵌入）。

```text
skill/resumecraft-writer/
├── SKILL.md                      # 5 步简历撰写、STAR 量化与校验闭环指引
├── references/
│   ├── schema-and-syntax.md      # JSON 导入契约、列宽容字表、扩展语法与 10 套主题色
│   └── layout-patterns.md        # 3 套 24 列版式坐标骨架与单页/双页行预算
└── scripts/
    └── validate_resume.py        # Schema / 碰撞 / 截断 / 分页校验与证件照转 Base64 脚本
```

### 安装与使用

1. **安装技能**：将 [`skill/resumecraft-writer/`](./skill/resumecraft-writer/) 复制到你所用 AI 工具的 Skills 目录即可（需要 Python 3 运行校验脚本）：
   - **Antigravity**：`~/.gemini/config/skills/resumecraft-writer/`（或项目内 `.agents/skills/resumecraft-writer/`）
   - **Claude Code**：`~/.claude/skills/resumecraft-writer/`
   - **Cursor / Codex 等兼容 Agent Skills 的客户端**：放入对应的 `skills/` 目录
2. **用 AI 生成简历**：直接发送你的经历草稿、旧简历文件或目标岗位 JD（例如：*“帮我按这份 Go 后端 JD 写一份 1 页 ResumeCraft 简历 JSON”*），AI 会自动完成内容打磨、网格排版与脚本质检并输出 `.json` 文件。
3. **一键导入导出 PDF**：打开 [ResumeCraft 在线工作台](https://splend21.github.io/ResumeCraft/)（或本地服务）→ 点击右上角 **「导入导出 → 从本地导入 JSON」** → 确认细节后按 `Ctrl+P` / `⌘+P` 导出高清 A4 PDF。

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
