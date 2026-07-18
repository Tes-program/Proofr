# AGENTS.md — PROOFR Engineering Rules

This file is the single source of truth for how code gets written in this
repo. Every coding agent (Claude Code, or any other agent/human) reads this
before touching any file. Nested CLAUDE.md files inside apps/* add
app-specific detail on top of these rules — they never override them.

If a rule here would block you from finishing a task, stop and flag it in
your output rather than silently working around it.

## 1. What this project is

PROOFR is a Proof-of-Revenue platform for the API Conference Lagos 2026
Developer Challenge (powered by Monnify). Informal merchants collect
payments through Monnify reserved virtual accounts; we turn that
transaction history into a trust signal ("proof of revenue") a lender can
act on.

Three surfaces, one monorepo:

- apps/api — NestJS + MongoDB. Owns all business logic, Monnify
  integration, and the database. Nothing else talks to Mongo.
- apps/mobile — Expo/React Native. Merchant-facing: register, view
  reserved account, revenue dashboard, generate/share Proof-of-Revenue
  report.
- apps/web — Next.js. Lender-facing (view a shared report, mock-approve a
  loan) and admin-facing (merchant list, fraud queue).
- packages/shared-types — Zod schemas + inferred TS types. The only place
  a domain shape is defined. Never redefine a domain type locally in an
  app.

## 2. Explicitly cut from scope

- Live BVN/NIN verification calls — pass through to reserveAccount only,
  KYC status is SUBMITTED not VERIFIED.
- Multi-country, cash digitization, accounting suite, insurance, supplier
  financing.
- Real loan disbursement / real repayment automation — mock only, clearly
  labeled in the UI.

## 3. Non-negotiable rules

### TypeScript

- strict: true everywhere, via a shared base tsconfig every app extends.
- No `any`. Missing a type means defining it, not casting around it.
- No `as` without a one-line comment explaining why it's safe.
- Discriminated unions + exhaustive switch (never default case) for
  multi-state values: KYC status, fraud flag type, webhook event type.

### Error handling

- Never swallow an error silently. Rethrow (wrapped in a domain exception),
  return a typed error the caller must handle, or log at error level with
  enough context (merchant/transaction id) to debug from the log line
  alone.
- Every Monnify call and every Mongo write has an explicit failure path.
- Nest controllers throw typed HttpException subclasses — never leak raw
  driver/axios errors or stack traces in a response.
- Client apps never show a raw error or stack trace — map known states to
  specific messages, fall back to one generic error state.

### Testing

- Every service gets unit tests: happy path, each explicit error branch,
  documented edge cases.
- Webhook ingestion needs a test proving idempotency — the same
  transaction reference submitted twice must not double-count revenue.
  This is the most important test in the codebase.
- Controllers get integration tests for the happy path and at least one
  validation failure.
- No test committed skipped or `.only`. A red test blocks the PR.

### Database / performance — no N+1, ever

- Never await a Mongo query inside a loop. Use $in, an aggregation
  pipeline, or .populate() instead.
- Every field a query filters or sorts on gets an index, added in the same
  commit as the schema change.
- Read-only queries use .lean(). If you're not calling .save() on the
  result, it's .lean().
- Every list endpoint that could return more than ~50 documents is
  paginated.
- Revenue aggregation moves to a Mongo aggregation pipeline once in-memory
  reduction becomes a bottleneck — flag this explicitly if you touch
  revenue calculation and leave it as in-memory for now.

### API design

- Every mutating endpoint validates input via a DTO or shared Zod schema
  — never trust a raw request body past the controller boundary.
- Webhook endpoints verify the sender's signature first, before any other
  logic, and are idempotent on the provider's transaction reference.
- A given resource has one consistent response shape across every
  endpoint that returns it.

### Security

- Passwords hashed with bcrypt — never logged or returned in a response.
- Never log secrets, raw BVN/NIN, or full webhook payloads at info level.
- Public unauthenticated routes return an explicit allow-list of fields —
  never the raw Mongo document.

### Monorepo conventions

- Cross-app types come from @proofr/shared-types via workspace:* — never a
  relative cross-app import.
- A shared-types change updates every consumer in the same PR.
- Run pnpm typecheck && pnpm test from root before calling anything done.

## 4. Definition of done

1. pnpm typecheck passes for every affected app.
2. pnpm lint passes.
3. pnpm test passes, including new tests for new behavior.
4. No any, no unexplained as, no swallowed errors, no N+1.
5. Shared-types changes compile in every consumer.
6. State, in your final summary, anything you deliberately simplified.

## 5. How to work in this repo

- Read this file, then the nearest CLAUDE.md, before writing anything.
- Small, reviewable commits — conventional commit format enforced by
  commitlint.
- Match existing patterns in a module unless you have a stated reason to
  deviate.
- When a prompt conflicts with this file, this file wins — say so.
