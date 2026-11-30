// Background music synthesised with the Web Audio API (no audio files, no licences), plus an optional voice-over.

export const MOODS = {
  upbeat: { name: 'Upbeat', bpm: 112, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], kick: true, hat: true },
  calm: { name: 'Calm', bpm: 76, chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], kick: false, hat: false },
  none: { name: 'No music' },
}

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

/** Schedules the music on an AudioContext from `when` for `duration` seconds, into `out`. */
export function scheduleMusic(ac, out, mood, when, duration, level = 0.5) {
  const m = MOODS[mood]
  if (!m?.chords) return () => {}
  const master = ac.createGain()
  master.gain.setValueAtTime(0, when)
  master.gain.linearRampToValueAtTime(level, when + 1)
  master.gain.setValueAtTime(level, Math.max(when + 1, when + duration - 1.5))
  master.gain.linearRampToValueAtTime(0, when + duration)
  master.connect(out)
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 1400
  filter.connect(master)

  const beat = 60 / m.bpm
  const bar = beat * 4
  const nodes = []
  for (let t = 0, i = 0; t < duration; t += bar, i++) {
    const chord = m.chords[i % m.chords.length]
    for (const note of chord) {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.type = 'sawtooth'
      o.frequency.value = hz(note)
      o.detune.value = (note % 3) * 4 - 4
      g.gain.setValueAtTime(0, when + t)
      g.gain.linearRampToValueAtTime(0.05, when + t + 0.3)
      g.gain.linearRampToValueAtTime(0.035, when + t + bar - 0.1)
      g.gain.linearRampToValueAtTime(0, when + t + bar + 0.05)
      o.connect(g).connect(filter)
      o.start(when + t)
      o.stop(when + t + bar + 0.1)
      nodes.push(o)
    }
    // Bass on the root, one octave down.
    const b = ac.createOscillator()
    const bg = ac.createGain()
    b.type = 'triangle'
    b.frequency.value = hz(chord[0] - 12)
    bg.gain.setValueAtTime(0.18, when + t)
    bg.gain.exponentialRampToValueAtTime(0.02, when + t + bar)
    b.connect(bg).connect(master)
    b.start(when + t)
    b.stop(when + t + bar)
    nodes.push(b)
    for (let k = 0; k < 4 && t + k * beat < duration; k++) {
      const at = when + t + k * beat
      if (m.kick) {
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.frequency.setValueAtTime(140, at)
        o.frequency.exponentialRampToValueAtTime(45, at + 0.18)
        g.gain.setValueAtTime(0.5, at)
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.25)
        o.connect(g).connect(master)
        o.start(at)
        o.stop(at + 0.26)
        nodes.push(o)
      }
      if (m.hat) {
        const len = Math.floor(ac.sampleRate * 0.04)
        const buf = ac.createBuffer(1, len, ac.sampleRate)
        const data = buf.getChannelData(0)
        for (let j = 0; j < len; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / len)
        const src = ac.createBufferSource()
        const hp = ac.createBiquadFilter()
        const g = ac.createGain()
        hp.type = 'highpass'
        hp.frequency.value = 7000
        g.gain.value = 0.08
        src.buffer = buf
        src.connect(hp).connect(g).connect(master)
        src.start(at + beat / 2)
        nodes.push(src)
      }
    }
  }
  return () => { nodes.forEach((n) => { try { n.stop() } catch { /* already stopped */ } }); master.disconnect() }
}

export function playVoice(ac, out, buffer, when, offset = 0) {
  if (!buffer || offset >= buffer.duration) return () => {}
  const src = ac.createBufferSource()
  src.buffer = buffer
  src.connect(out)
  src.start(when, offset)
  return () => { try { src.stop() } catch { /* ignore */ } }
}

export async function decodeVoice(file) {
  const ac = new AudioContext()
  try {
    return await ac.decodeAudioData(await file.arrayBuffer())
  } finally {
    ac.close()
  }
}

/** The best format the browser can record: MP4 when supported (Chrome, Edge, Safari), otherwise WebM. */
export function recordingType() {
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
  const type = types.find((t) => window.MediaRecorder?.isTypeSupported?.(t))
  return type ? { mime: type, ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' } : null
}
