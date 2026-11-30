import React, { useEffect, useState } from 'react'
import { ArrowRight, Copy, Film, Globe, Moon, RotateCcw, Save, Sparkles, Sun, X } from 'lucide-react'
import { api } from '../api'
import { plain, Rendered } from '../markup'
import { toolById } from '../tools'
import { EngineBadge } from './Layout'

function Modal({ onClose, className = '', children, label }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        {children}
      </div>
    </div>
  )
}

export function AuthModal({ ctx, message, onClose }) {
  const { setUser, notify, status } = ctx
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e, creds) {
    e?.preventDefault()
    setBusy(true); setError('')
    try {
      const body = creds || (mode === 'login' ? { email, password } : { name, email, password })
      const { user } = await api(mode === 'login' || creds ? '/auth/login' : '/auth/signup', { method: 'POST', body })
      setUser(user)
      notify(`Welcome${user.name ? `, ${user.name}` : ''}!`)
      onClose()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <Modal onClose={onClose} label={mode === 'login' ? 'Sign in' : 'Create account'}>
      <div className="modal-brand"><div className="brand-mark"><Sparkles size={18} /></div> AdGenius<span>.</span></div>
      <h2>{mode === 'login' ? 'Welcome back' : 'Start creating better ads'}</h2>
      <p>{message || (mode === 'login' ? 'Sign in to your creative workspace.' : 'Create an account to keep your ideas together.')}</p>
      <form onSubmit={submit}>
        {mode === 'signup' && <label>Display name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" /></label>}
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
        <label>Password<input type="password" required minLength={mode === 'signup' ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {error && <div className="auth-message" role="alert">{error}</div>}
        <button className="primary modal-submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></button>
      </form>
      {status.demo && mode === 'login' && (
        <button className="demo-button" disabled={busy} onClick={() => submit(null, { email: status.demo.email, password: status.demo.password })}>
          <Sparkles size={15} /> Explore the demo account
        </button>
      )}
      <div className="auth-switch">
        {mode === 'login' ? 'New to AdGenius?' : 'Already have an account?'}{' '}
        <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button>
      </div>
    </Modal>
  )
}

export function SettingsModal({ ctx, onClose }) {
  const { theme, setTheme, rtl, setRtl, user, setUser, notify, signOut, setModal, status } = ctx
  const [name, setName] = useState(user?.name || '')
  const [brand, setBrand] = useState({ brandName: '', voice: '', avoid: '', website: '', ...(user?.brand || {}) })
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const { user: u } = await api('/auth/me', { method: 'PATCH', body: { name, brand } })
      setUser(u)
      notify('Settings saved.')
      onClose()
    } catch (e) { notify(e.message) } finally { setBusy(false) }
  }

  return (
    <Modal onClose={onClose} className="settings-modal" label="Settings">
      <div className="section-kicker">YOUR WORKSPACE</div>
      <h2>Settings</h2>
      <p>Make AdGenius feel like yours.</p>
      <div className="setting-row"><span><strong>Appearance</strong><small>Choose your preferred theme</small></span>
        <button className="secondary" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />} {theme === 'light' ? 'Dark mode' : 'Light mode'}</button></div>
      <div className="setting-row"><span><strong>Reading direction</strong><small>Right-to-left layout for Arabic and Darija</small></span>
        <button className="secondary" onClick={() => setRtl(!rtl)}><Globe size={16} /> {rtl ? 'RTL' : 'LTR'}</button></div>
      <div className="setting-row"><span><strong>AI engine</strong><small>{status.engine === 'claude' ? 'Anthropic API key found' : 'Add ANTHROPIC_API_KEY to .env, then restart'}</small></span><EngineBadge status={status} /></div>
      <div className="setting-row"><span><strong>Account</strong><small>{user?.email || 'Not signed in'}</small></span>
        <button className="secondary" onClick={() => { onClose(); if (user) signOut(); else setModal({ type: 'auth' }) }}>{user ? 'Sign out' : 'Sign in'}</button></div>
      {user && (
        <div className="profile-editor">
          <label>Display name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>
          <div className="brand-kit">
            <div className="brand-kit-head"><strong>Brand kit</strong><small>Claude follows it in every generation; the offline engine ignores it.</small></div>
            <div className="form-grid">
              <label>Brand name<input value={brand.brandName} onChange={(e) => setBrand({ ...brand, brandName: e.target.value })} placeholder="e.g. Atlas Naturals" /></label>
              <label>Website<input value={brand.website} onChange={(e) => setBrand({ ...brand, website: e.target.value })} placeholder="e.g. atlasnaturals.ma" /></label>
            </div>
            <label>Brand voice<input value={brand.voice} onChange={(e) => setBrand({ ...brand, voice: e.target.value })} placeholder="e.g. Warm, honest, never pushy" /></label>
            <label>Words to avoid<input value={brand.avoid} onChange={(e) => setBrand({ ...brand, avoid: e.target.value })} placeholder="e.g. miracle, cure, guaranteed" /></label>
          </div>
          <button className="primary" onClick={save} disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save settings'}</button>
        </div>
      )}
    </Modal>
  )
}

