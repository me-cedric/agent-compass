import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { frontmatter } from '../engine/util.mjs'
import { parseToml, runNode } from './helpers.mjs'

const REPO = dirname(dirname(fileURLToPath(import.meta.url)))
const temps = []
test.after(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }) })
const temp = (prefix) => { const d = mkdtempSync(join(tmpdir(), prefix)); temps.push(d); return d }

const compass = temp('ac-gemini-')
for (const d of ['bin', 'engine', 'core', 'skills', 'mcp']) cpSync(join(REPO, d), join(compass, d), { recursive: true })
writeFileSync(join(compass, 'package.json'), '{ "version": "1.0.0-test" }\n')

const ac = (root, ...args) => runNode([join(compass, 'bin/ac.mjs'), ...args, '--root', root])
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const host = (files) => {
  const root = temp('ac-gemini-host-')
  spawnSync('git', ['init', '-q'], { cwd: root, timeout: 10_000 })
  for (const [rel, text] of Object.entries(files)) { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text) }
  return root
}

test('init sets up Gemini: GEMINI.md imports AGENTS.md once, settings hold hooks and MCP, agents and commands load', async () => {
  const root = host({})
  const r = await ac(root, 'init')
  assert.equal(r.code, 0, r.stderr)
  const gemini = read(root, 'GEMINI.md')
  assert.equal(gemini.match(/@\.\/AGENTS\.md/g).length, 1)
  assert.ok(!gemini.includes('Core rules'), 'the contract is imported, not copied')

  const settings = JSON.parse(read(root, '.gemini/settings.json'))
  assert.equal(settings.context, undefined, 'context.fileName stays GEMINI.md, so AGENTS.md loads once')
  assert.deepEqual(Object.keys(settings.hooks), ['BeforeTool', 'AfterAgent', 'SessionStart', 'AfterTool'])
  const guard = settings.hooks.BeforeTool[0]
  assert.equal(guard.matcher, 'read_file|read_many_files|list_directory|grep_search|glob|run_shell_command|replace|write_file|mcp_.*')
  assert.match(guard.hooks[0].command, /compass\.mjs" guard --gemini$/)
  assert.equal(guard.hooks[0].timeout, 10_000, 'Gemini timeouts are in ms')
  assert.deepEqual(settings.hooks.AfterAgent[0].hooks.map((h) => h.name), ['compass-gate', 'compass-check'])
  assert.equal(settings.hooks.SessionStart[0].matcher, undefined, 'a lifecycle matcher is an exact string; none matches every source')
  assert.deepEqual(Object.keys(settings.mcpServers), ['codebase-memory'])
  assert.ok(existsSync(join(root, '.geminiignore')))

  const agent = frontmatter(read(root, '.gemini/agents/scout.md'))
  assert.deepEqual(Object.keys(agent.data), ['name', 'description', 'tools'], 'Gemini rejects an unknown frontmatter key')
  assert.equal(agent.data.tools, '[read_file, read_many_files, list_directory, grep_search, glob, run_shell_command]')
  assert.match(read(root, '.gemini/agents/worker.md'), /^tools: \[.*replace, write_file.*\]$/m)

  const commands = readdirSync(join(root, '.gemini/commands')).sort()
  assert.ok(commands.includes('grill.toml') && commands.includes('adr.toml') && !commands.includes('review.toml'), commands.join(' '))
  const grill = parseToml(read(root, '.gemini/commands/grill.toml'))
  assert.match(grill.prompt, /^Read `\.agents\/skills\/grill\/SKILL\.md` and follow it\.\nArguments: \{\{args\}\}\n$/)
  assert.ok(grill.description.length > 10)
  assert.deepEqual(settings.skills.disabled, commands.map((c) => c.slice(0, -5)), 'a user-only skill leaves the Gemini listing; its command reads the file')

  assert.ok(!existsSync(join(root, '.agents/skills/project-memory')), 'project-memory needs the projectmem server')
  assert.ok(!existsSync(join(root, '.agent/skills')), 'only an Android project gets the Android Studio skill dir')
  assert.equal((await ac(root, 'check', '--frozen')).code, 0)

  // A project key in .gemini/settings.json survives the next sync; a project hook entry stays beside the compass ones.
  const own = { ...settings, ui: { theme: 'GitHub' } }
  own.hooks.BeforeTool.push({ matcher: 'write_file', hooks: [{ type: 'command', command: 'echo mine' }] })
  writeFileSync(join(root, '.gemini/settings.json'), `${JSON.stringify(own, null, 2)}\n`)
  assert.equal((await ac(root, 'sync')).code, 0)
  const after = JSON.parse(read(root, '.gemini/settings.json'))
  assert.equal(after.ui.theme, 'GitHub')
  assert.equal(after.hooks.BeforeTool.at(-1).hooks[0].command, 'echo mine')
  assert.equal((await ac(root, 'check', '--frozen')).code, 0)
})

test('an Android project also gets .agent/skills/ for Android Studio, and projectmem brings project-memory', async () => {
  const root = host({ 'app/src/main/AndroidManifest.xml': '<manifest/>\n', '.agents/compass.json': JSON.stringify({ version: 1, packs: [], exclude: [], mcp: ['projectmem'] }) })
  const r = await ac(root, 'init')
  assert.equal(r.code, 0, r.stderr)
  assert.equal(read(root, '.agent/skills/grill/SKILL.md'), read(root, '.agents/skills/grill/SKILL.md'))
  assert.ok(existsSync(join(root, '.agents/skills/project-memory/SKILL.md')))
  assert.ok(JSON.parse(read(root, '.gemini/settings.json')).mcpServers.projectmem)
})

test('doctor checks the Gemini files: settings JSON, GEMINI.md imports and command prompts', async () => {
  const root = host({})
  assert.equal((await ac(root, 'init')).code, 0)
  const gemini = async () => JSON.parse((await ac(root, 'doctor', '--json')).stdout).checks.filter((c) => c.name === 'gemini')
  assert.deepEqual((await gemini()).map((c) => c.status), ['ok'])
  writeFileSync(join(root, 'GEMINI.md'), `@AGENTS.md\n${read(root, 'GEMINI.md')}\n@./docs/missing.md\n`)
  writeFileSync(join(root, '.gemini/commands/mine.toml'), 'description = "x"\n')
  const warns = (await gemini()).map((c) => c.detail)
  assert.ok(warns.some((d) => d.includes('docs/missing.md')) && warns.some((d) => d.includes('mine.toml has no prompt')) && warns.some((d) => d.includes('imports AGENTS.md 2 times')), warns.join('\n'))
})
