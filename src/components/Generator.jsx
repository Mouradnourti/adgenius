import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, Download, Eye, Film, ImagePlus, Pencil, RefreshCw, Save, Sparkles, Square, Star, Wand2, X, Zap } from 'lucide-react'
import { api, generate, readImage } from '../api'
import { plain, Rendered } from '../markup'
import { EXAMPLES, FIELDS, LABELS, OPTIONS, PLACEHOLDERS, RTL_LANGS, TIPS, toolById } from '../tools'
import { EngineBadge, ToolIcon } from './Layout'

function Field({ name, tool, value, onChange }) {
  let opts = OPTIONS[name]
  if (name === 'style') opts = tool === 'flow' ? OPTIONS.flowStyle : OPTIONS.style
  const area = ['description', 'character', 'scene'].includes(name)
  const label = name === 'description' && tool === 'keywords' ? 'Script or product description'
    : name === 'language' && tool === 'flow' ? 'Voice-over language' : LABELS[name]
  const id = `f-${tool}-${name}`
  return (
    <label className={`field ${area ? 'wide' : ''}`} htmlFor={id}>
      <span>{label}</span>
      {opts ? (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select>
      ) : area ? (
        <textarea id={id} rows={name === 'description' ? 4 : 3} value={value} dir="auto" maxLength={name === 'description' ? 6000 : 600}
          placeholder={tool === 'keywords' ? 'Paste your script or describe your product...' : PLACEHOLDERS[name]} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} value={value} dir="auto" maxLength={600} placeholder={PLACEHOLDERS[name]} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

export default function Generator({ ctx }) {
  const { page: toolId, forms, setForms, favorites, toggleFavorite, user, status, notify, refresh, requireUser, makeVideo } = ctx
  const tool = toolById(toolId)
  const form = forms[toolId]
  const [result, setResult] = useState('')
  const [meta, setMeta] = useState(null) // { engine, title, ms }
  const [streaming, setStreaming] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [image, setImage] = useState(null) // { id, preview, name }
  const [folder, setFolder] = useState('General')
  const [tags, setTags] = useState('')
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const ctrl = useRef(null)
  const resultRef = useRef(null)

  useEffect(() => () => ctrl.current?.abort(), [])

  const set = (name, value) => setForms((f) => ({ ...f, [toolId]: { ...f[toolId], [name]: value } }))

  function run() {
    if (!form.description?.trim() && !form.product?.trim()) { setError('Add a product name or description to get started.'); return }
    setError(''); setNotice(''); setResult(''); setMeta(null); setSaved(false); setEditing(false); setStreaming(true)
    if (window.innerWidth < 1200) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    let text = ''
    ctrl.current = generate({ tool: toolId, inputs: form, imageId: toolId === 'flow' ? image?.id : undefined, seed: Math.floor(Math.random() * 1e9) }, {
      onStart: (d) => { text = ''; setResult(''); setMeta({ engine: d.engine, model: d.model }) },
      onDelta: (t) => { text += t; setResult(text) },
      onNotice: (m) => setNotice(m),
      onDone: (d) => { setMeta((m) => ({ ...m, ...d })); setStreaming(false); if (user) refresh() },
      onError: (m) => { setError(m); setStreaming(false) },
    })
  }

  function stop() {
    ctrl.current?.abort()
    setStreaming(false)
    setMeta((m) => m && { ...m, title: m.title || form.product || tool.short })
  }

  async function pickImage(file) {
    if (!file) return
    if (!requireUser('Sign in to add a product reference image.')) return
    try {
      const dataUrl = await readImage(file)
      const { id } = await api('/uploads', { method: 'POST', body: { dataUrl } })
      setImage({ id, preview: dataUrl, name: file.name })
    } catch (e) { setError(e.message) }
  }

  async function save() {
    if (!requireUser('Sign in to save creatives to your library.')) return
    try {
      await api('/creatives', { method: 'POST', body: { title: meta?.title, tool: toolId, content: result, inputs: form, folder: folder.trim() || 'General', tags: tags.split(',').map((t) => t.trim()).filter(Boolean), engine: meta?.engine } })
      setSaved(true)
      notify('Saved to your creative library.')
      refresh()
    } catch (e) { setError(e.message) }
  }

  async function copyAll() {
    try { await navigator.clipboard.writeText(plain(result)); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { notify('Could not copy. Select the text and copy it manually.') }
  }

  function download() {
    const blob = new Blob([plain(result)], { type: 'text/plain;charset=utf-8' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${(meta?.title || tool.short).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.txt` })
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const rtlOut = RTL_LANGS.includes(form.language)
  return (
    <>
      <div className="tool-page-head">
        <div className="eyebrow"><span className="eyebrow-dot" /> AI CREATIVE TOOL</div>
        <div className="tool-title"><ToolIcon tool={tool} size={23} /><div><h1>{tool.name}</h1><p>{tool.desc}</p></div></div>
      </div>
      <div className="generator-layout">
        <section className="form-card">
          <div className="form-heading">
            <div><h2>Tell us about your idea</h2><p>The more details you share, the better your results.</p></div>
            <div className="form-heading-actions">
              <button className="secondary small-btn" onClick={() => setForms((f) => ({ ...f, [toolId]: { ...EXAMPLES[toolId] } }))} title="Fill the form with an example"><Wand2 size={15} /> Example</button>
              <button className={`favorite-toggle ${favorites.includes(toolId) ? 'is-favorite' : ''}`} onClick={() => toggleFavorite(toolId)} title="Toggle favorite" aria-label="Toggle favorite tool">
                <Star size={19} fill={favorites.includes(toolId) ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
          <div className="form-grid">
            {FIELDS[toolId].map((f) => <Field key={f} name={f} tool={toolId} value={form[f] ?? ''} onChange={(v) => set(f, v)} />)}
            {toolId === 'flow' && (
              <div className="field wide">
                <span>Product reference image <small>(optional, max 5 MB)</small></span>
                {image ? (
                  <div className="upload has-image">
                    <img src={image.preview} alt="Product reference" />
                    <span>{image.name}</span>
                    <button className="icon-button" onClick={() => setImage(null)} aria-label="Remove image"><X size={16} /></button>
                  </div>
                ) : (
                  <label className="upload">
                    <ImagePlus size={20} /><span>{user ? 'Choose a product image' : 'Sign in to add a product image'}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickImage(e.target.files[0])} />
                  </label>
                )}
              </div>
            )}
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          {streaming ? (
            <button className="primary generate-btn" onClick={stop}><Square size={15} /> Stop</button>
          ) : (
            <button className="primary generate-btn" onClick={run}><Sparkles size={17} /> Generate {tool.action} <ArrowRight size={16} /></button>
          )}
          <p className="form-note"><Zap size={13} /> {status.engine === 'claude' ? 'Written by Claude.' : 'Written by the offline engine.'} Always review your content before publishing.</p>
        </section>

        <section className="result-card" ref={resultRef}>
          <div className="result-heading">
            <div>
              <div className="section-kicker">YOUR OUTPUT</div>
              <h2>{streaming ? 'Writing your creative…' : result ? 'Your creative is ready' : 'A little magic awaits'}</h2>
              <p>{result ? (meta ? <EngineBadge status={{ engine: meta.engine, model: meta.model }} compact={false} /> : null) : 'Your generated content will appear here.'}
                {meta?.ms ? <span className="took"> · {(meta.ms / 1000).toFixed(1)} s</span> : null}</p>
            </div>
            {result && !streaming && (
              <div className="result-tools">
                <button className="icon-button" title={editing ? 'Preview' : 'Edit text'} aria-label={editing ? 'Preview' : 'Edit text'} onClick={() => setEditing(!editing)}>{editing ? <Eye size={18} /> : <Pencil size={18} />}</button>
                <button className="icon-button" title="Download as .txt" aria-label="Download as text file" onClick={download}><Download size={18} /></button>
                <button className="icon-button" title="Copy all" aria-label="Copy all" onClick={copyAll}>{copied ? <Check size={18} /> : <Copy size={18} />}</button>
              </div>
            )}
          </div>
          {notice && <div className="notice">{notice}</div>}
          {result || streaming ? (
            <>
              {editing ? (
                <textarea className="result-text" dir={rtlOut ? 'auto' : 'ltr'} value={result} onChange={(e) => { setResult(e.target.value); setSaved(false) }} />
              ) : (
                <div className="result-scroll" dir={rtlOut ? 'auto' : undefined}>
                  {result ? <Rendered text={result} streaming={streaming} /> : <div className="result-wait"><span className="spinner" /> Thinking about your audience…</div>}
                </div>
              )}
              {!streaming && result && (
                <>
                  <div className="save-meta">
                    <label>Folder<input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="General" /></label>
                    <label>Tags<input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. skincare, launch" /></label>
                  </div>
                  <div className="result-actions">
                    <button className="secondary" onClick={run}><RefreshCw size={15} /> Regenerate</button>
                    {toolId === 'script' && <button className="secondary" onClick={() => makeVideo({ title: meta?.title || form.product || 'Video script', content: result, inputs: form })}><Film size={15} /> Make a video</button>}
                    <button className="primary" onClick={save} disabled={saved}>{saved ? <><Check size={15} /> Saved</> : <><Save size={15} /> Save creative</>}</button>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="result-empty">
              <div className="empty-art"><Sparkles size={30} /><span>✦</span></div>
              <h3>Good ideas start with a prompt.</h3>
              <p>Fill in the details, or press <b>Example</b> to see what AdGenius can do.</p>
              <div className="empty-pills"><span>✦ English, French, Darija</span><span>⚡ Streams live</span><span>♡ Editable</span></div>
            </div>
          )}
        </section>
      </div>
      <div className="tip"><Sparkles size={17} /><span><strong>A little tip:</strong> {TIPS[toolId]}</span></div>
    </>
  )
}

