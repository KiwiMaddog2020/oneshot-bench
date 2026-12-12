#!/usr/bin/env node
/* Run the stage-0 suite in headless Chromium and exit non-zero unless it is green.

   Serves game/ on a free local port, opens ?test=1&suite=1 (the same URL as the
   manual steps in tests/README.md), waits for window.__suiteResult and prints
   it. Needs the `playwright` package with Chromium installed, and network
   access to the three.js CDN the game loads.

   Usage: node game/tests/run-headless.cjs [--timeout-ms 120000]
*/
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const GAME_DIR = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const argTimeout = process.argv.indexOf('--timeout-ms');
const TIMEOUT_MS = argTimeout > 0 ? Number(process.argv[argTimeout + 1]) : 120000;

function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.resolve(GAME_DIR, '.' + (urlPath === '/' ? '/index.html' : urlPath));
    if (!file.startsWith(GAME_DIR + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

(async () => {
  const server = await serve();
  const port = server.address().port;
  // Software WebGL, so the run needs no GPU (CI runners have none).
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let code = 1;
  try {
    const page = await browser.newPage();
    const lines = [];
    page.on('console', (msg) => {
      const text = msg.text();
      if (/^(ERROR |SUITE )/.test(text)) lines.push(text);
    });
    page.on('pageerror', (err) => lines.push(`pageerror ${err.message}`));
    await page.goto(`http://127.0.0.1:${port}/?test=1&suite=1`);
    await page.waitForFunction(() => window.__suiteResult != null, null, { timeout: TIMEOUT_MS, polling: 500 });
    const result = await page.evaluate(() => window.__suiteResult);
    for (const line of lines) console.log(line);
    console.log(JSON.stringify(result));
    code = result.fail === 0 && result.total > 0 ? 0 : 1;
  } catch (err) {
    for (const line of lines) console.error(line);
    console.error('suite did not finish:', err.message);
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(code);
})();
