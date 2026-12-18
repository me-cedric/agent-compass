---
status: accepted
date: 2026-12-18
decision-makers: [Cédric Meyer]
supersedes: the Gemini part of 0004-providers-and-output-control.md
---

# Gemini CLI and Gemini Code Assist as the fourth provider

## Context and problem statement

ADR 0004 dropped Gemini because it had no native controls that compass could set. The owner needs Gemini for the next project.
Gemini CLI now has hooks, subagents, custom commands, Agent Skills and MCP settings. Gemini Code Assist agent mode in VS Code runs on Gemini CLI.

## Considered options

1. Keep Gemini out.
2. Install only `GEMINI.md` and let Gemini read the skills.
3. Configure Gemini with its native controls, from the same sources as the other three providers.

## Decision outcome

Chosen: option 3. Scope: Gemini CLI and Gemini Code Assist agent mode in VS Code. IntelliJ and Android Studio are best effort.

- Instructions: the compass block in `GEMINI.md` imports `@./AGENTS.md`. Compass does not set `context.fileName`, so the contract loads one time.
- Hooks: the planned Claude hook keys give `hooks.BeforeTool`, `hooks.AfterAgent`, `hooks.SessionStart` and `hooks.AfterTool` in `.gemini/settings.json`. Each runs `compass.mjs <mode> --gemini`. The guard maps the Gemini tool names and also covers MCP tools (`mcp_.*`). Timeouts are in milliseconds.
- Permissions: the guard is the enforced layer. The workspace tier of the Gemini policy engine has no effect today, and `tools.exclude` is deprecated, so compass writes neither. Gemini has no ask decision in a hook: an ask rule passes to the Gemini tool confirmation. The guard now blocks tracker deletes and worklogs for every provider.
- Subagents: each role agent also becomes `.gemini/agents/<name>.md`. The Gemini frontmatter is strict, so compass writes only `name`, `description`, `tools` (mapped) and `model` (from `gemini-model`). Without `gemini-model` the agent uses the session model.
- Skills: Gemini reads `.agents/skills/` and ignores `disable-model-invocation`. A user-only skill goes into `skills.disabled`, so it is not in the listing, and gets `.gemini/commands/<name>.toml`, which reads the skill file.
- MCP: `mcpServers` in `.gemini/settings.json`. Stdio as Claude, streamable HTTP as `httpUrl`, SSE as `url`. Gemini expands `${VAR}` in `env` and `headers`, but it removes a secret-looking variable (`TOKEN`, `KEY`, `AUTH` and others) from a header. Compass does not write such a server for Gemini and warns. Konvoy owns `mcpServers.konvoy`.
- `.geminiignore` is a seed with secret patterns. It covers `@file` includes, which no hook sees.
- Android: an Android stack adds `.agent/skills/` for Android Studio.
- Output control stays advisory text. Gemini has no verbosity setting.

Context footprint, in the same change:

- No `.github/prompts/` copies: VS Code Copilot shows a skill with `disable-model-invocation: true` in the `/` menu.
- A web stack gets one browser MCP server (`playwright`). `chrome-devtools` is a suggestion.
- A skill can name the MCP servers that it needs (`metadata.mcp`). `project-memory` installs only with `projectmem`.
- `working-style-skills` is user-started: the contract already names the four style skills.

## Consequences

- Good: one source for four providers. The Gemini guard and completion gate are enforced, not advisory.
- Bad: the ask rules of Claude have no Gemini equivalent. Gemini runs the project hooks and MCP servers only in a trusted folder.
- Verified with Gemini CLI 0.73 (`gemini skills list`, `gemini mcp list`): the skills load with the compass frontmatter, `skills.disabled` hides the user-only skills, and the MCP servers connect in a trusted folder.
- Not verified in a model session (no Gemini sign-in on the build machine): the hooks, the subagents and the commands at run time, and Code Assist in VS Code.
