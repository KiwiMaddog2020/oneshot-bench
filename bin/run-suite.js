#!/usr/bin/env node
// Runs the deterministic game suite (game/tests, 71 assertions) headless.
// Serves game/ on a local port, serves the three.js CDN script from the npm
// tarball of the same version (the cloud container cannot reach the CDN), and
// prints window.__suiteResult. Exit code 0 only on a full pass.
'use strict'
const http = require('http')
const fs = require('fs')
const path = require('path')
const { installCdnShim, loadPlaywright, LAUNCH_ARGS } = require('./oneshot-gate.js')

const root = path.resolve(__dirname, '..', 'game')
const types = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json' }
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'))
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})

server.listen(0, '127.0.0.1', async () => {
  const host = '127.0.0.1:' + server.address().port
  const { chromium } = loadPlaywright()
  const browser = await chromium.launch({ args: LAUNCH_ARGS })
  let code = 1
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const shim = { shim: [], unresolved: [], aborted: [] }
    await installCdnShim(ctx, shim, m => console.error(m), [host])
    const page = await ctx.newPage()
    page.on('console', m => { if (/^(ERROR|SUITE)/.test(m.text())) console.log(m.text()) })
    await page.goto('http://' + host + '/?test=1&suite=1')
    await page.waitForFunction(() => window.__suiteResult, null, { timeout: 120000 })
    const r = await page.evaluate(() => window.__suiteResult)
    console.log(JSON.stringify({ pass: r.pass, fail: r.fail, total: r.total, world_hash: r.world_hash, ms: r.ms, failures: r.failures }))
    if (shim.unresolved.length) console.log('unresolved CDN requests: ' + shim.unresolved.join(', '))
    code = r.fail === 0 && r.pass === r.total ? 0 : 1
  } catch (e) {
    console.error(e)
  } finally {
    await browser.close()
    server.close()
    process.exit(code)
  }
})
