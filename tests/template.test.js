import assert from 'node:assert/strict'
import test from 'node:test'
import { benefits, generate } from '../server/engines/template.js'
import { detectCategory } from '../server/engines/categories.js'

const base = { product: 'Atlas Argan Serum', description: 'Lightweight argan oil serum, absorbs in seconds, no greasy feel', audience: 'women aged 25–40', country: 'Morocco', duration: '30 seconds', style: 'UGC', offer: '20% off this week', length: 'Medium', format: '9:16' }

test('benefits are split from the description, including Arabic commas', () => {
  assert.deepEqual(benefits('Light, absorbs fast and smells of argan'), ['Light', 'absorbs fast', 'smells of argan'])
  assert.equal(benefits('سيروم خفيف، كيتشرب ف ثواني، ما كيخليش البشرة دهنية').length, 3)
})

test('products are matched to a category for scenes and keywords', () => {
  assert.equal(detectCategory('argan face serum').id, 'skincare')
  assert.equal(detectCategory('spiced coffee').id, 'food')
  assert.equal(detectCategory('something unusual').id, 'general')
})

for (const language of ['English', 'French', 'Moroccan Darija']) {
  test(`script in ${language}: timed sections, the user's facts, no note`, () => {
    const out = generate('script', { ...base, language }, { seed: 1 })
    assert.match(out, /^## .+\(0–\d+ s\)/m)
    assert.ok(out.includes('Atlas Argan Serum'))
    assert.ok(out.includes('20% off this week'), 'the offer is used as given')
    assert.ok(!out.startsWith('Note:'))
    assert.match(out, /\(\d+–30 s\)/, 'the last beat ends at the requested duration')
  })
}

test('Darija output is written in Arabic letters', () => {
  const out = generate('copy', { ...base, language: 'Moroccan Darija' }, { seed: 2 })
  assert.match(out, /[؀-ۿ]/)
  assert.equal((out.match(/^## /gm) || []).length, 3, 'three angles')
})

test('unsupported languages fall back to English with an honest note', () => {
  const out = generate('script', { ...base, language: 'Swahili' }, { seed: 3 })
  assert.match(out, /^Note: .*Swahili/)
})

test('no offer is invented when none is given', () => {
  for (const tool of ['script', 'copy']) {
    const out = generate(tool, { ...base, offer: '', language: 'English' }, { seed: 4 })
    assert.ok(!/% off|discount|free delivery/i.test(out), tool)
  }
})

test('the seed changes the wording, the same seed repeats it', () => {
  const a = generate('script', { ...base, language: 'English' }, { seed: 10 })
  assert.equal(a, generate('script', { ...base, language: 'English' }, { seed: 10 }))
  const variants = new Set([11, 12, 13, 14, 15].map((seed) => generate('script', { ...base, language: 'English' }, { seed })))
  assert.ok(variants.size > 1)
})

test('Flow prompt: one shot per 8-second clip, format and reference image rules', () => {
  const out = generate('flow', { ...base, language: 'English', format: '16:9' }, { seed: 5, hasImage: true })
  assert.equal((out.match(/^### Shot /gm) || []).length, 4)
  assert.match(out, /16:9 horizontal video/)
  assert.match(out, /reference image/)
  assert.match(out, /No captions/)
})

test('keywords cover English, Arabic and Darija', () => {
  const out = generate('keywords', { description: 'Spiced coffee roasted in Fes' })
  for (const h of ['English search terms', 'Arabic search terms', 'Moroccan Darija search terms', 'Specific scenes']) assert.ok(out.includes(`## ${h}`), h)
})
