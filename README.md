# Markdown Zen

**English** · [简体中文](README_zhCN.md)

**A quiet, read-only Markdown viewer for the desktop.** Open a file, read it, close it.

[![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![Rust](https://img.shields.io/badge/Rust-1.77+-000000?logo=rust&logoColor=white)](https://www.rust-lang.org)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey)](#install)
[![Homebrew Cask](https://img.shields.io/badge/Homebrew-cask-FBB040?logo=homebrew&logoColor=white)](https://github.com/garrett-he/homebrew-tap)
[![Scoop](https://img.shields.io/badge/Scoop-bucket-7B3FE4?logo=scoop&logoColor=white)](https://github.com/garrett-he/scoop-bucket)

Most Markdown apps are editors that happen to render a preview. Markdown Zen is the opposite. It has no
editor, no sidebar, no plugin system and no save button — just the document, laid out on a page that stays
out of the way, with every piece of chrome fading back in only when you reach for it.

The shell is Tauri 2 and Rust; rendering is markdown-it. KaTeX, Mermaid and highlight.js load only when a
document actually needs them.

![Markdown Zen rendering this README](images/screenshot.png)

## Features

- CommonMark + GFM: tables, task lists, strikethrough, autolinks and footnotes
- Fenced code blocks highlighted with highlight.js, common languages only
- `$inline$` and `$$block$$` math through KaTeX
- `mermaid` code blocks rendered as diagrams with Mermaid 12
- Heading anchors, raw HTML and relative local images
- Relative links between local Markdown files open in place, with back navigation
- In-document search with `⌘F` / `Ctrl+F`, match counts and keyboard stepping
- Read-only by design: external links open in the system browser

## Design

The interface is built as a zen reading mode. Nothing persists except the text.

- **Chrome as a hover state.** The toolbar floats above the text instead of occupying a row. It fades in
  when the pointer reaches the top 64px and fades out when it leaves; the filename also lives in the window
  title, so nothing is lost when the toolbar hides.
- **A measured column.** 704px wide at 16px with 1.78 line height, headings without rules, tables reduced to
  hairline rows and a 44px centred thematic break.
- **Scrollbars on demand.** A scrollbar exists only while its scroller is moving; hovering the text never reveals one.
- **Calm colour.** Six restrained syntax colours instead of a rainbow, and a palette that follows the system
  light or dark appearance — the Mermaid theme follows it too.
- **Fast to open.** A plain document never loads KaTeX, Mermaid or highlight.js.

## Install

**macOS**, through Homebrew:

```bash
brew install --cask garrett-he/tap/markdown-zen
```

The cask lives in [garrett-he/homebrew-tap](https://github.com/garrett-he/homebrew-tap). You can also grab
the `.dmg` from [Releases](https://github.com/garrett-he/markdown-zen/releases) and drag the app into
`/Applications`.

**Windows**, through Scoop:

```powershell
scoop bucket add garrett-he https://github.com/garrett-he/scoop-bucket
scoop install garrett-he/markdown-zen
```

The manifest lives in [garrett-he/scoop-bucket](https://github.com/garrett-he/scoop-bucket). You can also
grab the portable `.exe` from [Releases](https://github.com/garrett-he/markdown-zen/releases) and run it
from anywhere; it needs WebView2, which Windows 10 and 11 already ship with.

### From source

Node 20.19+ and a Rust toolchain are required.

```bash
npm install
npm run tauri dev     # run in development
npm run tauri build   # produce a bundle in src-tauri/target/release/bundle/
```

The same commands are wrapped as `just dev`, `just build` and `just check` if you use
[just](https://github.com/casey/just).

## Usage

```bash
open "target/release/bundle/macos/Markdown Zen.app"
./src-tauri/target/release/markdown-zen /path/to/file.md   # open a file on launch
markdown-zen C:\path\to\file.md                            # same, on Windows
```

Drag a file onto the window, or use the buttons and shortcuts below.

| Shortcut | Action |
| --- | --- |
| `⌘O` / `Ctrl+O` | Open a file |
| `⌘F` / `Ctrl+F` | Find in the current document |
| `⌘R` / `Ctrl+R` | Reload the current file |
| `⌘[` / `Alt+←` | Go back to the previous document |

## How it works

`markdown-it` renders to HTML in the webview and the result is sanitised before it reaches the DOM, so raw
HTML survives but scripts, frames and `javascript:` URLs do not. Math and diagrams are emitted as
placeholders and hydrated afterwards by dynamically imported modules, which is why a document without math
or diagrams never pays for them. Local images resolve through Tauri's asset protocol, so relative paths in
a document work as written.

## License

Released under the MIT License. See [LICENSE](LICENSE).
