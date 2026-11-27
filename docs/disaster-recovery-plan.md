# Disaster Recovery Plan

## Overview
Defines RPO (60 min) and RTO (30 min) targets, automated encrypted backups (`infrastructure/backup/`), failover steps, and weekly `backup-restore-drills.js` verification.

## Operational Responsibilities & Acceptance Criteria
1. All changes affecting this domain must preserve multi-tenant isolation (`tenant_id` scoping) and role-based access control.
2. Validation scripts in `scripts/` and automated tests in `tests/` must pass with exit code `0` prior to release approval.
3. Financial and compliance state transitions must emit immutable audit records and use idempotency keys.
