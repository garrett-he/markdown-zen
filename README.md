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
