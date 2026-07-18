# CLAUDE.md — apps/api

Read the root `AGENTS.md` and `CLAUDE.md` first. This file only adds
API-specific detail on top of those.

## Structure

One folder per domain module under `src/`, each with the same shape:
`<name>.module.ts`, `<name>.service.ts` (+ `.spec.ts`), `<name>.controller.ts`
(+ `.spec.ts` for anything with an HTTP surface), `schemas/*.schema.ts`
(Mongoose), `mappers/*.mapper.ts` (Mongoose document → `@proofr/shared-types`
domain type, and the _only_ place that mapping happens for that resource).

- `auth/` — JWT for merchants (`JwtAuthGuard` + `MerchantSelfGuard`) and a
  static-header `AdminGuard` for the admin portal. Split into
  `jwt-config.module.ts` (JwtModule/PassportModule setup) and
  `auth-guards.module.ts` (the guards themselves) specifically so feature
  modules can import guards without pulling in `AuthModule` → `MerchantsModule`
  → back to the guards, which would cycle.
- `monnify/` — the only place that talks to Monnify's HTTP API or verifies
  webhook signatures.
- `common/pipes/zod-validation.pipe.ts` — wrap any shared Zod schema in
  `new ZodValidationPipe(Schema)` inside a `@Body()`/`@Query()` decorator
  instead of a class-validator DTO.
- `common/exceptions/domain-exceptions.ts` — every thrown exception a
  controller can produce lives here as a typed `HttpException` subclass.
- `test-utils/mongo-memory.util.ts` — spins up `mongodb-memory-server` and
  hands back a connection URI; every service/controller spec that touches
  Mongo uses this instead of mocking Mongoose query chains.

## Test command

`pnpm --filter api test` (Jest, specs colocated as `*.spec.ts`). Integration
specs boot a real (in-memory) Mongo — after `Test.createTestingModule(...).compile()`,
grab the connection/model via `getConnectionToken()` / `getModelToken()`
from `@nestjs/mongoose`, **not** `mongoose.connection` directly —
`MongooseModule.forRoot()` creates its own `Connection` instance separate
from the global mongoose singleton, so reaching for the global one silently
talks to a disconnected connection and every `dropDatabase()`/`close()` call
in `afterEach`/`afterAll` hangs until the Jest hook timeout.

## Gotchas

- A Mongoose `@Prop()` on a field typed as a union imported from another
  package (e.g. `kycStatus: KycStatus`) needs an explicit `type: String`
  (or `type: [String]` for arrays) in the decorator options — reflect-metadata
  can't infer a design type for a union from a cross-package import, and
  Nest throws `Cannot determine a type for the "X" field` at schema-load
  time without it.
- Never return a raw Mongoose document/subdocument-array through a mapper.
  Map every field into a plain object explicitly (see `merchant.mapper.ts`'s
  `monnifyReservedAccounts` handling) — besides the AGENTS.md allow-list
  rule, a raw Mongoose `DocumentArray` compared with Jest's `toEqual` throws
  a bizarre `'caller', 'callee', and 'arguments'` strict-mode error.
- The Monnify webhook payload shape (`monnify-webhook.ts` in shared-types)
  and the signature header/algorithm (`monnify-signature.util.ts`) are
  modeled from public docs, not a captured sandbox payload — verify both
  against a real `ngrok`-captured delivery before the live demo.
- `bcryptjs` is used instead of `bcrypt` deliberately — no native build step,
  so it installs cleanly on any teammate's machine without build tools.
- Jest is pinned to the `^29.7.0` line here on purpose, not `^30.x`. As of
  this writing, `jest@30.4.x`'s `jest-runtime` calls
  `moduleMocker.clearMocksOnScope()` in a way that breaks even trivial specs
  with `TypeError: this._moduleMocker.clearMocksOnScope is not a function`
  — a real upstream issue, not a config problem on our end. If you want to
  try Jest 30 again later, verify the full suite passes before merging.
- `mongodb-memory-server` caches its downloaded `mongod` binary under
  `node_modules/.cache/mongodb-memory-server`. A `rm -rf node_modules`
  wipes that cache, but pnpm's postinstall-script tracking doesn't know
  the artifact is gone — it won't re-download automatically, and every
  Mongo-backed spec's `beforeAll` will just hang until the Jest hook
  timeout. If specs that touch `MongoMemoryTestContext` start timing out
  right after a clean reinstall, warm the cache once manually:
  `node -e "require('mongodb-memory-server').MongoMemoryServer.create().then(s=>s.stop())"`.
- `test` runs with `--maxWorkers=4`, not Jest's default (CPU count - 1).
  ~8 of our specs each spin up their own `mongod` via `mongodb-memory-server`;
  letting Jest run all of them at full parallelism — especially alongside
  `apps/web`'s and `apps/mobile`'s test suites when everything runs together
  via `pnpm test` at the repo root — causes some `mongod` instances to
  crash outright (`fassert() failure`) from resource contention. If you see
  that error, it's this, not a real bug.
