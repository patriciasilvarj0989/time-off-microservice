# Security Considerations

This take-home implementation focuses on backend architecture, consistency and reliability. Security is handled as an explicit design concern and a production hardening path.

## Implemented safeguards

- ValidationPipe with whitelist and non-whitelisted field rejection.
- DTO validation using `class-validator`.
- No secrets committed to the repository.
- `.env` excluded from `.gitignore` and submission checks.
- RFC7807-style error responses with correlation IDs.
- Idempotency keys to reduce replay and duplicate-submit risk.
- Audit events for business-sensitive state transitions.
- Bounded admin endpoints designed for internal operations.

## Production hardening backlog

1. Add OAuth2/OIDC authentication.
2. Add RBAC/ABAC policies for employee, manager and admin personas.
3. Enforce tenant isolation if the platform becomes multi-tenant.
4. Encrypt sensitive fields at rest where required by policy.
5. Add rate limiting to public APIs.
6. Add request signing or mTLS for HCM integration.
7. Add structured security audit events for denied actions.
8. Add PII retention and deletion policy.
9. Add dependency vulnerability scanning in CI.
10. Add contract-level validation for HCM payloads.

## Why this is not overbuilt in the take-home

The assignment evaluates architecture, API design, sync/reconciliation and tests. Full auth would add setup friction and distract from the core HCM balance-integrity problem. The current code keeps clear extension points for security hardening without faking enterprise security.
