// The Claude path through the API, with a stand-in client: no API key, no network, no cost.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adgenius-claude-'))
process.env.ADGENIUS_DATA_DIR = dir
process.env.ADGENIUS_STREAM_DELAY = '0'
process.env.ADGENIUS_ENGINE = 'claude'

const { db } = await import('../server/db.js')
const { createApp } = await import('../server/app.js')
const { APIError } = await import('../server/engines/claude.js')

function fakeClient({ chunks = [], stopReason = 'end_turn', error = null, failAfter = null } = {}) {
  const requests = []
  return {
    requests,
    beta: {
      messages: {
        stream(req) {
          requests.push(req)
          if (error) throw error
          return {
            async *[Symbol.asyncIterator]() {
              for (let i = 0; i < chunks.length; i++) {
                if (failAfter === i) throw new APIError(500, undefined, 'connection lost', new Headers())
                yield { type: 'content_block_delta', delta: { type: 'text_delta', text: chunks[i] } }
              }
            },
            finalMessage: async () => ({ stop_reason: stopReason }),
          }
        },
      },
    },
  }
}

let server, base, app
before(async () => {
  app = createApp()
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', r) })
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }) })

async function gen(body = { tool: 'script', inputs: { product: 'Kahwa', description: 'spiced coffee' } }) {
  const res = await fetch(`${base}/api/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const ev = (await res.text()).split('\n\n').filter(Boolean).map((c) => ({ event: /^event: (.*)$/m.exec(c)[1], data: JSON.parse(/^data: (.*)$/m.exec(c)[1]) }))
  return { ev, text: ev.filter((e) => e.event === 'delta').map((e) => e.data.text).join('') }
}

test('streams Claude text and reports the model', async () => {
  app.locals.anthropic = fakeClient({ chunks: ['## Hook (0–3 s)\n', 'Kahwa, ready in 2 minutes.'] })
  const { ev, text } = await gen()
  assert.equal(ev[0].data.engine, 'claude')
  assert.equal(ev[0].data.model, 'claude-opus-5-5')
  assert.equal(text, '## Hook (0–3 s)\nKahwa, ready in 2 minutes.')
  assert.equal(ev.at(-1).data.engine, 'claude')
  assert.match(app.locals.anthropic.requests[0].messages[0].content.at(-1).text, /"product": "Kahwa"/)
})

test('an API error before any text falls back to the offline engine, and says so', async () => {
  app.locals.anthropic = fakeClient({ error: new APIError(401, undefined, 'invalid x-api-key', new Headers()) })
  const { ev, text } = await gen()
  assert.ok(ev.some((e) => e.event === 'notice'))
  assert.equal(ev.at(-1).data.engine, 'template')
  assert.match(text, /## Hook/)
})

test('a connection lost mid-answer keeps the text and adds a note, without a second answer', async () => {
  app.locals.anthropic = fakeClient({ chunks: ['## Hook\n', 'First line. ', 'never sent'], failAfter: 2 })
  const { ev, text } = await gen()
  assert.ok(text.startsWith('## Hook\nFirst line.'))
  assert.match(text, /connection to Claude was lost/)
  assert.equal(ev.at(-1).data.engine, 'claude')
})

test('a refusal ends with a clear message', async () => {
  app.locals.anthropic = fakeClient({ chunks: [], stopReason: 'refusal' })
  const { text } = await gen()
  assert.match(text, /could not write this one/)
})
