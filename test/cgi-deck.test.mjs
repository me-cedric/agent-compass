import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runNode } from './helpers.mjs'

const DIR = 'skills/cgi-deck'
const EXAMPLE = `${DIR}/references/example-deck-fr.json`
const temps = []
test.after(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }) })
const temp = () => { const d = realpathSync(mkdtempSync(join(tmpdir(), 'ac-cgi-deck-'))); temps.push(d); return d }
const build = (json, out) => runNode([`${DIR}/scripts/build.mjs`, json, out])
const check = (json, html, ...flags) => runNode([`${DIR}/scripts/check.mjs`, json, html, ...flags])

test('cgi-deck: the example deck builds to one HTML file that the check accepts', async () => {
  const out = join(temp(), 'deck.html')
  const built = await build(EXAMPLE, out)
  assert.equal(built.code, 0, built.stderr)
  const html = readFileSync(out, 'utf8')
  assert.match(html, /<title>Notre propre moteur IA - proposition<\/title>/)
  assert.ok(html.includes('"type": "metrics"'))
  const checked = await check(EXAMPLE, out)
  assert.equal(checked.code, 0, checked.stdout)
  assert.match(checked.stdout, /passed: 0 errors/)
})

test('cgi-deck: the check fails on an unknown type, a missing closing slide and an em dash', async () => {
  const d = temp()
  const json = join(d, 'deck.json')
  const html = join(d, 'deck.html')
  writeFileSync(json, JSON.stringify({ title: 'T', slides: [{ type: 'hero', title: 'A' }, { type: 'nope', title: 'B \u2014 C' }] }))
  assert.equal((await build(json, html)).code, 0)
  const checked = await check(json, html, '--no-em-dash')
  assert.equal(checked.code, 1)
  for (const text of ['unknown type "nope"', 'closing: true', 'em dash']) assert.ok(checked.stdout.includes(text), text)
})

test('cgi-deck: the build escapes a closing script tag and the title, and refuses an empty deck', async () => {
  const d = temp()
  const json = join(d, 'deck.json')
  const html = join(d, 'deck.html')
  writeFileSync(json, JSON.stringify({ title: 'A <b> & C', slides: [{ type: 'hero', title: 'x </script> y' }] }))
  assert.equal((await build(json, html)).code, 0)
  const out = readFileSync(html, 'utf8')
  assert.ok(out.includes('<title>A &lt;b&gt; &amp; C</title>'))
  assert.ok(!out.includes('x </script> y'))
  writeFileSync(json, JSON.stringify({ slides: [] }))
  assert.equal((await build(json, html)).code, 1)
})
