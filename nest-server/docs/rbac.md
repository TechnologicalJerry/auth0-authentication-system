# Role-Based Access Control (RBAC) Specification — NestJS Server

This document outlines the Role-Based Access Control (RBAC) model, system roles, permission definitions, and assignment policies implemented in `nest-server`.

---

## 1. System Roles

The application defines 5 immutable system roles that cannot be deleted or renamed (`isSystem: true`):

| Role | Description | Privilege Scope |
|---|---|---|
| `SUPER_ADMIN` | Root system administrator | Wildcard (`*`) bypass across all authorization guards |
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

## 4. NestJS Decorator & Guard Usage

NestJS enforces this RBAC specification through custom metadata decorators and execution context guards:

```typescript
@Controller('roles')
@UseGuards(AuthGuard, PermissionsGuard)
export class RolesController {
  @Get()
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  async getRoles() {
    return this.rolesService.getRoles();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ROLES_CREATE)
  async createRole(@Body() body: unknown) {
    return this.rolesService.createRole(body);
  }
}
```

Administrative role protection:

```typescript
@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
export class AdminController {
  @Get('dashboard')
  @Roles(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN)
  async getDashboard() {
    return this.adminService.getDashboardStatistics();
  }
}
```
