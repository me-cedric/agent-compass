# Skills

Each skill is a folder `skills/<name>/SKILL.md`. `ac sync` copies the skills into a project and fills the path placeholders.

| Group | Skills |
|---|---|
| Compass | `compass` (init, update, migrate, extend, promote) |
| Specs | `spec-flow`, `grill`, `adr`, `architecture-advisor` |
| Tickets and delivery | `task-flow`, `remaining-work`, `delivery-digest`, `impact-analysis` |
| Quality | `review`, `pr-flow`, `ui-conformance`, `api-contract-sync`, `ci-triage`, `debug`, `untangle-codebase` |
| Long work and memory | `harness-loop`, `harness-improve`, `project-memory` |
| Routers to pinned sources | `working-style-skills`, `native-mobile-skills`, `design-taste-skills` |
| Documents | `slide-deck`, `cgi-deck` |
| Plugins | `plugin-author` |

- The user starts twelve skills with `disable-model-invocation: true`: `compass`, `grill`, `adr`, `remaining-work`, `delivery-digest`, `impact-analysis`, `harness-loop`, `architecture-advisor`, `slide-deck`, `cgi-deck`, `plugin-author`, `untangle-codebase`.
- A skill with `metadata.stacks` installs only when the project has one of those stacks.
- A skill with `metadata.mcp` installs only when the project selects one of those MCP servers.
- A model-invoked description has 220 characters or fewer. All model-invoked descriptions together have 3,000 characters or fewer.
- A SKILL.md body has 120 lines or fewer. Put long reference text in `references/`.
- Write repository paths as path placeholders, such as `{{DELIVERY_DIR}}`.
- Stack knowledge lives in `rules/stack-*.md`, not in skills. Pack skills live in `packs/<pack>/skills/`.
