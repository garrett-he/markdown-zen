import type { HLJSApi } from 'highlight.js'
import type { RenderExtras } from './markdown'

type KatexModule = typeof import('katex')
type MermaidModule = typeof import('mermaid').default

let katexPromise: Promise<KatexModule> | null = null
let mermaidPromise: Promise<MermaidModule> | null = null
let hljsPromise: Promise<HLJSApi> | null = null

function loadKatex(): Promise<KatexModule> {
  if (!katexPromise) {
    katexPromise = Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(
      ([module]) => module,
    )
  }
  return katexPromise
}

function loadMermaid(): Promise<MermaidModule> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'neutral',
        fontFamily: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
      })
      return mermaid
    })
  }
  return mermaidPromise
}

function loadHljs(): Promise<HLJSApi> {
  if (!hljsPromise) {
    hljsPromise = import('highlight.js/lib/common').then(
      (module) => (module.default ?? module) as unknown as HLJSApi,
    )
  }
  return hljsPromise
}

async function hydrateMath(root: HTMLElement): Promise<void> {
  const nodes = root.querySelectorAll<HTMLElement>('.math-pending')
  if (!nodes.length) return
  const katex = await loadKatex()
  for (const node of nodes) {
    const source = decodeURIComponent(node.dataset.math ?? '')
    const displayMode = node.dataset.display === '1'
    try {
      katex.render(source, node, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        output: 'html',
      })
    } catch {
      node.textContent = source
    }
    node.classList.remove('math-pending')
  }
}

async function hydrateMermaid(root: HTMLElement): Promise<void> {
  const nodes = root.querySelectorAll<HTMLElement>('.mermaid-pending')
  if (!nodes.length) return
  const mermaid = await loadMermaid()
  let serial = 0
  for (const node of nodes) {
    const source = decodeURIComponent(node.dataset.source ?? '')
    // mermaid.render injects temporary nodes into the document; run one at a time.
    try {
      const { svg } = await mermaid.render(`mv-mermaid-${Date.now()}-${serial++}`, source)
      node.innerHTML = svg
      node.classList.remove('mermaid-pending')
      node.classList.add('mermaid-rendered')
    } catch {
      const pre = node.querySelector('pre')
      if (pre) pre.dataset.error = 'Diagram failed to render'
    }
  }
}

async function hydrateCode(root: HTMLElement): Promise<void> {
  const blocks = root.querySelectorAll<HTMLElement>('pre > code')
  if (!blocks.length) return
  const hljs = await loadHljs()
  for (const code of blocks) {
    const lang = [...code.classList]
      .find((name) => name.startsWith('language-'))
      ?.slice('language-'.length)
    if (!lang || !hljs.getLanguage(lang)) continue
    try {
      hljs.highlightElement(code)
    } catch {
      /* keep the plain text on failure */
    }
    const pre = code.parentElement
    if (pre && !pre.querySelector('.copy-btn')) {
      const button = document.createElement('button')
      button.className = 'copy-btn'
      button.type = 'button'
      button.textContent = 'Copy'
      button.addEventListener('click', async (event) => {
        event.stopPropagation()
        try {
          await navigator.clipboard.writeText(code.textContent ?? '')
          button.textContent = 'Copied'
        } catch {
          button.textContent = 'Failed'
        }
        window.setTimeout(() => (button.textContent = 'Copy'), 1200)
      })
      pre.appendChild(button)
    }
  }
}

/** Loads heavy renderers only when the current document actually needs them. */
export async function enhance(root: HTMLElement, extras: RenderExtras): Promise<void> {
  const tasks: Promise<void>[] = []
  if (extras.hasMath) tasks.push(hydrateMath(root))
  if (extras.hasMermaid) tasks.push(hydrateMermaid(root))
  if (extras.hasCode) tasks.push(hydrateCode(root))
  await Promise.all(tasks)
}
