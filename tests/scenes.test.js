import assert from 'node:assert/strict'
import test from 'node:test'
import { generate } from '../server/engines/template.js'
import { scenesFromScript, sceneAt, totalDuration } from '../src/video/scenes.js'

const inputs = { product: 'Atlas Argan Serum', description: 'Lightweight argan oil serum, absorbs in seconds', audience: 'women', duration: '30 seconds', style: 'UGC', offer: '20% off this week' }

for (const language of ['English', 'French', 'Moroccan Darija']) {
  test(`a ${language} script becomes timed scenes that add up to its duration`, () => {
    const scenes = scenesFromScript(generate('script', { ...inputs, language }, { seed: 7 }))
    assert.ok(scenes.length >= 4)
    assert.equal(scenes[0].kind, 'hook')
    assert.equal(scenes.at(-1).kind, 'cta')
    assert.equal(totalDuration(scenes), 30)
    assert.ok(!scenes.some((s) => /voice-over|Voix off|النص الكامل|notes|Conseils|نصائح/.test(s.label)), 'summary sections are not scenes')
  })
}

test('a script written by Claude with its own timings is split the same way', () => {
  const scenes = scenesFromScript('## Hook (0–3 s)\nStop scrolling.\n\n## Solution (3–9 s)\n**Meet Kahwa.**\n- Ready in 2 minutes\n\n## Call to action (9–12 s)\nOrder now.\n\n## Full voice-over\nStop scrolling...')
  assert.deepEqual(scenes.map((s) => [s.kind, s.duration]), [['hook', 3], ['solution', 6], ['cta', 3]])
  assert.equal(scenes[1].text, 'Meet Kahwa. Ready in 2 minutes')
})

test('text without headings becomes one scene per paragraph', () => {
  const scenes = scenesFromScript('First idea for the ad.\n\nSecond idea, a little longer than the first one.')
  assert.equal(scenes.length, 2)
  assert.ok(scenes.every((s) => s.duration >= 2))
})

test('sceneAt finds the scene playing at a given time', () => {
  const scenes = [{ duration: 3 }, { duration: 5 }, { duration: 2 }]
  assert.equal(sceneAt(scenes, 0).index, 0)
  assert.equal(sceneAt(scenes, 3.5).index, 1)
  assert.equal(sceneAt(scenes, 3.5).local, 0.5)
  assert.equal(sceneAt(scenes, 99).index, 2)
})
