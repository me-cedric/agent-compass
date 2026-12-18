@./AGENTS.md

### Gemini

- Hooks block secret reads and destructive commands, and check the completion gate when you stop.
- Delegate to the `scout`, `worker` and `reviewer` subagents. A skill that only the user starts is the command `/<skill>`.
