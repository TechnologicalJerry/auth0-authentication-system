# Role-Based Access Control (RBAC) Specification — Hono Server

This document outlines the Role-Based Access Control (RBAC) model, system roles, permission definitions, and assignment policies implemented in `hono-server`.

---

## 1. System Roles

The application defines 5 immutable system roles that cannot be deleted or renamed (`isSystem: true`):

| Role | Description | Privilege Scope |
|---|---|---|
| `SUPER_ADMIN` | Root system administrator | Wildcard (`*`) bypass across all authorization middleware |
| `ADMIN` | General system administrator | Full user, role, permission, audit, and dashboard authority |
| `MANAGER` | Operational supervisor | User management, user role assignment, dashboard read |
| `USER` | Standard application user | Profile self-management (`/users/me`), basic read access |
| `VIEWER` | Read-only auditor/inspector | Read-only visibility over users, roles, and dashboard |

---

## 2. Resource-Action Permissions Catalog

Permissions follow the standard `<resource>:<action>` format:

| Permission Name | Resource | Action | Description |
|---|---|---|---|
| `users:read` | `users` | `read` | Query and inspect user accounts |
| `users:create` | `users` | `create` | Provision new user accounts |
| `users:update` | `users` | `update` | Modify user account attributes and statuses |
| `users:delete` | `users` | `delete` | Soft or hard delete user accounts |
| `roles:read` | `roles` | `read` | List and inspect application roles |
| `roles:create` | `roles` | `create` | Define new custom roles |
| `roles:update` | `roles` | `update` | Update custom role names or descriptions |
| `roles:delete` | `roles` | `delete` | Remove unassigned custom roles |
| `roles:assign` | `roles` | `assign` | Assign or revoke roles for users |
| `permissions:read` | `permissions` | `read` | List available permissions |
| `permissions:manage` | `permissions` | `manage` | Update role-permission associations |
| `dashboard:read` | `dashboard` | `read` | Access administrative telemetry & metrics |
| `audit-logs:read` | `audit-logs` | `read` | Query system audit trails |

---

## 3. Role-Permission Matrix

| Permission | SUPER_ADMIN | ADMIN | MANAGER | USER | VIEWER |
|---|:---:|:---:|:---:|:---:|:---:|
| `users:read` | ✅ | ✅ | ✅ | ❌ | ✅ |
| `users:create` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `users:update` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `users:delete` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `roles:read` | ✅ | ✅ | ✅ | ❌ | ✅ |
| `roles:create` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `roles:update` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `roles:delete` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `roles:assign` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `permissions:read` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `permissions:manage` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `dashboard:read` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `audit-logs:read` | ✅ | ✅ | ❌ | ❌ | ❌ |

---

## 4. Safeguards & Integrity Constraints

1. **System Role Protection**: System roles cannot be deleted, deactivated, or renamed.
2. **Lockout Prevention**: The last remaining `SUPER_ADMIN` user cannot be revoked or deactivated.
3. **Privilege Escalation Defense**: Only an existing `SUPER_ADMIN` can assign the `SUPER_ADMIN` role to another user.
4. **Referential Integrity**: Roles with active user assignments cannot be deleted until all assignments are removed.
