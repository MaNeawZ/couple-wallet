# Notifications

In-app records belong to exactly one user, have read state and unique dedupe_key. Each new record gets an outbox entry atomically. Push sends a generic message without names, money or slip details. Open notification deep links only to relative same-origin routes.

Business events enqueue settlement/change-request/split-change/goal completion notices. Financial route completion runs a best-effort scan/dispatch with Next.js after(); a daily cron re-scans committed state and retries outbox work. Budget thresholds are 80% and 100%, recurring notices use due dates, low fund checks use configured minimum, and card reminders use due day. Default does not notify ordinary partner expenses unless they materially change a shared split.

Per-user pushEnabled, disabledTypes and Bangkok quietStart/quietEnd are stored in settings. Current disabledTypes applies to push dispatch; in-app center retains the event. Quiet-hour delivery is deferred. Multiple subscriptions per user are supported. Expired 404/410 subscriptions are removed; other errors retry, up to eight dispatch attempts. Identical notification tag collapses duplicate browser notifications if a retry repeats after a partial send.

Cron is `0 1 * * *` UTC, roughly 08:00 Bangkok, once a day for Hobby compatibility. It does not promise a precise minute. The after() path improves prompt delivery when app mutations occur; deferred retries with no activity may wait until the next daily scan. Cron requires CRON_SECRET and does not post recurring payments.

Actual VAPID credentials/device subscriptions are missing in this checkout, so real push delivery is unverified. Run manual tests for quiet hours, expiry, multiple devices, account changes, closed-app delivery, lock-screen privacy and duplicate retry. Provider quotas, network failures and serverless max duration limit daily work. No persistent background worker/server is used.
