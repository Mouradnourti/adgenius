// Renders the engines' light markup ("## Heading", "### Sub", "- item", **bold**) as section cards.
import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'

/** Splits the text into sections: [{ title, body }]. Text before the first heading has an empty title. */
export function sections(text) {
  const out = []
  let cur = { title: '', body: [] }
  for (const line of String(text || '').split('\n')) {
    const m = /^##\s+(.*)$/.exec(line)
    if (m) {
      if (cur.title || cur.body.join('').trim()) out.push(cur)
      cur = { title: m[1].trim(), body: [] }
    } else cur.body.push(line)
  }
  if (cur.title || cur.body.join('').trim()) out.push(cur)
  return out.map((s) => ({ title: s.title, body: s.body.join('\n').trim() }))
}

/** Plain text without markup, for copying into ad managers. */
export function plain(text) {
  return String(text || '').replace(/^#{2,3}\s+/gm, '').replace(/\*\*(.+?)\*\*/g, '$1')
}

function Inline({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => (/^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))
}

function Body({ text }) {
  const blocks = []
  let list = null
  for (const line of text.split('\n')) {
    if (/^\s*-\s+/.test(line)) {
      if (!list) blocks.push((list = { type: 'ul', items: [] }))
      list.items.push(line.replace(/^\s*-\s+/, ''))
      continue
    }
    list = null
    if (/^###\s+/.test(line)) blocks.push({ type: 'h4', text: line.replace(/^###\s+/, '') })
    else if (line.trim()) {
      const last = blocks.at(-1)
      if (last?.type === 'p' && !last.closed) last.text += '\n' + line
      else blocks.push({ type: 'p', text: line })
    } else if (blocks.at(-1)?.type === 'p') blocks.at(-1).closed = true
  }
  return blocks.map((b, i) =>
    b.type === 'ul' ? <ul key={i}>{b.items.map((it, j) => <li key={j} dir="auto"><Inline text={it} /></li>)}</ul>
      : b.type === 'h4' ? <h4 key={i} dir="auto">{b.text}</h4>
      : <p key={i} dir="auto"><Inline text={b.text} /></p>)
}

function CopyButton({ text, label = 'Copy section' }) {
  const [done, setDone] = useState(false)
  return (
    <button className="icon-button" title={label} aria-label={label}
      onClick={async () => { try { await navigator.clipboard.writeText(plain(text)); setDone(true); setTimeout(() => setDone(false), 1500) } catch { /* ignore */ } }}>
      {done ? <Check size={15} /> : <Copy size={15} />}
    </button>
  )
}

export function Rendered({ text, streaming = false }) {
  const list = sections(text)
  return (
    <div className={`rendered ${streaming ? 'is-streaming' : ''}`}>
      {list.map((s, i) => (
        <section className={`out-section ${s.title ? '' : 'out-note'}`} key={i} dir={/[؀-ۿ]/.test(s.title + s.body.slice(0, 120)) ? 'rtl' : undefined}>
          {s.title && (
            <header>
              <h3 dir="auto">{s.title}</h3>
              {!streaming && <CopyButton text={s.body} />}
            </header>
          )}
          <Body text={s.body} />
        </section>
      ))}
      {streaming && <span className="caret" aria-hidden="true" />}
    </div>
  )
}
