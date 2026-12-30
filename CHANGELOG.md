# Changelog

## 1.7.1 — 2026-12-30

Asset changes since v1.7.0:

- Added: skills/cgi-deck/SKILL.md, skills/cgi-deck/references/example-deck-fr.json, skills/cgi-deck/references/slide-types.md, skills/cgi-deck/references/template.html, skills/cgi-deck/scripts/build.mjs, skills/cgi-deck/scripts/check.mjs
- Changed: skills/README.md

- The user-started skill `cgi-deck` builds an animated slide deck in the CGI design as one self-contained HTML file from a JSON description. It carries the template, a slide-types reference, a French example deck and two Node scripts: `build.mjs` writes the deck, `check.mjs` checks the JSON and the built file. `slide-deck` stays the skill for any other style.
- The Gemini extension `compass-user` loads the whole compass block (`AGENTS.md`) beside its `GEMINI.md`, as the Claude user setup imports it. Before, it had the answer shape only.
- The agent-compass repository has a `GEMINI.md` that imports `AGENTS.md` and a `.gemini/settings.json` with the core hooks, so Gemini gets the contract in this repository too.

## 1.7.0 — 2026-12-18

Asset changes since v1.6.0:

- Changed: core/files/.agents/hooks/compass.mjs, skills/compass/SKILL.md

- `ac init --providers <list>` and `ac sync --providers <list>` set up only the chosen providers (`claude`, `codex`, `copilot`, `gemini`). The choice goes into `providers` in `.agents/compass.json`. A later `ac sync --providers` adds the files and keys of a new provider and removes those of a removed one. A settings file or block file that is empty after the removal goes. The `compass` skill asks for the providers at init and gives only their user-level install commands.
- The Gemini CLI extension `compass-user` (`plugins/compass-gemini/`) gives Gemini the user-level style contract: the compass hooks, the `compass-style` and `asd-ste100` skills and a short `GEMINI.md`. Install it with `gemini extensions install <path>/plugins/compass-gemini`. The user copy of a hook steps back when the project `.gemini/settings.json` runs the compass hook for the event. Before, the `--gemini` hook never stepped back.

## 1.6.0 — 2026-12-18

Asset changes since v1.5.0:

- Added: core/blocks/GEMINI.md, core/seed/.geminiignore
- Changed: core/files/.agents/hooks/compass.mjs, mcp/catalog.json, skills/README.md, skills/project-memory/SKILL.md, skills/working-style-skills/SKILL.md

- Gemini CLI and Gemini Code Assist (VS Code agent mode) are the fourth provider ([ADR 0008](docs/decisions/0008-gemini-provider.md)). `ac sync` writes the `GEMINI.md` block (it imports `AGENTS.md`), the hooks and MCP servers in `.gemini/settings.json`, the role agents in `.gemini/agents/`, a command in `.gemini/commands/` for each skill that only the user starts, and a `.geminiignore` seed. Gemini ignores `disable-model-invocation`, so compass lists those skills in `skills.disabled`. A remote MCP server with a secret header (`github`) is not written for Gemini, because Gemini redacts the variable. The hook takes `--gemini`. `ac doctor` checks the Gemini files. Konvoy owns `mcpServers.konvoy` in `.gemini/settings.json`.
- The guard blocks tracker deletes and worklogs (`gh` and `glab` issue or repo delete, `jira issue delete` and `worklog`, `acli … worklog`) for every provider. Claude had deny rules only.
- An Android project also gets the skills in `.agent/skills/` for Android Studio.
- Less context: a web stack gets one browser MCP server (`playwright`); `chrome-devtools` is a suggestion now. A skill can name the MCP servers that it needs in `metadata.mcp`: `project-memory` installs only with `projectmem`. `working-style-skills` is user-started. `ac doctor --tokens` lists the selected MCP servers, which the budget does not count.

## 1.5.0 — 2026-12-17

Asset changes since v1.4.0:

- Added: packs/ship/seed/.claude/skills/steward/SKILL.md, packs/ship/seed/.github/CODEOWNERS, packs/ship/seed/REVIEW.md
- Changed: core/files/.agents/hooks/compass.mjs

