#!/usr/bin/env node
// build.mjs — put a deck description into the CGI template and write one HTML file.
//   node build.mjs deck.json out.html
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , jsonPath, outPath] = process.argv
if (!jsonPath || !outPath) {
  console.error('Usage: node build.mjs deck.json out.html')
  process.exit(2)
}

const template = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'references', 'template.html'), 'utf8')
const deck = JSON.parse(readFileSync(jsonPath, 'utf8'))
if (!Array.isArray(deck.slides) || deck.slides.length === 0) {
  console.error(`${jsonPath}: "slides" must be a non-empty array`)
  process.exit(1)
}
deck.fontScale ??= 1.12
deck.map ??= { steps: [] }

const OPEN = '<script type="application/json" id="deck-data">'
const a = template.indexOf(OPEN) + OPEN.length
const b = template.indexOf('</script>', a)
if (a < OPEN.length || b < 0) {
  console.error('template.html has no deck-data block')
  process.exit(1)
}
// "</script" inside the JSON would end the data block early.
const json = JSON.stringify(deck, null, 1).replaceAll('</script', '<\\/script')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const out = (template.slice(0, a) + json + template.slice(b)).replace(/<title>.*?<\/title>/, () => `<title>${escape(String(deck.title ?? 'Deck'))}</title>`)

writeFileSync(outPath, out)
console.log(`written ${outPath} ${out.length} chars, ${deck.slides.length} slides`)
