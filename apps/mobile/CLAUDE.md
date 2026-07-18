@AGENTS.md

# CLAUDE.md — apps/mobile

Read the root `AGENTS.md`/`CLAUDE.md` first; this only adds mobile-specific
detail. The `@AGENTS.md` line above pulls in this folder's own note about
checking the versioned Expo SDK docs before writing Expo-specific code.

## Structure

- `src/api/` — one file per resource (`auth.ts`, `merchants.ts`, `reports.ts`),
  all built on `client.ts`'s `apiFetch<T>()`. Every response is parsed with
  its `@proofr/shared-types` Zod schema before the caller sees it — never a
  raw JSON cast.
- `src/context/AuthContext.tsx` — the only place the JWT/merchantId live;
  persisted via AsyncStorage so the app doesn't force a re-login on every
  cold start.
- `src/navigation/RootNavigator.tsx` — picks the auth stack (Login,
  Registration) or the app stack (Dashboard) based on `AuthContext` state.
  A third `loading` state covers the AsyncStorage read on cold start.
- `src/screens/` — one screen per file; each owns its own loading/error
  state and never renders blank on a rejected request.
- `src/components/` — `LoadingView`, `ErrorView`, `EmptyState` — reused by
  every screen instead of each screen inventing its own empty/error markup.

## Test command

`pnpm --filter mobile test` (Jest via the `jest-expo` preset). Screen specs
mock `useAuth` and the relevant `src/api/*` module directly with
`jest.mock(...)` rather than rendering a real `AuthProvider` — faster, and
keeps each screen spec focused on that screen's own logic instead of
AsyncStorage plumbing.

## Gotchas

- Don't use browser-only APIs (`window`, `document`, `localStorage`) —
  there's no DOM. Persistence goes through
  `@react-native-async-storage/async-storage`.
- `EXPO_PUBLIC_API_URL` is the only way to point the app at a non-default
  API host — Expo only exposes env vars prefixed `EXPO_PUBLIC_` to the
  client bundle. On a physical device, `localhost` means the device itself,
  not your dev machine — use your machine's LAN IP.
- The mock navigation objects in screen specs are cast through
  `as unknown as Props['navigation']` — every screen only calls `.navigate`,
  so a full `NavigationProp` mock isn't worth the boilerplate. If a screen
  starts using more of the navigation API, extend the stub rather than
  reaching for a heavier mocking library.
- `Share.share()` (from `react-native` core) is used for the OS share
  sheet — no extra dependency needed.
