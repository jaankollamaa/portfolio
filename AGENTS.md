# AGENTS.md

Workflow rules for this project, followed by both people and AI assistants. The same principles also apply to hobby projects.

## Language

- Everything is written in English: code, documentation, issues, comments, branch names and commit messages.

## Issues and acceptance criteria

- Every substantial change gets a GitHub issue before work starts.
- Every issue has acceptance criteria as checkboxes (`- [ ] ...`). Each criterion must be verifiable.
- An issue is done when all criteria are met and checked.

## Connextra-style titles and bug reports

- Issue titles use the Connextra form: **"As a <role>, I want <what>, so that <why>"**.
  Example: "As a player, I want to reset the game, so that I can start over".
- Bug reports are titled the same way. Example: "As a player, I want a correct query to be accepted, so that I can continue playing".
- A bug description has: steps to reproduce, expected result and actual result.

## Checking for duplicates

- Before creating an issue, search the existing ones (open and closed) for the same thing.
- If it is a duplicate, do not create a new issue; add to the existing one.

## Separate work branches

- Every issue gets its own branch named `task/<number>-<short-description>`.
- Do not commit directly to `main`.

## Merging after approval

A change is merged only after the project owner has approved it. Then:

1. merge the changes into `main` **as one commit**;
2. `git push`;
3. close the issue;
4. delete the work branch.
