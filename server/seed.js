// Demo account with a brand kit, a few saved creatives (written by the offline engine) and two weeks of usage.
import { hashPassword } from './auth.js'
import { DEMO } from './config.js'
import { one, run } from './db.js'
import { generate } from './engines/template.js'

const PROJECTS = [
  { tool: 'script', folder: 'Atlas Argan', tags: ['skincare', 'launch'], favorite: 1,
    inputs: { product: 'Atlas Argan Serum', description: 'Lightweight argan oil serum, absorbs in seconds, no greasy feel, cold-pressed in Agadir', audience: 'women aged 25–40', country: 'Morocco', language: 'English', duration: '30 seconds', style: 'UGC', offer: '20% off this week' } },
  { tool: 'copy', folder: 'Atlas Argan', tags: ['skincare', 'darija'], favorite: 0,
    inputs: { product: 'Atlas Argan Serum', description: 'سيروم خفيف بزيت أركان، كيتشرب ف ثواني، ما كيخليش البشرة دهنية', audience: 'البنات من 20 حتى ل 35 عام', country: 'Morocco', language: 'Moroccan Darija', length: 'Medium', offer: 'التوصيل فابور' } },
  { tool: 'flow', folder: 'Atlas Argan', tags: ['video', 'ugc'], favorite: 1,
    inputs: { product: 'Atlas Argan Serum', description: 'Lightweight argan oil serum in an amber glass bottle with a gold dropper', format: '9:16', style: 'UGC', character: 'A Moroccan woman in her late 20s, curly dark hair, linen shirt, warm smile', scene: 'Bright bathroom with zellige tiles, morning sunlight', language: 'Moroccan Darija', duration: '30 seconds' } },
  { tool: 'script', folder: 'Kahwa Coffee', tags: ['food', 'french'], favorite: 0,
    inputs: { product: 'Kahwa Spiced Coffee', description: 'Café torréfié à Fès, mélange d’épices douces, prêt en 2 minutes', audience: 'jeunes actifs pressés', country: 'Morocco', language: 'French', duration: '15 seconds', style: 'Direct Selling', offer: '' } },
  { tool: 'keywords', folder: 'Kahwa Coffee', tags: ['footage'], favorite: 0,
    inputs: { description: 'Spiced coffee roasted in Fes, ready in 2 minutes, for busy mornings', language: 'English' } },
  { tool: 'copy', folder: 'Stride Sneakers', tags: ['fashion'], favorite: 0,
    inputs: { product: 'Stride Everyday Sneakers', description: 'Breathable knit upper, cushioned sole for all-day walking, machine washable', audience: 'city commuters', country: 'Morocco', language: 'English', length: 'Short', offer: 'Free delivery in Morocco' } },
]

const TITLES = { script: 'Video script', copy: 'Ad copy', flow: 'Flow prompt', keywords: 'Footage keywords' }

export function seedDemo({ force = false } = {}) {
  const existing = one('SELECT id FROM users WHERE email = ?', DEMO.email)
  if (existing && !force) return existing.id
  if (existing) run('DELETE FROM users WHERE id = ?', existing.id)
  const brand = { brandName: 'Atlas Naturals', voice: 'Warm, honest and simple. Speaks like a friend, never pushy.', avoid: 'miracle, cure, guaranteed', website: 'atlasnaturals.ma' }
  const { lastInsertRowid } = run('INSERT INTO users (email, name, password_hash, brand) VALUES (?, ?, ?, ?)', DEMO.email, DEMO.name, hashPassword(DEMO.password), JSON.stringify(brand))
  const uid = Number(lastInsertRowid)
  PROJECTS.forEach((p, i) => {
    const content = generate(p.tool, p.inputs, { seed: 100 + i })
    const when = `-${(PROJECTS.length - i) * 2} days`
    run(`INSERT INTO creatives (user_id, title, tool, content, inputs, folder, tags, favorite, engine, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'template', datetime('now', ?), datetime('now', ?))`,
    uid, `${p.inputs.product || 'Kahwa Spiced Coffee'} · ${TITLES[p.tool]}`, p.tool, content, JSON.stringify(p.inputs), p.folder, JSON.stringify(p.tags), p.favorite, when, when)
  })
  // Two weeks of usage for the dashboard chart.
  const tools = ['script', 'script', 'copy', 'copy', 'flow', 'keywords']
  for (let d = 13; d >= 0; d--) {
    const n = (d * 7 + 3) % 5 + (d % 3 === 0 ? 2 : 0)
    for (let k = 0; k < n; k++) {
      run(`INSERT INTO generations (user_id, tool, engine, ms, created_at) VALUES (?, ?, 'template', ?, datetime('now', ?, ?))`,
        uid, tools[(d + k) % tools.length], 900 + ((d * 13 + k * 7) % 9) * 100, `-${d} days`, `-${(k * 47) % 300} minutes`)
    }
  }
  return uid
}
