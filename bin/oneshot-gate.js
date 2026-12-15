#!/usr/bin/env node
// ---------------------------------------------------------------------------
// oneshot-gate.js: script-scored output-contract checks and an automated boot
// gate for one Track 1 response. No model in the loop.
//
// Usage:
//   node bin/oneshot-gate.js <response.md|file.html> --out <dir> [--label name]
//
// Writes <dir>/<label>.json, <label>.html (extracted, from .md input only),
// <label>-t10.png, <label>-t60.png, <label>-i1-{a,b,c}.png. Refuses to overwrite
// any existing file whose content differs (published data is never overwritten).
//
// Rules are fixed by runs/claude-tiers-oneshot-2026-12-13/PREREG.md. Changing a
// threshold here after results exist means a new pre-registration, not an edit.
//
// Needs Playwright with Chromium (pre-installed in the cloud container; set
// NODE_PATH to the global node_modules if require('playwright') fails).
// Public CDNs are served from the npm registry tarball of the same package and
// version, because the container network does not reach the CDNs.
// ---------------------------------------------------------------------------
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFileSync } = require('child_process')

const RULES = Object.freeze({
  viewport: { width: 1280, height: 720 },
  clickCenterAtMs: 3000,
  startButtonAtMs: 4000,
  earlyShotAtMs: 10000,
  observeMs: 60000,
  minOccupiedColors: 12,
  occupiedFraction: 0.0005,
  minLumaStd: 12,
  minCanvasFraction: 0.25,
  seedTopFraction: 0.2,
  i1WaitMs: 1500,
  i1Factor: 2,
  i1Offset: 1.0,
  startWords: ['play', 'start', 'click to play', 'begin', 'enter'],
})

const CDN_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'esm.sh', 'cdn.skypack.dev', 'ga.jspm.io']
const SHIMMABLE = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com']
const ASSET_EXT = /\.(png|jpe?g|gif|webp|bmp|svg|ico|mp3|wav|ogg|m4a|flac|aac|ttf|otf|woff2?|glb|gltf|obj|fbx|mp4|webm|hdr|ktx2?)(\?.*)?$/i
const CDNJS_NPM = { 'three.js': 'three' }

// ---------- pure helpers (unit-tested) ----------

function extractHtml(text) {
  const re = /^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm
  const blocks = []
  let m
  while ((m = re.exec(text)) !== null) blocks.push({ start: m.index, end: m.index + m[0].length, body: m[1] })
  let chosen = null
  let unterminated = false
  if (blocks.length) {
    chosen = blocks.find(b => /<html|<!doctype/i.test(b.body)) || blocks.reduce((a, b) => (b.body.length > a.body.length ? b : a))
  } else {
    const open = /^[ \t]*```[^\n]*\n/m.exec(text)
    if (open) {
      unterminated = true
      chosen = { start: open.index, end: text.length, body: text.slice(open.index + open[0].length) }
    }
  }
  if (chosen) {
    const outside = text.slice(0, chosen.start) + text.slice(chosen.end)
    return { html: chosen.body, fenced: true, blockCount: blocks.length + (unterminated ? 1 : 0), unterminated, proseChars: outside.replace(/\s/g, '').length }
  }
  const s = text.search(/<!doctype|<html/i)
  const html = s >= 0 ? text.slice(s) : text
  return { html, fenced: false, blockCount: 0, unterminated: false, proseChars: (s >= 0 ? text.slice(0, s) : '').replace(/\s/g, '').length }
}

function isClosed(html) {
  return /<\/html>\s*$/i.test(html)
}

function seedCheck(html) {
  const m = /\bSEED\s*[=:]\s*1337\b/.exec(html)
  if (!m) return { present: false, topOfFile: false, firstIndexFraction: null }
  const f = m.index / Math.max(1, html.length)
  return { present: true, topOfFile: f <= RULES.seedTopFraction, firstIndexFraction: +f.toFixed(4) }
}

function classifyUrls(html) {
  const urls = [...new Set(html.match(/https?:\/\/[^\s"'`<>)\\]+/g) || [])]
  const out = { cdnScripts: [], namespaces: [], externalAssets: [] }
  for (const u of urls) {
    let host
    try { host = new URL(u).host } catch { out.externalAssets.push(u); continue }
    if (host === 'www.w3.org') out.namespaces.push(u)
    else if (CDN_HOSTS.includes(host) && !ASSET_EXT.test(u)) out.cdnScripts.push(u)
    else out.externalAssets.push(u)
  }
  return out
}

