> Quick Overview
> **The repository**
> A React scaffold built on Vite with TypeScript. There is no backend
> prepared — that's up to you.

**The app**<br/>
This is what you will build: open `prototype/index.html` in your browser — a
clickable preview with mocked data, handed over the same way our product team
hands work to us.

**Use of AI** <br/>
We advise you to use AI tools (Claude, Copilot, Cursor, …) — we do, daily.
But submit only code you own: in the interview you will extend this exact
project live.

**Scope & quality** <br/>
Build exactly what's listed — nothing more. No extra features, no
over-engineering. We grade quality, not quantity: show us the best code you
can write.

![Zentask](./src/assets/readme/banner.png)

## Backend

Build your own REST API. From scratch.

- **PHP is strongly advised** — it is our stack (Symfony welcome). If you
  really don't work with PHP, use your preferred technology.
- **Auth is cookie-based**: register, login, logout. No tokens in
  `localStorage`, CSRF protection is a bonus.
- **Todos belong to users**: full CRUD + complete/incomplete, and a user can
  only ever see or touch their own todos.
- **Each todo gets a Jira-like key** (e.g. `ZEN00001`): prefix and digit count
  are set in backend config. Keys are per user, sequential, unique and never
  reused. Generate them in application code: no DB auto-increment, sequences,
  triggers or stored procedures.
- **OpenAPI schema is a required deliverable**: document your API
  and tell us in the README where to find it.
- **Persistence is your choice** — pick something you can defend.
- **`docker compose up` must start your backend (and database)**. If we can't
  run it in 5 minutes, we can't review it.

## Frontend

Build it against your own API, matching the prototype in `prototype/index.html`.

1. Login and register pages
2. A todo list with all todos of the logged-in user
3. Each todo has a quick actions button revealing delete and complete
4. Clicking a todo opens the todo detail page
5. The detail shows the todo in full length, with edit, delete, and
   mark-as-completed actions
6. The task form tracks unsaved changes: Save/Create stays disabled until the
   form is valid and actually differs from the saved values — reverting your
   edits re-disables it. Discard restores the saved values.

#### Technical requirements

- **Stateful fetching**: loading, error, and success states are handled.
- **Error handling**: failed requests surface to the user.
- **Component system**: basic building blocks (Button, Checkbox, Card…).
- **A tested utility function**: at least one utility covered with Jest.

#### Tooling

- Design tokens (colors, typography) live in `src/theme/tokens.ts` — wire them into any styling solution you like
- For unit testing, [Jest](https://jestjs.io/) is already installed
- Use our prettier, eslint, and typescript config for static testing
  `npm run lint`, `npm run format:check`, `npm run typecheck`

## Before you submit

Make sure every box ticks — on a clean machine, not just yours:

- [ ] `docker compose up` starts your backend — PHP or Node — together with its database
- [ ] `npm install`, then `npm start` runs the frontend (on `http://localhost:5173`) against it
- [ ] All tests pass: `npm test`
- [ ] Lint, formatting and types are clean: `npm run lint && npm run format:check && npm run typecheck`
- [ ] Your README explains the setup and where the OpenAPI schema lives

Feel free to update the README with any notes, feedback or comments.

**That's it! Good luck!**

## Try the demo

After [starting the app](#local-development), enter `martin@srpon.test` on the login page.
Solve the riddle or select **Reveal answer**, then type the answer as the password.
The demo account has four sample tasks and the same permissions as any other account.
Docker creates it once. Restarting preserves the account and its tasks.

Register with a different email to see an empty list. Select your name in the header to log out.
For this local exercise, registration accepts passwords from four characters up to 72 UTF-8 bytes,
skips email verification and signs you in immediately. Use only synthetic data and throwaway passwords.
The public demo credentials and relaxed password policy are for local review only.

## Authentication API

The [OpenAPI schema](./openapi.yaml) covers session lookup, registration, login, logout
and the read-only task list. Requests go through the Vite `/api` proxy.
Laravel stores sessions in MySQL with a 120-minute idle timeout. Start with `GET /api/session`
to obtain the session and CSRF cookies. Send the URL-decoded `XSRF-TOKEN` cookie in the
`X-XSRF-TOKEN` header on POST requests.

## Local development

Requirements: Docker with Compose and Node.js 24.

1. From the repository root, run `docker compose up`. It starts the Laravel backend and MySQL, installs PHP dependencies and runs migrations. Once ready, [the backend health endpoint](http://localhost:8001/up) returns HTTP 200.
2. In another terminal, run `npm install` and `npm start`. Open <http://localhost:5173>. If another project uses that port, run `npm start -- --port 5174 --strictPort`. Vite proxies local `/api` requests to Laravel.

With Docker Compose running and npm dependencies installed, run `make local-check` from the repository root for ESLint, Prettier, TypeScript, Jest, Pint and Pest. It does not apply formatting fixes. To check only one side, use `make check-frontend` or `make check-backend`. Stop the containers with `docker compose down`; the database volume is retained.
