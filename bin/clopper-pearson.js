'use strict'
// Exact (Clopper-Pearson) two-sided binomial confidence interval, pure JS.
// Bounds come from bisection on the binomial CDF, so no stats library is needed.

function logChoose(n, k) {
  let s = 0
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i)
  return s
}

// P(X <= k) for X ~ Binomial(n, p)
function binomCdf(k, n, p) {
  if (k < 0) return 0
  if (k >= n) return 1
  if (p <= 0) return 1
  if (p >= 1) return 0
  let s = 0
  for (let i = 0; i <= k; i++) s += Math.exp(logChoose(n, i) + i * Math.log(p) + (n - i) * Math.log(1 - p))
  return Math.min(1, s)
}

function bisect(f, lo, hi) {
  // f is monotone decreasing in p; find p with f(p) = 0
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) > 0) lo = mid; else hi = mid
  }
  return (lo + hi) / 2
}

function clopperPearson(x, n, conf = 0.95) {
  if (!Number.isInteger(x) || !Number.isInteger(n) || n < 0 || x < 0 || x > n) throw new Error('bad counts')
  if (n === 0) return { x, n, p: null, lo: 0, hi: 1 }
  const a = (1 - conf) / 2
  // lower: P(X >= x | p) = a  ->  1 - cdf(x-1) - a = 0, increasing in p
  const lo = x === 0 ? 0 : bisect(p => a - (1 - binomCdf(x - 1, n, p)), 0, 1)
  // upper: P(X <= x | p) = a, decreasing in p
  const hi = x === n ? 1 : bisect(p => binomCdf(x, n, p) - a, 0, 1)
  return { x, n, p: x / n, lo, hi }
}

module.exports = { clopperPearson, binomCdf }
