# Database

Source of truth: `src/db/schema/index.ts`, `src/db/migrations/*.sql`. Money is NUMERIC(18,2); JS arithmetic for financial writes uses bigint satang; timestamps are TIMESTAMPTZ. JSON split amounts are decimal strings, constrained by an immutable SQL validator to sum exactly to the transaction amount when present.

20 tables: households, users, wallets, categories, transactions, wallet_entries, attachments, plans, savings_contributions, recurring_occurrences, financial_cycles, settings, notifications, push_subscriptions, notification_outbox, audit_logs, idempotency_keys, change_requests, merchant_rules, rate_limits.

`users.google_id` is unique. Household slots are unique and constrained to 0/1. No separate OAuth-token table is needed because access/refresh tokens are not retained and sessions use encrypted Auth.js JWT cookies.

`plans.kind` normalizes common metadata for BUDGET / SAVING / RECURRING / WISHLIST. Savings allocations have a separate history. Recurring completion has a unique (plan, due date) constraint. Dynamic pending/overdue status is derived from due date; only PAID/SKIPPED/CANCELLED are persisted.

Balances = opening_balance + sum(wallet_entries.amount joined to transactions with deleted_at IS NULL). CREDIT_CARD balance is signed: negative means debt. Savings allocations are never included again in asset totals.

Splits are stored on each transaction rather than a separate relation because there are exactly two users. Settlement payments and linked receipt confirmations use transactions of type SETTLEMENT; receipts have original_id and do not change shared debt a second time. There is no per-expense settlement allocation table: current implementation computes net household debt and preserves the payment history even if an expense is changed/deleted.

Indexes: household/access/date on transactions, wallet access, wallet entry lookup, category lookup, plan scope, idempotency user/key, recurring plan/date, and active-only unique slip references/hash/QR. Evidence uniqueness is household-wide, with a generic conflict message that does not disclose the other user's transaction.

Run `bun run db:migrate` with a direct DATABASE_URL_UNPOOLED. Migration runner stores file hash in couple_migrations and uses a session advisory lock. Generated schema snapshots cover Drizzle changes; registered custom migration 0004 adds parent/original FKs and cross-column invariants. Never alter an applied migration; add a new file. Test migrations with `bun run test` before running against Neon.