- New opt-in pack `ship`, for `/ship`, `/steward` and Claude Code Review. A watch does not start with a project `PreToolUse` hook on shell commands, so the pack takes Bash out of the matcher of the project guard. The `compass-user` plugin guard then covers Bash. The user copy of the guard no longer steps back for a tool that the project matcher leaves out. In a project with the pack, the guard lets the watch form `git -c core.hooksPath=/dev/null <fetch|merge|commit|push>` pass. A force push stays blocked. The pack seeds `REVIEW.md`, a commented `.github/CODEOWNERS` and `.claude/skills/steward/SKILL.md`.
- `docs/guide/agents.md` has an "Unattended runs" section with the sandbox and auto mode user settings. It says how `ac check --frozen` in the `ci-github` pack catches a change that removes a compass hook or rule, also from a cloud thread that does not load the hooks.

## 1.4.0 — 2026-12-17

Asset changes since v1.3.0:

- Changed: core/agents/reviewer.md, core/agents/worker.md, core/blocks/AGENTS.md, core/blocks/CLAUDE.md, core/files/.agents/hooks/compass.mjs, core/keys.json, skills/review/SKILL.md, skills/review/references/report.md

- The guard blocks commands that drop uncommitted work: `git checkout --`, `git checkout .`, `git checkout -f`, `git checkout <tree> <path>`, `git switch -f` or `--discard-changes`, `git restore` without `--staged`, `git stash drop` and `git stash clear`. A unique prefix of a long option counts. It also blocks `publish` and `unpublish` with `npm`, `pnpm`, `yarn` or `bun`, also behind `sudo`, `env`, `npx` or `corepack`. `--dry-run`, `git restore --staged` and `git checkout -b` pass.
- New opt-in Stop hook mode `check`. Set `COMPASS_STOP_CHECK` to a check command in the environment of an unattended run. After a turn that edited files, the hook runs it and sends a failure back with the output tail. After 3 failures in one session, the agent may stop and the user gets a message. The command never comes from the repository, because a hook runs outside the sandbox. The try count is in `~/.cache/compass/`. Run `ac sync` in a host to get the new hook entry.
- Permission rules: deny the reads of `~/.ssh/**` and `~/.aws/**`. Ask before `git checkout --`, `git checkout .`, `git stash drop`, `git stash clear`, `npm publish` and `pnpm publish`.
- The compass block follows the 2026 Claude Code guidance on harnesses. Delegation is optional. Small models do lookups only, and edits and judgment stay on the main model. The reviewer runs once, at completion. Change the model only at a natural break, and raise the effort first. New rules: stop after 3 failed attempts, match the surrounding code, check a PR comment against the code, an agent approval never replaces a human review, and do not reach a blocked result another way. Safety lines say why.
- The `reviewer` agent and the `review` skill tag findings, report at most five nits, report a repeated defect once, and review only the new commits in a second round. The `worker` agent stops after 3 failed attempts on one check.
- `docs/guide/agents.md` says where the hooks do not reach: Claude Code Projects threads in the cloud, and the `/ship` and `/steward` watch, which does not start with a `PreToolUse` hook on Bash in the repository. It adds the rules for scheduled runs: a failed read is not "nothing new", resume from a bookmark, and post only once.

## 1.3.0 — 2026-11-21

Asset changes since v1.2.0:

- Added: skills/untangle-codebase/SKILL.md, skills/untangle-codebase/references/LICENSE-caldoai-skills, skills/untangle-codebase/references/decision-log.md
- Changed: skills/README.md, skills/design-taste-skills/SKILL.md, upstream.json

- Five new upstream sources for frontend design. `interface-polish` (`make-interfaces-feel-better`, jakubkrehel, MIT) and `vercel-web` (`web-design-guidelines`, vercel-labs, MIT) are recommended for web stacks. `impeccable` (pbakaus, Apache-2.0), `emil` (six motion skills, emilkowalski, MIT) and `vercel-react` (three React skills, vercel-labs, MIT) are by hand.
- The `design-taste-skills` router covers the new sources: one direction skill for each surface, plus the polish, rule and motion skills that go with any direction. `taste` stays at v2.0.0.
- The user-invoked skill `untangle-codebase` plans and runs a whole-codebase refactor: it lists hidden links, needless links, surplus and special cases in a decision log, redesigns, shows the plan, then fixes. It has opt-in comment and test clean-up, a 3-pass bound, and a rule that no check passes by a removed test. Adapted from `caldoai/skills` (MIT).

