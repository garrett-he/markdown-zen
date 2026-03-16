# Markdown Zen

A quiet, read-only Markdown viewer for the desktop, built with Tauri 2 and Rust.

Most Markdown apps are editors that happen to preview. Markdown Zen is the opposite: it opens a file and
gets out of the way. There is no editing, no sidebar, no plugin system — just your text on a calm page,
with every piece of chrome fading out of sight until you reach for it.

`markdown` · `markdown-viewer` · `tauri` · `rust` · `desktop-app` · `macos` · `gfm` · `katex` · `mermaid`

## Why another viewer

- **Reading, not writing.** No editor to misclick, no accidental saves, no split pane to manage.
- **The chrome is a hover state.** The toolbar floats over the text and only fades in when the pointer
  reaches the top edge; the filename lives in the window title, so nothing is lost when it hides.
- **Typography first.** A 704px measure at 16px/1.78, headings without rules, tables reduced to hairline
  rows, scrollbars that only appear while scrolling.
- **Fast to open.** Heavy renderers (KaTeX, Mermaid, highlight.js) load on demand; a plain document never
  pays for them.
- **Light and dark.** The palette follows the system appearance, including the Mermaid theme.

## Features

- CommonMark + GFM: tables, task lists, strikethrough, autolinks, footnotes
- Fenced code blocks with highlight.js (common languages, loaded on demand)
- `$inline$` and `$$block$$` math via KaTeX (loaded on demand)
- `mermaid` code blocks rendered as diagrams (Mermaid 12, loaded on demand)
- Heading anchors, raw HTML, and relative local images
- Open by drag and drop, by toolbar, with `⌘/Ctrl+O`, and reload with `⌘/Ctrl+R`
- Open a file directly from the command line
- Read-only by design: external `http(s)` links open in the default browser

## Interface

The UI is built like a zen reading mode: nothing persists except the text.

- The toolbar sits above the text without taking layout space. It fades in when the pointer enters the
  top 64px, fades out when it leaves, and shows the filename briefly after opening a file.
- 704px measure, 16px body at 1.78 line height; 34vh of trailing whitespace so long documents end softly.
- Tables use horizontal hairlines only; the thematic break shrinks to a 44px centred rule.
- Scrollbars stay invisible until the scroller is hovered or moving.
- Syntax highlighting uses a restrained six-colour palette instead of a full rainbow.

## Development

```bash
npm install
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

Artifacts land in `src-tauri/target/release/bundle/`.

## Usage

```bash
open target/release/bundle/macos/Markdown\ Zen.app  # after building
# or open a file on launch
./src-tauri/target/release/markdown-zen /path/to/file.md
```
