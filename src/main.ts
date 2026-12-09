import './styles.css'

import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { open } from '@tauri-apps/plugin-dialog'
import { openUrl } from '@tauri-apps/plugin-opener'
import { getCurrentWebview } from '@tauri-apps/api/webview'
import { getCurrentWindow } from '@tauri-apps/api/window'

import { renderMarkdown } from './markdown'
import { enhance } from './enhance'
import { initFind } from './find'

interface MarkdownDocument {
  content: string
  baseDir: string
  name: string
  path: string
}

const content = document.querySelector<HTMLElement>('#content')!
const article = document.querySelector<HTMLElement>('#article')!
const empty = document.querySelector<HTMLElement>('#empty')!
const toolbar = document.querySelector<HTMLElement>('.toolbar')!
const fileName = document.querySelector<HTMLElement>('#file-name')!
const reloadButton = document.querySelector<HTMLButtonElement>('#reload-btn')!
const backButton = document.querySelector<HTMLButtonElement>('#back-btn')!
const dropOverlay = document.querySelector<HTMLElement>('#drop-overlay')!

const find = initFind(article)

let currentPath: string | null = null
let currentBaseDir = ''
let generation = 0

/** Documents reached by following a link, so `⌘[` can walk back through them. */
const history: string[] = []

// The toolbar is chrome, not layout: it fades in near the top edge and gets out of the way again.
const CHROME_ZONE = 64
let hideTimer = 0
let pointerAtTop = false

function pinChrome(): void {
  window.clearTimeout(hideTimer)
  toolbar.classList.add('is-visible')
}

function scheduleHideChrome(delay = 1200): void {
  window.clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => {
    if (pointerAtTop || toolbar.contains(document.activeElement) || find.isOpen()) return
    toolbar.classList.remove('is-visible')
  }, delay)
}

window.addEventListener('mousemove', (event) => {
  if (event.clientY <= CHROME_ZONE) {
    pointerAtTop = true
    pinChrome()
  } else if (pointerAtTop) {
    pointerAtTop = false
    scheduleHideChrome(400)
  }
})

window.addEventListener('blur', () => {
  pointerAtTop = false
  window.clearTimeout(hideTimer)
  if (!find.isOpen()) toolbar.classList.remove('is-visible')
})

toolbar.addEventListener('focusin', pinChrome)
toolbar.addEventListener('focusout', () => scheduleHideChrome(400))

// A scrollbar only exists while its scroller moves. Capturing scroll on the article covers the
// nested scrollers (code blocks, wide tables) that scroll events would not otherwise reach.
const scrollTimers = new WeakMap<Element, number>()

function markScrolling(element: Element): void {
  element.classList.add('is-scrolling')
  const pending = scrollTimers.get(element)
  if (pending) window.clearTimeout(pending)
  scrollTimers.set(
    element,
    window.setTimeout(() => {
      element.classList.remove('is-scrolling')
      scrollTimers.delete(element)
    }, 700),
  )
}

content.addEventListener('scroll', () => markScrolling(content), { passive: true })
article.addEventListener(
  'scroll',
  (event) => {
    const target = event.target
    if (target instanceof HTMLElement && target !== article) markScrolling(target)
  },
  { capture: true, passive: true },
)

function resolveImages(root: HTMLElement, baseDir: string): void {
  const separator = baseDir.includes('\\') ? '\\' : '/'
  root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    const src = img.getAttribute('src')
    if (!src || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) return
    let decoded = src
    try {
      decoded = decodeURIComponent(src)
    } catch {
      /* keep the original string */
    }
    const absolute =
      decoded.startsWith('/') || /^[A-Za-z]:[\\/]/.test(decoded)
        ? decoded
        : `${baseDir}${separator}${decoded}`
    img.src = convertFileSrc(absolute)
  })
}

function showError(message: string): void {
  const box = document.createElement('div')
  box.className = 'error-box'
  box.textContent = message
  article.replaceChildren(box)
  article.hidden = false
  empty.hidden = true
}

async function openFile(path: string, anchor = ''): Promise<void> {
  const token = ++generation
  try {
    const doc = await invoke<MarkdownDocument>('read_markdown', { path })
    const { html, extras } = renderMarkdown(doc.content)

    article.innerHTML = html
    resolveImages(article, doc.baseDir)
    article.hidden = false
    empty.hidden = true
    reloadButton.hidden = false
    fileName.textContent = doc.name
    toolbar.classList.add('has-file')
    if (!pointerAtTop) {
      pinChrome()
      scheduleHideChrome(2000)
    }
    document.title = doc.name
    void getCurrentWindow().setTitle(`${doc.name} — Markdown Zen`)
    currentPath = path
    currentBaseDir = doc.baseDir
    content.scrollTop = 0

    await enhance(article, extras)
    if (token !== generation) return
    if (anchor) scrollToAnchor(anchor)
    else content.scrollTop = 0
    find.refresh()
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error))
  }
}

