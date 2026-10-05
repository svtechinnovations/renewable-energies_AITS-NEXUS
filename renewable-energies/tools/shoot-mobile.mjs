// Dev-only visual QA helper for real mobile viewports.
//
// Chrome headless enforces a minimum window width (~500px), so `--window-size`
// cannot produce a true narrow viewport. This drives the DevTools Protocol's
// device-metrics override instead, and reports any element that overflows
// horizontally.
//
// Usage:
//   node tools/shoot-mobile.mjs [outDir] [url] [width] [height]

import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const OUT = process.argv[2] ?? '.dsh-shots'
const URL = process.argv[3] ?? 'http://localhost:3000/'
const WIDTH = Number(process.argv[4] ?? 390)
const HEIGHT = Number(process.argv[5] ?? 900)
const PORT = 9344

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
const profile = mkdtempSync(join(tmpdir(), 'shoot-m-'))
const chrome = spawn(
  chromePath,
  [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
  ],
  { stdio: 'ignore' }
)

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function endpoint() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (r.ok) return (await r.json()).webSocketDebuggerUrl
    } catch { /* not up yet */ }
    await sleep(250)
  }
  throw new Error('DevTools endpoint never came up')
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map()
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data)
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id)
        this.pending.delete(m.id)
        m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result)
      }
    })
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id
    const payload = { id, method, params }
    if (sessionId) payload.sessionId = sessionId
    this.ws.send(JSON.stringify(payload))
    return new Promise((res, rej) => this.pending.set(id, { resolve: res, reject: rej }))
  }
}

try {
  const browserWs = await endpoint()
  const ws = await new Promise((resolve, reject) => {
    const s = new WebSocket(browserWs)
    s.addEventListener('open', () => resolve(s))
    s.addEventListener('error', e => reject(new Error(String(e.message))))
  })
  const cdp = new CDP(ws)
  const { targetInfos } = await cdp.send('Target.getTargets')
  const page = targetInfos.find(t => t.type === 'page')
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: page.targetId, flatten: true })
  const S = (m, p) => cdp.send(m, p, sessionId)

  await S('Page.enable')
  await S('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 2, mobile: true,
  })
  await S('Page.navigate', { url: URL })
  await sleep(7000)

  const { result } = await S('Runtime.evaluate', {
    expression: `(() => {
      const vw = document.documentElement.clientWidth
      const bad = []
      document.querySelectorAll('*').forEach(el => {
        if (getComputedStyle(el).position === 'fixed') return
        const r = el.getBoundingClientRect()
        if (r.right > vw + 0.5 || r.left < -0.5) {
          bad.push(el.tagName + '.' + String(el.className).slice(0, 70) +
                   ' L=' + Math.round(r.left) + ' R=' + Math.round(r.right) + ' W=' + Math.round(r.width))
        }
      })
      return JSON.stringify({
        viewportWidth: vw,
        docScrollWidth: document.documentElement.scrollWidth,
        overflowing: bad.slice(0, 15),
      }, null, 2)
    })()`,
    returnByValue: true,
  })
  console.log(result.value)

  const { data } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  const file = join(OUT, `mobile-${WIDTH}.png`)
  writeFileSync(file, Buffer.from(data, 'base64'))
  console.log(`wrote ${file}`)

  ws.close()
} finally {
  chrome.kill()
  await sleep(400)
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* best effort */ }
}
