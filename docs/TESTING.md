# Verification

Commands: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`, `bun x playwright install chromium`, `bun run test:e2e`.

Latest executed unit/integration run: **64 passed**, including exact money/split rounding, nine transaction ledger types, leap years/start days 29–31, seven bank-label parsers/Buddhist dates/invalid times, quiet hours, SQL migrations, private-wallet/transaction/evidence scope, spoofed wallet IDs, duplicate evidence/submission, rollback, two-leg transfers, contribution masking, fund no-split/insufficient balance, partial settlement, deletion/restore and overpayment history, credit purchase/payment/limit, refund ceiling/cumulative partial rounding, savings idempotency, recurring confirmation, outbox dedupe, financial replacement/replay/rollback, linked settlement receipt, personal-budget responsibility, reconciliation/replay and concurrent duplicate requests.

PGlite runs actual PostgreSQL SQL/application code inside the test process, but serializes its connections; this is not a substitute for real parallel Neon-session contention testing. Neon network/driver behavior has not been tested without real credentials. Attachment streaming/upload/push providers are not mocked in the production app and have not been exercised against live services.

Latest executed public E2E run: **5 passed** using Chromium: setup guidance/redirect, manifest/icons/share declaration, anonymous API denial, cron denial/static-cache boundary, mobile width overflow. No authenticated Google end-to-end business flows are claimed. Add a dedicated isolated staging database and real test OAuth accounts to verify full workflows without a production auth bypass.

Production build and lint/type check have passed during development; rerun after modifications. Login desktop screenshot was visually inspected. No authenticated dashboard screenshot, bank-slip corpus, physical-device push test, cold-start measurement or Lighthouse measurement has been performed.

## Physical-device / staging release checklist

- [ ] Google login with both allowlisted verified accounts; deny a third account. Revoke an account and confirm existing session loses financial access.
- [ ] A's personal income/expense/wallet/evidence absent from B's UI, API, export, tooltips and modified-ID requests. Shared reads work; B cannot edit A's shared transaction.
- [ ] Create wallet, income, expense, transfer, contribution, withdrawal, shared split, partial/full settlement, receiver receipt, refund, credit purchase/payment; reconcile ledger after delete/edit/restore.
- [ ] Two concurrent Neon clients submit the same UUID and separate mutations; verify one idempotent result and no lost ledger legs. Force database/storage errors and inspect rollback/orphan handling.
- [ ] Private Blob original, thumbnail, unauthorized download, redacted-copy opt-in, size/MIME rejection and quota failure.
- [ ] Real consented bank slips for each target bank; Thai date/amount/name/ref corrections; QR missing fields; duplicate controls; multi-slip queue; worker cancel/mobile memory.
- [ ] Android Chrome: install, standalone launch, closed-app push, notification click, Share Target, offline draft send/replay, update with unsaved form.
- [ ] iPhone Safari: Add to Home Screen, launch from icon, supported OS push permission, closed-app push, share/gallery fallback, safe areas and keyboard.
- [ ] Desktop/tablet, light/dark/system, reduced motion, keyboard/focus, charts/calendar/date-range behavior.
- [ ] Logout clears drafts/share inbox, revokes the current push subscription; switch accounts on one device and verify no previous user's local data.
- [ ] Quiet hours, disabled notification types, expired subscription, outbox retry, daily cron overlap and lock-screen financial privacy.
- [ ] Production cold-start/dashboard timings and OCR duration/memory measured on a representative phone/network. No 1–2 second performance claim before measurement.
- [ ] Backup/restore rehearsal and quota alerts for Neon, Vercel Functions, Blob storage/operations/delivery.
