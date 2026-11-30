import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Load .env (KEY=value lines) without a dependency. Real environment variables win.
const envFile = path.join(ROOT, '.env')
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

export const PORT = Number(process.env.PORT || 5180)
// 127.0.0.1: this computer only (default). 0.0.0.0 (or --phone): phone mode, reachable from devices on the same Wi-Fi.
export const HOST = process.env.HOST || (process.argv.includes('--phone') ? '0.0.0.0' : '127.0.0.1')
export const DATA_DIR = process.env.ADGENIUS_DATA_DIR || path.join(ROOT, 'data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
export const MODEL = process.env.ADGENIUS_MODEL || 'claude-opus-5-5'
export const DEMO = { email: 'demo@adgenius.test', password: 'Demo123!', name: 'Salma' }

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

/** Signing key for session cookies: from the environment, or generated once and kept in data/. */
export const SECRET = (() => {
  if (process.env.ADGENIUS_SECRET) return process.env.ADGENIUS_SECRET
  const file = path.join(DATA_DIR, '.secret')
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'))
  return fs.readFileSync(file, 'utf8').trim()
})()

/** "claude" when Anthropic credentials are available (or forced), otherwise the offline "template" engine. */
export function engineName() {
  const forced = (process.env.ADGENIUS_ENGINE || 'auto').toLowerCase()
  if (forced === 'template' || forced === 'claude') return forced
  return process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? 'claude' : 'template'
}
