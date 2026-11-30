import fs from 'node:fs'
import path from 'node:path'
import { createApp } from './app.js'
import { DEMO, MODEL, PORT, ROOT, engineName } from './config.js'
import { seedDemo } from './seed.js'

seedDemo()
const app = createApp()
app.listen(PORT, '127.0.0.1', () => {
  const built = fs.existsSync(path.join(ROOT, 'dist'))
  const engine = engineName() === 'claude' ? `Claude (${MODEL})` : 'offline template engine (no API key set)'
  console.log(`\n  AdGenius API ready on http://localhost:${PORT}`)
  if (built && !process.env.VITE_DEV) console.log(`  Open the app:  http://localhost:${PORT}`)
  console.log(`  Writing with:  ${engine}`)
  console.log(`  Demo account:  ${DEMO.email} / ${DEMO.password}\n`)
})
