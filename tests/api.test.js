import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

// A throwaway data folder and database for this test run.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adgenius-test-'))
process.env.ADGENIUS_DATA_DIR = dir
process.env.ADGENIUS_STREAM_DELAY = '0'
process.env.ADGENIUS_ENGINE = 'template'

const { db } = await import('../server/db.js')
const { createApp, resetRateLimits } = await import('../server/app.js')
const { seedDemo } = await import('../server/seed.js')
const { buildRequest } = await import('../server/engines/claude.js')

let server, base
before(async () => {
  seedDemo()
  const app = createApp()
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', r) })
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

function client() {
  let cookie = ''
  return async (p, { method = 'GET', body } = {}) => {
    const res = await fetch(base + p, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body ? JSON.stringify(body) : undefined })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    const type = res.headers.get('content-type') || ''
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() }
  }
}

function events(sse) {
  return sse.split('\n\n').filter(Boolean).map((c) => ({ event: /^event: (.*)$/m.exec(c)[1], data: JSON.parse(/^data: (.*)$/m.exec(c)[1]) }))
}

test('status reports the offline engine and the demo account', async () => {
  const { data } = await client()('/api/status')
  assert.equal(data.engine, 'template')
  assert.equal(data.demo.email, 'demo@adgenius.test')
})

test('sign up, sign in, wrong password and sign out', async () => {
  const c = client()
  assert.equal((await c('/api/auth/signup', { method: 'POST', body: { email: 'bad', password: 'x' } })).status, 400)
  assert.equal((await c('/api/auth/signup', { method: 'POST', body: { email: 'nadia@example.com', password: 'short' } })).status, 400)
  const signup = await c('/api/auth/signup', { method: 'POST', body: { name: 'Nadia', email: 'nadia@example.com', password: 'longenough1' } })
  assert.equal(signup.status, 201)
  assert.equal((await c('/api/auth/me')).data.user.name, 'Nadia')
  assert.equal((await c('/api/auth/signup', { method: 'POST', body: { email: 'NADIA@example.com', password: 'longenough1' } })).status, 409)
  await c('/api/auth/logout', { method: 'POST' })
  assert.equal((await c('/api/auth/me')).data.user, null)
  assert.equal((await c('/api/auth/login', { method: 'POST', body: { email: 'nadia@example.com', password: 'wrong-one' } })).status, 401)
  assert.equal((await c('/api/auth/login', { method: 'POST', body: { email: 'nadia@example.com', password: 'longenough1' } })).status, 200)
})

test('a forged session cookie is rejected', async () => {
  const res = await fetch(`${base}/api/auth/me`, { headers: { Cookie: 'ag_session=1.9999999999.forged' } })
  assert.equal((await res.json()).user, null)
})