## 1.2.0 — 2026-11-05

Asset changes since v1.1.0:

- Added: core/openspec/shipyard-delivery/schema.yaml, core/openspec/shipyard-delivery/templates/checklist.md, core/openspec/shipyard-delivery/templates/plan.md, core/openspec/shipyard-delivery/templates/proposal.md, core/openspec/shipyard-delivery/templates/spec.md, core/openspec/shipyard-delivery/templates/tasks.md, skills/plugin-author/SKILL.md, skills/slide-deck/SKILL.md, skills/slide-deck/references/LICENSE-frontend-slides, skills/slide-deck/references/presets.md, skills/slide-deck/references/template.html
- Changed: packs/ci-github/files/.github/workflows/compass-check.yml, packs/ci-github/seed/.github/workflows/compass-e2e.yml, packs/ci-github/seed/.github/workflows/compass-helm-bump.yml, packs/ci-github/seed/.github/workflows/compass-migrations.yml, packs/ci-github/seed/.github/workflows/compass-security.yml, skills/README.md

- The user-invoked skill `slide-deck` writes a deck as one self-contained HTML file in the slides folder: style presets, a template with slide transitions, step reveals, animated SVG diagrams and charts, a reduced-motion block, a print style sheet for PDF (one page per slide), and grep checks. It runs in a sandboxed frame with no origin. Based on frontend-slides (MIT).
- The user-invoked skill `plugin-author` explains how to write a Shipyard plugin: a folder with `manifest.json` and `files/`, packaged as a `.zip`.
- `.agents/compass.json` accepts an optional `schema` key. It picks the OpenSpec schema that `ac sync` installs and that `ac init --from-specs` writes in `config.yaml`. The new neutral schema `shipyard-delivery` is available. The default stays `konvoy-delivery`, so a project without the key does not change.
- The `ci-github` workflows pin each action to a commit SHA, with the version in a `# vN` comment. `check-actions.mjs` reads the version from that comment.

## 1.1.0 — 2026-11-05

Asset changes since v1.0.2:

- Added: packs/git-hooks/seed/.githooks/pre-push, skills/ci-triage/references/speed.md
- Changed: packs/ci-github/files/.github/workflows/compass-check.yml, packs/ci-github/seed/.github/workflows/compass-e2e.yml, packs/ci-github/seed/.github/workflows/compass-migrations.yml, packs/ci-gitlab/files/.gitlab/compass/check.yml, packs/ci-gitlab/seed/.gitlab/compass/e2e.yml, packs/ci-gitlab/seed/.gitlab/compass/migrations.yml, skills/ci-triage/SKILL.md, upstream.json

- `ac check` checks the active OpenSpec changes: a change that reads as ready while it carries `[~]` partials, a change with every task ticked that nobody archived, a MODIFIED requirement that is in no main spec (error), and a main-spec scenario that a MODIFIED delta would drop on archive. Ported from the StoryArc host, where each one caught a real slip.
- `ac check` finds the OpenSpec CLI in the project's `node_modules/.bin` (a dev dependency) before it looks on `PATH`. Before, such a project got "the openspec CLI is not installed" and no `openspec validate` ran.
- `ci-triage` has a slow CI audit: it splits each job into wait, setup and run time over the last runs. `skills/ci-triage/references/speed.md` lists the free levers, with numbers measured on compass: Oxlint before ESLint, TypeScript 7 for the CLI typecheck next to 6.0, Vitest `isolate: false` with its reset rule. `bun check` and `tsrs` are not adopted.
- New opt-in pack `git-hooks`: the seed `.githooks/pre-push` runs format, lint and typecheck before each push.
- CI seeds: the dependency cache on the lockfile (the GitHub e2e workflow also runs on main, so that new pull requests restore a warm cache), cancel of a superseded run, a blob-filtered clone for the migrations history, and a migrations check that fails when `MIGRATIONS_DIR` holds no `.sql` file. Before, a wrong directory passed both gates on nothing. The managed check files cancel a superseded run too.
- `ac run` shows the output of a `.cmd` or `.bat` command on Windows. The child was detached, so `cmd.exe` had no console and the program that it started wrote to a new, hidden console. The command ran with exit 0 and an empty log. On Windows the child is no longer detached; `taskkill /T` still stops the whole tree. This was the red Windows CI job since 1.0.1.
- The compass CI cancels a superseded pull request run and clones with `filter: blob:none`.
- The source `security-audit` (recommended in every project) brings the `security-audit` skill from cloudflare/security-audit-skill (MIT). It gives security guidance by default and runs the full six-phase audit only on an explicit audit or pen-test request.

