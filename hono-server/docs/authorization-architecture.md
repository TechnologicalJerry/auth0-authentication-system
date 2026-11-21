# Authorization Architecture & JIT User Synchronization — Hono Server

This document outlines the authorization lifecycle, Just-in-Time (JIT) user profile synchronization, and Hono middleware implementation.

---

## 1. Architectural Principles

- **Decoupled Identity and Authorization**: Auth0 authenticates identity; Hono manages internal application users, roles, permissions, and business rules.
- **Just-in-Time (JIT) Provisioning**: Upon presenting a valid Auth0 access token for the first time, a local `ApplicationUser` record is automatically created in PostgreSQL and assigned the default `USER` role.
- **Fail-Closed Security**: All protected routes enforce deny-by-default. If a user lacks the specified role or permission, a `403 Forbidden` response is returned immediately.

---

## 2. Request Lifecycle & Middleware Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant AuthMW as Hono Middleware (authenticate)
    participant Verifier as Auth0 Verifier (jose)
    participant UsersSvc as Users Service
    participant DB as PostgreSQL 18
    participant AuthzMW as Hono Middleware (authorizeRole / authorizePermission)
    participant Handler as Route Controller

    Client->>AuthMW: Request with Bearer Token
    AuthMW->>Verifier: verifyAccessToken(token)
    Verifier-->>AuthMW: AuthenticatedUser (sub, scopes, claims)
    AuthMW->>UsersSvc: syncAuth0User(user)
    UsersSvc->>DB: Upsert ApplicationUser & Resolve Roles/Permissions
    DB-->>UsersSvc: CurrentUserContext
    UsersSvc-->>AuthMW: CurrentUserContext
    Note over AuthMW: Attach to c.set('auth') & c.set('currentUser')
    AuthMW->>AuthzMW: Evaluate required roles / permissions
    AuthzMW->>AuthzMW: Check c.get('currentUser').roles / permissions
    AuthzMW->>Handler: Invoke controller handler
    Handler-->>Client: 200 OK Response
```

---

## 3. Account Status Gating

Before allowing any authenticated request to proceed, `usersService.syncAuth0User` evaluates account flags:

1. **`isActive === false`**: Account was deactivated by an administrator. Request is rejected with `403 Forbidden` (`USER_INACTIVE`).
2. **`isBlocked === true`**: Account was suspended. Request is rejected with `403 Forbidden` (`USER_BLOCKED`).

---

## 4. Middleware Implementation

### Role Authorization (`authorizeRole`)
```typescript
import { authorizeRole } from '../../middlewares/authorize-role.middleware.js';
import { SYSTEM_ROLES } from '../../common/constants/roles.constants.js';

app.get(
  '/api/v1/admin/dashboard',
  authenticate,
  authorizeRole(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN),
  (c) => adminController.getDashboard(c),
);
```

### Permission Authorization (`authorizePermission`)
```typescript
import { authorizePermission } from '../../middlewares/authorize-permission.middleware.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';

app.get(
  '/api/v1/users',
  authenticate,
  authorizePermission(PERMISSIONS.USERS_READ),
  (c) => usersController.getUsers(c),
);
```
