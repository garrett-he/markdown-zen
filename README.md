# Markdown View

基于 Tauri 2 的极简 Markdown 桌面查看器。只读，不含编辑功能。界面克制，启动路径短；渲染层按需加载重型依赖，打开普通文档时不加载 Mermaid / KaTeX / 代码高亮。

## 支持

- CommonMark + GFM：表格、任务列表、删除线、自动链接、脚注
- fenced 代码块（highlight.js common 语言集，按需加载）
- `$行内$` 与 `$$块级$$` 数学公式（KaTeX，按需加载）
- `mermaid` 代码块（Mermaid 12，按需加载）
- 标题锚点、原始 HTML、相对路径本地图片
- 拖放打开、工具栏打开、`⌘/Ctrl+O`、`⌘/Ctrl+R` 重新载入
- 命令行传入文件路径直接打开

## 界面

界面按 zen 阅读模式设计：除了正文，任何东西都不常驻。

- 顶栏浮在正文之上，不占布局；鼠标移到窗口顶部 64px 内才淡入，离开后自动隐去，打开文件时短暂显示文件名。文件名同时写在窗口标题栏，所以隐去后不会丢失上下文。
- 版心 704px，正文 16px / 行高 1.78；标题不再使用下划线，段落只靠留白分层；底部预留 34vh 空白，读到末尾自然收束。
- 表格只用横线，去掉竖线和斑马纹；分割线缩成 44px 居中的短线。
- 滚动条默认隐身，鼠标悬停或正在滚动时才出现。
- 跟随系统浅色 / 深色，Mermaid 主题同步切换（`neutral` / `dark`）。
- 代码高亮使用低饱和的六色配色，避免大片彩色色块抢视线。

## 开发

```bash
npm install
npm run tauri dev
```

## 构建

```bash
npm run tauri build
```

产物位于 `src-tauri/target/release/bundle/`。

## 使用

```bash
open target/release/bundle/macos/Markdown\ View.app  # 构建后
# 或启动时直接打开文件
./src-tauri/target/release/markdown-view /path/to/file.md
```

外部 http(s) 链接会用系统默认浏览器打开。