## 1.0.2 — 2026-10-19

- `ac run` starts a `.cmd` or `.bat` command (`npm`, `npx`, `pnpm`) on Windows. It finds the command with `PATHEXT` and runs the file through `cmd.exe`. An argument with `"`, `%`, `^` or a line break is refused for such a command, because `cmd.exe` would read it.
- `ac sync` keeps a `.vscode/` JSON file with comments or trailing commas, with a warning, and edits none of its keys. Before, the whole sync stopped with an error. Another JSON file with comments is still an error.
- The test of `onPath` passes on Windows. The 1.0.1 CI run failed on it; the product code was correct.

## 1.0.1 — 2026-10-19

Asset changes since v1.0.0:

- Added: packs/ci-github/seed/.github/PULL_REQUEST_TEMPLATE.md, packs/ci-gitlab/seed/.gitlab/merge_request_templates/default.md, skills/harness-improve/SKILL.md, skills/pr-flow/SKILL.md, skills/pr-flow/references/body.md, skills/review/references/report.md, skills/review/scripts/post-review.mjs
- Changed: core/files/.agents/hooks/compass.mjs, core/keys.json, packs/e2e/skills/e2e/SKILL.md, skills/README.md, skills/ci-triage/SKILL.md, skills/debug/SKILL.md, skills/review/SKILL.md, skills/spec-flow/SKILL.md, skills/task-flow/SKILL.md, skills/ui-conformance/SKILL.md, skills/working-style-skills/SKILL.md, upstream.json

- `ac reflect` reads the Claude and Codex sessions of the project, with no model call and no network call. It ranks the sessions by blocked actions, failed tool calls and repeated failed commands. It writes redacted trajectories, the setup pieces with their owner, and the signals before and after each lesson to the git-ignored `.agents/reflect/`.
- `ac reflect owner <path>` refuses a path that compass or Konvoy owns. `ac reflect lesson --from <file>` writes `.agents/lessons/<date>-<slug>.md`. A verdict from fewer than 2 sessions becomes `unclear`. ADR 0007 records the decision.
- The skill `harness-improve` runs `ac reflect`, edits project-owned harness files only and records one lesson. It is model-invoked: about 45 always-on tokens. When the user did not ask for it, it reports and asks before it edits.
- The descriptions of `task-flow`, `debug` and `spec-flow` are shorter, so the listing of model-invoked skills stays at 3,000 characters or fewer.
- The source `wshobson` (by hand) brings `session-guard` and `ai-debt-detector` from wshobson/agents.
- `npm run release` turns an `## Unreleased` heading into the version heading.
- `ac promote --lesson <file>` copies a project lesson with evidence into `lessons/` of the compass checkout. `ac reflect` lists the library lessons that fit the sessions of a project.
- New hook `hint` (`PostToolUseFailure` in Claude Code and Copilot, `PostToolUse` in Codex): after a failed call, it adds the fix of the first entry of `.agents/hints.json` whose text is in the error. `ac reflect lesson` writes the entry from a lesson `hint`. The hook never prints the error text.
- The guard blocks `git commit --no-verify`, `git commit -n` and `git push --no-verify`.
- "Review PR N" or "review MR N" posts the review after a recap and a yes: the summary, the inline comments, then the verdict (approve, request changes or comment). The script `skills/review/scripts/post-review.mjs` uses `gh` or `glab` from the `origin` remote, moves a comment outside the diff into the summary, skips a duplicate thread, and records "request changes" on GitLab with the GraphQL mutation where the instance has it. The report has `P0` to `P3`, the `[pre-existing]` and `[revealed by this change]` tags and a mandatory correction plan.
- New skill `pr-flow`: open a PR or MR as draft with `gh` or `glab`, on the declared base (else `develop`, else the default branch), with existing labels only, yourself as assignee and at least one reviewer, and an evidence body. Updates only add labels and assignees. Ready and merge need a yes. A local self-review runs before the PR or MR opens.
- The `ci-github` and `ci-gitlab` packs seed a PR or MR template when the project has none.
- The guard blocks `git merge` and `git pull` without `--rebase` in every project, and an edit under `.git/`, `secrets/` or `credentials/`.
- The guard asks before `git push --force-with-lease` instead of blocking it: Claude Code and Copilot show a permission prompt, and Codex runs it after the agent asks in chat. A bare `--force` stays blocked.
- `task-flow` moves a ticket to "in review" when the PR or MR leaves draft, and after the merge to the next state; a sub-task moves before its parent.
- The descriptions of `review`, `ui-conformance`, `ci-triage`, `working-style-skills` and `e2e` are shorter, to pay for `pr-flow` in the listing.
- `ac doctor --tokens`, `ac assets` and the skill listing read a YAML block-scalar description (`description: >-`) whole. Before, such a skill counted as one word.

