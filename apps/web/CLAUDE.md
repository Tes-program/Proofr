@AGENTS.md

# CLAUDE.md — apps/web

Read the root `AGENTS.md`/`CLAUDE.md` first; this only adds web-specific
detail. The `@AGENTS.md` line above pulls in this folder's own warning that
this Next.js version (16) has real breaking changes from older training
data — `params`/`searchParams` are async everywhere, `next lint` is gone,
Turbopack is the default. Re-check `node_modules/next/dist/docs/` for
anything not covered here before assuming prior Next.js knowledge holds.

## Structure

- `src/app/` — App Router. Server components by default; `"use client"`
  only on `ApproveLoanButton.tsx` and the `/lender` entry-point form (the
  only two places with actual interactivity/state).
- `src/lib/api.ts` — the only place that calls the PROOFR API. Every
  response is parsed through its `@proofr/shared-types` Zod schema. Reads
  `API_URL`/`ADMIN_API_KEY` from `process.env` directly — **no**
  `NEXT_PUBLIC_` prefix, since every call happens server-side.
- `src/lib/format.ts` — pure, framework-free helpers (`formatNaira`,
  `trendBarHeight`, `extractShareToken`, `totalPages`) kept separate from
  components specifically so they're trivial to unit test without
  rendering anything.
- `src/components/` — shared presentational pieces (`ConfidenceBadge`,
  `RevenueTrendChart`, `EmptyState`, `Pagination`). `Pagination` is plain
  `<Link>`s with no client JS — pagination is just a URL `?page=` param.
- Each route segment that fetches data has its own `loading.tsx`. One root
  `app/error.tsx` (required to be a Client Component by Next) and one root
  `app/not-found.tsx` cover the generic cases; `app/lender/[shareToken]/not-found.tsx`
  gives a report-specific 404 message when `notFound()` fires from that page.

## Test command

`pnpm --filter web test` (Vitest + Testing Library, jsdom environment).
`vitest.setup.ts` explicitly wires up Testing Library's `afterEach(cleanup)`
— with `test.globals` off, Testing Library's own auto-cleanup silently never
registers (it only hooks a _global_ `afterEach`), so multiple `render()`
calls in one file will pile up in the DOM without this.

## Gotchas

- The admin portal (`/admin`, `/admin/fraud-queue`) has no login of its
  own — it holds `ADMIN_API_KEY` server-side and sends it on every request.
  This is a deliberate hackathon-scope simplification (see AGENTS.md's
  "state the decision" rule): a real deployment needs its own admin auth in
  front of these routes.
- Don't fetch data from a Client Component. If a page needs interactivity
  _and_ data, fetch server-side in the page and pass data down as props to
  a small client child (see `ApproveLoanButton`, which takes no props
  because it has nothing to fetch — it's pure local UI state).
- `params`/`searchParams` are `Promise`s on every page/layout — `await`
  them, don't destructure directly off the props object.
