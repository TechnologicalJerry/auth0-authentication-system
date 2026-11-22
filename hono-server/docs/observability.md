# Observability, Logging & Health Probes

## Observability Architecture

`hono-server` provides end-to-end operational visibility through structured JSON logs, correlation tracking, and orchestration health probes.

### 1. Request Correlation (`X-Request-ID`)
Every incoming request receives or inherits an `X-Request-ID` UUID:
- Propagated to child logs via Pino bindings (`correlationId: requestId`).
- Recorded in append-only `AuditLog` rows for forensic tracking.
- Returned in HTTP response headers.

### 2. Pino Structured Logging
- High-performance, low-overhead JSON logging.
- Automatically redacts sensitive fields (`password`, `authorization`, `clientSecret`, `token`).
- Configurable log levels (`LOG_LEVEL=fatal|error|warn|info|debug|trace`).

### 3. Probes & Health Endpoints
- `GET /health`: Basic application metadata and status.
- `GET /health/live` (or `/live`): Liveness probe for Kubernetes/Docker with process memory metrics.
- `GET /health/ready` (or `/ready`): Readiness probe validating PostgreSQL and Redis connectivity before routing traffic.
- `GET /health/dependencies`: Detailed latency probe (`dbPing`, `redisPing`, `auth0Status`).

### 4. Audit Trail Exploration
- Append-only `audit_logs` table.
- Accessible via `GET /api/v1/audit-logs` (requires `audit_logs:read` permission).
- Queryable by `actorUserId`, `action`, `resource`, `status`, `correlationId`, and date ranges.
