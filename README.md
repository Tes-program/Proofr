# PROOFR

Proof-of-Revenue for informal Nigerian merchants — built for the **API
Conference Lagos 2026 Developer Challenge, powered by Monnify**.

Merchants collect payments through a Monnify reserved virtual account. We
ingest the transaction webhooks, run lightweight fraud checks, compute a
revenue summary, and generate a shareable Proof-of-Revenue report a lender
can view and act on.

Read [`AGENTS.md`](./AGENTS.md) before touching any code — it's the binding
engineering rules file for this repo. `CLAUDE.md` (root and per-app) adds
agent-specific and stack-specific notes on top of it.

## Monorepo layout

- `apps/api` — NestJS + MongoDB. Owns all business logic, the Monnify
  integration, and the database.
- `apps/mobile` — Expo/React Native. Merchant-facing app.
- `apps/web` — Next.js. Lender portal (view a shared report) and admin
  portal (merchant list, fraud queue).
- `packages/shared-types` — Zod schemas + inferred TS types shared by every
  app. The only place a domain shape is defined.
- `packages/config` — shared `tsconfig`/`eslint`/`prettier` base config.

## Prerequisites

- **Node.js 22.13+** (required by the Expo SDK this app targets — an
  older Node version will cause confusing mobile-only failures).
- **pnpm** — `corepack enable` will pick up the version pinned in
  `package.json`'s `packageManager` field automatically.
- **MongoDB** reachable at a connection string you control. Either:
  - `docker run -d -p 27017:27017 --name proofr-mongo mongo:7`, or
  - a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster.
- A Monnify **sandbox** account (API key/secret, contract code) if you want
  to exercise the real Monnify integration — not required to run the app,
  seed demo data, or run the test suites.

## Setup (fresh clone → running app)

```bash
git clone <repo-url>
cd proofr
pnpm install

cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
# edit apps/api/.env — at minimum set MONGODB_URI to your Mongo instance
# and pick any values for JWT_SECRET / ADMIN_API_KEY (they just need to be
# set and shared between apps/api and apps/web's ADMIN_API_KEY)

pnpm --filter api seed        # creates 3 demo merchants + transaction history
pnpm --filter api dev         # http://localhost:3001
pnpm --filter web dev         # http://localhost:3000 (in a second terminal)
pnpm --filter mobile start    # Expo dev server (in a third terminal)
```

Log in to the mobile app with any seeded merchant's email (see the seed
script's console output) and password `demo-password-123`.

Verify everything is wired correctly:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

If this whole sequence takes you more than 10 minutes on a fresh clone,
that's a bug in this README — fix the README, not yourself.

## Common commands

Run any script scoped to one app instead of the whole repo:

```bash
pnpm --filter api <script>      # build | dev | lint | typecheck | test | seed
pnpm --filter web <script>      # dev | build | lint | typecheck | test
pnpm --filter mobile <script>   # start | android | ios | lint | typecheck | test
```

## Demo

See [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md) for the timed live-demo
walkthrough and its network-drop fallback plan.

## What's deliberately out of scope

See `AGENTS.md` §2 — no live BVN/NIN verification, no multi-country
support, no real loan disbursement (the lender "approve loan" action is a
clearly-labeled mock).
