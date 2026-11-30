// Draws one frame of the ad video on a canvas. Pure function of time: the same t always gives the same frame,
// so the preview and the exported file match exactly.
import { isRtl, sceneAt, totalDuration } from './scenes'

export const FORMATS = {
  '9:16': { w: 1080, h: 1920, label: 'Vertical 9:16 · Reels, TikTok, Stories' },
  '1:1': { w: 1080, h: 1080, label: 'Square 1:1 · Feed' },
  '16:9': { w: 1920, h: 1080, label: 'Horizontal 16:9 · YouTube' },
}

export const THEMES = {
  studio: { name: 'Studio green', bg: ['#14261f', '#24402f'], text: '#ffffff', muted: '#b9cdbf', accent: '#b9ef69', accentInk: '#1b2e22', blob: ['#b9ef6933', '#5fb3a033'] },
  sunset: { name: 'Sunset', bg: ['#ff7a59', '#c2306b'], text: '#ffffff', muted: '#ffe1d6', accent: '#ffe066', accentInk: '#5a1f2d', blob: ['#ffe06644', '#ffffff22'] },
  clean: { name: 'Clean white', bg: ['#f8f6f1', '#ece7dc'], text: '#1d2522', muted: '#6f7a74', accent: '#1f6f5c', accentInk: '#ffffff', blob: ['#1f6f5c1f', '#e8890c1f'] },
  night: { name: 'Night', bg: ['#14122b', '#3b2a6b'], text: '#ffffff', muted: '#c8c1ea', accent: '#ff8fd0', accentInk: '#2b1240', blob: ['#ff8fd033', '#6fd3ff2a'] },
}

const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)
const FONT = '"Manrope", "DM Sans", "Segoe UI", Tahoma, Arial, sans-serif'

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Breaks words into lines that fit maxWidth at the current font. */
function wrap(ctx, words, maxWidth) {
  const lines = []
  let line = []
  for (const w of words) {
    const test = [...line, w].join(' ')
    if (line.length && ctx.measureText(test).width > maxWidth) { lines.push(line); line = [w] } else line.push(w)
  }
  if (line.length) lines.push(line)
  return lines
}

/** Largest font size (within bounds) for which the text fits the box. */
function fitText(ctx, words, box, max, min, weight) {
  for (let size = max; size >= min; size -= 4) {
    ctx.font = `${weight} ${size}px ${FONT}`
    const lines = wrap(ctx, words, box.w)
    if (lines.length * size * 1.22 <= box.h) return { size, lines }
  }
  ctx.font = `${weight} ${min}px ${FONT}`
  return { size: min, lines: wrap(ctx, words, box.w) }
}

function drawBackground(ctx, W, H, t, th) {
  const g = ctx.createLinearGradient(0, 0, W * (0.6 + 0.2 * Math.sin(t / 6)), H)
  g.addColorStop(0, th.bg[0])
  g.addColorStop(1, th.bg[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // Two slow, soft blobs for depth.
  th.blob.forEach((c, i) => {
    const x = W * (0.25 + 0.5 * i + 0.12 * Math.sin(t / (3 + i) + i))
    const y = H * (0.25 + 0.45 * i + 0.08 * Math.cos(t / (4 + i)))
    const r = Math.max(W, H) * 0.45
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, c)
    rg.addColorStop(1, 'transparent')
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, W, H)
  })
}

function drawImage(ctx, img, box, local, duration, th) {
  const k = 1 + 0.06 * (local / duration) // slow push-in
  const r = Math.min(box.w, box.h) * 0.06
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,.28)'
  ctx.shadowBlur = 50
  ctx.shadowOffsetY = 18
  roundRect(ctx, box.x, box.y, box.w, box.h, r)
  ctx.fillStyle = th.bg[0]
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRect(ctx, box.x, box.y, box.w, box.h, r)
  ctx.clip()
  const s = Math.max(box.w / img.width, box.h / img.height) * k
  const w = img.width * s
  const h = img.height * s
  ctx.drawImage(img, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h)
  ctx.restore()
}

