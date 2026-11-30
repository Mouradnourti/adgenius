// Small client for the AdGenius API (same origin; Vite proxies /api in development).

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}

/**
 * Starts a generation and calls the handlers as Server-Sent Events arrive.
 * Returns an AbortController so the caller can stop it.
 */
export function generate(body, { onStart, onDelta, onNotice, onDone, onError }) {
  const ctrl = new AbortController()
  ;(async () => {
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Generation failed. Please try again.')
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let i
        while ((i = buffer.indexOf('\n\n')) >= 0) {
          const chunk = buffer.slice(0, i)
          buffer = buffer.slice(i + 2)
          const event = /^event: (.*)$/m.exec(chunk)?.[1]
          const data = JSON.parse(/^data: (.*)$/m.exec(chunk)?.[1] || '{}')
          if (event === 'start') onStart?.(data)
          else if (event === 'delta') onDelta?.(data.text)
          else if (event === 'notice') onNotice?.(data.message)
          else if (event === 'done') onDone?.(data)
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') onError?.(err.message || 'Generation failed. Please try again.')
    }
  })()
  return ctrl
}

export function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return reject(new Error('Choose a JPG, PNG or WebP image.'))
    if (file.size > 5 * 1024 * 1024) return reject(new Error('The image must be under 5 MB.'))
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read this image.'))
    reader.readAsDataURL(file)
  })
}
