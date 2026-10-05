// Dev-only visual QA helper.
//
// Drives headless Chrome over the DevTools Protocol to capture clipped,
// full-fidelity screenshots of individual page sections, with scroll-reveal
// animations settled and frozen first so captures are deterministic.
//
// Usage:
//   node tools/shoot.mjs [outDir] [url] [width]
//
// Requires Chrome. Never imported by application code.

import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const OUT = process.argv[2] ?? '.dsh-shots'
const URL = process.argv[3] ?? 'http://localhost:3000/'
const WIDTH = Number(process.argv[4] ?? 1440)
const PORT = 9333

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
]

const chromePath = CHROME_CANDIDATES.find(p => existsSync(p))
if (!chromePath) {
  console.error('No Chrome/Edge binary found.')
  process.exit(1)
}

mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'shoot-profile-'))

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
)

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (res.ok) {
        const info = await res.json()
        return info.webSocketDebuggerUrl
      }
    } catch {
      /* not up yet */
    }
    await sleep(250)
  }
  throw new Error('Chrome DevTools endpoint never came up')
}

class CDP {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
      }
    })
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id
    const payload = { id, method, params }
    if (sessionId) payload.sessionId = sessionId
    this.ws.send(JSON.stringify(payload))
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }))
  }
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    ws.addEventListener('open', () => resolve(ws))
    ws.addEventListener('error', e => reject(new Error('ws error: ' + e.message)))
  })
}

const SECTIONS = [
  { name: 'hero', selector: 'section' },
  { name: 'catalog', selector: '#catalog' },
  { name: 'clients', selector: '#clients' },
  { name: 'reviews', selector: '#reviews' },
]

/** Extra boxes to measure/capture, addressed by selector + occurrence index. */
const EXTRA_MEASURE = [
  { name: 'reviews-left', selector: '#reviews .lg\\:col-span-4', index: 0 },
  { name: 'reviews-right', selector: '#reviews .lg\\:col-span-8', index: 0 },
  { name: 'cta-band', selector: '.rounded-4xl.bg-gradient-to-br', index: 0 },
  { name: 'footer', selector: 'footer', index: 0 },
]

try {
  const browserWs = await getTarget()
  const ws = await connect(browserWs)
  const cdp = new CDP(ws)

  const { targetInfos } = await cdp.send('Target.getTargets')
  const page = targetInfos.find(t => t.type === 'page')
  const { sessionId } = await cdp.send('Target.attachToTarget', {
    targetId: page.targetId,
    flatten: true,
  })

  const S = (method, params) => cdp.send(method, params, sessionId)

  await S('Page.enable')
  await S('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: 1400,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await S('Page.navigate', { url: URL })

  // Wait for the app to hydrate.
  await sleep(6000)

  // Settle scroll reveals: walk the page top to bottom, then return to top.
  await S('Runtime.evaluate', {
    expression: `(async () => {
      const step = window.innerHeight * 0.8
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y)
        await new Promise(r => setTimeout(r, 180))
      }
      window.scrollTo(0, 0)
      await new Promise(r => setTimeout(r, 400))
    })()`,
    awaitPromise: true,
  })

  // Freeze animations so nothing is captured mid-transition, and hide
  // viewport-fixed overlays (their absolute position is meaningless in a
  // clip that extends beyond the visible viewport).
  await S('Runtime.evaluate', {
    expression: `(() => {
      const s = document.createElement('style')
      s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'
      document.head.appendChild(s)
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-revealed'))
      document.querySelectorAll('*').forEach(el => {
        if (getComputedStyle(el).position === 'fixed') el.setAttribute('data-shoot-hide', '')
      })
      const h = document.createElement('style')
      h.textContent = '[data-shoot-hide]{display:none!important}'
      document.head.appendChild(h)
    })()`,
  })
  await sleep(500)

  // Measure each section's border box.
  const { result } = await S('Runtime.evaluate', {
    expression: `JSON.stringify(${JSON.stringify(SECTIONS)}.map(({name, selector}) => {
      let el = null
      try { el = document.querySelector(selector) } catch (e) { el = null }
      if (!el) return { name, found: false }
      const r = el.getBoundingClientRect()
      return { name, found: true, x: r.left + window.scrollX, y: Math.max(0, r.top + window.scrollY), width: r.width, height: r.height }
    }).concat(${JSON.stringify(EXTRA_MEASURE)}.map(({name, selector, index}) => {
      let el = null
      try { el = document.querySelectorAll(selector)[index] } catch (e) { el = null }
      if (!el) return { name, found: false }
      const r = el.getBoundingClientRect()
      return { name, found: true, x: r.left + window.scrollX, y: Math.max(0, r.top + window.scrollY), width: r.width, height: r.height }
    })))`,
    returnByValue: true,
  })

  const found = JSON.parse(result.value)
  const shots = []

  for (const s of found) {
    if (!s.found) {
      console.log(`skip ${s.name} (not found)`)
      continue
    }
    const { data } = await S('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: {
        x: s.x,
        y: s.y,
        width: Math.min(s.width, WIDTH),
        height: s.height,
        scale: 1,
      },
    })
    const file = join(OUT, `section-${s.name}.png`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    shots.push({ ...s, file })
    console.log(`wrote ${file} (${Math.round(s.width)}x${Math.round(s.height)})`)
  }

  // Also capture a mobile viewport of the hero.
  await S('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 1500,
    deviceScaleFactor: 2,
    mobile: true,
  })
  await sleep(900)
  const mobileClip = { x: 0, y: 0, width: 390, height: 1500, scale: 1 }
  const { data: mdata } = await S('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: mobileClip,
  })
  writeFileSync(join(OUT, 'section-mobile-hero.png'), Buffer.from(mdata, 'base64'))
  console.log('wrote mobile hero')

  ws.close()
  console.log('DONE ' + shots.length)
} finally {
  chrome.kill()
  await sleep(400)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {
    /* profile cleanup is best-effort */
  }
}
