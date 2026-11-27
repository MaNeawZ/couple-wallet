# Deployment and free-tier boundaries

Target: Vercel Node runtime, Singapore `sin1`, Neon region nearby. No external accounts or deployments were created during implementation.

1. Review changes, commit on dev, push to the existing GitHub origin.
2. Create prd from the desired reviewed commit and configure Vercel Production Branch = prd. Keep branch protection/review checks on prd and use PR dev → prd.
3. Create separate Neon development/production environments and private Blob stores. Set Preview env to development resources; Production env to production resources. Never expose production data to a preview build.
4. Configure canonical URLs, Google OAuth callback URLs, both verified allowlist accounts, secrets, Blob and VAPID variables from .env.example. Set public keys before building.
5. Back up database and files. Run `bun run db:migrate` with direct DATABASE_URL_UNPOOLED from the intended environment. The runner uses an advisory lock and migration file hash; it does not reset the database. No automatic production migration is included in CI.
6. Deploy/redeploy prd, sign in with both accounts, run seed for categories, verify IDOR/privacy and financial flows, then run physical-device PWA/push/slip checklist.
7. Verify Vercel scheduled job and authorization header, logs without financial payloads, and quota dashboards. Test restore of a backup in an isolated database.

Official documents checked 2026-11-27:

- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation): App Router/Node runtime compatibility. Installed Next 16.4.6 + React 19.3.1; stable Auth.js integration uses next-auth 4.24.15, whose peer range includes Next 16/React 19.
- [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver): WebSocket Pool is used for interactive transactions and locks.
- [Vercel Hobby cron](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing): daily rather than frequent cron; timing is not exact.
- [Vercel Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing): Hobby includes bounded usage; storage, delivery and operations must all stay in quota.
- [Neon Free storage update](https://neon.com/blog/neon-free-plan-1-gb-per-project): current published update says 1 GB/project. Older documentation can show 0.5 GB; verify the dashboard for the actual project/plan. Compute/egress/branch usage have separate limits.
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby): suitability and usage limits depend on the intended personal/noncommercial use and account terms.

Zero monthly cost is a target, not a guarantee. No paid service has been enabled. STORAGE_QUOTA_BYTES is only a database-metadata admission cap; it does not measure provider transfer, stale orphan blobs or billing. Free quotas may stop service. Store region/cold starts, third-party OCR model hosting, browser push and external OAuth availability remain operational dependencies.

Backups: permission-filtered CSV/Excel export does not include authentication state, full audit/configuration or Blob bytes. Use PostgreSQL pg_dump/Neon backup facilities plus separate private file backup. Restore to a new environment, verify migration/schema and evidence references, then change URLs only after verification. Do not log connection URLs or commit backups.
