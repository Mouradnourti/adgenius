import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import { checkPassword, clearSession, hashPassword, requireUser, session, setSession } from './auth.js'
import { DEMO, MODEL, ROOT, UPLOAD_DIR, engineName } from './config.js'
import { all, creativeOut, one, run, userOut } from './db.js'
import * as claude from './engines/claude.js'
import * as template from './engines/template.js'

export const TOOLS = ['script', 'copy', 'flow', 'keywords']
const FIELDS = ['product', 'description', 'audience', 'country', 'language', 'duration', 'style', 'offer', 'length', 'format', 'character', 'scene']
const BRAND_FIELDS = ['brandName', 'voice', 'avoid', 'website']
const LIMIT = { generations: 30, windowMs: 10 * 60 * 1000 }
const STREAM_DELAY = Number(process.env.ADGENIUS_STREAM_DELAY ?? 12) // ms between chunks of offline text

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const str = (v, max) => String(v ?? '').trim().slice(0, max)

/** Simple in-memory rate limit per user (or per IP for guests). */
const hits = new Map()
function rateLimited(key) {
  const now = Date.now()
  const list = (hits.get(key) || []).filter((t) => now - t < LIMIT.windowMs)
  if (list.length >= LIMIT.generations) return true
  list.push(now)
  hits.set(key, list)
  return false
}
export function resetRateLimits() {
  hits.clear()
}

function cleanInputs(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out = {}
  for (const k of FIELDS) if (raw[k] != null) out[k] = str(raw[k], k === 'description' ? 6000 : 600)
  return out
}

function cleanBrand(raw = {}) {
  const out = {}
  for (const k of BRAND_FIELDS) out[k] = str(raw[k], 400)
  return out
}

