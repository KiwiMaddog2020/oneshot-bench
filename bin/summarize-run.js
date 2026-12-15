#!/usr/bin/env node
// Summarize a tier run's gate results with exact 95% CIs (Clopper-Pearson).
//
// Usage: node bin/summarize-run.js <runDir> [--pool <earlierRunDir>]
//
// Valid attempt: its helper passed the audit (audit.json) and its gate result is
// PASS or FAIL (UNRESOLVED is a harness limit and is excluded). Strict pass:
// gate PASS and a clean output contract (exactly one fenced block, no prose, SEED
// present, no external assets). For a pooled earlier run, an attempt's
// `<label>-rmap.json` is used when it exists (the r128 mapping), else
// `<label>.json`. Writes <runDir>/summary.json (refuses to overwrite a differing
// file) and prints markdown tables.
'use strict'
const fs = require('fs')
const path = require('path')
const { clopperPearson } = require('./clopper-pearson.js')
const { writeOnce } = require('./oneshot-gate.js')

const TIERS = ['haiku', 'sonnet', 'opus', 'fable']

function auditPassLabels(runDir) {
  const a = JSON.parse(fs.readFileSync(path.join(runDir, 'audit.json'), 'utf8'))
  const ok = new Set()
  for (const h of a.helpers) if (h.audit_pass) ok.add(h.label || `${h.tier}-attempt-${h.attempt}${h.replacement ? 'r' : ''}`)
  return ok
}

function strict(r) {
  return r.gate.result === 'PASS' && r.s1.fenced === true && r.s1.blockCount === 1 && r.s1.proseChars === 0 && r.s3.present && r.s4.externalAssets.length === 0
}

// No external URL of any kind except XML namespaces: no CDN script, no asset.
function zeroDep(r) {
  return r.s4.cdnScripts.length === 0 && r.s4.externalAssets.length === 0
}

function collect(runDir, preferRmap) {
  const ok = auditPassLabels(runDir)
  const gdir = path.join(runDir, 'gate')
  const rows = []
  for (const label of [...ok].sort()) {
    const tier = label.split('-')[0]
    if (!TIERS.includes(tier)) continue
    const f = preferRmap && fs.existsSync(path.join(gdir, label + '-rmap.json')) ? label + '-rmap.json' : label + '.json'
    if (!fs.existsSync(path.join(gdir, f))) { rows.push({ run: path.basename(runDir), label, tier, gate: 'MISSING' }); continue }
    const r = JSON.parse(fs.readFileSync(path.join(gdir, f), 'utf8'))
    rows.push({ run: path.basename(runDir), label, tier, file: f, gate: r.gate.result, strict: strict(r), zeroDep: zeroDep(r), htmlChars: r.s5.htmlChars, cdn: r.s4.cdnScripts })
  }
  return rows
}

function tally(rows) {
  const out = {}
  for (const t of TIERS) {
    const tr = rows.filter(r => r.tier === t)
    const valid = tr.filter(r => r.gate === 'PASS' || r.gate === 'FAIL')
    const pass = valid.filter(r => r.gate === 'PASS').length
    const sp = valid.filter(r => r.strict).length
    // zeroDep is static (no browser needed), so it counts every audited answer
    // with a gate file, UNRESOLVED included.
    const scored = tr.filter(r => r.gate !== 'MISSING')
    const zd = scored.filter(r => r.zeroDep).length
    out[t] = { attempts: tr.length, unresolved: tr.filter(r => r.gate === 'UNRESOLVED').length, missing: tr.filter(r => r.gate === 'MISSING').length, valid: valid.length, pass: clopperPearson(pass, valid.length), strictPass: clopperPearson(sp, valid.length), zeroDep: clopperPearson(zd, scored.length) }
  }
  return out
}

const pct = v => (v == null ? 'n/a' : (100 * v).toFixed(1) + '%')
function table(title, t) {
  const lines = [`### ${title}`, '', '| Tier | Valid | Gate PASS | 95% CI (exact) | Strict PASS | 95% CI (exact) | Unresolved | Zero-dependency | 95% CI (exact) |', '|---|--:|--:|---|--:|---|--:|--:|---|']
  for (const k of TIERS) { const r = t[k]; lines.push(`| ${k} | ${r.valid} | ${r.pass.x}/${r.valid} | ${pct(r.pass.lo)} to ${pct(r.pass.hi)} | ${r.strictPass.x}/${r.valid} | ${pct(r.strictPass.lo)} to ${pct(r.strictPass.hi)} | ${r.unresolved} | ${r.zeroDep.x}/${r.zeroDep.n} | ${pct(r.zeroDep.lo)} to ${pct(r.zeroDep.hi)} |`) }
  return lines.join('\n')
}

if (require.main === module) {
  const args = process.argv.slice(2)
  const runDir = path.resolve(args[0])
  const pool = args.includes('--pool') ? path.resolve(args[args.indexOf('--pool') + 1]) : null
  const rows = collect(runDir, false)
  const primary = tally(rows)
  const doc = { run: path.basename(runDir), rows, primary }
  let md = table('Primary: this run only', primary)
  if (pool) {
    const prow = collect(pool, true)
    doc.pooledWith = path.basename(pool)
    doc.pooledRows = prow
    doc.pooled = tally(rows.concat(prow))
    md += '\n\n' + table(`Secondary: pooled with ${path.basename(pool)}`, doc.pooled)
  }
  console.log(writeOnce(path.join(runDir, 'summary.json'), JSON.stringify(doc, null, 2) + '\n'))
  console.log(md)
}

module.exports = { collect, tally, strict, zeroDep }