/** Resolves `target` against the directory of the current document, collapsing `.` and `..`. */
function resolveRelativePath(baseDir: string, target: string): string {
  const separator = baseDir.includes('\\') ? '\\' : '/'
  const merged =
    target.startsWith('/') || /^[A-Za-z]:[\\/]/.test(target)
      ? target
      : `${baseDir}${separator}${target}`
  const parts: string[] = []
  for (const segment of merged.split(/[\\/]/)) {
    if (!segment || segment === '.') continue
    if (segment === '..') {
      parts.pop()
      continue
    }
    parts.push(segment)
  }
  return (merged.startsWith('/') ? '/' : '') + parts.join(separator)
}

function scrollToAnchor(id: string): void {
  if (!id) return
  const target = document.getElementById(id)
  if (target && article.contains(target)) target.scrollIntoView({ block: 'start' })
}

function updateHistoryUi(): void {
  backButton.hidden = history.length === 0
}

function navigateTo(path: string, anchor = ''): void {
  if (currentPath && currentPath !== path) {
    history.push(currentPath)
    if (history.length > 50) history.shift()
    updateHistoryUi()
  }
  void openFile(path, anchor)
}

function goBack(): void {
  const previous = history.pop()
  updateHistoryUi()
  if (previous) void openFile(previous)
}

async function pickFile(): Promise<void> {
  const selected = await open({
    multiple: false,
    filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'mdown', 'mkd', 'txt'] }],
  })
  if (typeof selected === 'string') await openFile(selected)
}

// macOS double-click delivery while the app is already running.
void listen<string>('open-file', (event) => {
  if (event.payload) void openFile(event.payload)
})

void getCurrentWebview().onDragDropEvent((event) => {
  const payload = event.payload
  switch (payload.type) {
    case 'enter':
    case 'over':
      dropOverlay.hidden = false
      break
    case 'leave':
      dropOverlay.hidden = true
      break
    case 'drop':
      dropOverlay.hidden = true
      if (payload.paths.length > 0) void openFile(payload.paths[0])
      break
  }
})

document.querySelector('#open-btn')!.addEventListener('click', () => void pickFile())
document.querySelector('#empty-open')!.addEventListener('click', () => void pickFile())
backButton.addEventListener('click', goBack)
reloadButton.addEventListener('click', () => {
  if (currentPath) void openFile(currentPath)
})

/**
 * Links stay inside the viewer: local Markdown files open in place, other local files go to the
 * system handler, and nothing is ever allowed to navigate the webview away from the app.
 */
article.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('a')
  if (!link) return
  const href = link.getAttribute('href') ?? ''
  if (!href) return

  if (/^https?:\/\//i.test(href)) {
    event.preventDefault()
    void openUrl(href)
    return
  }

  if (href.startsWith('#')) {
    event.preventDefault()
    scrollToAnchor(href.slice(1))
    return
  }

  // Any other scheme (mailto:, obsidian:, …) is none of the viewer's business.
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) {
    if (/^mailto:/i.test(href)) {
      event.preventDefault()
      void openUrl(href)
    }
    return
  }

  event.preventDefault()
  const [rawTarget, anchor = ''] = href.split('#')
  const pathPart = rawTarget.split('?')[0]
  if (!pathPart) {
    scrollToAnchor(anchor)
    return
  }

  let decoded = pathPart
  try {
    decoded = decodeURIComponent(pathPart)
  } catch {
    /* keep the path as written */
  }
  const absolute = resolveRelativePath(currentBaseDir, decoded)
  if (/\.(?:md|markdown|mdown|mkd|txt)$/i.test(decoded)) {
    navigateTo(absolute, anchor)
  } else {
    void openUrl(`file://${encodeURI(absolute)}`)
  }
})

/** Text selected in the document, so opening find starts from what the reader already highlighted. */
function selectionSeed(): string {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !article.contains(selection.anchorNode)) return ''
  return selection.toString().replace(/\s+/g, ' ').trim()
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && find.isOpen()) {
    event.preventDefault()
    find.close()
    return
  }
  if (event.altKey && event.key === 'ArrowLeft') {
    event.preventDefault()
    goBack()
    return
  }
  if (!(event.metaKey || event.ctrlKey)) return
  const key = event.key.toLowerCase()
  if (key === 'o') {
    event.preventDefault()
    void pickFile()
  } else if (key === 'f') {
    event.preventDefault()
    pinChrome()
    find.open(selectionSeed())
  } else if (key === 'r' && currentPath) {
    event.preventDefault()
    void openFile(currentPath)
  } else if (key === '[') {
    event.preventDefault()
    goBack()
  }
})

const initial = await invoke<string | null>('initial_file')
if (initial) await openFile(initial)