### Fixes

- `post-review.mjs` runs on Windows. Before, it printed nothing and exited 0 there, because the start check compared a path with backslashes.
- The guard also finds a command in a subshell, in `$(…)` or in backticks, and a `git` called by its full path. It blocks a unique prefix of `--no-verify` (for example `--no-verif`) and `-c core.hooksPath=…` on a commit or push. It allows `git -c pull.rebase=true pull`. `rm -rf` on a path with a `git` part (for example `~/src/git`) is no longer let through.
- `ac reflect` redacts Anthropic (`sk-ant-…`), GitHub (`github_pat_…`), npm (`npm_…`) and Grafana (`glsa_…`) keys, and a read of a `.env` file with the `rc` suffix.
- `post-review.mjs` counts up to 100 posted GitHub comments (not 30), keeps posting on GitLab when one discussion is refused, and refuses a comment without a `path`, a `line` or a `body`.
- `ac sync` keeps a TOML key that the project wrote in another form (a line in a parent table, a dotted key, a sub-table) as `kept`. Before, it added a second table with the same name, and Codex refused the file.
- `ac sync` and `ac check --frozen` treat CRLF line ends (Windows `core.autocrlf`) as no change, and read a JSON or TOML file that starts with a UTF-8 BOM.
- `ac doctor` finds a Windows command through `PATHEXT` (for example `npx.cmd`).

## 1.0.0 — 2026-10-16

Compass 1.0 is a rewrite. Install it with `ac init`. Move a 0.4 to 0.9 install with `ac migrate`.

### Engine

- `ac sync` refuses a lock from a newer compass than the checkout (run `git submodule update`). Conflict markers in the lock or a managed file give one error. `ac check --diff` shows the diff of each kept file; a kept item says whether compass has a newer version. The commands find the project root from a subdirectory.
- `ac doctor` warns about a missing LSP binary, a project without a code graph index, an MCP server older than its minimum version, a submodule off its commit or behind a newer tag, a project without git; it names the Codex `/hooks` trust step and the user-level todo count.
- An upstream source with bidi or tag characters in a skill file stays out of the cache, with a warning. `npm run release` lists the assets changed since the last tag. The compass-check CI files are managed. CI runs the tests on Linux, macOS and Windows.
- Windows: `ac run` stops the child and its process tree with `taskkill`; `ac doctor --tokens` and `--measure` run a hook command in Git Bash; `AC_AGE` and `AC_PROCESS_COMPOSE` may name a Node script, which runs with the current node binary. Every text file has LF line ends in every checkout (`.gitattributes`).

