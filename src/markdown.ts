import MarkdownIt from 'markdown-it'
import anchor from 'markdown-it-anchor'
import footnote from 'markdown-it-footnote'
import taskLists from 'markdown-it-task-lists'
import attrs from 'markdown-it-attrs'

export interface RenderExtras {
  hasMath: boolean
  hasMermaid: boolean
  hasCode: boolean
}

export interface RenderResult {
  html: string
  extras: RenderExtras
}

const escapeHtml = MarkdownIt().utils.escapeHtml

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
}

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: false,
})

md.use(anchor, { permalink: false, slugify })
md.use(footnote)
md.use(taskLists, { enabled: true, label: true, labelAfter: true })
md.use(attrs)

type Rule = NonNullable<typeof md.renderer.rules.fence>
const rules = md.renderer.rules as unknown as Record<string, Rule>

// $inline$ math: emit a placeholder, hydrated later by KaTeX (lazy-loaded).
md.inline.ruler.before('escape', 'math_inline', (state, silent) => {
  const src = state.src
  if (src[state.pos] !== '$' || src[state.pos + 1] === '$') return false

  let cursor = state.pos + 1
  let close = -1
  while (cursor < state.posMax) {
    if (src[cursor] === '\\') {
      cursor += 2
      continue
    }
    if (src[cursor] === '$') {
      close = cursor
      break
    }
    cursor += 1
  }
  if (close < 0 || close === state.pos + 1) return false

  const content = src.slice(state.pos + 1, close)
  if (!content.trim() || /^\s|\s$/.test(content)) return false
  if (silent) return true

  const token = state.push('math_inline', '', 0)
  token.content = content
  state.pos = close + 1
  return true
})

// $$ block math, both fenced-on-own-lines and single-line forms.
md.block.ruler.before('code', 'math_block', (state, startLine, endLine, silent) => {
  const lineStart = state.bMarks[startLine] + state.tShift[startLine]
  const lineEnd = state.eMarks[startLine]
  if (state.src.slice(lineStart, lineStart + 2) !== '$$') return false

  let content = state.src.slice(lineStart + 2, lineEnd).trim()
  let nextLine = startLine

  if (content) {
    if (!content.endsWith('$$')) return false
    content = content.slice(0, -2).trim()
  } else {
    nextLine = startLine + 1
    while (nextLine < endLine) {
      const from = state.bMarks[nextLine] + state.tShift[nextLine]
      const to = state.eMarks[nextLine]
      if (state.src.slice(from, to).trim() === '$$') break
      content += state.src.slice(from, to) + '\n'
      nextLine += 1
    }
    if (nextLine >= endLine) return false
  }
  if (!content.trim()) return false
  if (silent) return true

  const token = state.push('math_block', '', 0)
  token.content = content
  token.map = [startLine, nextLine + 1]
  state.line = nextLine + 1
  return true
})

rules.math_inline = (tokens, idx) => {
  const source = encodeURIComponent(tokens[idx].content)
  return `<span class="math math-pending" data-math="${source}" data-display="0">$${escapeHtml(tokens[idx].content)}$</span>`
}

rules.math_block = (tokens, idx) => {
  const source = encodeURIComponent(tokens[idx].content)
  return `<div class="math math-pending" data-math="${source}" data-display="1">$$${escapeHtml(tokens[idx].content)}$$</div>`
}

const defaultFence = md.renderer.rules.fence
md.renderer.rules.fence = (tokens, idx, options, env, slf) => {
  const token = tokens[idx]
  const lang = token.info.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  if (lang === 'mermaid') {
    const source = encodeURIComponent(token.content)
    return `<div class="mermaid-pending" data-source="${source}"><pre><code class="language-mermaid">${escapeHtml(token.content)}</code></pre></div>`
  }
  return defaultFence!(tokens, idx, options, env, slf)
}

/** Raw HTML is allowed, but executable markup must never reach the webview. */
function sanitize(html: string): string {
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  parsed.body
    .querySelectorAll('script, iframe, object, embed, link, meta, base, form')
    .forEach((element) => element.remove())
  parsed.body.querySelectorAll('*').forEach((element) => {
    for (const attribute of [...element.attributes]) {
      const name = attribute.name.toLowerCase()
      const value = attribute.value.trim().toLowerCase()
      if (
        name.startsWith('on') ||
        (['href', 'src', 'xlink:href', 'action'].includes(name) && value.startsWith('javascript:'))
      ) {
        element.removeAttribute(attribute.name)
      }
    }
  })
  return parsed.body.innerHTML
}

export function renderMarkdown(source: string): RenderResult {
  const html = sanitize(md.render(source))
  return {
    html,
    extras: {
      hasMath: html.includes('math-pending'),
      hasMermaid: html.includes('mermaid-pending'),
      hasCode: html.includes('<pre><code'),
    },
  }
}