test('guests can generate; the answer streams and ends with done', async () => {
  const { status, data } = await client()('/api/generate', { method: 'POST', body: { tool: 'script', inputs: { product: 'Kahwa', description: 'spiced coffee, ready in 2 minutes', language: 'English', duration: '15 seconds' } } })
  assert.equal(status, 200)
  const ev = events(data)
  assert.equal(ev[0].event, 'start')
  assert.equal(ev[0].data.engine, 'template')
  assert.equal(ev.at(-1).event, 'done')
  const text = ev.filter((e) => e.event === 'delta').map((e) => e.data.text).join('')
  assert.match(text, /## Hook/)
  assert.ok(text.includes('Kahwa'))
})

test('invalid generation requests are refused', async () => {
  const c = client()
  assert.equal((await c('/api/generate', { method: 'POST', body: { tool: 'poem', inputs: { product: 'x' } } })).status, 400)
  assert.equal((await c('/api/generate', { method: 'POST', body: { tool: 'copy', inputs: {} } })).status, 400)
  assert.equal((await c('/api/generate', { method: 'POST', body: { tool: 'flow', inputs: { product: 'x' }, imageId: 'abc' } })).status, 401)
})

test('generation is rate limited', async () => {
  resetRateLimits()
  const c = client()
  const body = { tool: 'keywords', inputs: { description: 'rugs' } }
  for (let i = 0; i < 30; i++) assert.equal((await c('/api/generate', { method: 'POST', body })).status, 200)
  assert.equal((await c('/api/generate', { method: 'POST', body })).status, 429)
  resetRateLimits()
})

test('library: save, list, edit, favorite, delete, and nobody else can see it', async () => {
  const demo = client()
  await demo('/api/auth/login', { method: 'POST', body: { email: 'demo@adgenius.test', password: 'Demo123!' } })
  const before = (await demo('/api/creatives')).data.creatives.length
  assert.ok(before >= 6, 'the demo library is seeded')
  const saved = await demo('/api/creatives', { method: 'POST', body: { tool: 'copy', content: '## Angle 1\nHello', inputs: { product: 'Test' }, folder: 'Tests', tags: ['a', 'b'] } })
  assert.equal(saved.status, 201)
  const id = saved.data.creative.id
  assert.equal(saved.data.creative.title, 'Test · Ad copy')
  const edited = await demo(`/api/creatives/${id}`, { method: 'PATCH', body: { title: 'Renamed', favorite: true } })
  assert.equal(edited.data.creative.title, 'Renamed')
  assert.equal(edited.data.creative.favorite, true)

  const other = client()
  await other('/api/auth/signup', { method: 'POST', body: { email: 'other@example.com', password: 'longenough1' } })
  assert.equal((await other('/api/creatives')).data.creatives.length, 0)
  assert.equal((await other(`/api/creatives/${id}`, { method: 'PATCH', body: { title: 'hacked' } })).status, 404)
  assert.equal((await other(`/api/creatives/${id}`, { method: 'DELETE' })).status, 404)

  assert.equal((await demo(`/api/creatives/${id}`, { method: 'DELETE' })).status, 200)
  assert.equal((await demo('/api/creatives')).data.creatives.length, before)
  assert.equal((await client()('/api/creatives')).status, 401)
})

test('stats count generations per tool and per day', async () => {
  const demo = client()
  await demo('/api/auth/login', { method: 'POST', body: { email: 'demo@adgenius.test', password: 'Demo123!' } })
  const { data } = await demo('/api/stats')
  assert.equal(data.perDay.length, 14)
  assert.equal(data.total, Object.values(data.byTool).reduce((a, b) => a + b, 0))
  assert.ok(data.total > 0)
})

test('uploads accept real images only, and only the owner can read them', async () => {
  const demo = client()
  await demo('/api/auth/login', { method: 'POST', body: { email: 'demo@adgenius.test', password: 'Demo123!' } })
  const fake = await demo('/api/uploads', { method: 'POST', body: { dataUrl: `data:image/png;base64,${Buffer.from('not an image').toString('base64')}` } })
  assert.equal(fake.status, 400)
  const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex')
  const ok = await demo('/api/uploads', { method: 'POST', body: { dataUrl: `data:image/png;base64,${png.toString('base64')}` } })
  assert.equal(ok.status, 201)
  assert.equal((await demo(`/api/uploads/${ok.data.id}`)).status, 200)
  const other = client()
  await other('/api/auth/login', { method: 'POST', body: { email: 'other@example.com', password: 'longenough1' } })
  assert.equal((await other(`/api/uploads/${ok.data.id}`)).status, 404)
})

test('the brand kit is saved on the account', async () => {
  const demo = client()
  await demo('/api/auth/login', { method: 'POST', body: { email: 'demo@adgenius.test', password: 'Demo123!' } })
  const { data } = await demo('/api/auth/me', { method: 'PATCH', body: { brand: { brandName: 'Atlas', voice: 'Calm', avoid: 'cure', website: '', extra: 'ignored' } } })
  assert.deepEqual(data.user.brand, { brandName: 'Atlas', voice: 'Calm', avoid: 'cure', website: '' })
})

test('Claude request: current model, cached system prompt, inputs and brand as data, image block', () => {
  const req = buildRequest('flow', { product: 'Kahwa' }, { brand: { brandName: 'Atlas' }, image: { mime: 'image/png', data: 'AAAA' } })
  assert.equal(req.model, 'claude-opus-5-5')
  assert.deepEqual(req.system[0].cache_control, { type: 'ephemeral' })
  assert.match(req.system[0].text, /Google Flow/)
  assert.match(req.system[0].text, /Never invent claims/)
  assert.equal(req.messages[0].content[0].type, 'image')
  assert.match(req.messages[0].content[1].text, /<brand_kit>[\s\S]*Atlas[\s\S]*<inputs>/)
  assert.deepEqual(req.output_config, { effort: 'medium' })
  assert.equal(req.fallbacks, 'default')
  assert.ok(!('thinking' in req) && !('temperature' in req))
})