function drawChip(ctx, text, x, y, th, scale, rtl) {
  ctx.font = `800 ${Math.round(30 * scale)}px ${FONT}`
  const label = rtl ? text : text.toUpperCase()
  const w = ctx.measureText(label).width + 44 * scale
  const h = 58 * scale
  roundRect(ctx, x - w / 2, y, w, h, h / 2)
  ctx.fillStyle = th.accent
  ctx.fill()
  ctx.fillStyle = th.accentInk
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x, y + h / 2 + 1)
}

/** Caption with words revealed over the first 70% of the scene; the newest word is highlighted. */
function drawCaption(ctx, text, box, local, duration, th, opts) {
  const rtl = isRtl(text)
  const words = text.split(/\s+/).filter(Boolean)
  const { size, lines } = fitText(ctx, words, box, opts.max, opts.min, opts.weight)
  const shown = Math.ceil(words.length * Math.min(1, local / Math.max(0.6, duration * 0.7)))
  const lineH = size * 1.22
  let y = box.y + (box.h - lines.length * lineH) / 2 + lineH / 2
  let count = 0
  ctx.textBaseline = 'middle'
  ctx.direction = rtl ? 'rtl' : 'ltr'
  ctx.textAlign = 'left'
  const space = ctx.measureText(' ').width
  for (const line of lines) {
    const widths = line.map((w) => ctx.measureText(w).width)
    const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1)
    let x = rtl ? box.x + (box.w + total) / 2 : box.x + (box.w - total) / 2
    line.forEach((w, i) => {
      count++
      if (count <= shown) {
        const isNew = count === shown && local < duration * 0.7
        if (isNew) {
          roundRect(ctx, (rtl ? x - widths[i] : x) - 10, y - size * 0.58, widths[i] + 20, size * 1.12, size * 0.2)
          ctx.fillStyle = th.accent
          ctx.fill()
        }
        ctx.fillStyle = isNew ? th.accentInk : th.text
        ctx.textAlign = rtl ? 'right' : 'left'
        ctx.fillText(w, x, y)
      }
      x += rtl ? -(widths[i] + space) : widths[i] + space
    })
    y += lineH
  }
  ctx.direction = 'ltr'
}

function drawProgress(ctx, W, H, scenes, t, th, scale) {
  const pad = 48 * scale
  const gap = 10 * scale
  const w = (W - pad * 2 - gap * (scenes.length - 1)) / scenes.length
  let start = 0
  scenes.forEach((s, i) => {
    const x = pad + i * (w + gap)
    const p = Math.min(1, Math.max(0, (t - start) / s.duration))
    ctx.fillStyle = 'rgba(255,255,255,.25)'
    roundRect(ctx, x, pad, w, 8 * scale, 4 * scale); ctx.fill()
    if (p > 0) { ctx.fillStyle = th.accent; roundRect(ctx, x, pad, Math.max(8 * scale, w * p), 8 * scale, 4 * scale); ctx.fill() }
    start += s.duration
  })
}

