#!/usr/bin/env node
// check.mjs — check a deck description and its built HTML without a browser.
//   node check.mjs deck.json deck.html [--no-em-dash]
// Exit 1 on an error. A warning does not fail the check.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const noEm = args.includes('--no-em-dash')
const [jsonPath, htmlPath] = args.filter((a) => !a.startsWith('--'))
if (!jsonPath || !htmlPath) {
  console.error('Usage: node check.mjs deck.json deck.html [--no-em-dash]')
  process.exit(2)
}

const template = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'references', 'template.html'), 'utf8')
const html = readFileSync(htmlPath, 'utf8')
const deck = JSON.parse(readFileSync(jsonPath, 'utf8'))
const types = new Set([...(template.match(/var RENDER = \{([\s\S]*?)\n  \};/)?.[1] ?? '').matchAll(/(\w+):/g)].map((m) => m[1]))
const errors = []
const warnings = []
const slides = deck.slides ?? []

slides.forEach((s, i) => {
  const at = `slide ${i + 1}`
  if (!types.has(s.type) && s.type !== 'hero') errors.push(`${at}: unknown type "${s.type}"`)
  if (!s.title && s.type !== 'hero') warnings.push(`${at}: no title`)
  if (s.type === 'metrics') {
    const m = s.metrics ?? []
    if (m.length < 2 || m.length > 4) warnings.push(`${at}: ${m.length} metrics; use 2 to 4`)
    for (const x of m) if (String(x.value).length > 8) warnings.push(`${at}: metric value "${x.value}" is long; shorten it and put the unit in the label`)
  }
  if (s.type === 'compare') for (const b of s.bars ?? []) if (String(b.display ?? '').length > 10) warnings.push(`${at}: bar display "${b.display}" is long`)
})
if (slides[0]?.type !== 'hero') errors.push('the first slide must be a hero (cover)')
const last = slides[slides.length - 1]
if (last?.type !== 'hero' || !last.closing) errors.push('the last slide must be a hero with closing: true')

const text = JSON.stringify(deck)
const todo = text.match(/\[À compléter[^\]]*\]/g) ?? []
if (todo.length) warnings.push(`${todo.length} placeholder(s) to complete`)
if (noEm && text.includes('\u2014')) errors.push('an em dash is in the deck text')

// The built file must stay self-contained: no network, no storage, no dialog.
const NETWORK = /(?:src|href)=["']?(?:https?:)?\/\/|url\(["']?(?:https?:)?\/\/|@import|<link[^>]+stylesheet/
const CALLS = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|alert|confirm|window\.open)\b|document\.cookie/
const code = html.replace(/<script type="application\/json" id="deck-data">[\s\S]*?<\/script>/, '')
if (NETWORK.test(code)) errors.push('the HTML has a network reference')
if (CALLS.test(code)) errors.push('the HTML uses storage, a request or a dialog')
if (!html.includes(`<title>`)) errors.push('the HTML has no <title>')

console.log(`slides ${slides.length}, types ${[...new Set(slides.map((s) => s.type))].join(', ')}`)
for (const w of warnings) console.log(`warning: ${w}`)
for (const e of errors) console.log(`error: ${e}`)
console.log(errors.length ? `failed: ${errors.length} error(s)` : `passed: 0 errors, ${warnings.length} warning(s)`)
process.exit(errors.length ? 1 : 0)