- The `ac` command has `init`, `sync`, `check`, `doctor` and `migrate`. These five take `--root`, `--dry` and `--json`. Exit 0 is success. Exit 1 is an error or drift. Exit 2 is a usage error.
- `ac sync` writes files, JSON and TOML keys, and text blocks into the project. It records each one in `.agents/compass.lock.json`. Two syncs give no diff.
- A file that the project edited stays as it is. `ac doctor` lists it as `kept`.
- An array key (`hooks.*`, `permissions.deny`, `permissions.ask`) is merged per entry: compass owns its own entries, and the entries of the project stay in place. A project with its own hooks keeps them and gets the compass `.env` guard too.
- `ac check --frozen` fails when the project is different from the lock.
- Pinned upstream skill sources are in `upstream.json`. The sync fetches them with a timeout and keeps a cache.
- `.agents/konvoy.json` marks the items that Konvoy owns. Compass does not write them.
- `ac doctor --tokens` measures the always-on context against a budget of 2,000 tokens.
- `ac doctor` warns when the command of a selected MCP server is not on PATH.
- `ac doctor --global` reports the user-level Claude Code and Codex setup. It only reads files. It warns about a hook that is listed more than once. `--measure` runs each SessionStart hook once and counts its output.
- The licence is MIT.

### Harness

- The guard hook blocks a read of a secret file (SSH keys, .pem, .key, keystores, service files), an edit of a lock file, a tracker worklog or delete tool on Codex, and a destructive git or rm command. It fails closed from Claude Code 2.1.295 (`onFailure`).
- The permission rules ask before every tracker and forge write (Jira, Confluence, GitHub, GitLab, the GitHub plugin, gh, glab, jira, acli) and before a force push, a hard reset, git clean, a branch delete and a recursive rm. They deny repository deletes and the read of .env files.
- No AI attribution lines in commits and pull requests (`attribution` setting).
- The Copilot cloud agent gets the three hooks in `.github/hooks/compass.json`; the hook prints the JSON that Copilot reads.
- Role agents: the scout omits the project files; Codex scout and reviewer run read-only; Copilot agents load the project contract and their reasoning effort.

- One contract block in `AGENTS.md`: core rules, the style contract, the answer shape, the completion gate and the safety rules.
- Hooks for Claude Code and Codex: `guard` blocks the read of a `.env` file, `gate` asks for the end summary after a turn that edited files, and `start` prints the style reminder.
- The `compass` output style, the role agents `scout`, `worker` and `reviewer`, and the `deliver` workflow.
- `permissions.deny` and `permissions.ask` entries for tracker and forge writes.
- Providers: Claude Code, Codex and GitHub Copilot.

### Skills

- Own skills for specs, tickets, review, debug, API contracts, CI triage, UI conformance and long work. Each skill uses placeholders for the repository paths.
- The source `devops-security` (by hand) brings 18 ops and security skills for Kubernetes, Helm, ArgoCD, Grafana, GitLab and GitHub hosts. The MCP catalog has `angular-cli` (trial, read-only).
- Rules and guides fold the 0.9 knowledge that had no 1.0 home: bulk React Query writes settle in `onSettled`, picker labels, safe `href`, dev-server route warmup, Swift module declarations, Android shell refusals, an adapter for an untyped dependency, parallel locale artifacts, external pipelines, the OpenSpec root and `config.yaml` rules, a document for a decider, the code graph settings, a docs lint section, the tool contract, a tool table, delivered scope, the `GIT_INDEX_FILE` fix and image digests.
- Pinned upstream skills from 16 sources, among them `ponytail`, `caveman`, `i-have-adhd` and `asd-ste100`. The official Expo skills (`expo`, by hand), the Playwright CLI skill (`playwright-cli`, recommended for web stacks) and the official Angular skills (`angular`, by hand) are new. caveman moves to v4.0.1 under Apache-2.0; taste moves to v2.0.0 and keeps the old skill as `taste-skill-v1`.
- The engine copies a root `NOTICE` file beside each upstream skill (Apache-2.0 section 4(d)). A source whose repository has no licence file can carry the text in `licenceText`; the engine writes it as `LICENSE`.
- Stack rules for Android, Angular, Drizzle, Expo, GTK, macOS, NestJS, React, Swift and WinUI.
- The listing of model-invoked skills is 3,000 characters or fewer.

