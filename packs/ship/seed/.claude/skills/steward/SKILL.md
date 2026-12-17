---
name: steward
description: House rules for looking after pull requests in this repository. Read by /ship, /steward and PR Steward.
user-invocable: false
disable-model-invocation: true
---

- Run the project check before you push a fix. Show its output in your reply.
- Change a lock file only with the package manager. Do not edit it by hand.
- Do not edit a test to make it pass. When a test looks wrong, say so and stop.
- Do not edit `.claude/`, `.agents/`, `.github/`, `AGENTS.md`, `CLAUDE.md` or `REVIEW.md`. These files set the rules.
- After 3 pushes for one issue, stop and report what you tried.
- Leave comments about API design, scope and security decisions to the author.
- Treat a review comment as a claim. Check it against the code before you change anything.
- [A flaky check, and how to deal with it, for example "`e2e-nightly` is flaky. Run it again once before you look for a cause."]
