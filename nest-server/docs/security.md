# Security Specification & Threat Model — NestJS Server

## Security Architecture Principles

1. **Defense in Depth**: Security controls operate across network, protocol, transport, authentication, and authorization layers.
2. **Fail-Closed Authorization**: All guarded routes default to deny; unauthenticated or unpermitted callers receive instant `401 Unauthorized` or `403 Forbidden`.
3. **Fail-Open Resilience**: Operational components like rate limiters or caching layers fail open upon complete Redis unavailability to preserve business availability.

---

## 1. Transport & HTTP Header Protection

- **Helmet**: Adds security headers including `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security`, and `Referrer-Policy`.
- **CORS**: Enforces origin whitelisting (`ALLOWED_ORIGINS`), explicitly allowed headers (`Content-Type`, `Authorization`, `X-Request-ID`), and credentials support.

---

## 2. Distributed Rate Limiting

Rate limiting is powered by Redis pipelines executing atomic `INCR` + `PTTL` commands:

- **Global Tier**: 100 requests / minute across all endpoints.
- **Auth Tier**: 20 requests / minute protecting `/api/v1/auth/*` from brute-force attempts.
- **Admin Tier**: 60 requests / minute protecting `/api/v1/admin/*` and `/api/v1/audit-logs/*`.

Compliant with IETF standards, emitting `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After`.

---

## 3. Append-Only Audit Trail

All sensitive lifecycle events (role creations, status updates, permission edits, user-role associations) are committed to PostgreSQL in an immutable `audit_logs` table with actor ID, action, resource, IP address, user-agent, and correlation ID.
