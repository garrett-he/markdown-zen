/**
 * In-document search: every match is wrapped in a `<mark>` so it inherits the document's flow and
 * styling, and Enter / Shift+Enter walks the matches. Closing the bar puts the original text back.
 */

const SKIP = 'script, style, svg, .copy-btn, .katex-mathml, [aria-hidden="true"]'

export interface FindController {
  isOpen(): boolean
  open(seed?: string): void
  close(): void
  /** Re-runs the current query after the article has been rendered again. */
  refresh(): void
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function initFind(article: HTMLElement): FindController {
  const bar = document.querySelector<HTMLElement>('#find-bar')!
  const input = document.querySelector<HTMLInputElement>('#find-input')!
  const count = document.querySelector<HTMLElement>('#find-count')!
  const previousButton = document.querySelector<HTMLButtonElement>('#find-prev')!
  const nextButton = document.querySelector<HTMLButtonElement>('#find-next')!
  const closeButton = document.querySelector<HTMLButtonElement>('#find-close')!

  let visible = false
  let matches: HTMLElement[] = []
  let current = -1

  /** Unwraps every mark, merging the text nodes back into their parents. */
  function clear(): void {
    const parents = new Set<Node>()
    for (const mark of matches) {
      const parent = mark.parentNode
      if (!parent) continue
      parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark)
      parents.add(parent)
    }
    matches = []
    current = -1
    for (const parent of parents) parent.normalize()
  }

  /** Splits text nodes around each occurrence and remembers the marks in document order. */
  function paint(query: string): void {
    const pattern = new RegExp(escapeRegExp(query), 'gi')
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = (node as Text).parentElement
        if (!parent || parent.closest(SKIP)) return NodeFilter.FILTER_REJECT
        return /\S/.test(node.nodeValue ?? '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
      },
    })

    const nodes: Text[] = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text)

    for (const node of nodes) {
      const text = node.nodeValue ?? ''
      pattern.lastIndex = 0
      if (!pattern.test(text)) continue
      pattern.lastIndex = 0

      const fragment = document.createDocumentFragment()
      let cursor = 0
      for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
        if (match.index > cursor) {
          fragment.appendChild(document.createTextNode(text.slice(cursor, match.index)))
        }
        const mark = document.createElement('mark')
        mark.className = 'find-hit'
        mark.textContent = match[0]
        fragment.appendChild(mark)
        matches.push(mark)
        cursor = match.index + match[0].length
      }
      if (cursor < text.length) fragment.appendChild(document.createTextNode(text.slice(cursor)))
      node.replaceWith(fragment)
    }
  }

  function renderCount(): void {
    if (!input.value.trim()) {
      count.textContent = ''
      return
    }
    count.textContent = matches.length ? `${current + 1}/${matches.length}` : '0/0'
  }

  function selectMatch(index: number): void {
    if (current >= 0) matches[current]?.classList.remove('is-current')
    current = index
    const mark = matches[index]
    if (mark) {
      mark.classList.add('is-current')
      mark.scrollIntoView({ block: 'center', inline: 'nearest' })
    }
    renderCount()
  }

  function search(): void {
    clear()
    const query = visible ? input.value.trim() : ''
    if (query) paint(query)
    selectMatch(matches.length ? 0 : -1)
  }

  function step(delta: number): void {
    if (!matches.length) return
    selectMatch((current + delta + matches.length) % matches.length)
  }

  function open(seed = ''): void {
    if (!visible) {
      visible = true
      bar.hidden = false
      if (seed) input.value = seed
      search()
    }
    input.focus()
    input.select()
  }

  function close(): void {
    if (!visible) return
    visible = false
    bar.hidden = true
    clear()
    count.textContent = ''
    input.blur()
  }

  input.addEventListener('input', search)
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      step(event.shiftKey ? -1 : 1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
  })

  // Clicking the arrows should not take the caret away from the field.
  previousButton.addEventListener('click', () => {
    step(-1)
    input.focus()
  })
  nextButton.addEventListener('click', () => {
    step(1)
    input.focus()
  })
  closeButton.addEventListener('click', close)

  return {
    isOpen: () => visible,
    open,
    close,
    refresh: () => {
      if (visible) search()
    },
  }
}
