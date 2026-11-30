import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import QRCode from 'qrcode'
import { createApp } from './app.js'
import { DEMO, HOST, MODEL, PORT, ROOT, engineName } from './config.js'
import { seedDemo } from './seed.js'

const WIFI = /wi-?fi|wlan|wireless|sans fil/i

/** This computer's addresses on the local network (Wi-Fi first), for phone mode. */
function lanAddresses() {
  const out = []
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) out.push({ name, address: a.address })
    }
  }
  return out.sort((a, b) => Number(WIFI.test(b.name)) - Number(WIFI.test(a.name))).map((a) => a.address)
}

seedDemo()
const app = createApp()
const phoneMode = HOST === '0.0.0.0'
if (phoneMode) {
  const urls = lanAddresses().map((ip) => `http://${ip}:${PORT}`)
  const qr = urls[0] ? await QRCode.toString(urls[0], { type: 'svg', margin: 1, color: { dark: '#172722', light: '#ffffff' } }) : null
  app.locals.phone = { urls, qr }
}

app.listen(PORT, HOST, async () => {
  const built = fs.existsSync(path.join(ROOT, 'dist'))
  const engine = engineName() === 'claude' ? `Claude (${MODEL})` : 'offline template engine (no API key set)'
  console.log(`\n  AdGenius API ready on http://localhost:${PORT}`)
  if (built) console.log(`  Open the app:  http://localhost:${PORT}`)
  console.log(`  Writing with:  ${engine}`)
  console.log(`  Demo account:  ${DEMO.email} / ${DEMO.password}\n`)
  if (!phoneMode) return
  const { urls } = app.locals.phone
  if (!urls.length) {
    console.log('  Phone mode: no Wi-Fi address found. Connect this computer to Wi-Fi.\n')
    return
  }
  console.log('  PHONE MODE: on a phone connected to the same Wi-Fi, open')
  urls.forEach((u) => console.log(`     ${u}`))
  console.log('  or scan this QR code with the phone camera:\n')
  console.log(await QRCode.toString(urls[0], { type: 'terminal', small: true }))
  console.log('  Anyone on this Wi-Fi can open AdGenius while phone mode is running.\n')
})
