# Dependency compatibility and audit

Installed stable Next.js 16.4.6, React/React DOM 19.3.1, next-auth 4.24.15 (stable Auth.js v4), Drizzle ORM 0.45.4, drizzle-kit 0.31.11 and Neon serverless 1.2.1. TypeScript is pinned to 5.9.x and ESLint 9.x to match supported plugin peers rather than installing incompatible major versions. Bun lockfile is checked in for frozen installs; production uses Node, not Bun runtime.

An executed `bun audit` initially reported transitive Zod 4.1.11, uuid 8.x and esbuild 0.18.x. The application itself already used patched Zod. Package overrides now resolve all copies to Zod 4.6.7, uuid 11.1.1 and esbuild 0.28.2.

Reasons: [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), [uuid advisory](https://github.com/advisories/GHSA-w5hq-g745-h8pq), [esbuild advisory](https://github.com/advisories/GHSA-67mh-4wv8-2f99). These are explicit overrides across some upstream major ranges, so keep the compatibility checks when updating/removing them.

After override installation, executed `bun audit`: no known vulnerabilities found. Executed drizzle schema generation: no changes required, CLI loaded successfully. Executed ExcelJS workbook generation: valid 6,424-byte XLSX produced using the patched uuid. Build/unit/integration/public E2E are rerun after these changes. OAuth/provider behavior still requires real credentials; the scan does not replace security review.

Current source uses native CSS and CSS transitions rather than adding Tailwind/shadcn/Motion solely for styling. React Hook Form handles forms; Zod validates server boundaries. There is no Zustand/TanStack Query because server-scoped fetch and local form state suffice for two users. No paid AI API is used. Browser image OCR is lazy; charting is dynamically imported.