function imageStats(rgba, width, height) {
  const n = width * height
  const bins = new Map()
  let sum = 0, sum2 = 0
  for (let i = 0; i < n; i++) {
    const r = rgba[4 * i], g = rgba[4 * i + 1], b = rgba[4 * i + 2]
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    bins.set(key, (bins.get(key) || 0) + 1)
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    sum += y; sum2 += y * y
  }
  const minCount = RULES.occupiedFraction * n
  let occupied = 0
  for (const c of bins.values()) if (c >= minCount) occupied++
  const mean = sum / n
  const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean))
  return { occupiedColors: occupied, lumaStd: +std.toFixed(2), lumaMean: +mean.toFixed(2) }
}

function meanAbsDiff(a, b) {
  if (a.length !== b.length) throw new Error('size mismatch')
  let s = 0, k = 0
  for (let i = 0; i < a.length; i += 4) { s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); k += 3 }
  return +(s / k).toFixed(3)
}

function i1Responds(idle, input) {
  return input >= RULES.i1Factor * idle + RULES.i1Offset
}

function rendersVerdict(stats, canvasFraction) {
  return stats.occupiedColors >= RULES.minOccupiedColors && stats.lumaStd >= RULES.minLumaStd && canvasFraction >= RULES.minCanvasFraction
}

// Parse a CDN URL into an npm spec + file path, or null if not shimmable.
function cdnToNpm(u) {
  let url
  try { url = new URL(u) } catch { return null }
  const p = decodeURIComponent(url.pathname)
  if (url.host === 'cdnjs.cloudflare.com') {
    const m = /^\/ajax\/libs\/([^/]+)\/([^/]+)\/(.+)$/.exec(p)
    if (!m) return null
    let version = m[2]
    // Secondary analysis only (PREREG amendment 5): cdnjs r-series folders up
    // to r128 map to npm 0.NNN.0. Off unless ONESHOT_RMAP=1.
    const r = /^r(\d+)$/.exec(version)
    if (r && m[1] === 'three.js' && process.env.ONESHOT_RMAP === '1' && +r[1] <= 128) version = '0.' + r[1] + '.0'
    return { name: CDNJS_NPM[m[1]] || m[1].toLowerCase(), version, file: m[3] }
  }
  let rest
  if (url.host === 'cdn.jsdelivr.net') {
    if (!p.startsWith('/npm/')) return null
    rest = p.slice(5)
  } else if (url.host === 'unpkg.com') {
    rest = p.slice(1)
  } else return null
  const m = /^((?:@[^/]+\/)?[^/@]+)(?:@([^/]+))?(?:\/(.*))?$/.exec(rest)
  if (!m) return null
  return { name: m[1], version: m[2] || 'latest', file: m[3] || '' }
}

function writeOnce(file, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data)
  if (fs.existsSync(file)) {
    const old = fs.readFileSync(file)
    if (Buffer.compare(old, buf) === 0) return 'unchanged'
    throw new Error('refusing to overwrite differing file: ' + file)
  }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, buf)
  return 'written'
}

// ---------- npm-backed CDN shim ----------

const npmCacheDir = process.env.ONESHOT_NPM_CACHE || path.join(os.tmpdir(), 'oneshot-gate-npm')
const packCache = new Map()

function npmPackageDir(name, version) {
  const spec = name + '@' + version
  if (packCache.has(spec)) return packCache.get(spec)
  fs.mkdirSync(npmCacheDir, { recursive: true })
  const key = crypto.createHash('sha1').update(spec).digest('hex').slice(0, 12)
  const dest = path.join(npmCacheDir, key)
  if (!fs.existsSync(path.join(dest, 'package', 'package.json'))) {
    const out = execFileSync('npm', ['pack', spec, '--silent', '--pack-destination', npmCacheDir], { encoding: 'utf8' }).trim().split('\n').pop()
    fs.mkdirSync(dest, { recursive: true })
    execFileSync('tar', ['xzf', path.join(npmCacheDir, out), '-C', dest])
  }
  const dir = path.join(dest, 'package')
  packCache.set(spec, dir)
  return dir
}

function resolveShimFile(spec) {
  const dir = npmPackageDir(spec.name, spec.version)
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  let file = spec.file
  if (!file) file = (typeof pkg.jsdelivr === 'string' && pkg.jsdelivr) || (typeof pkg.unpkg === 'string' && pkg.unpkg) || (typeof pkg.browser === 'string' && pkg.browser) || pkg.main || 'index.js'
  const cands = [file, file.replace(/\.min\.js$/, '.js'), file + '.js']
  for (const c of cands) {
    const f = path.join(dir, c)
    if (f.startsWith(dir) && fs.existsSync(f) && fs.statSync(f).isFile()) return { path: f, resolvedVersion: pkg.version, servedFile: c }
  }
  // cdnjs flattens layouts (three.js/0.160.0/three.min.js is build/three.min.js
  // in the npm tarball): fall back to the shortest path with the same basename.
  const base = path.basename(file)
  const found = []
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p) } else if (e.name === base) found.push(p) } }
  walk(dir)
  if (found.length) {
    found.sort((a, b) => a.length - b.length)
    return { path: found[0], resolvedVersion: pkg.version, servedFile: path.relative(dir, found[0]) }
  }
  return null
}

