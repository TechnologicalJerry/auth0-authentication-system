# API Documentation

## Interactive OpenAPI / Swagger UI

`hono-server` exposes an interactive OpenAPI 3.0.3 specification and Swagger UI:
- **Swagger UI**: `http://localhost:5000/api/v1/docs` (or `http://localhost:5000/docs`)
- **Raw OpenAPI JSON**: `http://localhost:5000/api/v1/openapi.json` (or `http://localhost:5000/openapi.json`)

## Endpoints Summary

### Health Probes
- `GET /health` — Basic application status
- `GET /health/live` — Process liveness & memory metrics
- `GET /health/ready` — PostgreSQL & Redis readiness
- `GET /health/dependencies` — Detailed dependencies ping & latency

### Authentication (`/api/v1/auth`)
- `GET /me` — Authenticated caller profile & permissions (Bearer JWT)
- `GET /status` — Token and provider verification status

### Users (`/api/v1/users`)
- `GET /me` — Current user profile
- `PATCH /me` — Update current user profile
- `GET /` — List users (paginated, requires `users:read`)
- `GET /:id` — Get user by ID (requires `users:read`)
- `PATCH /:id` — Admin update user (requires `users:update`)
- `PATCH /:id/status` — Activate/deactivate/block user (requires `users:update`)
- `GET /:id/roles` — Get assigned user roles (requires `roles:read`)

### Roles & Permissions (`/api/v1/roles`, `/api/v1/permissions`)
- `GET /roles` — List all roles (requires `roles:read`)
- `POST /roles` — Create custom role (requires `roles:create`)
- `GET /roles/:id` — Get role details (requires `roles:read`)
- `PATCH /roles/:id` — Update role (requires `roles:update`)
- `DELETE /roles/:id` — Delete custom role (requires `roles:delete`)
- `POST /roles/:id/assign` — Assign role to user (requires `roles:assign`)
- `POST /roles/:id/revoke` — Revoke role from user (requires `roles:assign`)
- `GET /permissions` — List all permissions (requires `roles:read`)
- `GET /roles/:id/permissions` — Get role permissions (requires `roles:read`)
- `PUT /roles/:id/permissions` — Set role permissions (requires `roles:update`)

### Audit Logs (`/api/v1/audit-logs`)
- `GET /` — Paginated audit logs with filtering (requires `audit_logs:read`)
- `GET /:id` — Single audit record details (requires `audit_logs:read`)
