# Frontend Module Dependencies

## Overview
Specifies load order from `01-state.js` through `24-application-health.js`, `window.EHShellExtensions`, and role dashboard registration hooks.

## Operational Responsibilities & Acceptance Criteria
1. All changes affecting this domain must preserve multi-tenant isolation (`tenant_id` scoping) and role-based access control.
2. Validation scripts in `scripts/` and automated tests in `tests/` must pass with exit code `0` prior to release approval.
3. Financial and compliance state transitions must emit immutable audit records and use idempotency keys.
