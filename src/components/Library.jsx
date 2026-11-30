import React, { useMemo, useState } from 'react'
import { ArrowRight, Copy, Cpu, Folder, FolderHeart, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'
import { api } from '../api'
import { plain } from '../markup'
import { TOOLS, toolById } from '../tools'
import { ToolIcon } from './Layout'

export function preview(content) {
  return plain(content).replace(/\s+/g, ' ').trim().slice(0, 220)
}

export default function Library({ ctx }) {
  const { user, creatives, refresh, go, setModal, notify, librarySearch, setLibrarySearch } = ctx
  const [folder, setFolder] = useState('All')
  const [tool, setTool] = useState('all')
  const folders = useMemo(() => [...new Set(creatives.map((c) => c.folder))], [creatives])
  const q = librarySearch.toLowerCase()
  const list = creatives.filter((c) =>
    (folder === 'All' || (folder === 'Favorites' ? c.favorite : c.folder === folder)) &&
    (tool === 'all' || c.tool === tool) &&
    `${c.title} ${c.content} ${c.tags.join(' ')}`.toLowerCase().includes(q))

  async function update(c, values) {
    try { await api(`/creatives/${c.id}`, { method: 'PATCH', body: values }); refresh() } catch (e) { notify(e.message) }
  }
  async function remove(c) {
    if (!window.confirm(`Delete "${c.title}"? This cannot be undone.`)) return
    try { await api(`/creatives/${c.id}`, { method: 'DELETE' }); notify('Creative deleted.'); refresh() } catch (e) { notify(e.message) }
  }
  async function copy(c) {
    try { await navigator.clipboard.writeText(plain(c.content)); notify('Copied to the clipboard.') } catch { notify('Could not copy.') }
  }

  return (
    <>
      <div className="library-head">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CREATIVE WORKSPACE</div>
          <h1>Creative Library</h1>
          <p>All your best ideas, beautifully organized.</p>
        </div>
        <button className="primary" onClick={() => go('script')}><Plus size={17} /> New creative</button>
      </div>
      {!user && (
        <div className="connect-banner">
          <div><strong>Your ideas deserve a home.</strong><p>Sign in to save, organize and revisit your creatives. Try the demo account to see a full library.</p></div>
          <button className="secondary" onClick={() => setModal({ type: 'auth' })}>Sign in <ArrowRight size={15} /></button>
        </div>
      )}
      <div className="library-controls">
        <div className="library-search"><Search size={17} /><input placeholder="Search titles, content, or tags..." value={librarySearch} onChange={(e) => setLibrarySearch(e.target.value)} aria-label="Search the library" /></div>
        <select value={folder} onChange={(e) => setFolder(e.target.value)} aria-label="Folder"><option>All</option><option>Favorites</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>
      </div>
      <div className="tool-filter" role="tablist" aria-label="Filter by tool">
        <button role="tab" aria-selected={tool === 'all'} className={tool === 'all' ? 'on' : ''} onClick={() => setTool('all')}>All tools</button>
        {TOOLS.map((t) => <button role="tab" aria-selected={tool === t.id} key={t.id} className={tool === t.id ? 'on' : ''} onClick={() => setTool(t.id)}><t.icon size={14} /> {t.short}</button>)}
      </div>
      <div className="library-meta"><strong>{folder === 'All' ? 'All creatives' : folder}</strong><span>{list.length} {list.length === 1 ? 'creative' : 'creatives'}</span></div>
      {list.length ? (
        <div className="library-grid">
          {list.map((c) => {
            const t = toolById(c.tool) || TOOLS[0]
            return (
              <article className="library-card" key={c.id}>
                <div className="library-card-top">
                  <ToolIcon tool={t} />
                  <button className="icon-button" onClick={() => update(c, { favorite: !c.favorite })} aria-label={c.favorite ? 'Remove from favorites' : 'Add to favorites'}>
                    <Star size={17} fill={c.favorite ? 'currentColor' : 'none'} color={c.favorite ? '#cc9c2d' : undefined} />
                  </button>
                </div>
                <button className="library-open" onClick={() => setModal({ type: 'view', creative: c })}>
                  <h3>{c.title}</h3>
                  <p dir="auto">{preview(c.content)}</p>
                </button>
                <div className="library-tags">
                  <span><Folder size={12} /> {c.folder}</span>
                  {c.tags.map((tag) => <span key={tag}>#{tag}</span>)}
                  <span className="engine-chip" title={c.engine === 'claude' ? 'Written by Claude' : 'Written by the offline engine'}><Cpu size={11} /> {c.engine === 'claude' ? 'Claude' : 'Offline'}</span>
                </div>
                <div className="library-card-bottom">
                  <small>{new Date(c.created_at + 'Z').toLocaleDateString()}</small>
                  <div>
                    <button className="icon-button" title="Edit" aria-label="Edit" onClick={() => setModal({ type: 'edit', creative: c })}><Pencil size={16} /></button>
                    <button className="icon-button" title="Copy" aria-label="Copy" onClick={() => copy(c)}><Copy size={16} /></button>
                    <button className="icon-button" title="Delete" aria-label="Delete" onClick={() => remove(c)}><Trash2 size={16} /></button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="library-empty">
          <div className="empty-art"><FolderHeart size={28} /></div>
          <h3>{creatives.length ? 'No creatives match' : 'Nothing here just yet'}</h3>
          <p>{!user ? 'Your saved creatives will show up here after you sign in.' : creatives.length ? 'Try another search, folder or tool.' : 'Create and save something great to see it here.'}</p>
          <button className="secondary" onClick={() => go('script')}>Explore AI tools <ArrowRight size={15} /></button>
        </div>
      )}
    </>
  )
}
