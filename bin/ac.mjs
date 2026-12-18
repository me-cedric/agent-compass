#!/usr/bin/env node
// ac — the agent-compass engine CLI. No prompts. Exit 0: success. Exit 1: errors or drift. Exit 2: usage error.

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { CONFIG, providerErrors } from '../engine/config.mjs'
import { checkDocs } from '../engine/docs.mjs'
import { doctor } from '../engine/doctor.mjs'
import { pinTag } from '../engine/git.mjs'
import { doctorGlobal, formatGlobal } from '../engine/global.mjs'
import { stageSpecs } from '../engine/stage.mjs'
import { syncHost } from '../engine/sync.mjs'
import { findRoot, hostRoot } from '../engine/util.mjs'

const AC = dirname(dirname(fileURLToPath(import.meta.url)))
const COMMANDS = ['init', 'sync', 'check', 'doctor', 'migrate']
// Without --root, these commands find the project root above the current directory.
const WALK_UP = ['sync', 'check', 'doctor']
// ac sync --to sets this variable for the sync that it starts: the lock can be from a newer compass on purpose.
const DOWNGRADE = 'AC_SYNC_TO'
// These commands parse their own options. Each module exports cli(argv, { AC }) that returns the exit code.
const OWN_CLI = {
  env: 'engine/env.mjs', dev: 'engine/dev.mjs', run: 'engine/run.mjs', usage: 'engine/usage.mjs', reflect: 'engine/reflect.mjs', promote: 'engine/promote.mjs', assets: 'engine/assets.mjs', ui: 'ui/server.mjs',
}
const USAGE = `Usage: ac <command> [options]

Commands:
  init     Create .agents/compass.json if it is missing. Then sync.
  sync     Fetch the upstream sources that .agents/compass.json lists. Then write the
           compass files, keys and blocks into the project.
  check    Compare the project with the compass state and check the docs layout. Write nothing.
  doctor   Check the tools, the configuration and the ownership rules.
  migrate  Move a compass 0.4–0.9 install to 1.0: delete the 0.x files that have the same
           bytes, move an edited file that 1.0 writes to migrated/, keep and list the others,
           convert agent-compass.answers.json, then sync.
           With --docs: move spec-kit specs, a root specs/ folder and single-file question
           registers to the Konvoy layout. Each source moves under migrated/.
  env      check | export | import | run: check the env catalog, templates, code reads and
           local files; share values encrypted with age; start a command with the values.
  dev      up | down | status | logs: start and stop the local stack with process-compose.
  run      Run a command from agent-compass.commands.json by name. Store the result in
           .agents/runs/<timestamp>/.
  usage    Read the Claude Code and Codex transcripts. Show tokens, cost, cache hit rate and
           sub-agent share by day, project, model, provider and session.
  reflect  Rank the Claude sessions of this project by trouble signals. Write redacted
           trajectories, the setup pieces with their owner, and the signals around each lesson
           to .agents/reflect/<timestamp>/. No model call, no network.
  promote  List the project skills that compass does not own. With a name: check a skill
           and copy it into skills/ of this compass checkout.
  assets   List the assets (skills, rules, agents, packs, MCP servers, keys, seeds, and more)
           with the tokens that each one adds. "on" and "off" switch one asset in
           .agents/compass.json; "recommended" switches on the recommended set.
  ui       Start the local web UI on 127.0.0.1.

Use "ac <env|dev|run|usage|reflect|promote|assets|ui> --help" for the options of these commands.

Options:
  --root <dir>   Use this project root. The default is the current directory. sync, check
                 and doctor use the nearest dir up with .agents/compass.json or .git.
  --dry          Show the changes. Write nothing.
  --json         Print the result as JSON.
  --frozen       With check: exit 1 if the project is different from the lock.
  --diff         With check: show a unified diff of each kept item against the compass version.
  --to <tag>     With sync: check out this compass tag, then sync with it.
  --tokens       With doctor: measure the always-on context and check the budgets.
  --global       With doctor: report the user-level Claude Code and Codex setup (plugins, MCP
                 servers, hooks), the recommended set and the 0.9 leftovers. Read only.
  --measure      With doctor --global: run each SessionStart hook once and count its output.
  --docs         With check: check only the docs layout. With migrate: migrate the docs layout.
  --providers <list>
                 With init and sync: set up only these providers, for example claude,gemini.
                 The choice goes into .agents/compass.json. A provider that you leave out loses
                 its files and keys at the next sync. The default is claude,codex,copilot,gemini.
  --from-specs <dir>
                 With init: create the docs layout and copy the documents in <dir> into
                 the OpenSpec inbox. Then run the spec-flow skill.
  --help, -h     Show this help.`

