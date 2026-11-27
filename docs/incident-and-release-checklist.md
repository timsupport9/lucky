# ExpertHub — Incident Response & Release Gate Checklist (Phases 10–13)

## Release Gate Checklist
* [ ] Run `node scripts/cleanup-stray-files.js` and `node scripts/check-routes.js`
* [ ] Run `node scripts/verify-build.js`
* [ ] Run all unit and integration tests in `tests/unit/` and `tests/integration/`
* [ ] Apply migrations `001` through `005` in order
* [ ] Verify `JWT_SECRET` and webhook secrets are set in staging/production
* [ ] Run `node scripts/smoke-production.js` against the target environment

## Incident Triage Steps
1. Check `/health` (liveness) and `/ready` (readiness/DB).
2. Inspect recent structured logs (`requestId`, `error.code`) and `audit_logs` for anomalous mutations.
3. If an external payment/webhook provider degrades, rely on `CircuitBreaker` (`503 CIRCUIT_OPEN`) and idempotent retry keys rather than manual double-disbursement.
4. Once resolved, run `runPayoutReconcile` and `runLedgerAudit` to confirm financial consistency.
