# Security

Server-verified Google email and provider subject, exactly two allowlisted accounts, database two-slot constraint, encrypted JWT sessions and normal Auth.js secure cookie behavior over HTTPS. No test login or development credential provider is present.

All financial SQL includes household and owner/shared scope before fetching data. Shared responses mask private account IDs/names. Creator-only mutation is enforced independently of read permission. Export and evidence access use the same session-derived identity; audit history is actor-scoped. No client owner/household field is accepted.

Mutations check Origin, Zod schemas and allowlisted assignments; SQL uses bound parameters. Database-backed per-user counters limit financial writes and uploads across serverless instances. Cron uses a constant-time secret comparison. Push endpoints are HTTPS and limited to known Google/Mozilla/Apple push domains to reduce SSRF exposure.

Headers: CSP, no framing, no sniffing, strict referrer policy, HSTS, camera same-origin and disabled microphone/geolocation. OCR requires WebAssembly, a worker and model/CDN network access; CDN resources are not self-hosted or integrity-pinned yet. Revisit CSP when changing OCR dependencies. React renders descriptions as text; CSV prefixes formula-like cells; Excel cells are stored as strings.

Uploads are authenticated, limited to 3 MB input and 20 megapixels decoded, decoded by sharp, restricted to JPEG/PNG/WebP and re-encoded without original EXIF. Store original-byte hash as metadata. Original evidence is private to uploader. Shared evidence requires a separate opt-in pre-redacted copy; the app does not perform automatic redaction. Ownership is checked before thumbnails or full bytes are read. Storage cap rejects new uploads and never deletes old evidence automatically.

If database registration fails after Blob upload, the newly uploaded blob is deleted best-effort. A process crash between those operations can still leave an orphan; reconcile against metadata manually before deleting any blob. No automatic unreferenced-blob cleanup job exists.

Service worker caches only static Next assets/icons and the public offline shell. Drafts and received share files live unencrypted in account-scoped IndexedDB on the current device and are cleared on logout/account switch; device/OS security remains relevant. Financial HTML, API responses and evidence are not service-worker cached. Push payloads always hide financial details.

Not a bank API integration, slip authenticity checker or funds custodian. No bank passwords, full card number or CVV are collected. Security review, actual two-account IDOR tests over deployed HTTP and device push/logout tests remain release gates. `bun audit` was executed; transitive Zod/uuid/esbuild were pinned to patched versions via overrides and the final scan found no known vulnerabilities. This scan is not a guarantee against all vulnerabilities; see DEPENDENCIES.md.
