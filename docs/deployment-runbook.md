# ExpertHub Deployment & Operations Runbook

## 1. Pre-Deployment Checks
1. Clean stray candidate files (dry-run first):
   ```bash
   node scripts/cleanup-stray-files.js
   node scripts/cleanup-stray-files.js --apply
   ```
2. Run route consistency & build checks:
   ```bash
   node scripts/check-routes.js
   node scripts/verify-build.js
   ```
3. Execute automated test suite:
   ```bash
   for f in tests/unit/*.test.js tests/integration/*.test.js; do node "$f"; done
   ```

## 2. Environment & Database Migrations
* Set required production variables (`NODE_ENV=production`, `PORT`, `JWT_SECRET`, and `DATABASE_URL` or `DB_HOST` unless `DEMO_MODE=true`).
* Run SQL migrations in `database/migrations/` sequentially (`001_add_indexes_and_preferences.sql`, `002_assessments_and_mentorship.sql`, `003_sessions_and_privacy.sql`).

## 3. Health & Readiness Verification
* Poll `GET /health` for process liveness (`200`).
* Poll `GET /ready` to verify database connectivity (`200` when healthy, `503` when degraded).
