# Security Architecture & Hardening Guide

## Threat Mitigation & Defense-in-Depth

The `hono-server` implementation adheres strictly to OWASP API Security Top 10 standards.

### 1. Authentication Hardening
- **Stateless Bearer Tokens**: Validated using cryptographically verified RS256 signatures via Auth0 JWKS endpoint.
- **Strict Claims Verification**: Enforces mandatory `iss` (issuer), `aud` (audience), `exp` (expiration), and `nbf` (not before) claims.
- **Clock Tolerance**: Restricts clock skew leeway to 5 seconds.
- **Algorithm Restriction**: Accepts only `RS256` tokens.

### 2. Authorization & RBAC
- **Decoupled Roles & Permissions**: Authorization decisions are gated on granular `resource:action` permissions rather than coarse roles.
- **Account Status Gates**: Every authenticated request evaluates `isActive` and `isBlocked` flags. Inactive or blocked accounts are denied with `403 Forbidden`.
- **Cache Invalidation Hooks**: Role alterations, permission updates, and status changes instantly evict relevant Redis user cache keys.

### 3. Distributed Rate Limiting
- **IETF Standard Headers**: Returns `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After`.
- **Tiered Throttles**:
  - Global API: 100 req/min
  - Auth Endpoints: 20 req/min
  - Admin Endpoints: 60 req/min

### 4. Security Headers & CORS
- **Hono secureHeaders**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, and `Referrer-Policy: no-referrer`.
- **Restricted CORS**: Whitelists only explicitly configured frontend origins (`ALLOWED_ORIGINS`).
