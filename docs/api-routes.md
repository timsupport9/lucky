# ExpertHub API & Operational Routes Reference

## Operational & Health Probes
* `GET /health` — Lightweight liveness check returning `{ status: "ok", uptimeSeconds, timestamp }`.
* `GET /ready` — Readiness probe checking API, background queue stats, and database connectivity (`200` when ready, `503` when degraded).

## Payments & Webhooks
* `POST /api/payments/intents` — Authenticated, rate-limited payment intent creation supporting `Idempotency-Key` header (`amount`, `currency`, `provider`, `purpose`, `referenceId`).
* `GET /api/payments/intents/:id` — Retrieve payment intent status for the authenticated owner.
* `POST /api/webhooks/:provider` — Inbound webhook receiver (`mpesa`, `stripe`, `paypal`) with HMAC-SHA256 signature verification and event deduplication.

## Uploads, Notifications, Search, Preferences & Exports
* `POST /api/uploads` — Authenticated, rate-limited upload endpoint validating MIME type and byte size.
* `GET /api/notifications` — Paginated user notifications (`?page=1&limit=20&unread=true`).
* `PATCH /api/notifications/:id/read` — Mark a single notification as read.
* `POST /api/notifications/read-all` — Mark all unread notifications for the current user as read.
* `GET /api/search` — Cached multi-entity search (`?q=...&type=all|courses|experts|events|resources&page=1&limit=20`).
* `GET /api/preferences` — Fetch user locale, timezone, theme, and notification settings.
* `PATCH /api/preferences` — Update user preferences.
* `GET /api/export/:dataset` — Export dataset (`wallet-transactions`, `audit-logs`) as `csv` (`?format=csv`) or `json` (`?format=json`).
