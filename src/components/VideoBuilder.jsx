import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Clapperboard, Download, Film, ImagePlus, Mic, Music, Pause, Play, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { decodeVoice, MOODS, playVoice, recordingType, scheduleMusic } from '../video/audio'
import { drawFrame, FORMATS, THEMES } from '../video/renderer'
import { clamp, isRtl, MAX_SCENE, MIN_SCENE, scenesFromScript, totalDuration } from '../video/scenes'

const CTA_DEFAULT = { English: 'Shop now', French: 'Commander', 'Moroccan Darija': 'كوموندي دابا', Arabic: 'اطلب الآن' }
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function loadImage(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(new Error('Choose a JPG, PNG or WebP image.'))
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read this image.'))
    img.src = URL.createObjectURL(file)
  })
}

export default function VideoBuilder({ ctx }) {
  const { user, creatives, videoSource, go, notify } = ctx
  const scripts = useMemo(() => creatives.filter((c) => c.tool === 'script'), [creatives])
  const [sourceId, setSourceId] = useState(videoSource ? 'current' : scripts[0] ? String(scripts[0].id) : 'blank')
  const [scenes, setScenes] = useState([])
  const [format, setFormat] = useState('9:16')
  const [theme, setTheme] = useState('studio')
  const [brandName, setBrandName] = useState(user?.brand?.brandName || '')
  const [website, setWebsite] = useState(user?.brand?.website || '')
  const [ctaLabel, setCtaLabel] = useState('Shop now')
  const [showLabels, setShowLabels] = useState(true)
  const [mood, setMood] = useState('upbeat')
  const [image, setImage] = useState(null) // { img, name }
  const [voice, setVoice] = useState(null) // { buffer, name }
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [render, setRender] = useState(null) // { progress } while rendering, { url, size, ext } when done
  const [error, setError] = useState('')
  const canvasRef = useRef(null)
  const session = useRef(null)
  const type = useMemo(() => recordingType(), [])

  const project = { scenes, format, theme, brandName, website, ctaLabel, showLabels }
  const total = totalDuration(scenes)
  const { w, h } = FORMATS[format]

  // Load scenes from the chosen script.
  useEffect(() => {
    let src = null
    if (sourceId === 'current') src = videoSource
    else if (sourceId !== 'blank') src = scripts.find((c) => String(c.id) === sourceId)
    if (src) {
      setScenes(scenesFromScript(src.content))
      setCtaLabel(CTA_DEFAULT[src.inputs?.language] || 'Shop now')
    } else if (sourceId === 'blank') {
      setScenes([{ label: 'Hook', kind: 'hook', text: 'Write your hook here.', duration: 3 }, { label: 'Call to action', kind: 'cta', text: 'Tap the link to order yours.', duration: 4 }])
    }
    setTime(0)
    setRender(null)
  }, [sourceId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Redraw the still frame whenever something changes (fonts may load late, so redraw once they are ready).
  useEffect(() => {
    if (playing) return
    const c = canvasRef.current
    if (!c) return
    // At 0:00 the first scene is still fading in, so the still preview shows it a moment later.
    const still = time === 0 ? Math.min(1.4, total * 0.5) : time
    const draw = () => drawFrame(c.getContext('2d'), Math.min(still, Math.max(0, total - 0.01)), project, { image: image?.img })
    draw()
    document.fonts?.ready.then(draw)
  })

  useEffect(() => () => stopSession(), []) // eslint-disable-line react-hooks/exhaustive-deps

  function stopSession() {
    const s = session.current
    if (!s) return
    cancelAnimationFrame(s.raf)
    s.stops.forEach((f) => f())
    s.ac.close().catch(() => {})
    session.current = null
  }

  /** Plays the video from `from` seconds; with record=true, also records canvas + audio into a file. */
  async function start({ from = 0, record = false } = {}) {
    stopSession()
    setError('')
    if (!scenes.length) return
    await document.fonts?.ready
    const canvas = canvasRef.current
    const c2d = canvas.getContext('2d')
    const ac = new AudioContext()
    await ac.resume().catch(() => {})
    const mix = ac.createGain()
    mix.connect(ac.destination)
    const when = ac.currentTime + 0.2 - from
    const level = voice ? 0.22 : 0.5
    const stops = [scheduleMusic(ac, mix, mood, when, total, level)]
    if (voice) stops.push(playVoice(ac, mix, voice.buffer, ac.currentTime + 0.2, from))
    const s = { ac, stops, raf: 0 }
    session.current = s

    let recorder = null
    const chunks = []
    if (record) {
      const dest = ac.createMediaStreamDestination()
      mix.connect(dest)
      const stream = canvas.captureStream(30)
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr))
      recorder = new MediaRecorder(stream, { mimeType: type.mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 })
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: type.mime.split(';')[0] })
        setRender({ url: URL.createObjectURL(blob), size: blob.size, ext: type.ext })
        notify('Your video is ready to download.')
      }
      drawFrame(c2d, 0, project, { image: image?.img })
      recorder.start(500)
      setRender({ progress: 0 })
    }
    setPlaying(true)
    // Pictures follow the wall clock (audio starts 0.2 s after this point), so playback never stalls
    // even if the browser keeps the audio context suspended.
    const t0 = performance.now()
    let lastUi = 0
    const tick = () => {
      const t = (performance.now() - t0) / 1000 - 0.2 + from
      drawFrame(c2d, Math.max(0, Math.min(t, total - 0.001)), project, { image: image?.img })
      // Update the controls about 8 times a second, not every frame, to keep the page light while recording.
      if (performance.now() - lastUi > 120) {
        lastUi = performance.now()
        setTime(Math.max(0, Math.min(t, total)))
        if (record) setRender({ progress: Math.max(0, Math.min(1, t / total)) })
      }
      if (t >= total + (record ? 0.25 : 0)) {
        setPlaying(false)
        if (recorder && recorder.state !== 'inactive') recorder.stop()
        stopSession()
        if (!record) setTime(0)
        return
      }
      s.raf = requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }

  function pause() {
    stopSession()
    setPlaying(false)
    if (render && 'progress' in render) setRender(null)
  }

  function updateScene(i, patch) {
    setScenes((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)))
    setRender(null)
  }
  function move(i, dir) {
    setScenes((list) => {
      const next = [...list]
      const [s] = next.splice(i, 1)
      next.splice(i + dir, 0, s)
      return next
    })
  }

  const rendering = render && 'progress' in render
  return (
    <>
      <div className="tool-page-head">
        <div className="eyebrow"><span className="eyebrow-dot" /> VIDEO STUDIO</div>
        <div className="tool-title">
          <span className="tool-icon green"><Film size={23} strokeWidth={1.8} /></span>
          <div><h1>Video Builder</h1><p>Turn a script into a ready-to-post video ad, rendered on your computer.</p></div>
        </div>
      </div>

      <div className="video-layout">
        <section className="form-card video-settings">
          <div className="form-heading"><div><h2>1. Script</h2><p>Each timed part of the script becomes a scene.</p></div></div>
          <label className="field wide">
            <span>Start from</span>
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              {videoSource && <option value="current">The script you just wrote: {videoSource.title}</option>}
              {scripts.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              <option value="blank">Blank: write my own scenes</option>
            </select>
          </label>
          {!videoSource && !scripts.length && (
            <p className="video-hint">No script yet. <button className="text-button" onClick={() => go('script')}>Write one with the Script Generator</button>, or start blank.</p>
          )}

          <div className="scene-list">
            {scenes.map((s, i) => (
              <div className="scene-row" key={i}>
                <div className="scene-row-head">
                  <span className="scene-num">{i + 1}</span>
                  <input className="scene-label" value={s.label} dir="auto" onChange={(e) => updateScene(i, { label: e.target.value })} aria-label={`Scene ${i + 1} label`} />
                  <label className="scene-dur" title="Duration in seconds">
                    <input type="number" min={MIN_SCENE} max={MAX_SCENE} value={s.duration} onChange={(e) => updateScene(i, { duration: clamp(e.target.value) })} aria-label={`Scene ${i + 1} seconds`} /> s
                  </label>
                  <button className="icon-button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={15} /></button>
                  <button className="icon-button" onClick={() => move(i, 1)} disabled={i === scenes.length - 1} aria-label="Move down"><ArrowDown size={15} /></button>
                  <button className="icon-button" onClick={() => setScenes(scenes.filter((_, j) => j !== i))} disabled={scenes.length === 1} aria-label="Delete scene"><Trash2 size={15} /></button>
                </div>
                <textarea rows={2} dir="auto" value={s.text} onChange={(e) => updateScene(i, { text: e.target.value })} aria-label={`Scene ${i + 1} text`} />
                <label className="scene-kind">
                  <input type="checkbox" checked={s.kind === 'cta'} onChange={(e) => updateScene(i, { kind: e.target.checked ? 'cta' : 'text' })} /> Show the button on this scene
                </label>
              </div>
            ))}
          </div>
          <button className="secondary add-scene" onClick={() => setScenes([...scenes, { label: `Scene ${scenes.length + 1}`, kind: 'text', text: '', duration: 3 }])}><Plus size={15} /> Add scene</button>

          <div className="form-heading video-step"><div><h2>2. Look &amp; sound</h2><p>Brand colours, product photo and music.</p></div></div>
          <div className="form-grid">
            <label className="field"><span>Format</span>
              <select value={format} onChange={(e) => { setFormat(e.target.value); setRender(null) }}>{Object.entries(FORMATS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select></label>
            <label className="field"><span>Theme</span>
              <select value={theme} onChange={(e) => { setTheme(e.target.value); setRender(null) }}>{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}</select></label>
            <label className="field"><span>Brand name</span><input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Shown at the bottom" /></label>
            <label className="field"><span>Button text</span><input value={ctaLabel} dir="auto" onChange={(e) => setCtaLabel(e.target.value)} /></label>
            <label className="field"><span>Website (optional)</span><input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="e.g. atlasnaturals.ma" /></label>
            <label className="field"><span>Music</span>
              <select value={mood} onChange={(e) => setMood(e.target.value)}>{Object.entries(MOODS).map(([k, m]) => <option key={k} value={k}>{m.name}</option>)}</select></label>
            <div className="field wide">
              <span>Product photo <small>(optional)</small></span>
              {image ? (
                <div className="upload has-image"><img src={image.img.src} alt="" /><span>{image.name}</span><button className="icon-button" onClick={() => setImage(null)} aria-label="Remove photo"><X size={16} /></button></div>
              ) : (
                <label className="upload"><ImagePlus size={20} /><span>Add a product photo</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { setImage({ img: await loadImage(f), name: f.name }) } catch (err) { setError(err.message) } }} /></label>
              )}
            </div>
            <div className="field wide">
              <span>Voice-over <small>(optional: record it on your phone, then add the file)</small></span>
              {voice ? (
                <div className="upload has-image"><Mic size={20} /><span>{voice.name} · {fmt(voice.buffer.duration)}</span><button className="icon-button" onClick={() => setVoice(null)} aria-label="Remove voice-over"><X size={16} /></button></div>
              ) : (
                <label className="upload"><Mic size={20} /><span>Add an audio file (MP3, M4A, WAV)</span>
                  <input type="file" accept="audio/*" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { setVoice({ buffer: await decodeVoice(f), name: f.name }) } catch { setError('Could not read this audio file.') } }} /></label>
              )}
            </div>
            <label className="scene-kind wide"><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> Show scene labels (Problem, Solution…)</label>
          </div>
          {voice && Math.abs(voice.buffer.duration - total) > 1.5 && (
            <p className="video-hint">The voice-over lasts {fmt(voice.buffer.duration)} and the video {fmt(total)}. Adjust the scene durations so they match.</p>
          )}
        </section>

        <section className="result-card video-preview-card">
          <div className="result-heading">
            <div><div className="section-kicker">3. PREVIEW &amp; EXPORT</div><h2>{rendering ? 'Rendering your video…' : render?.url ? 'Your video is ready' : 'Preview'}</h2>
              <p>{w} × {h} · {fmt(total)} · {scenes.length} scenes{type ? ` · ${type.ext.toUpperCase()}` : ''}</p></div>
          </div>
          <div className={`video-stage f-${format.replace(':', 'x')}`}>
            <canvas ref={canvasRef} width={w} height={h} />
          </div>
          <div className="video-controls">
            <button className="icon-button play" onClick={() => (playing ? pause() : start({ from: time >= total ? 0 : time }))} disabled={rendering || !scenes.length} aria-label={playing ? 'Pause' : 'Play'}>
              {playing && !rendering ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <input type="range" min={0} max={total || 1} step={0.05} value={time} disabled={playing} onChange={(e) => setTime(Number(e.target.value))} aria-label="Position" />
            <span className="video-time">{fmt(time)} / {fmt(total)}</span>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          {!type && <div className="error">This browser cannot record video. Use Chrome, Edge or Safari.</div>}
          {rendering && (
            <div className="render-progress">
              <div className="bar-track"><span style={{ width: `${Math.round(render.progress * 100)}%` }} /></div>
              <small>Recording in real time: keep this tab open and visible. {Math.round(render.progress * 100)}%</small>
            </div>
          )}
          {render?.url && (
            <div className="render-done">
              <video src={render.url} controls playsInline />
              <div>
                <strong>{(render.size / 1024 / 1024).toFixed(1)} MB · {render.ext.toUpperCase()}</strong>
                <small>Ready for Reels, TikTok, Stories or YouTube.</small>
              </div>
            </div>
          )}
          <div className="result-actions">
            {render?.url && <a className="secondary" href={render.url} download={`${(brandName || 'adgenius-video').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.${render.ext}`}><Download size={15} /> Download video</a>}
            <button className="primary" disabled={!type || rendering || !scenes.length} onClick={() => start({ record: true })}>
              {render?.url ? <><RefreshCw size={15} /> Render again</> : <><Clapperboard size={15} /> Render video</>}
            </button>
          </div>
          <p className="form-note"><Music size={13} /> Music is generated in your browser, free to use. Nothing is uploaded: the video is made on your computer.</p>
        </section>
      </div>
      <div className="tip"><Film size={17} /><span><strong>A little tip:</strong> Keep each caption short: 6 to 12 words per scene reads best on a phone. {isRtl(scenes[0]?.text) ? 'Arabic and Darija captions are drawn right to left.' : ''}</span></div>
    </>
  )
}
