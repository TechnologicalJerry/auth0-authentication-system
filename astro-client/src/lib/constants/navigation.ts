import { PERMISSIONS } from '@/lib/constants/permissions';
import { SYSTEM_ROLES } from '@/lib/constants/roles';
import { APP_ROUTES } from '@/lib/constants/routes';

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  exact?: boolean;
  requiresAuth?: boolean;
  requiredRoles?: readonly string[];
  requiredPermissions?: readonly string[];
  badge?: string;
}

export interface NavigationGroup {
  id: string;
  label: string;
  items: readonly NavigationItem[];
}

export const TOP_NAV_ITEMS: readonly NavigationItem[] = [
  {
    id: 'nav-home',
    label: 'Overview',
    href: APP_ROUTES.HOME,
    exact: true,
    requiresAuth: false,
  },
  {
    id: 'nav-dashboard',
    label: 'Dashboard',
    href: APP_ROUTES.DASHBOARD,
    requiresAuth: true,
  },
  {
    id: 'nav-account',
    label: 'Account',
    href: APP_ROUTES.ACCOUNT,
    requiresAuth: true,
  },
  {
    id: 'nav-authorization',
    label: 'Access & RBAC',
    href: APP_ROUTES.ACCOUNT_AUTHORIZATION,
    requiresAuth: true,
  },
  {
    id: 'nav-admin',
    label: 'Admin',
    href: APP_ROUTES.ADMIN,
    requiresAuth: true,
    requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
    requiredPermissions: [
      PERMISSIONS.DASHBOARD_READ,
      PERMISSIONS.USERS_READ,
      PERMISSIONS.ROLES_READ,
      PERMISSIONS.PERMISSIONS_READ,
      PERMISSIONS.AUDIT_LOGS_READ,
    ],
    badge: 'RBAC',
  },
];

export const WORKSPACE_SIDEBAR_GROUPS: readonly NavigationGroup[] = [
  {
    id: 'group-workspace',
    label: 'Workspace',
    items: [
      {
        id: 'side-dashboard',
        label: 'Dashboard',
        href: APP_ROUTES.DASHBOARD,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-profile',
        label: 'Identity Profile',
        href: APP_ROUTES.PROFILE,
        exact: true,
        requiresAuth: true,
      },
    ],
  },
  {
    id: 'group-account',
    label: 'Account & Security',
    items: [
      {
        id: 'side-account',
        label: 'Overview',
        href: APP_ROUTES.ACCOUNT,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-account-profile',
        label: 'Profile',
        href: APP_ROUTES.ACCOUNT_PROFILE,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-security',
        label: 'Security',
        href: APP_ROUTES.ACCOUNT_SECURITY,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-mfa',
        label: 'MFA',
        href: APP_ROUTES.ACCOUNT_SECURITY_MFA,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-passkeys',
        label: 'Passkeys',
        href: APP_ROUTES.ACCOUNT_SECURITY_PASSKEYS,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-connections',
        label: 'Connected Accounts',
        href: APP_ROUTES.ACCOUNT_CONNECTIONS,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-account-sessions',
        label: 'Sessions',
        href: APP_ROUTES.ACCOUNT_SESSIONS,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-account-authorization',
        label: 'Roles & Permissions',
        href: APP_ROUTES.ACCOUNT_AUTHORIZATION,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-verify-email',
        label: 'Email Verification',
        href: APP_ROUTES.ACCOUNT_VERIFY_EMAIL,
        exact: true,
        requiresAuth: true,
      },
      {
        id: 'side-preferences',
        label: 'Preferences',
        href: APP_ROUTES.ACCOUNT_PREFERENCES,
        exact: true,
        requiresAuth: true,
      },
    ],
  },
  {
    id: 'group-admin',
    label: 'Administration',
    items: [
      {
        id: 'side-admin-overview',
        label: 'Overview',
        href: APP_ROUTES.ADMIN,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
        requiredPermissions: [PERMISSIONS.DASHBOARD_READ],
      },
      {
        id: 'side-admin-users',
        label: 'Users',
        href: APP_ROUTES.ADMIN_USERS,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
        requiredPermissions: [PERMISSIONS.USERS_READ],
      },
      {
        id: 'side-admin-roles',
        label: 'Roles',
        href: APP_ROUTES.ADMIN_ROLES,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
        requiredPermissions: [PERMISSIONS.ROLES_READ],
      },
      {
        id: 'side-admin-permissions',
        label: 'Permissions',
        href: APP_ROUTES.ADMIN_PERMISSIONS,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
        requiredPermissions: [PERMISSIONS.PERMISSIONS_READ],
      },
      {
        id: 'side-admin-sessions',
        label: 'Sessions',
        href: APP_ROUTES.ADMIN_SESSIONS,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
      },
      {
        id: 'side-admin-audit-logs',
        label: 'Audit Logs',
        href: APP_ROUTES.ADMIN_AUDIT_LOGS,
        exact: true,
        requiresAuth: true,
        requiredPermissions: [PERMISSIONS.AUDIT_LOGS_READ],
      },
      {
        id: 'side-admin-security-events',
        label: 'Security Events',
        href: APP_ROUTES.ADMIN_SECURITY_EVENTS,
        exact: true,
        requiresAuth: true,
        requiredPermissions: [PERMISSIONS.AUDIT_LOGS_READ],
      },
      {
        id: 'side-admin-analytics',
        label: 'Analytics',
        href: APP_ROUTES.ADMIN_ANALYTICS,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
        requiredPermissions: [PERMISSIONS.DASHBOARD_READ],
      },
      {
        id: 'side-admin-settings',
        label: 'Settings',
        href: APP_ROUTES.ADMIN_SETTINGS,
        exact: true,
        requiresAuth: true,
        requiredRoles: [SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN],
      },
    ],
  },
];

export function isNavItemVisible(
  item: NavigationItem,
  auth: {
    isAuthenticated: boolean;
    hasAnyRole: (roles: readonly string[]) => boolean;
    hasAnyPermission: (permissions: readonly string[]) => boolean;
  },
): boolean {
  if (item.requiresAuth && !auth.isAuthenticated) {
    return false;
  }

  const hasRoleFilter = Boolean(item.requiredRoles && item.requiredRoles.length > 0);
  const hasPermFilter = Boolean(item.requiredPermissions && item.requiredPermissions.length > 0);

  if (!hasRoleFilter && !hasPermFilter) {
    return true;
  }

  const roleAllowed = hasRoleFilter ? auth.hasAnyRole(item.requiredRoles ?? []) : false;
  const permAllowed = hasPermFilter
    ? auth.hasAnyPermission(item.requiredPermissions ?? [])
    : false;

  return roleAllowed || permAllowed;
}
