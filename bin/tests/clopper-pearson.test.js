'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { clopperPearson, binomCdf } = require('../clopper-pearson.js')

const near = (a, b, eps = 1e-4) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`)

test('binomCdf basics', () => {
  near(binomCdf(0, 1, 0.5), 0.5)
  near(binomCdf(2, 4, 0.5), 11 / 16)
  assert.strictEqual(binomCdf(6, 6, 0.3), 1)
})

test('Clopper-Pearson matches known 95% values', () => {
  // Reference values (exact intervals, as tabulated by R binom.test)
  let r = clopperPearson(6, 6); near(r.lo, 0.5407419); assert.strictEqual(r.hi, 1)
  r = clopperPearson(0, 6); assert.strictEqual(r.lo, 0); near(r.hi, 0.4592581)
  r = clopperPearson(3, 6); near(r.lo, 0.1181172); near(r.hi, 0.8818828)
  r = clopperPearson(9, 9); near(r.lo, 0.6637329)
  r = clopperPearson(5, 10); near(r.lo, 0.1870860); near(r.hi, 0.8129140)
})

test('Clopper-Pearson edge cases', () => {
  assert.deepStrictEqual(clopperPearson(0, 0), { x: 0, n: 0, p: null, lo: 0, hi: 1 })
  assert.throws(() => clopperPearson(4, 3))
})
