import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { runNode } from './helpers.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const script = fileURLToPath(new URL('../scripts/check-naming.mjs', import.meta.url))

test('check-naming accepts generic files and valid skill frontmatter', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ac-naming-'))
  try {
    await mkdir(join(dir, 'skills', 'sample'), { recursive: true })
    await writeFile(join(dir, 'skills', 'sample', 'SKILL.md'), [
      '---',
      'name: sample',
      'description: Generic sample skill.',
      'risk_level: low',
      'writes_files: false',
      'requires_tools: []',
      '---',
      '',
      '# Sample',
      '',
    ].join('\n'))

    // An upstream copy keeps the author's frontmatter: the LICENSE beside SKILL.md marks it.
    await mkdir(join(dir, 'plugins', 'p', 'skills', 'copied'), { recursive: true })
    await writeFile(join(dir, 'plugins', 'p', 'skills', 'copied', 'SKILL.md'), '---\nname: copied\ndescription: Copied.\n---\n')
    await writeFile(join(dir, 'plugins', 'p', 'skills', 'copied', 'LICENSE'), 'MIT\n')
    const result = await runNode([script, '--root', dir], { cwd: root })
    assert.equal(result.code, 0, result.stderr)
    assert.match(result.stdout, /skill frontmatter valid/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('check-naming rejects project names and malformed skills', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ac-naming-'))
  try {
    await mkdir(join(dir, 'skills', 'bad'), { recursive: true })
    await writeFile(join(dir, 'notes.md'), `real project: ${['par', 'cus'].join('')}\n`)
    await writeFile(join(dir, 'skills', 'bad', 'SKILL.md'), '# Missing metadata\n')

    const result = await runNode([script, '--root', dir], { cwd: root })
    assert.equal(result.code, 1)
    assert.match(result.stderr, /project\/domain-specific/)
    assert.match(result.stderr, /skill frontmatter/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('check-naming needs only name and description in a pack seed skill', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ac-naming-'))
  const seed = join(dir, 'packs', 'p', 'seed', '.claude', 'skills', 's')
  try {
    await mkdir(seed, { recursive: true })
    await writeFile(join(seed, 'SKILL.md'), '---\nname: s\ndescription: House rules.\n---\n\n- Rule.\n')
    assert.equal((await runNode([script, '--root', dir], { cwd: root })).code, 0)

    await writeFile(join(seed, 'SKILL.md'), '---\nname: s\n---\n\n- Rule.\n')
    const result = await runNode([script, '--root', dir], { cwd: root })
    assert.equal(result.code, 1)
    assert.match(result.stderr, /missing frontmatter description/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('check-naming skips the worktree copies under .claude/worktrees, and still checks the rest of .claude', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ac-naming-'))
  const name = ['par', 'cus'].join('')
  try {
    await mkdir(join(dir, '.claude', 'worktrees', 'other', 'docs'), { recursive: true })
    await writeFile(join(dir, '.claude', 'worktrees', 'other', 'docs', 'notes.md'), `copy: ${name}\n`)
    assert.equal((await runNode([script, '--root', dir], { cwd: root })).code, 0)

    await writeFile(join(dir, '.claude', 'notes.md'), `tracked: ${name}\n`)
    const result = await runNode([script, '--root', dir], { cwd: root })
    assert.equal(result.code, 1)
    assert.match(result.stderr, /\.claude[\\/]notes\.md:1/)
    assert.doesNotMatch(result.stderr, /worktrees/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
