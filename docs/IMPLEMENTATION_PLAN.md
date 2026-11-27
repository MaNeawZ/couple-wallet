# Implementation plan

Source: REQUIREMENTS.md (original prompt preserved verbatim).

1. Establish dev branch, Bun/Next.js/TypeScript, quality tools and CI.
2. Model users, household, private/shared resources and immutable ledger effects; generate checked migrations.
3. Implement verified Google allowlist, provider identity and query-scoped authorization.
4. Implement money/cycle/split domain functions and atomic, idempotent financial application service.
5. Build Thai responsive finance UI backed exclusively by authorized database reads and writes.
6. Add budgets, savings allocations, recurring confirmations, reports, calendar and settings.
7. Add private attachments, browser OCR, duplicate detection and review before saving.
8. Add PWA, account-scoped offline drafts, share target, private notification center/outbox/push and daily scan.
9. Execute lint, type check, unit/integration/E2E checks and production build; record evidence and remaining limitations honestly.

Target hosting is Vercel/Neon as explicitly requested, with repository-local development. No Sites hosting, remote Git changes, paid services or production migrations are implied. Missing external credentials must fail closed and never generate fake financial data.
