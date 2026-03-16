import './styles.css'

import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { open } from '@tauri-apps/plugin-dialog'
import { openUrl } from '@tauri-apps/plugin-opener'
import { getCurrentWebview } from '@tauri-apps/api/webview'
import { getCurrentWindow } from '@tauri-apps/api/window'

import { renderMarkdown } from './markdown'
import { enhance } from './enhance'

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
const dropOverlay = document.querySelector<HTMLElement>('#drop-overlay')!

let currentPath: string | null = null
let generation = 0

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
    if (pointerAtTop || toolbar.contains(document.activeElement)) return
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
  toolbar.classList.remove('is-visible')
})

toolbar.addEventListener('focusin', pinChrome)
toolbar.addEventListener('focusout', () => scheduleHideChrome(400))

// Reveal the scrollbar only while the view is actually moving.
let scrollTimer = 0
content.addEventListener(
  'scroll',
  () => {
    content.classList.add('is-scrolling')
    window.clearTimeout(scrollTimer)
    scrollTimer = window.setTimeout(() => content.classList.remove('is-scrolling'), 700)
  },
  { passive: true },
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

async function openFile(path: string): Promise<void> {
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
    void getCurrentWindow().setTitle(`${doc.name} — Markdown View`)
    currentPath = path
    content.scrollTop = 0

    const scrollBefore = content.scrollTop
    await enhance(article, extras)
    if (token === generation) content.scrollTop = scrollBefore
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error))
  }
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
reloadButton.addEventListener('click', () => {
  if (currentPath) void openFile(currentPath)
})

article.addEventListener('click', (event) => {
  const target = event.target as Element
  const link = target.closest('a')
  if (!link) return
  const href = link.getAttribute('href') ?? ''
  if (/^https?:\/\//i.test(href)) {
    event.preventDefault()
    void openUrl(href)
  }
})

window.addEventListener('keydown', (event) => {
  if (!(event.metaKey || event.ctrlKey)) return
  const key = event.key.toLowerCase()
  if (key === 'o') {
    event.preventDefault()
    void pickFile()
  } else if (key === 'r' && currentPath) {
    event.preventDefault()
    void openFile(currentPath)
  }
})

const initial = await invoke<string | null>('initial_file')
if (initial) await openFile(initial)