export function drawFrame(ctx, t, project, assets = {}) {
  const { w: W, h: H } = FORMATS[project.format] || FORMATS['9:16']
  const th = THEMES[project.theme] || THEMES.studio
  const scenes = project.scenes
  const scale = Math.min(W, H) / 1080
  ctx.save()
  drawBackground(ctx, W, H, t, th)
  if (!scenes.length) { ctx.restore(); return }
  const total = totalDuration(scenes)
  const { scene, local, index } = sceneAt(scenes, Math.min(t, total - 0.001))
  const d = scene.duration
  const enter = ease(local / 0.45)
  const exit = index === scenes.length - 1 ? 1 : 1 - ease((local - (d - 0.3)) / 0.3)
  const alpha = Math.min(enter, exit)
  const lift = (1 - enter) * 60 * scale

  const img = assets.image
  const portrait = H > W
  const landscape = W > H
  const isCta = scene.kind === 'cta'
  let textBox
  ctx.globalAlpha = alpha
  ctx.translate(0, lift)

  if (img && !isCta) {
    const imgBox = portrait
      ? { x: W * 0.14, y: H * 0.12, w: W * 0.72, h: H * 0.38 }
      : landscape ? { x: W * 0.06, y: H * 0.16, w: W * 0.38, h: H * 0.68 } : { x: W * 0.25, y: H * 0.1, w: W * 0.5, h: H * 0.36 }
    drawImage(ctx, img, imgBox, local, d, th)
    textBox = portrait ? { x: W * 0.08, y: H * 0.57, w: W * 0.84, h: H * 0.3 }
      : landscape ? { x: W * 0.5, y: H * 0.28, w: W * 0.44, h: H * 0.56 } : { x: W * 0.08, y: H * 0.56, w: W * 0.84, h: H * 0.32 }
  } else {
    textBox = { x: W * 0.09, y: H * (portrait ? 0.3 : 0.28), w: W * 0.82, h: H * (portrait ? 0.36 : 0.4) }
  }

  // Scene label chip above the caption (not on the hook, which should feel like a person talking).
  if (project.showLabels && scene.kind !== 'hook' && scene.label) {
    const chipY = textBox.y - 80 * scale
    drawChip(ctx, scene.label, textBox.x + textBox.w / 2, chipY, th, scale, isRtl(scene.label))
  }

  if (isCta) {
    if (img) drawImage(ctx, img, portrait ? { x: W * 0.3, y: H * 0.12, w: W * 0.4, h: H * 0.22 } : { x: W * 0.4, y: H * 0.08, w: W * 0.2, h: H * 0.3 }, local, d, th)
    const box = portrait ? { x: W * 0.08, y: H * 0.38, w: W * 0.84, h: H * 0.26 } : { x: W * 0.12, y: H * 0.42, w: W * 0.76, h: H * 0.26 }
    drawCaption(ctx, scene.text, box, local, d, th, { max: Math.round(84 * scale), min: Math.round(44 * scale), weight: 800 })
    // Pulsing button.
    const pulse = 1 + 0.04 * Math.sin(local * 5)
    const label = project.ctaLabel || 'Shop now'
    ctx.font = `800 ${Math.round(46 * scale)}px ${FONT}`
    const bw = (ctx.measureText(label).width + 110 * scale) * pulse
    const bh = 112 * scale * pulse
    const by = box.y + box.h + 50 * scale
    roundRect(ctx, W / 2 - bw / 2, by, bw, bh, bh / 2)
    ctx.fillStyle = th.accent
    ctx.fill()
    ctx.fillStyle = th.accentInk
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.direction = isRtl(label) ? 'rtl' : 'ltr'
    ctx.fillText(label, W / 2, by + bh / 2 + 2)
    ctx.direction = 'ltr'
    if (project.website) {
      ctx.font = `600 ${Math.round(34 * scale)}px ${FONT}`
      ctx.fillStyle = th.muted
      ctx.fillText(project.website, W / 2, by + bh + 70 * scale)
    }
  } else {
    drawCaption(ctx, scene.text, textBox, local, d, th, { max: Math.round((scene.kind === 'hook' ? 92 : 76) * scale), min: Math.round(40 * scale), weight: scene.kind === 'hook' ? 800 : 700 })
  }
  ctx.restore()

  // Fixed chrome: progress segments and brand name.
  ctx.save()
  drawProgress(ctx, W, H, scenes, t, th, scale)
  if (project.brandName) {
    ctx.font = `800 ${Math.round(36 * scale)}px ${FONT}`
    ctx.fillStyle = th.text
    ctx.globalAlpha = 0.9
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(project.brandName, W / 2, H - 90 * scale)
  }
  ctx.restore()
}