const HINTS = {
  kept: 'Edited items stay as they are. Revert an item to get updates, or add it to "exclude" in .agents/compass.json.',
  release: 'Released items stay on disk. The lock does not record them in their old form now.',
}

const usage = (message) => {
  console.error(`${message}\n\n${USAGE}`)
  return 2
}

const printDocs = (docs) => {
  for (const w of docs.warnings) console.log(`  warn    docs: ${w}`)
  for (const e of docs.errors) console.error(`error: ${e}`)
  if (docs.ok) console.log(`Docs layout: ${docs.warnings.length ? `ok with ${docs.warnings.length} warning(s)` : 'ok'} (paths from ${docs.pathsFrom}).`)
}

const ARROW = { migrate: 'change', move: 'move', manual: 'manual' }

const printMigrate = (result, opts, root) => {
  console.log(`ac migrate --docs${opts.dry ? ' (dry)' : ''} → ${root}`)
  for (const i of result.items) {
    const to = i.action === 'manual' ? `: ${i.note}` : ` → migrated/${i.source}${i.note ? `  (${i.note})` : ''}`
    console.log(`  ${ARROW[i.action].padEnd(7)} ${i.type.padEnd(15)} ${i.source}${to}`)
  }
  for (const e of result.errors) console.error(`error: ${e}`)
  if (!result.ok) return
  const count = (a) => result.items.filter((i) => i.action === a).length
  console.log(result.items.length ? `${count('migrate')} change(s), ${count('move')} move(s), ${count('manual')} manual item(s).` : 'Nothing to migrate.')
  if (opts.dry && result.items.some((i) => i.action !== 'manual')) console.log('Run without --dry to apply. Sources move under migrated/; nothing is deleted.')
  if (result.sync) console.log(`Sync: ${result.sync.changes.length} change(s).`)
}

const printLegacy = (r, opts, root) => {
  console.log(`ac migrate${opts.dry ? ' (dry)' : ''} → ${root}`)
  const d = r.detected
  const found = [d.lock && `0.x lock ${d.lock.version ?? ''}`, d.submodule && `submodule ${d.submodule.path}`,
    d.vendored && `vendored copy ${d.vendored.path ?? ''}`, d.answers && 'answers file', d.doubleSkills?.length && `${d.doubleSkills.length} double skill copies`,
    d.gemini?.length && `${d.gemini.length} Gemini file(s)`, d.konvoy && 'Konvoy ledger'].filter(Boolean)
  if (found.length) console.log(`  found   ${found.join(', ')}`)
  for (const p of r.deleted) console.log(`  delete  ${p}`)
  for (const m of r.moved) console.log(`  move    ${m.path} → ${m.to}  (${m.note})`)
  for (const k of r.kept) console.log(`  keep    ${k.path}  (${k.note})`)
  for (const x of r.excluded ?? []) console.log(`  exclude ${x.id}  (${x.reason === 'konvoy' ? 'Konvoy owns it' : 'the host value stays'})`)
  for (const w of r.warnings) console.log(`  warn    ${w}`)
  for (const e of r.errors) console.error(`error: ${e}`)
  if (!r.ok) return
  console.log(`${r.deleted.length} delete(s), ${r.moved.length} move(s), ${r.kept.length} kept.${r.sync ? ` Sync: ${r.sync.changes.length} change(s).` : ''}`)
  if (opts.dry && (r.deleted.length || r.moved.length)) console.log('Run without --dry to apply. Each deleted file has the bytes of compass 0.x; an edited file is never deleted.')
  if (r.excluded?.length) console.log('Compass does not manage an excluded item. Remove its entry from "exclude" in .agents/compass.json and run "ac sync" to take the compass value.')
}

