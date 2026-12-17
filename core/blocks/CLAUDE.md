@AGENTS.md

### Claude Code

- The `compass` output style is on. Hooks block secret reads and destructive commands, and check the completion gate when you stop.
- Pass `model` in every Agent call: `scout` (haiku), `worker` (sonnet), `reviewer` (sonnet). For a lookup, use `scout`: Explore runs on the main model.
- For work that splits into file groups that do not overlap, the `deliver` workflow can plan, split, run workers and review.