function titleFor(tool, inputs) {
  const names = { script: 'Video script', copy: 'Ad copy', flow: 'Flow prompt', keywords: 'Footage keywords' }
  const base = inputs.product || (inputs.description || '').split(/[.,\n]/)[0].slice(0, 48)
  return base ? `${base} · ${names[tool]}` : names[tool]
}

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' })
    next()
  })
  app.use('/api/uploads', express.json({ limit: '8mb' }))
  app.use(express.json({ limit: '200kb' }))
  app.use(session)

  // ------------------------------------------------------------ status & auth

  app.get('/api/status', (req, res) => {
    const engine = engineName()
    res.json({ engine, model: engine === 'claude' ? MODEL : null, demo: { email: DEMO.email, password: DEMO.password }, phone: req.app.locals.phone || null })
  })

  app.post('/api/auth/signup', (req, res) => {
    const email = str(req.body.email, 200).toLowerCase()
    const password = String(req.body.password || '')
    const name = str(req.body.name, 80)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' })
    if (password.length < 8) return res.status(400).json({ error: 'Use at least 8 characters for your password.' })
    if (one('SELECT id FROM users WHERE email = ?', email)) return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' })
    const { lastInsertRowid } = run('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)', email, name || email.split('@')[0], hashPassword(password))
    setSession(res, Number(lastInsertRowid))
    res.status(201).json({ user: userOut(one('SELECT * FROM users WHERE id = ?', lastInsertRowid)) })
  })

  app.post('/api/auth/login', (req, res) => {
    const user = one('SELECT * FROM users WHERE email = ?', str(req.body.email, 200))
    if (!user || !checkPassword(String(req.body.password || ''), user.password_hash)) {
      return res.status(401).json({ error: 'Email or password is incorrect.' })
    }
    setSession(res, user.id)
    res.json({ user: userOut(user) })
  })

  app.post('/api/auth/logout', (_req, res) => {
    clearSession(res)
    res.json({ ok: true })
  })

  app.get('/api/auth/me', (req, res) => res.json({ user: userOut(req.user) || null }))

  app.patch('/api/auth/me', requireUser, (req, res) => {
    const name = req.body.name != null ? str(req.body.name, 80) : req.user.name
    const brand = req.body.brand ? cleanBrand(req.body.brand) : JSON.parse(req.user.brand)
    run('UPDATE users SET name = ?, brand = ? WHERE id = ?', name, JSON.stringify(brand), req.user.id)
    res.json({ user: userOut(one('SELECT * FROM users WHERE id = ?', req.user.id)) })
  })

  // ------------------------------------------------------------ reference images

  app.post('/api/uploads', requireUser, (req, res) => {
    const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.dataUrl || ''))
    if (!m) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image.' })
    const buf = Buffer.from(m[2], 'base64')
    if (buf.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'The image must be under 5 MB.' })
    // Check the file really is the image type it claims to be.
    const magic = { 'image/png': buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'image/jpeg': buf[0] === 0xff && buf[1] === 0xd8, 'image/webp': buf.subarray(8, 12).toString() === 'WEBP' }
    if (!magic[m[1]]) return res.status(400).json({ error: 'This file is not a valid image.' })
    const id = crypto.randomUUID()
    const file = `${id}.${m[1].split('/')[1].replace('jpeg', 'jpg')}`
    fs.writeFileSync(path.join(UPLOAD_DIR, file), buf)
    run('INSERT INTO uploads (id, user_id, owner, file, mime) VALUES (?, ?, ?, ?, ?)', id, req.user.id, `u:${req.user.id}`, file, m[1])
    res.status(201).json({ id })
  })

  app.get('/api/uploads/:id', requireUser, (req, res) => {
    const up = one('SELECT * FROM uploads WHERE id = ? AND user_id = ?', req.params.id, req.user.id)
    if (!up) return res.status(404).end()
    res.type(up.mime).sendFile(path.join(UPLOAD_DIR, up.file))
  })

  // ------------------------------------------------------------ generation (Server-Sent Events)

  app.post('/api/generate', async (req, res) => {
    const tool = req.body.tool
    const inputs = cleanInputs(req.body.inputs)
    if (!TOOLS.includes(tool) || !inputs) return res.status(400).json({ error: 'Invalid generator request.' })
    if (!inputs.product && !inputs.description) return res.status(400).json({ error: 'Add a product name or description to get started.' })
    if (rateLimited(req.user ? `u:${req.user.id}` : `ip:${req.ip}`)) {
      return res.status(429).json({ error: 'You have generated a lot in a short time. Please wait a few minutes.' })
    }
    let image = null
    if (req.body.imageId) {
      if (!req.user) return res.status(401).json({ error: 'Sign in to use a reference image.' })
      const up = one('SELECT * FROM uploads WHERE id = ? AND user_id = ?', String(req.body.imageId), req.user.id)
      if (!up) return res.status(400).json({ error: 'Reference image not found. Please choose it again.' })
      image = { mime: up.mime, data: fs.readFileSync(path.join(UPLOAD_DIR, up.file)).toString('base64') }
    }
    const brand = req.user ? JSON.parse(req.user.brand || '{}') : {}

    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' })
    let closed = false
    res.on('close', () => { closed = true })
    const send = (event, data) => { if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`) }

    const started = Date.now()
    let engine = engineName()
    let text = ''
    send('start', { engine, model: engine === 'claude' ? MODEL : null })

    if (engine === 'claude') {
      try {
        const it = claude.stream(tool, inputs, { brand, image }, req.app.locals.anthropic)
        let step = await it.next()
        while (!step.done && !closed) {
          text += step.value
          send('delta', { text: step.value })
          step = await it.next()
        }
        if (step.done && step.value?.stopReason === 'refusal') {
          const note = '\n\nAdGenius could not write this one. Try rephrasing the product description.'
          text += note
          send('delta', { text: note })
        }
      } catch (err) {
        console.warn(`Claude unavailable (${err?.constructor?.name || 'Error'}): ${err?.message || err}`)
        if (text) {
          const note = '\n\n(The connection to Claude was lost. Regenerate to try again.)'
          text += note
          send('delta', { text: note })
        } else {
          engine = 'template'
          send('notice', { message: 'Claude is unavailable right now, so this draft was written by the offline engine.' })
          send('start', { engine, model: null })
        }
      }
    }

    if (engine === 'template') {
      text = template.generate(tool, inputs, { seed: Number(req.body.seed) || Date.now(), hasImage: !!image })
      // Stream it a few words at a time so both engines feel the same.
      const parts = text.split(/(\s+)/)
      for (let i = 0; i < parts.length && !closed; i += 6) {
        send('delta', { text: parts.slice(i, i + 6).join('') })
        if (STREAM_DELAY) await sleep(STREAM_DELAY)
      }
    }

    const ms = Date.now() - started
    run('INSERT INTO generations (user_id, tool, engine, ms) VALUES (?, ?, ?, ?)', req.user?.id ?? null, tool, engine, ms)
    send('done', { engine, ms, title: titleFor(tool, inputs) })
    res.end()
  })

  // ------------------------------------------------------------ creative library

  app.get('/api/creatives', requireUser, (req, res) => {
    res.json({ creatives: all('SELECT * FROM creatives WHERE user_id = ? ORDER BY created_at DESC, id DESC', req.user.id).map(creativeOut) })
  })

  app.post('/api/creatives', requireUser, (req, res) => {
    const b = req.body
    if (!TOOLS.includes(b.tool) || !str(b.content, 40000)) return res.status(400).json({ error: 'Nothing to save yet.' })
    const tags = Array.isArray(b.tags) ? b.tags.map((t) => str(t, 40)).filter(Boolean).slice(0, 12) : []
    const { lastInsertRowid } = run(
      'INSERT INTO creatives (user_id, title, tool, content, inputs, folder, tags, engine) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      req.user.id, str(b.title, 140) || titleFor(b.tool, cleanInputs(b.inputs) || {}), b.tool, str(b.content, 40000),
      JSON.stringify(cleanInputs(b.inputs) || {}), str(b.folder, 60) || 'General', JSON.stringify(tags), b.engine === 'claude' ? 'claude' : 'template',
    )
    res.status(201).json({ creative: creativeOut(one('SELECT * FROM creatives WHERE id = ?', lastInsertRowid)) })
  })

  app.patch('/api/creatives/:id', requireUser, (req, res) => {
    const c = one('SELECT * FROM creatives WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id)
    if (!c) return res.status(404).json({ error: 'Creative not found.' })
    const b = req.body
    run('UPDATE creatives SET title = ?, content = ?, folder = ?, tags = ?, favorite = ?, updated_at = datetime(\'now\') WHERE id = ?',
      b.title != null ? str(b.title, 140) || c.title : c.title,
      b.content != null ? str(b.content, 40000) || c.content : c.content,
      b.folder != null ? str(b.folder, 60) || 'General' : c.folder,
      Array.isArray(b.tags) ? JSON.stringify(b.tags.map((t) => str(t, 40)).filter(Boolean).slice(0, 12)) : c.tags,
      b.favorite != null ? (b.favorite ? 1 : 0) : c.favorite, c.id)
    res.json({ creative: creativeOut(one('SELECT * FROM creatives WHERE id = ?', c.id)) })
  })

  app.delete('/api/creatives/:id', requireUser, (req, res) => {
    const r = run('DELETE FROM creatives WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id)
    if (!r.changes) return res.status(404).json({ error: 'Creative not found.' })
    res.json({ ok: true })
  })

  // ------------------------------------------------------------ dashboard numbers

  app.get('/api/stats', requireUser, (req, res) => {
    const uid = req.user.id
    const byTool = Object.fromEntries(TOOLS.map((t) => [t, 0]))
    for (const r of all('SELECT tool, COUNT(*) n FROM generations WHERE user_id = ? GROUP BY tool', uid)) byTool[r.tool] = r.n
    const days = all(`SELECT date(created_at) d, COUNT(*) n FROM generations WHERE user_id = ? AND created_at >= date('now', '-13 days') GROUP BY d`, uid)
    const perDay = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10)
      return { date: d, count: days.find((x) => x.d === d)?.n || 0 }
    })
    const saved = one('SELECT COUNT(*) n, SUM(favorite) f FROM creatives WHERE user_id = ?', uid)
    res.json({ byTool, perDay, total: Object.values(byTool).reduce((a, b) => a + b, 0), saved: saved.n, favorites: saved.f || 0 })
  })

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }))

  // ------------------------------------------------------------ the built web app (npm start)

  const dist = path.join(ROOT, 'dist')
  if (fs.existsSync(dist)) {
    // The service worker and manifest must always be fresh so app updates reach installed phones.
    app.get(['/sw.js', '/manifest.webmanifest'], (_req, res, next) => { res.set('Cache-Control', 'no-cache'); next() })
    app.use(express.static(dist, { index: false, maxAge: '1h' }))
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
  }

  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'This request is too large.' })
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' })
    console.error(err)
    res.status(500).json({ error: 'Something went wrong. Please try again.' })
  })
  return app
}
