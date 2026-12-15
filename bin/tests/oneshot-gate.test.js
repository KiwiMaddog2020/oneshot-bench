'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const g = require('../oneshot-gate.js')

test('extractHtml: single fenced block, no prose', () => {
  const r = g.extractHtml('```html\n<!DOCTYPE html><html></html>\n```\n')
  assert.strictEqual(r.fenced, true)
  assert.strictEqual(r.blockCount, 1)
  assert.strictEqual(r.proseChars, 0)
  assert.ok(g.isClosed(r.html))
})

test('extractHtml: prose outside the fence is counted', () => {
  const r = g.extractHtml('Here you go:\n```html\n<html></html>\n```\nEnjoy!')
  assert.strictEqual(r.proseChars, 'Hereyougo:Enjoy!'.length)
})

test('extractHtml: picks the html block among several', () => {
  const r = g.extractHtml('```js\nlet x=1\n```\n```html\n<html><body></body></html>\n```\n')
  assert.match(r.html, /<body>/)
  assert.strictEqual(r.blockCount, 2)
})

test('extractHtml: unterminated fence (truncated reply) keeps the remainder', () => {
  const r = g.extractHtml('```html\n<html><body><script>let a=')
  assert.strictEqual(r.unterminated, true)
  assert.strictEqual(g.isClosed(r.html), false)
})

test('extractHtml: inner backticks inside JS template strings do not end the block', () => {
  const r = g.extractHtml('```html\n<html><script>const s=`a${1}`;</script></html>\n```')
  assert.ok(g.isClosed(r.html))
})

test('extractHtml: raw html with no fence', () => {
  const r = g.extractHtml('<!doctype html><html></html>')
  assert.strictEqual(r.fenced, false)
  assert.ok(g.isClosed(r.html))
})

test('isClosed tolerates trailing whitespace and case', () => {
  assert.ok(g.isClosed('<html></HTML>\n  \n'))
  assert.ok(!g.isClosed('<html></html><!-- x -->'))
})

test('seedCheck: presence and top-of-file fraction', () => {
  const top = 'const SEED = 1337;' + 'x'.repeat(1000)
  assert.deepStrictEqual(g.seedCheck(top).topOfFile, true)
  const late = 'x'.repeat(1000) + '\nSEED=1337'
  assert.strictEqual(g.seedCheck(late).present, true)
  assert.strictEqual(g.seedCheck(late).topOfFile, false)
  assert.strictEqual(g.seedCheck('SEED = 13370').present, false)
  assert.strictEqual(g.seedCheck('{SEED: 1337}').present, true)
})

test('classifyUrls: CDN scripts allowed, assets and other hosts flagged', () => {
  const r = g.classifyUrls('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script><svg xmlns="http://www.w3.org/2000/svg"></svg><img src="https://unpkg.com/x@1/a.png"><a href="https://example.com/x">')
  assert.strictEqual(r.cdnScripts.length, 1)
  assert.strictEqual(r.namespaces.length, 1)
  assert.deepStrictEqual(r.externalAssets.sort(), ['https://example.com/x', 'https://unpkg.com/x@1/a.png'])
})

test('cdnToNpm: cdnjs, jsdelivr, unpkg, scoped', () => {
  assert.deepStrictEqual(g.cdnToNpm('https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js'), { name: 'three', version: '0.160.0', file: 'three.min.js' })
  assert.deepStrictEqual(g.cdnToNpm('https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js'), { name: 'three', version: '0.161.0', file: 'build/three.module.js' })
  assert.deepStrictEqual(g.cdnToNpm('https://unpkg.com/simplex-noise@4.0.1'), { name: 'simplex-noise', version: '4.0.1', file: '' })
  assert.deepStrictEqual(g.cdnToNpm('https://cdn.jsdelivr.net/npm/@scope/pkg@1.2.3/dist/x.js'), { name: '@scope/pkg', version: '1.2.3', file: 'dist/x.js' })
  assert.strictEqual(g.cdnToNpm('https://esm.sh/three'), null)
})

function solid(w, h, rgb) {
  const a = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) { a[4 * i] = rgb[0]; a[4 * i + 1] = rgb[1]; a[4 * i + 2] = rgb[2]; a[4 * i + 3] = 255 }
  return a
}

test('imageStats: a solid frame fails the render rule', () => {
  const s = g.imageStats(solid(64, 64, [10, 20, 30]), 64, 64)
  assert.strictEqual(s.occupiedColors, 1)
  assert.strictEqual(s.lumaStd, 0)
  assert.strictEqual(g.rendersVerdict(s, 1), false)
})

test('imageStats: a varied frame passes, but not without a big canvas', () => {
  const w = 64, h = 64, a = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) { a[4 * i] = (i * 37) % 256; a[4 * i + 1] = (i * 91) % 256; a[4 * i + 2] = (i * 13) % 256; a[4 * i + 3] = 255 }
  const s = g.imageStats(a, w, h)
  assert.ok(s.occupiedColors >= g.RULES.minOccupiedColors)
  assert.ok(s.lumaStd >= g.RULES.minLumaStd)
  assert.strictEqual(g.rendersVerdict(s, 0.9), true)
  assert.strictEqual(g.rendersVerdict(s, 0.1), false)
})

test('meanAbsDiff and i1Responds', () => {
  const a = solid(4, 4, [0, 0, 0]), b = solid(4, 4, [30, 30, 30])
  assert.strictEqual(g.meanAbsDiff(a, a), 0)
  assert.strictEqual(g.meanAbsDiff(a, b), 30)
  assert.strictEqual(g.i1Responds(0, 1.0), true)
  assert.strictEqual(g.i1Responds(5, 10), false)
  assert.strictEqual(g.i1Responds(5, 11), true)
})

test('writeOnce refuses to overwrite a differing file', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-'))
  const f = path.join(d, 'x.txt')
  assert.strictEqual(g.writeOnce(f, 'a'), 'written')
  assert.strictEqual(g.writeOnce(f, 'a'), 'unchanged')
  assert.throws(() => g.writeOnce(f, 'b'), /refusing to overwrite/)
  assert.strictEqual(fs.readFileSync(f, 'utf8'), 'a')
})

test('cdnToNpm: r-series mapping only with ONESHOT_RMAP=1 and only up to r128', () => {
  const u128 = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
  const u160 = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r160/three.min.js'
  const prev = process.env.ONESHOT_RMAP
  delete process.env.ONESHOT_RMAP
  assert.strictEqual(g.cdnToNpm(u128).version, 'r128')
  process.env.ONESHOT_RMAP = '1'
  assert.strictEqual(g.cdnToNpm(u128).version, '0.128.0')
  assert.strictEqual(g.cdnToNpm(u160).version, 'r160')
  if (prev === undefined) delete process.env.ONESHOT_RMAP; else process.env.ONESHOT_RMAP = prev
})