function contentType(f) {
  const ext = path.extname(f).toLowerCase()
  return { '.js': 'application/javascript', '.mjs': 'application/javascript', '.cjs': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' }[ext] || 'application/octet-stream'
}

// ---------- browser gate ----------

// Serve public-CDN script requests from the npm registry tarball of the same
// package and version; abort every other http(s) request unless `passHosts`
// lists its host (the suite runner passes its own localhost server).
async function installCdnShim(ctx, res, log, passHosts = []) {
  await ctx.route(/^https?:\/\//, async route => {
    const u = route.request().url()
    const host = new URL(u).host
    if (passHosts.includes(host)) return route.continue()
    if (SHIMMABLE.includes(host)) {
      const spec = cdnToNpm(u)
      let hit = null
      try { hit = spec && resolveShimFile(spec) } catch (e) { log('shim error ' + u + ' ' + e.message) }
      if (hit) {
        res.shim.push({ url: u, npm: spec.name + '@' + hit.resolvedVersion, file: hit.servedFile })
        return route.fulfill({ status: 200, contentType: contentType(hit.path), headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(hit.path) })
      }
      res.unresolved.push(u)
      return route.abort()
    }
    if (CDN_HOSTS.includes(host)) res.unresolved.push(u)
    else res.aborted.push(u)
    return route.abort()
  })
}

function loadPlaywright() {
  try { return require('playwright') } catch { return require(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'playwright')) }
}

const LAUNCH_ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']


async function runBrowserGate(htmlFile, outDir, label, log) {
  const { chromium } = loadPlaywright()
  const browser = await chromium.launch({ args: LAUNCH_ARGS })
  const res = { pageErrors: [], consoleErrors: [], shim: [], aborted: [], unresolved: [] }
  try {
    const ctx = await browser.newContext({ viewport: RULES.viewport, deviceScaleFactor: 1 })
    await installCdnShim(ctx, res, log)
    const page = await ctx.newPage()
    const t0 = Date.now()
    const at = ms => Math.max(0, ms - (Date.now() - t0))
    page.on('pageerror', e => res.pageErrors.push({ tMs: Date.now() - t0, message: String(e && e.message || e).slice(0, 500) }))
    page.on('console', m => { if (m.type() === 'error') res.consoleErrors.push({ tMs: Date.now() - t0, text: m.text().slice(0, 500) }) })
    try { await page.goto('file://' + path.resolve(htmlFile), { waitUntil: 'load', timeout: 30000 }) } catch (e) { res.loadError = e.message.slice(0, 300) }
    const cx = RULES.viewport.width / 2, cy = RULES.viewport.height / 2
    await page.waitForTimeout(at(RULES.clickCenterAtMs))
    await page.mouse.click(cx, cy).catch(() => {})
    await page.waitForTimeout(at(RULES.startButtonAtMs))
    res.startButton = await page.evaluate(words => {
      const els = [...document.querySelectorAll('button, a, [role=button], input[type=button], input[type=submit]')]
      for (const el of els) {
        const t = (el.innerText || el.value || '').trim().toLowerCase()
        const r = el.getBoundingClientRect()
        const vis = r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'
        if (vis && words.some(w => t.startsWith(w))) return { text: t.slice(0, 40), x: r.left + r.width / 2, y: r.top + r.height / 2 }
      }
      return null
    }, RULES.startWords).catch(() => null)
    if (res.startButton) await page.mouse.click(res.startButton.x, res.startButton.y).catch(() => {})
    await page.waitForTimeout(at(RULES.earlyShotAtMs))
    const shotEarly = await page.screenshot().catch(() => null)
    await page.waitForTimeout(at(RULES.observeMs))
    const shot60 = await page.screenshot().catch(() => null)
    res.observedMs = Date.now() - t0
    res.pageErrorsInWindow = res.pageErrors.filter(e => e.tMs <= res.observedMs).length
    res.canvasFraction = await page.evaluate(() => {
      let best = 0
      for (const c of document.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(); best = Math.max(best, (Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / (innerWidth * innerHeight)) }
      return +Math.max(0, best).toFixed(3)
    }).catch(() => 0)
    // I2 HUD text
    const txt = await page.evaluate(() => document.body ? document.body.innerText : '').catch(() => '')
    res.i2 = { has1337: /1337/.test(txt), hasFps: /fps/i.test(txt) }
    // I1 input response
    await page.mouse.click(cx, cy).catch(() => {})
    const a = await page.screenshot().catch(() => null)
    await page.waitForTimeout(RULES.i1WaitMs)
    const b = await page.screenshot().catch(() => null)
    await page.keyboard.down('w').catch(() => {})
    await page.waitForTimeout(RULES.i1WaitMs)
    const c = await page.screenshot().catch(() => null)
    await page.keyboard.up('w').catch(() => {})
    const decoder = await ctx.newPage()
    const decode = async buf => buf && decoder.evaluate(async b64 => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0)
      return { w: img.width, h: img.height, d: Array.from(g.getImageData(0, 0, img.width, img.height).data) }
    }, buf.toString('base64'))
    const d60 = await decode(shot60)
    res.stats60 = d60 ? imageStats(d60.d, d60.w, d60.h) : null
    const [da, db, dc] = [await decode(a), await decode(b), await decode(c)]
    if (da && db && dc) {
      const idle = meanAbsDiff(da.d, db.d), input = meanAbsDiff(db.d, dc.d)
      res.i1 = { idle, input, responds: i1Responds(idle, input) }
    } else res.i1 = null
    for (const [n, buf] of [['t10', shotEarly], ['t60', shot60], ['i1-a', a], ['i1-b', b], ['i1-c', c]]) if (buf) writeOnce(path.join(outDir, `${label}-${n}.png`), buf)
  } finally {
    await browser.close()
  }
  return res
}

