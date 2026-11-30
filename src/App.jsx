import React, { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { api } from './api'
import { DEFAULTS } from './tools'
import { Header, Sidebar } from './components/Layout'
import Dashboard from './components/Dashboard'
import Generator from './components/Generator'
import Library from './components/Library'
import VideoBuilder from './components/VideoBuilder'
import { AuthModal, EditModal, PhoneModal, SettingsModal, ViewModal } from './components/Modals'

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ } },
}

export default function App() {
  // Home-screen shortcuts open a tool directly (?tool=script, ?tool=video).
  const [page, setPage] = useState(() => {
    const tool = new URLSearchParams(window.location.search).get('tool')
    return ['script', 'copy', 'flow', 'keywords', 'video', 'library'].includes(tool) ? tool : 'dashboard'
  })
  const [theme, setTheme] = useState(() => store.get('ag-theme', 'light'))
  const [rtl, setRtl] = useState(() => store.get('ag-rtl', false))
  const [favorites, setFavorites] = useState(() => store.get('ag-favorites', ['script', 'flow']))
  const [status, setStatus] = useState({ engine: 'template' })
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [creatives, setCreatives] = useState([])
  const [stats, setStats] = useState(null)
  const [forms, setForms] = useState(DEFAULTS)
  const [librarySearch, setLibrarySearch] = useState('')
  const [videoSource, setVideoSource] = useState(null) // a script to turn into a video
  const [mobileNav, setMobileNav] = useState(false)
  const [modal, setModal] = useState(null) // { type: 'auth' | 'settings' | 'edit' | 'view', ... }
  const [toast, setToast] = useState('')

  useEffect(() => { document.documentElement.dataset.theme = theme; store.set('ag-theme', theme) }, [theme])
  useEffect(() => { store.set('ag-rtl', rtl) }, [rtl])
  useEffect(() => { store.set('ag-favorites', favorites) }, [favorites])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t) }, [toast])

  const refresh = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([api('/creatives'), api('/stats')])
      setCreatives(c.creatives)
      setStats(s)
    } catch { /* signed out */ }
  }, [])

  useEffect(() => {
    Promise.all([api('/status').catch(() => ({ engine: 'template' })), api('/auth/me').catch(() => ({ user: null }))]).then(([st, me]) => {
      setStatus(st)
      setUser(me.user)
      setReady(true)
    })
  }, [])
  useEffect(() => { if (user) refresh(); else { setCreatives([]); setStats(null) } }, [user, refresh])

  function go(id, opts = {}) {
    setPage(id)
    setMobileNav(false)
    if (opts.inputs) setForms((f) => ({ ...f, [id]: { ...DEFAULTS[id], ...opts.inputs } }))
    window.scrollTo(0, 0)
  }

  async function signOut() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
    setToast('You are signed out.')
  }

  const ctx = {
    page, go, theme, setTheme, rtl, setRtl, favorites, status, user, setUser, creatives, stats, refresh, forms, setForms,
    librarySearch, setLibrarySearch, videoSource,
    makeVideo: (source) => { setVideoSource(source); go('video') }, mobileNav, setMobileNav, setModal, notify: setToast, signOut,
    toggleFavorite: (id) => setFavorites((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id])),
    requireUser: (message) => { if (user) return true; setModal({ type: 'auth', message }); return false },
  }

  return (
    <div className={`app ${rtl ? 'rtl' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
      <Sidebar ctx={ctx} />
      <div className="main-shell">
        <Header ctx={ctx} />
        <main className="main-content">
          {!ready ? <div className="page-loading"><span className="spinner" /></div>
            : page === 'dashboard' ? <Dashboard ctx={ctx} />
            : page === 'library' ? <Library ctx={ctx} />
            : page === 'video' ? <VideoBuilder key={videoSource?.title || 'video'} ctx={ctx} />
            : <Generator key={page} ctx={ctx} />}
        </main>
      </div>
      {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)} />}
      {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
      {modal?.type === 'auth' && <AuthModal ctx={ctx} message={modal.message} onClose={() => setModal(null)} />}
      {modal?.type === 'settings' && <SettingsModal ctx={ctx} onClose={() => setModal(null)} />}
      {modal?.type === 'edit' && <EditModal ctx={ctx} creative={modal.creative} onClose={() => setModal(null)} />}
      {modal?.type === 'phone' && <PhoneModal ctx={ctx} onClose={() => setModal(null)} />}
      {modal?.type === 'view' && <ViewModal ctx={ctx} creative={modal.creative} onClose={() => setModal(null)} />}
    </div>
  )
}
