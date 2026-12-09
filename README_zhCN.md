# Markdown Zen

**一个安静、只读的桌面 Markdown 阅读器。** 打开，读，关掉。

[English](README.md) · **简体中文**

[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![Rust](https://img.shields.io/badge/Rust-1.77+-000000?logo=rust&logoColor=white)](https://www.rust-lang.org)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey)](#安装)
[![Homebrew Cask](https://img.shields.io/badge/Homebrew-cask-FBB040?logo=homebrew&logoColor=white)](https://github.com/garrett-he/homebrew-tap)
[![Scoop](https://img.shields.io/badge/Scoop-bucket-7B3FE4?logo=scoop&logoColor=white)](https://github.com/garrett-he/scoop-bucket)

大多数 Markdown 应用本质上是编辑器顺手带了个预览。Markdown Zen 正好相反：没有编辑器，没有侧边栏，
没有插件系统，也没有保存按钮——只有文档本身，摊在一个不打扰你的页面上，界面元素全部退场，只在你去够它
的时候才回来。

外壳是 Tauri 2 与 Rust，渲染是 markdown-it。KaTeX、Mermaid 和 highlight.js 只在文档真的用到它们时
才加载。

![Markdown Zen 打开这份 README 的样子](images/screenshot.png)

## 特性

- CommonMark + GFM：表格、任务列表、删除线、自动链接、脚注
- fenced 代码块经 highlight.js 高亮（仅常用语言）
- `$行内$` 与 `$$块级$$` 公式，由 KaTeX 渲染
- `mermaid` 代码块渲染为图表（Mermaid 12）
- 标题锚点、原始 HTML、相对路径的本地图片
- 本地 Markdown 之间的相对链接原地打开，可回退
- 文档内查找，`⌘F` / `Ctrl+F` 呼出，带匹配计数与键盘跳转
- 天生只读：外部链接交给系统浏览器

## 设计

界面按 zen 阅读模式设计，除正文之外没有常驻元素。

- **界面是 hover 态。** 工具栏浮在正文之上，而不是占掉一行；鼠标进入顶部 64px 淡入，离开淡出。文件名
  同时写在窗口标题里，顶栏隐去也不会丢上下文。
- **有度量的版心。** 704px 宽，16px / 1.78 行高；标题不画线，表格只留细横线，分割线缩成 44px 的居中短线。
- **按需出现的滚动条。** 只有滚动体正在移动时才显示；把鼠标停在文字上不会唤出滚动条。
- **克制的颜色。** 六色低饱和语法配色，不铺彩虹；调色板跟随系统浅色 / 深色，Mermaid 主题同步切换。
- **打开即快。** 普通文档永远不会加载 KaTeX、Mermaid 或 highlight.js。

## 安装

**macOS**，通过 Homebrew：

```bash
brew install --cask garrett-he/tap/markdown-zen
```

cask 定义在 [garrett-he/homebrew-tap](https://github.com/garrett-he/homebrew-tap)。也可以从
[Releases](https://github.com/garrett-he/markdown-zen/releases) 下载 `.dmg`，把应用拖进「应用程序」。

**Windows**，通过 Scoop：

```powershell
scoop bucket add garrett-he https://github.com/garrett-he/scoop-bucket
scoop install garrett-he/markdown-zen
```

manifest 定义在 [garrett-he/scoop-bucket](https://github.com/garrett-he/scoop-bucket)。也可以从
[Releases](https://github.com/garrett-he/markdown-zen/releases) 下载免安装的 `.exe` 直接运行；需要
WebView2，Windows 10 与 11 已自带。

### 从源码构建

需要 Node 20.19+ 与 Rust 工具链。

```bash
npm install
npm run tauri dev     # 开发运行
npm run tauri build   # 产物在 src-tauri/target/release/bundle/
```

装了 [just](https://github.com/casey/just) 的话，同样的命令也包成了 `just dev`、`just build` 和 `just check`。

## 使用

```bash
open "target/release/bundle/macos/Markdown Zen.app"
./src-tauri/target/release/markdown-zen /path/to/file.md   # 启动时打开文件
markdown-zen C:\path\to\file.md                            # 同上，Windows 下
```

也可以把文件拖进窗口，或用下面的按钮与快捷键。

| 快捷键 | 作用 |
| --- | --- |
| `⌘O` / `Ctrl+O` | 打开文件 |
| `⌘F` / `Ctrl+F` | 在当前文档中查找 |
| `⌘R` / `Ctrl+R` | 重新载入当前文件 |
| `⌘[` / `Alt+←` | 回到上一篇文档 |

## 实现

`markdown-it` 在 webview 里把 Markdown 渲染成 HTML，结果先经过 sanitise 再进 DOM，所以原始 HTML 能留下，
脚本、frame 和 `javascript:` URL 不会。公式与图表先输出占位符，随后由动态 import 的模块补齐，因此不含
公式和图表的文档不会为它们付出代价。本地图片走 Tauri 的 asset protocol，文档里的相对路径照原样就能用。

## 许可证

基于 MIT 许可发布，详见 [LICENSE](LICENSE)。
