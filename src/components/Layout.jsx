import React, { useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, Cpu, Film, FolderHeart, HelpCircle, LayoutGrid, LogIn, LogOut, Menu, Moon, Search, Settings, Smartphone, Sparkles, Sun, X } from 'lucide-react'
import { TOOLS, toolById } from '../tools'

export function initials(user) {
  return (user?.name || user?.email || 'A').trim()[0].toUpperCase()
}

export function EngineBadge({ status, compact = false }) {
  const claude = status.engine === 'claude'
  return (
    <span className={`engine-badge ${claude ? 'claude' : ''}`} title={claude ? `Writing with Claude (${status.model})` : 'No API key set: ads are written by the offline template engine'}>
      <Cpu size={13} /> {claude ? (compact ? 'Claude' : `Claude · ${status.model}`) : (compact ? 'Offline' : 'Offline engine')}
    </span>
  )
}

export function Sidebar({ ctx }) {
  const { page, go, user, creatives, mobileNav, setMobileNav, setModal, signOut, status } = ctx
  return (
    <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
      <div className="brand" onClick={() => go('dashboard')} role="button" tabIndex={0}>
        <div className="brand-mark"><Sparkles size={19} fill="currentColor" /></div>
        <span>AdGenius<span className="brand-dot">.</span></span>
        <button className="mobile-close" aria-label="Close menu" onClick={(e) => { e.stopPropagation(); setMobileNav(false) }}><X size={18} /></button>
      </div>
      <div className="workspace">
        <div className="workspace-icon">{initials(user)}</div>
        <div><strong>{user?.brand?.brandName || 'My workspace'}</strong><small>{user ? 'Local workspace' : 'Guest'}</small></div>
        <ChevronDown size={15} />
      </div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        <button className={`nav-item ${page === 'dashboard' ? 'active' : ''}`} onClick={() => go('dashboard')}><LayoutGrid size={18} /><span>Overview</span></button>
        <button className={`nav-item ${page === 'library' ? 'active' : ''}`} onClick={() => go('library')}><FolderHeart size={18} /><span>Creative Library</span>{creatives.length > 0 && <em>{creatives.length}</em>}</button>
      </nav>
      <div className="nav-label tools-label">AI TOOLS <span>✦</span></div>
      <nav>
        {TOOLS.map((t) => (
          <button key={t.id} className={`nav-item ${page === t.id ? 'active' : ''}`} onClick={() => go(t.id)}><t.icon size={18} /><span>{t.short}</span></button>
        ))}
      </nav>
      <div className="nav-label tools-label">STUDIO <span className="new-pill">NEW</span></div>
      <nav>
        <button className={`nav-item ${page === 'video' ? 'active' : ''}`} onClick={() => go('video')}><Film size={18} /><span>Video Builder</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="side-promo">
          <div className="promo-spark"><Sparkles size={17} /></div>
          <strong>{status.engine === 'claude' ? 'Claude is writing.' : 'Running offline.'}</strong>
          <p>{status.engine === 'claude' ? 'Your ads are written by Claude, streamed live.' : 'Add an Anthropic API key in .env to write with Claude.'}</p>
          <button onClick={() => go('script')}>Start creating <ArrowRight size={14} /></button>
        </div>
        <button className="nav-item bottom-item" onClick={() => setModal({ type: 'phone' })}><Smartphone size={18} /><span>Use on your phone</span>{status.phone?.urls?.length > 0 && <em className="live-dot" title="Phone mode is on" />}</button>
        <button className="nav-item bottom-item" onClick={() => setModal({ type: 'settings' })}><Settings size={18} /><span>Settings &amp; brand kit</span></button>
        <a className="nav-item bottom-item" href="https://github.com/Mouradnourti/adgenius#readme" target="_blank" rel="noreferrer"><HelpCircle size={18} /><span>Help &amp; docs</span></a>
        <div className="side-user">
          <div className="avatar">{initials(user)}</div>
          <div><strong>{user ? user.name : 'Guest'}</strong><small>{user?.email || 'Sign in to save your work'}</small></div>
          <button onClick={() => (user ? signOut() : setModal({ type: 'auth' }))} title={user ? 'Sign out' : 'Sign in'} aria-label={user ? 'Sign out' : 'Sign in'}>{user ? <LogOut size={16} /> : <LogIn size={16} />}</button>
        </div>
      </div>
    </aside>
  )
}

export function Header({ ctx }) {
  const { page, go, theme, setTheme, user, setModal, setMobileNav, setLibrarySearch, status } = ctx
  const [search, setSearch] = useState('')
  const title = toolById(page)?.short || { library: 'Creative Library', video: 'Video Builder' }[page] || 'Overview'
  return (
    <header className="topbar">
      <div className="header-left">
        <button className="icon-button menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={20} /></button>
        <span className="crumb">Workspace</span><ChevronRight size={14} /><strong>{title}</strong>
      </div>
      <div className="header-actions">
        <EngineBadge status={status} />
        <div className="top-search">
          <Search size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your creatives..."
            onKeyDown={(e) => { if (e.key === 'Enter') { setLibrarySearch(search); go('library') } }} aria-label="Search your creatives" />
          <kbd>↵</kbd>
        </div>
        <button className="icon-button" title="Toggle theme" aria-label="Toggle theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
        <div className="header-divider" />
        <button className="header-user" onClick={() => (user ? setModal({ type: 'settings' }) : setModal({ type: 'auth' }))} aria-label="Account">
          <span className="avatar small">{initials(user)}</span><ChevronDown size={14} />
        </button>
      </div>
    </header>
  )
}

export function ToolIcon({ tool, size = 19 }) {
  const Icon = tool.icon
  return <span className={`tool-icon ${tool.color}`}><Icon size={size} strokeWidth={1.8} /></span>
}
