# Verification record — 2026-11-27 (Asia/Bangkok)

Executed locally on Windows with Node 22.12.0 and Bun 1.2.19:

| Check | Observed result |
|---|---|
| bun install --frozen-lockfile | Passed, lockfile unchanged |
| bun run lint | Passed |
| bun run typecheck | Passed |
| bun run test | 64 passed (unit + real PostgreSQL/PGlite integration) |
| bun run build | Passed, optimized Next.js production build |
| bun run test:e2e | 5 passed (public/anonymous/manifest/mobile Chromium checks) |
| bun audit | No known vulnerabilities found after documented dependency overrides |
| Drizzle schema generation | CLI passed; generated migrations and registered custom integrity SQL |
| ExcelJS generation | XLSX produced successfully after uuid override |
| Original requirements SHA-256 comparison | Identical to attached source |

Private attachment permission logic was tested with PostgreSQL metadata; actual Blob bytes were not uploaded/downloaded. Desktop login screenshot inspected; public mobile width checked. No real Google OAuth, Neon connection, Blob provider, live bank-slip OCR, physical-device push/install/share, authenticated business-flow E2E, production migration or deployment has been executed.

At the time of the verification recorded above, the repository had an unborn dev HEAD and no remote modifications. Subsequent Git publishing is separate from deployment. Local credentials belong only in the ignored .env.local; the repository includes .env.example. See REQUIREMENT_TRACEABILITY.md for remaining feature and verification limits.
