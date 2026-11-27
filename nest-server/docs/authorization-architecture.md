# Authorization Architecture & JIT User Synchronization — NestJS Server

This document outlines the authorization lifecycle, Just-in-Time (JIT) user profile synchronization, and NestJS Guards & Decorators architecture implemented in `nest-server`.

---

## 1. Architectural Principles

- **Decoupled Identity and Authorization**: Auth0 authenticates identity; NestJS manages internal application users, roles, permissions, and business rules.
- **Just-in-Time (JIT) Provisioning**: Upon presenting a valid Auth0 access token for the first time, a local `ApplicationUser` record is automatically created in PostgreSQL and assigned the default `USER` role.
- **Fail-Closed Security**: All protected routes enforce deny-by-default. If a user lacks the specified role or permission, a `403 Forbidden` response is returned immediately.

---

## 2. Request Lifecycle & Guard Execution Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant AuthGuard as NestJS AuthGuard
    participant Verifier as Auth0Service (jose)
    participant UsersSvc as UsersService
    participant DB as PostgreSQL 18
    participant PermGuard as PermissionsGuard / RolesGuard
    participant Handler as Route Handler

    Client->>AuthGuard: Request with Bearer Token
    AuthGuard->>Verifier: verifyToken(token)
    Verifier-->>AuthGuard: AuthenticatedUser (sub, claims)
    AuthGuard->>UsersSvc: syncAuth0User(user)
    UsersSvc->>DB: Upsert ApplicationUser & Resolve Roles/Permissions
    DB-->>UsersSvc: CurrentUserContext
    UsersSvc-->>AuthGuard: CurrentUserContext
    Note over AuthGuard: Attach to req.auth & req.currentUser
    AuthGuard->>PermGuard: canActivate(context)
    PermGuard->>PermGuard: Evaluate Reflector metadata (@Roles / @RequirePermissions)
    PermGuard->>Handler: Invoke controller handler
    Handler-->>Client: 200 OK Response
```

---

## 3. Account Status Gating

Before allowing any authenticated request to proceed, `usersService.syncAuth0User` evaluates account flags:

1. **`isActive === false`**: Account was deactivated by an administrator. Request is rejected with `403 Forbidden` (`USER_INACTIVE`).
2. **`isBlocked === true`**: Account was suspended. Request is rejected with `403 Forbidden` (`USER_BLOCKED`).

---

## 4. Guards & Decorators Implementation

### Role Authorization (`@Roles` & `RolesGuard`)
- Reads metadata set via `@Roles(...)`
- Validates that `req.currentUser.roles` includes at least one of the required roles
- Automatically bypasses for `SUPER_ADMIN`

### Permission Authorization (`@RequirePermissions` & `PermissionsGuard`)
- Reads metadata set via `@RequirePermissions(...)`
- Validates that `req.currentUser.permissions` includes all required permissions
- Bypasses for `SUPER_ADMIN` or wildcard `'*'` permission
