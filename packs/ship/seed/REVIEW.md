# Review instructions

Code Review and PR Steward read this file from the default branch. Local `/code-review` reads `CLAUDE.md`, not this file.
Replace each line in brackets, then delete this paragraph.

## What Important means here

[The worst result of a bug in this repository, for example "a user sees the data of another user".] That is always Important.
Wrong results, leaked data and anything that blocks a rollback are Important. Style and naming are Nit at most.

## Always check

- [A rule that reviewers asked for on two or more pull requests, for example "a database query is scoped to the caller's tenant".]
- [When this part changes, check what broke there last time.]

## Keep it quiet

- A claim about behavior needs a file and a line as evidence.
- When a defect is part of a pattern, say so, so that every case gets a fix.
- Skip lock files, generated code and what CI already checks.
- Report at most five Nits. An agent author fixes every Nit, and each fix starts another review round.
- In a later round, review only the new commits. Do not open a closed finding again.
