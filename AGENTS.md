# AGENTS.md

Guide for AI coding agents working in this repository.

## Project

Hiring entry task: candidates build a full-stack todo app ("Zentask"). This repo ships a frontend scaffold (React 19 + Vite + TypeScript, Jest installed) and a clickable prototype with mocked data. The Laravel skeleton in `backend/` is the starting point for the REST API. It must start with `docker compose up`, use cookie-based auth, and ship an OpenAPI schema. The candidate then builds the frontend against their own API, matching the prototype.

## Structure

- `backend/` - Laravel; uses MySQL via root Docker Compose
- `src/` - React + TypeScript frontend source
- `src/theme/tokens.ts` - design tokens (colors, typography)
- `prototype/index.html` - clickable prototype with mocked data; the target UI
- `README.md` - the assignment brief and submission checklist

## Commands

- `docker compose up` — start Laravel and MySQL
- `docker compose exec backend php artisan test` — backend Pest tests
- `npm start` - run the dev server (Vite, http://localhost:5173)
- `npm test` - run unit tests (Jest)
- `npm run lint` - eslint, check only
- `npm run format:check` - prettier, check only
- `npm run eslint` - lint (auto-fixes)
- `npm run prettify` - format with Prettier (writes files)
- `npm run typecheck` - TypeScript check, no emit

Use `make local-check` from the repository root to verify frontend and backend together. Start Docker Compose and install npm dependencies first. The target checks without applying fixes.

## Links

- [README.md](./README.md)
- [prototype/index.html](./prototype/index.html)

## Before you start

- Read README.md
- Read prototype/index.html

## Working conventions

- Before modifying any part of the application, including refactoring, check its test coverage. If coverage is missing, first add focused tests for the existing behavior and run them against the unchanged code. For a bug fix, reproduce the bug with a failing regression test. Then implement the change and rerun the affected tests and project checks to verify the result.
- Use English identifiers and commit messages. Use kebab-case branches such as `feature/task-editing` or `fix/task-validation`.
- Use the prototype as the visual reference and README as the source for behavior and scope.
- Assume one person uses the computer. Concurrent use of different accounts in a shared browser is out of scope for implementation and review. Keep server-side ownership checks and verify isolation between accounts after logout and sign-in.
- For UI changes, check the supplied assets in `src/assets/`, the inline artwork in `prototype/index.html`, and the design tokens in `src/theme/tokens.ts` before creating anything. Reuse matching icons and artwork; extract supplied inline SVGs when needed instead of redrawing them.
- Use Chakra UI v3 as the default component and styling system, as specified by the design handoff in `prototype/index.html`. Wire `src/theme/tokens.ts` into the Chakra theme. Use Chakra primitives for buttons, inputs, cards, and checkboxes rather than recreating them with HTML and custom CSS.
- Prefer shared UI components and their existing variants for controls, forms, and feedback. Add custom CSS only for visual gaps; reuse design tokens and scope screen-specific styles to the relevant component or page.
- Put HTTP input rules, normalization and validation messages in Laravel Form Requests under `backend/app/Http/Requests`. Controllers consume validated data. Resolve task ownership before validation so missing and foreign tasks both return 404.
- For backend behavior changes, add focused Pest tests with deterministic synthetic data. Run them with the project PHPUnit configuration against the separate MySQL database `zentask_test`. Use `RefreshDatabase` for feature tests and `DatabaseMigrations` for integration tests that need schema changes or independent connections.
- Keep secrets, actual data and machine-local tools out of Git. If local skill guidance conflicts with the assignment or these instructions, surface the conflict before changing scope.

## Definition of done

1. Before coding, agree on the behavior, scope, and acceptance criteria. Use `$grill-me` when an unresolved choice changes observable behavior; record the decision, not the full discussion.
2. Run the relevant checks in Commands and review the diff against the README and agreed criteria before handing it off. For UI changes, follow [Browser acceptance](./docs/acceptance.md) on localhost. Before submission, verify the full journey. Report what actually passed; if a required check could not run, mark the change unverified and name the blocker.
3. When the same failure recurs, fix it and add the smallest reliable check that fails without the fix and passes with it. Prefer Pest, Jest or an existing lint check; use a browser test for browser-only behavior. If no reliable automated check exists, add a concrete checklist item and say why. Don't hand off a known failure as done. Human review still owns scope, trade-offs and final submission.