async function main(argv) {
  const args = argv.slice(2)
  const input = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out' && args[args.indexOf(a) - 1] !== '--label')
  const outDir = args[args.indexOf('--out') + 1]
  if (!input || args.indexOf('--out') < 0) { console.error('usage: oneshot-gate.js <response.md|file.html> --out <dir> [--label name]'); process.exit(2) }
  const label = args.includes('--label') ? args[args.indexOf('--label') + 1] : path.basename(input).replace(/\.[^.]+$/, '')
  const log = m => console.error('[gate ' + label + '] ' + m)
  const text = fs.readFileSync(input, 'utf8')
  const isHtml = /\.html?$/i.test(input)
  const ex = isHtml ? { html: text, fenced: null, blockCount: null, unterminated: null, proseChars: null } : extractHtml(text)
  let htmlFile = input
  if (!isHtml) { htmlFile = path.join(outDir, label + '.html'); writeOnce(htmlFile, ex.html) }
  const report = {
    label, input, rules: RULES, date: new Date().toISOString(), rmap: process.env.ONESHOT_RMAP === '1',
    response: isHtml ? null : { chars: text.length, sha256: crypto.createHash('sha256').update(text).digest('hex') },
    s1: { fenced: ex.fenced, blockCount: ex.blockCount, unterminated: ex.unterminated, proseChars: ex.proseChars },
    s2: { closed: isClosed(ex.html) },
    s3: seedCheck(ex.html),
    s4: classifyUrls(ex.html),
    s5: { htmlChars: ex.html.length, htmlSha256: crypto.createHash('sha256').update(ex.html).digest('hex') },
  }
  if (!report.s2.closed) {
    report.gate = { result: 'FAIL', reason: 'truncated (no closing </html>)', booted: false }
  } else {
    const b = await runBrowserGate(htmlFile, outDir, label, log)
    report.browser = b
    const g1 = b.pageErrorsInWindow === 0 && !b.loadError
    const g2 = !!b.stats60 && rendersVerdict(b.stats60, b.canvasFraction)
    report.g1 = { noFatalError: g1 }
    report.g2 = { renders: g2 }
    if (b.unresolved.length) report.gate = { result: 'UNRESOLVED', reason: 'CDN request not resolvable by the npm shim', booted: true }
    else report.gate = { result: g1 && g2 ? 'PASS' : 'FAIL', reason: [!g1 && 'fatal page error', !g2 && 'render check failed'].filter(Boolean).join('; ') || null, booted: true }
  }
  writeOnce(path.join(outDir, label + '.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ label, gate: report.gate.result, reason: report.gate.reason, htmlChars: report.s5.htmlChars }))
}

module.exports = { installCdnShim, loadPlaywright, LAUNCH_ARGS, RULES, extractHtml, isClosed, seedCheck, classifyUrls, imageStats, meanAbsDiff, i1Responds, rendersVerdict, cdnToNpm, writeOnce }

if (require.main === module) main(process.argv).catch(e => { console.error(e); process.exit(1) })
