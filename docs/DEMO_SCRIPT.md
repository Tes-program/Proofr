# PROOFR — Live Demo Script

Total time: **~5 minutes**. Runs entirely on seeded demo data
(`pnpm --filter api seed`) — nothing here depends on live-triggering a
Monnify sandbox transfer on stage.

Before going on stage:

1. `pnpm --filter api seed` — recreates the 3 demo merchants and their
   transaction history (including one flagged transaction) from scratch.
2. Have `apps/api`, `apps/web`, and the mobile app (Expo Go or simulator)
   all running and already loaded once, so nothing cold-starts on stage.
3. Know the demo merchant credentials: any seeded email (printed by the
   seed script — e.g. `amaka@demo.proofr.app`) / password
   `demo-password-123`.

## 1. The problem (30s)

Say it, don't show it: informal Nigerian merchants have real revenue but
no paper trail a lender trusts. PROOFR turns their Monnify transaction
history into a trust signal.

## 2. Merchant app — mobile (90s)

1. Open the mobile app, log in as **Amaka Foods**
   (`amaka@demo.proofr.app` / `demo-password-123`).
2. Point out the **reserved account** card — this is a real Monnify NUBAN
   Amaka's customers pay into directly.
3. Point out the **revenue summary** — gross inflow, verified revenue,
   flagged amount, and the confidence score badge. Explain the score in one
   sentence: it's a transparent formula (flagged-amount ratio + a
   thin-history penalty), not a black box.
4. Tap **Generate & share report** → the OS share sheet opens with a real
   link. Copy it (or note it down) for the next step.

## 3. Lender portal — web (90s)

1. Go to `/lender` on the web app, paste the link from step 2.
2. Walk through the rendered report: merchant snapshot, confidence badge,
   revenue stats, the daily trend chart, and the "1 flagged transaction"
   line.
3. Click **Approve loan (mock)** — call out clearly that this is a
   labeled demo action, not a real disbursement.

## 4. Admin portal — fraud queue (60s)

1. Go to `/admin` — show the merchant list (KYC status column).
2. Go to `/admin/fraud-queue` — show Amaka's flagged transaction, with
   `SELF_FUNDING` as the reason. Explain it in one sentence: the payer
   account matches one of the merchant's own reserved accounts.

## 5. Close (30s)

One sentence on what's next: real Monnify Verification API integration
for KYC, real loan disbursement, more fraud rules — all clearly scoped out
of this build on purpose (see `AGENTS.md`).

---

## Fallback if the network drops

- Have a **screen recording** of the full walkthrough above ready to play
  (record it once during rehearsal, after seeding demo data).
- If only the mobile app fails: skip straight to the web lender portal —
  pre-generate one report link _before_ going on stage and have it saved
  in a notes app so you can paste it into `/lender` even without a working
  mobile demo.
- If the API itself is unreachable: fall back to the screen recording
  entirely. Don't attempt to debug live on stage.
