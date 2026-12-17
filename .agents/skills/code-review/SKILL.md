---
name: code-review
description: Review Zentask changes against the assignment and project conventions. Use when asked to review a branch, commit range, or local changes.
---

# Zentask code review

Inspired by Matt Pocock's two-axis code review. See [MIT notice](../MATT-POCOCK-LICENSE).

1. Confirm the scope and baseline. For a branch or commit review, compare the merge base to HEAD; for a working-tree review, also inspect staged, unstaged, and relevant untracked files. Use HEAD for "review my uncommitted changes". Ask for the baseline only if it cannot be inferred. Do not review unrelated changes.
2. **Assignment:** read README.md and any supplied acceptance criteria. For UI, also use the design handoff and relevant screens in prototype/index.html. Flag missing, incorrect, or out-of-scope behavior. For changed API behavior, also check openapi.yaml.
3. **Project standards:** check AGENTS.md and the code around the change. Flag concrete regressions, missing tests for changed behavior, and meaningful duplication or complexity. For UI migration, verify actual Chakra component usage, not just package installation. Do not flag stylistic preferences as bugs.
4. For runtime-sensitive changes, run the relevant checks from AGENTS.md, including make local-check when available. For UI changes, verify the affected flow on localhost using docs/acceptance.md and an available browser. Prefer the configured Playwright MCP when available; do not install new tools to complete a review. Label checks that were not run, and do not infer a pass from reading code.
5. Report confirmed findings under **Assignment** and **Project standards**, most consequential first within each group. Include file and line, observable impact, and a suggested fix. List optional suggestions and verification separately. Say when a group has no findings.

Review only: do not modify source, commit, push, or post review comments unless separately requested. Keep both review axes distinct; use independent reviewers only when requested.
