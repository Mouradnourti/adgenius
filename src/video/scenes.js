// Turns a script into video scenes: one scene per timed beat ("## Hook (0–3 s)").

const KINDS = [
  ['hook', /hook|accroche|البداية/i],
  ['problem', /problem|probl[eè]me|المشكل/i],
  ['solution', /solution|الحل/i],
  ['benefits', /benefit|b[ée]n[ée]fice|المميزات/i],
  ['offer', /offer|offre|العرض/i],
  ['cta', /call to action|appel|الدعوة/i],
]
const SKIP = /full voice-over|voix off|النص الكامل|delivery notes|conseils|نصائح/i

export const MIN_SCENE = 2
export const MAX_SCENE = 15

export function kindOf(label) {
  return KINDS.find(([, re]) => re.test(label))?.[0] || 'text'
}

/** Scenes from a script written by AdGenius (either engine). Falls back to one scene per paragraph. */
export function scenesFromScript(content) {
  const scenes = []
  const parts = String(content || '').split(/^##\s+/m).slice(1)
  for (const part of parts) {
    const [titleLine, ...rest] = part.split('\n')
    if (SKIP.test(titleLine)) continue
    const timing = /\((\d+)\s*[–-]\s*(\d+)\s*s\)/.exec(titleLine)
    const label = titleLine.replace(/\(.*?\)/, '').trim()
    const text = rest.join('\n').replace(/\*\*/g, '').replace(/^\s*-\s+/gm, '').replace(/^#+\s+/gm, '').replace(/\s+/g, ' ').trim()
    if (!text) continue
    const duration = timing ? Number(timing[2]) - Number(timing[1]) : Math.round(text.split(/\s+/).length / 2.5)
    scenes.push({ label, kind: kindOf(label), text, duration: clamp(duration || 3) })
  }
  if (scenes.length) return scenes
  return String(content || '').split(/\n{2,}/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8)
    .map((text, i) => ({ label: `Scene ${i + 1}`, kind: 'text', text, duration: clamp(Math.round(text.split(/\s+/).length / 2.5)) }))
}

export function clamp(d) {
  return Math.min(MAX_SCENE, Math.max(MIN_SCENE, Math.round(Number(d) || 3)))
}

export function totalDuration(scenes) {
  return scenes.reduce((n, s) => n + s.duration, 0)
}

/** The scene playing at time t, with its local time. */
export function sceneAt(scenes, t) {
  let start = 0
  for (let i = 0; i < scenes.length; i++) {
    const end = start + scenes[i].duration
    if (t < end || i === scenes.length - 1) return { index: i, scene: scenes[i], start, local: Math.max(0, t - start) }
    start = end
  }
  return null
}

export const isRtl = (text) => /[؀-ۿ]/.test(text || '')