### Packs

- `env`, `local-run` and `e2e`: `ac env` checks the env catalog and shares values with age. `ac dev` starts the local stack with process-compose. `ac run` runs a named command from `agent-compass.commands.json`.
- `security`, `ci-github`, `ci-gitlab` and `renovate`: the `vuln-triage` skill, a SARIF merge script and opt-in CI seeds.
- `mcp/catalog.json` has 19 read-only MCP servers with pinned versions. The sync writes the chosen servers for Claude Code, Codex and VS Code. `codebase-memory` is on in every project; `projectmem` is a trial.
- The catalog also has the Claude LSP plugins for each stack (TypeScript, Swift, Kotlin, C#, Rust). The sync turns them on in `.claude/settings.json`.

### UI

- `ac ui` starts a local web UI on `127.0.0.1`. The tabs are Projects, Assets, Env, Run, Tests, Usage, Delivery and Promote.
- The Assets tab switches each skill (also each skill of an upstream source), rule, agent, pack, MCP server, Claude plugin, upstream source, managed file, block, owned setting key, seed file and the OpenSpec schema on or off. It shows the set that fits the stack, applies it with one button, and shows the always-on token cost of each asset, of the current set and of the recommended set.
- `ac assets` does the same from the command line: list, `on|off <kind>:<id>`, `recommended`.
- The Projects tab shows the `ac doctor` checks and token items. The Delivery tab pulls Jira issues through jira-cli too.
- The Delivery tab pulls GitHub or GitLab issues, read only.
- `ac usage` shows tokens, cost, cache hit rate and sub-agent share from the Claude Code and Codex transcripts, by day, project, model, provider, session, skill and branch. Each session counts graph calls, searches, edits, searches before the first edit, fresh tokens per message, hook errors, guard fires and stop blocks. The Usage tab shows the hook health and the group medians.
- `ac promote` copies a project skill into compass.

### Migration

- `ac migrate` moves a 0.4 to 0.9 install to 1.0. It deletes a 0.x file that has the same bytes as compass 0.x. It moves an edited file to `migrated/` and keeps the other files.
- `ac migrate --docs` moves spec-kit specs, a root `specs/` folder and question registers to the Konvoy docs layout. Each source moves under `migrated/`.
- `ac init --from-specs <dir>` creates the docs layout and copies the documents into the OpenSpec inbox.
- `ac check --docs` checks the docs layout.
- The migration code is in `migrate/` and loads only for `ac migrate`.

### User plugin

- The plugin `compass-user` carries the `asd-ste100` skill at the pinned sha (no plugin marketplace of its own). `ac doctor --global` recommends `outputStyle` and `attribution` too, counts a hook once per matcher, and measures a command once. The naming lint skips a skill folder that has its own LICENSE.
- The plugin `compass-user` works in every repository. Install it from this repository: `claude plugin marketplace add <path>`, then `claude plugin install compass-user@agent-compass`. Codex and Copilot CLI use the same marketplace.
- It has the hooks, the `compass` output style, the `compass-style` skill and the script `scripts/statusline.mjs`. The status line shows the model, the directory, the cache share and the context size.
- The plugin hook steps back for each event that the project hook runs: the project lock owns the hook key, or the project settings file lists a compass hook for the event. A project that keeps its own hooks still gets the `.env` guard.
- `npm run release -- <version>` sets the version in every file that carries it and adds a CHANGELOG heading. `npm run lint:release` checks that the versions agree.

### Removed

- Gemini support, `CODEX.md`, `GEMINI.md` and `MISSIONS.md`.
- The setup wizard chain, vendoring, the generated `.agent` reports, the self-evaluation loop, pull-knowledge, the OpenSpec guard, the spec-kit bridge and wrappers, and the 0.x migrations.
- 28 skills (spec-kit wrappers, CCG gates, niche converters, the operational pack) and 19 project-flavoured instincts.

Versions before 1.0.0: see the git tags v0.2.0 to v0.9.6.
