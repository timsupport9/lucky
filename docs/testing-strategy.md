# Testing Strategy

## Overview
Defines unit, integration, contract (`tests/contracts/`), security (`tests/security/`), performance (`tests/performance/`), and E2E (`tests/e2e/`) execution gates.

## Operational Responsibilities & Acceptance Criteria
1. All changes affecting this domain must preserve multi-tenant isolation (`tenant_id` scoping) and role-based access control.
2. Validation scripts in `scripts/` and automated tests in `tests/` must pass with exit code `0` prior to release approval.
3. Financial and compliance state transitions must emit immutable audit records and use idempotency keys.
