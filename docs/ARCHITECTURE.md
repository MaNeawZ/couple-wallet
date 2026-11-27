# Architecture

Modular monolith in a single Next.js Node.js application. Vercel hosting is the target; no separate backend, Docker, Firebase or Redis.

- Presentation: Thai client workspace, server route guard, lazy chart and OCR.
- Application: `modules/finance/service.ts` validates resource scope and orchestrates financial mutations.
- Domain: `lib/domain.ts` exact integer-satang arithmetic, deterministic split remainder, Bangkok dates and month-clamped cycles.
- Persistence: Drizzle schema + generated SQL migrations; parameterized PostgreSQL queries through the Neon WebSocket Pool/client for interactive transactions. `getDrizzle()` exposes typed ORM access. No assumptions that Neon HTTP batch transactions support interactive row locks.
- Infrastructure: private Blob storage adapter, Auth.js Google JWT session, browser IndexedDB drafts, service worker static cache, notification outbox and web-push.

Financial writes lock the household row before processing. This deliberately serializes a two-person household, making duplicate/refund/settlement mutations predictable. Both transfer entries, transaction, idempotency record and audit commit in one transaction. Independent households could proceed concurrently; this app provisions only one.

Identity is established from a verified Google subject and server allowlist. No client-supplied owner/household identity is trusted. Read scopes are included in SQL. Shared transaction responses mask private source/destination wallet IDs and names; wallet balances are queried separately with their own permissions.

Service worker never caches financial APIs, slips or authenticated HTML. Offline drafts require an explicit user confirmation to send. Share inbox is bound to an authenticated user ID and cleared on logout/account switch. Native share handling requires an installed/active service worker.

No shared financial response cache. UI requests are no-store; charts receive only authorized aggregates. Budget usage and recurring occurrence reads are batched. Household contention is acceptable for two users; it would require redesign for a large service.
