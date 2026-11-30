// Passwords: scrypt with a random salt. Sessions: an HMAC-signed, httpOnly, SameSite=Strict cookie.
import crypto from 'node:crypto'
import { SECRET } from './config.js'
import { one } from './db.js'

const COOKIE = 'ag_session'
const MAX_AGE = 30 * 24 * 3600 // 30 days

export function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, 32)
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

export function checkPassword(password, stored) {
  const [, salt, hash] = String(stored).split('$')
  if (!salt || !hash) return false
  const test = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 32)
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'))
}

function sign(value) {
  return crypto.createHmac('sha256', SECRET).update(value).digest('base64url')
}

export function setSession(res, userId) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE
  const value = `${userId}.${exp}`
  res.cookie(COOKIE, `${value}.${sign(value)}`, { httpOnly: true, sameSite: 'strict', maxAge: MAX_AGE * 1000, path: '/' })
}

export function clearSession(res) {
  res.clearCookie(COOKIE, { path: '/' })
}

function readCookie(req) {
  const header = req.headers.cookie || ''
  const m = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : ''
}

/** Middleware: sets req.user when the session cookie is valid. */
export function session(req, _res, next) {
  const [id, exp, sig] = readCookie(req).split('.')
  if (id && exp && sig) {
    const expected = sign(`${id}.${exp}`)
    const ok = sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    if (ok && Number(exp) > Date.now() / 1000) req.user = one('SELECT * FROM users WHERE id = ?', Number(id)) || null
  }
  next()
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in first.' })
  next()
}
