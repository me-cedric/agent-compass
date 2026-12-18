import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readBy } from '../engine/plan.mjs'
import { runNode } from './helpers.mjs'

const REPO = dirname(dirname(fileURLToPath(import.meta.url)))
const temps = []
test.after(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }) })
const temp = (prefix) => { const d = mkdtempSync(join(tmpdir(), prefix)); temps.push(d); return d }

const compass = temp('ac-providers-')
for (const d of ['bin', 'engine', 'core', 'skills', 'mcp']) cpSync(join(REPO, d), join(compass, d), { recursive: true })
writeFileSync(join(compass, 'package.json'), '{ "version": "1.0.0-test" }\n')
const ac = (root, ...args) => runNode([join(compass, 'bin/ac.mjs'), ...args, '--root', root])
const host = () => { const root = temp('ac-providers-host-'); spawnSync('git', ['init', '-q'], { cwd: root, timeout: 10_000 }); return root }
const has = (root, rel) => existsSync(join(root, rel))

test('readBy: each provider path goes with its readers, and a shared path stays', () => {
  assert.equal(readBy('AGENTS.md', ['claude']), true)
  assert.equal(readBy('.agents/hooks/compass.mjs', ['gemini']), true)
  assert.equal(readBy('CLAUDE.md', ['codex', 'gemini']), false)
  assert.equal(readBy('.claude/rules/stack-x.md', ['copilot']), true, 'Copilot reads .claude/rules/')
  assert.equal(readBy('.claude/settings.json', ['copilot']), false)
  assert.equal(readBy('.agents/skills/a/SKILL.md', ['claude']), false)
  assert.equal(readBy('.agents/skills/a/SKILL.md', ['claude', 'copilot']), false, 'Copilot reads .claude/skills/ then')
  assert.equal(readBy('.agents/skills/a/SKILL.md', ['copilot']), true)
  assert.equal(readBy('.gemini/settings.json', ['claude', 'codex', 'copilot']), false)
  assert.equal(readBy('.vscode/mcp.json', ['copilot']), true)
})

test('init --providers writes only those providers, and sync --providers adds and removes them with no empty file left', async () => {
  const root = host()
  const init = await ac(root, 'init', '--providers', 'claude')
  assert.equal(init.code, 0, init.stderr)
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.agents/compass.json'), 'utf8')).providers, ['claude'])
  for (const rel of ['CLAUDE.md', '.claude/settings.json', '.mcp.json', 'AGENTS.md', '.agents/hooks/compass.mjs']) assert.ok(has(root, rel), rel)
  for (const rel of ['GEMINI.md', '.gemini', '.codex', '.github/hooks', '.vscode/mcp.json', '.agents/skills']) assert.ok(!has(root, rel), rel)

  const sync = await ac(root, 'sync', '--providers', 'codex,gemini')
  assert.equal(sync.code, 0, sync.stderr)
  for (const rel of ['GEMINI.md', '.gemini/settings.json', '.codex/hooks.json', '.agents/skills']) assert.ok(has(root, rel), rel)
  for (const rel of ['CLAUDE.md', '.claude', '.mcp.json']) assert.ok(!has(root, rel), `${rel} goes with Claude`)
  const settings = JSON.parse(readFileSync(join(root, '.gemini/settings.json'), 'utf8'))
  assert.ok(settings.hooks.BeforeTool, 'the Gemini hooks come from the Claude hook keys without Claude')
  assert.equal((await ac(root, 'check', '--frozen')).code, 0)

  assert.equal((await ac(root, 'sync')).code, 0, 'a sync without --providers keeps the choice')
  assert.ok(!has(root, 'CLAUDE.md'))
})

test('a bad provider list is an error, and --providers applies to init and sync only', async () => {
  const root = host()
  const bad = await ac(root, 'init', '--providers', 'claude,cursor')
  assert.equal(bad.code, 2)
  assert.match(bad.stderr, /"providers" must be a list of one or more of claude, codex, copilot, gemini/)
  assert.equal((await ac(root, 'check', '--providers', 'claude')).code, 2)
  assert.equal((await ac(root, 'init')).code, 0)
  writeFileSync(join(root, '.agents/compass.json'), JSON.stringify({ version: 1, packs: [], exclude: [], providers: [] }))
  const empty = await ac(root, 'sync')
  assert.equal(empty.code, 1)
  assert.match(empty.stderr, /\.agents\/compass\.json: "providers" must be a list/)
})