const print = (command, opts, result, failed, root) => {
  if (opts.json) {
    console.log(JSON.stringify({ command, dry: Boolean(opts.dry) || command === 'check', ...result, ok: !failed }, null, 2))
    return
  }
  if (command === 'migrate') return result.legacy ? printLegacy(result, opts, root) : printMigrate(result, opts, root)
  if (result.docsOnly) {
    console.log(`ac check --docs → ${root}`)
    return printDocs(result.docs)
  }
  if (result.stage && !result.stage.ok) {
    for (const e of result.stage.errors) console.error(`error: ${e}`)
    return
  }
  if (command === 'doctor') {
    console.log(`ac doctor → ${root}`)
    for (const c of result.checks) console.log(`  ${c.status.padEnd(5)} ${c.name.padEnd(8)} ${c.detail}`)
    return
  }
  console.log(`ac ${command}${opts.dry ? ' (dry)' : ''} → ${root}  (compass ${result.version}${result.tag ? ` ${result.tag}` : ''})`)
  for (const w of result.warnings) console.log(`  warn    ${w}`)
  for (const c of result.changes) console.log(`  ${c.action.padEnd(7)} ${c.path}${c.key ? `#${c.key}` : ''}${c.note ? `  (${c.note})` : ''}`)
  for (const d of result.diffs ?? []) console.log(d.diff)
  for (const [action, hint] of Object.entries(HINTS)) if (result.changes.some((c) => c.action === action)) console.log(hint)
  for (const e of result.errors) console.error(`error: ${e}`)
  if (result.ok) console.log(result.drift ? `${result.changes.length} change(s).` : 'Up to date.')
  if (command === 'check' && opts.frozen && result.drift) console.error('error: the project is different from the compass lock; run "ac sync"')
  if (result.stage) {
    for (const w of result.stage.warnings) console.log(`  warn    ${w}`)
    for (const c of result.stage.changes) console.log(`  ${c.action.padEnd(7)} ${c.path}`)
    if (result.ok) console.log(result.stage.next)
  }
  if (result.docs) printDocs(result.docs)
}

const main = async () => {
  const first = process.argv[2]
  if (Object.hasOwn(OWN_CLI, first)) {
    const { cli } = await import(`../${OWN_CLI[first]}`)
    return cli(process.argv.slice(3), { AC })
  }
  let parsed
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        root: { type: 'string' },
        dry: { type: 'boolean' },
        json: { type: 'boolean' },
        frozen: { type: 'boolean' },
        diff: { type: 'boolean' },
        to: { type: 'string' },
        tokens: { type: 'boolean' },
        global: { type: 'boolean' },
        measure: { type: 'boolean' },
        docs: { type: 'boolean' },
        'from-specs': { type: 'string' },
        providers: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    })
  } catch (err) {
    return usage(err.message)
  }
  const { values: opts, positionals } = parsed
  if (opts.help) {
    console.log(USAGE)
    return 0
  }
  const [command, ...extra] = positionals
  if (!COMMANDS.includes(command)) return usage(command ? `Unknown command: ${command}` : 'A command is necessary.')
  if (extra.length) return usage(`Unexpected argument: ${extra[0]}`)
  if (opts.frozen && command !== 'check') return usage('--frozen applies to check only.')
  if (opts.diff && command !== 'check') return usage('--diff applies to check only.')
  if (opts.to !== undefined && command !== 'sync') return usage('--to applies to sync only.')
  if (opts.tokens && command !== 'doctor') return usage('--tokens applies to doctor only.')
  if (opts.global && command !== 'doctor') return usage('--global applies to doctor only.')
  if (opts.measure && !opts.global) return usage('--measure applies to doctor --global only.')
  if (opts.global && (opts.tokens || opts.docs)) return usage('--global does not combine with --tokens or --docs.')
  if (opts.docs && !['check', 'migrate'].includes(command)) return usage('--docs applies to check and migrate only.')
  if (opts.docs && opts.frozen) return usage('--frozen does not apply with --docs.')
  if (opts['from-specs'] !== undefined && command !== 'init') return usage('--from-specs applies to init only.')
  if (opts['from-specs'] === '') return usage('--from-specs needs a folder.')
  if (opts.providers !== undefined && !['init', 'sync'].includes(command)) return usage('--providers applies to init and sync only.')
  const providers = opts.providers?.split(',').map((p) => p.trim()).filter(Boolean)
  if (providers && providerErrors(providers, '--providers').length) return usage(providerErrors(providers, '--providers')[0])

  if (opts.global) {
    const report = doctorGlobal({ AC, root: resolve(opts.root || process.cwd()), measure: Boolean(opts.measure) })
    console.log(opts.json ? JSON.stringify({ command: 'doctor', global: true, ...report }, null, 2) : formatGlobal(report))
    return report.ok ? 0 : 1
  }

  const fail = (message) => {
    if (opts.json) console.log(JSON.stringify({ command, ok: false, errors: [message] }, null, 2))
    else console.error(`error: ${message}`)
    return 1
  }
  const host = hostRoot(AC, opts.root ?? (WALK_UP.includes(command) ? findRoot(process.cwd()) : undefined))
  if (host.error) return fail(host.error)
  const { root } = host

  if (opts.to !== undefined) {
    const pin = pinTag(AC, opts.to, { dry: opts.dry })
    if (!pin.ok) return fail(pin.error)
    if (opts.dry) {
      console.log(opts.json ? JSON.stringify({ command, ok: true, dry: true, pin: pin.message }, null, 2) : pin.message)
      return 0
    }
    if (opts.json) console.error(pin.message)
    else console.log(pin.message)
    // Sync with the engine of the new tag, not with the code that is already loaded.
    const args = [join(AC, 'bin/ac.mjs'), 'sync', '--root', root, ...(opts.json ? ['--json'] : [])]
    return spawnSync(process.execPath, args, { stdio: 'inherit', timeout: 300_000, env: { ...process.env, [DOWNGRADE]: opts.to } }).status ?? 1
  }

  const apply = command !== 'check' && !opts.dry
  let result
  if (command === 'doctor') result = doctor({ AC, root, tokens: Boolean(opts.tokens) })
  else if (command === 'migrate' && opts.docs) {
    // The one-time migration code lives in migrate/ and loads only for this command.
    const { migrateDocs } = await import('../migrate/docs.mjs')
    result = migrateDocs({ AC, root, apply })
    // A new OpenSpec dir changes the plan (the schema goes there), so a configured project syncs after the moves.
    if (apply && result.ok && existsSync(join(root, CONFIG))) result = { ...result, sync: syncHost({ AC, root, apply: true }) }
    if (result.sync && !result.sync.ok) result = { ...result, ok: false, errors: [...result.errors, ...result.sync.errors] }
  } else if (command === 'migrate') {
    const { migrateLegacy } = await import('../migrate/legacy.mjs')
    result = { ...migrateLegacy({ AC, root, apply }), legacy: true }
  }
  else if (command === 'check' && opts.docs) {
    const docs = checkDocs({ AC, root })
    result = { ok: docs.ok, docsOnly: true, docs }
  } else {
    // --from-specs stages first, so the sync sees the new OpenSpec dir and installs the schema there.
    const stage = opts['from-specs'] !== undefined ? stageSpecs({ AC, root, input: opts['from-specs'], apply }) : null
    const downgrade = command !== 'check' && Boolean(process.env[DOWNGRADE])
    result = stage && !stage.ok ? { ok: false, errors: [], warnings: [], changes: [], stage } : syncHost({ AC, root, init: command === 'init', apply, diff: Boolean(opts.diff), downgrade, providers })
    if (stage) result = { ...result, stage }
    if (command === 'check') result = { ...result, docs: checkDocs({ AC, root }) }
  }
  const failed = !result.ok || (result.stage && !result.stage.ok) || (result.docs && !result.docs.ok) ||
    (command === 'check' && Boolean(opts.frozen) && result.drift)
  print(command, opts, result, failed, root)
  return failed ? 1 : 0
}

// exitCode, not exit(): exit() can cut piped output short.
try {
  process.exitCode = await main()
} catch (err) {
  console.error(`error: ${err.message}`)
  process.exitCode = 1
}