export function EditModal({ ctx, creative, onClose }) {
  const { refresh, notify } = ctx
  const [c, setC] = useState({ ...creative, tagsText: creative.tags.join(', ') })
  async function save() {
    try {
      await api(`/creatives/${c.id}`, { method: 'PATCH', body: { title: c.title, content: c.content, folder: c.folder || 'General', tags: c.tagsText.split(',').map((t) => t.trim()).filter(Boolean) } })
      notify('Creative updated.')
      refresh()
      onClose()
    } catch (e) { notify(e.message) }
  }
  return (
    <Modal onClose={onClose} className="edit-modal" label="Edit creative">
      <div className="section-kicker">CREATIVE LIBRARY</div>
      <h2>Edit creative</h2>
      <label>Title<input value={c.title} onChange={(e) => setC({ ...c, title: e.target.value })} /></label>
      <label>Content<textarea rows={12} dir="auto" value={c.content} onChange={(e) => setC({ ...c, content: e.target.value })} /></label>
      <div className="form-grid">
        <label>Folder<input value={c.folder} onChange={(e) => setC({ ...c, folder: e.target.value })} /></label>
        <label>Tags, comma-separated<input value={c.tagsText} onChange={(e) => setC({ ...c, tagsText: e.target.value })} /></label>
      </div>
      <button className="primary modal-submit" onClick={save}><Save size={16} /> Save changes</button>
    </Modal>
  )
}

export function ViewModal({ ctx, creative: c, onClose }) {
  const { go, setModal, notify, makeVideo } = ctx
  const tool = toolById(c.tool)
  return (
    <Modal onClose={onClose} className="view-modal" label={c.title}>
      <div className="section-kicker">{tool?.short.toUpperCase()}</div>
      <h2>{c.title}</h2>
      <p className="view-meta">{c.folder} · {new Date(c.created_at + 'Z').toLocaleDateString()} · <EngineBadge status={{ engine: c.engine, model: c.engine === 'claude' ? 'Claude' : null }} compact /></p>
      <div className="view-body"><Rendered text={c.content} /></div>
      <div className="result-actions">
        <button className="secondary" onClick={async () => { try { await navigator.clipboard.writeText(plain(c.content)); notify('Copied to the clipboard.') } catch { notify('Could not copy.') } }}><Copy size={15} /> Copy</button>
        <button className="secondary" onClick={() => setModal({ type: 'edit', creative: c })}>Edit</button>
        {c.tool === 'script' && <button className="secondary" onClick={() => { onClose(); makeVideo({ title: c.title, content: c.content, inputs: c.inputs }) }}><Film size={15} /> Make a video</button>}
        <button className="primary" onClick={() => { onClose(); go(c.tool, { inputs: c.inputs }) }}><RotateCcw size={15} /> Reuse inputs</button>
      </div>
    </Modal>
  )
}

export function PhoneModal({ ctx, onClose }) {
  const { status } = ctx
  const phone = status.phone
  const here = window.location.hostname
  const onPhoneAlready = here !== 'localhost' && here !== '127.0.0.1'
  return (
    <Modal onClose={onClose} className="phone-modal" label="Use AdGenius on your phone">
      <div className="section-kicker">MOBILE APP</div>
      <h2>Use AdGenius on your phone</h2>
      {onPhoneAlready ? (
        <p>You're already on the network address. Add AdGenius to your home screen to open it like an app (steps below).</p>
      ) : phone?.urls?.length ? (
        <>
          <p>Phone mode is on. Connect your phone to the <b>same Wi-Fi</b> as this computer, then scan the code with the camera.</p>
          <div className="phone-qr">
            {phone.qr && <div className="qr" dangerouslySetInnerHTML={{ __html: phone.qr }} />}
            <div><small>Or type this address in the phone's browser:</small>{phone.urls.map((u) => <code key={u}>{u}</code>)}</div>
          </div>
        </>
      ) : (
        <div className="phone-off">
          <p>Phone mode is off: AdGenius only answers on this computer right now.</p>
          <ol>
            <li>Close this AdGenius window.</li>
            <li>Double-click <b>Start AdGenius (phone).bat</b> in the AdGenius folder (or run <code>npm run phone</code>).</li>
            <li>If Windows asks whether to allow Node.js on private networks, click <b>Allow</b>.</li>
            <li>Open this window again: the QR code for your phone appears here.</li>
          </ol>
        </div>
      )}
      <div className="install-steps">
        <div><strong>iPhone (Safari)</strong><span>Tap Share <b>⎙</b>, then <b>Add to Home Screen</b>.</span></div>
        <div><strong>Android (Chrome)</strong><span>Tap the menu <b>⋮</b>, then <b>Add to Home screen</b> (or <b>Install app</b>).</span></div>
      </div>
      <p className="phone-note">AdGenius runs on this computer: keep it on and on the same Wi-Fi while you use the phone. To use it anywhere, it can be put online.</p>
    </Modal>
  )
}
