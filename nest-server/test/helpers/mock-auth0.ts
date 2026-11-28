import type { AuthenticatedUser } from '../../src/integrations/auth0/auth0.types.js';
import type { CurrentUserContext } from '../../src/modules/users/users.types.js';
import { SYSTEM_ROLES } from '../../src/common/constants/roles.constants.js';
import { PERMISSIONS } from '../../src/common/constants/permissions.constants.js';

export const MOCK_AUTH0_USER: AuthenticatedUser = {
  sub: 'auth0|test-user-12345',
  issuer: 'https://test-tenant.auth0.com/',
  audience: 'https://api.test-domain.com',
  scopes: ['openid', 'profile', 'email'],
  permissions: [PERMISSIONS.USERS_READ, PERMISSIONS.DASHBOARD_READ],
  roles: [SYSTEM_ROLES.USER],
  claims: {
    email: 'testuser@example.com',
    email_verified: true,
    given_name: 'Test',
    family_name: 'User',
    nickname: 'tester',
    picture: 'https://example.com/avatar.jpg',
  },
};

export const MOCK_ADMIN_USER: AuthenticatedUser = {
  sub: 'auth0|admin-user-67890',
  issuer: 'https://test-tenant.auth0.com/',
  audience: 'https://api.test-domain.com',
  scopes: ['openid', 'profile', 'email'],
  permissions: [
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_UPDATE,
    PERMISSIONS.USERS_DELETE,
    PERMISSIONS.ROLES_READ,
    PERMISSIONS.ROLES_CREATE,
    PERMISSIONS.ROLES_UPDATE,
    PERMISSIONS.ROLES_DELETE,
    PERMISSIONS.ROLES_ASSIGN,
    PERMISSIONS.PERMISSIONS_READ,
    PERMISSIONS.PERMISSIONS_MANAGE,
    PERMISSIONS.DASHBOARD_READ,
    PERMISSIONS.AUDIT_LOGS_READ,
  ],
  roles: [SYSTEM_ROLES.ADMIN],
  claims: {
    email: 'admin@example.com',
    email_verified: true,
    name: 'Administrator',
  },
};

export const MOCK_SUPER_ADMIN_USER: AuthenticatedUser = {
  sub: 'auth0|superadmin-user-00000',
  issuer: 'https://test-tenant.auth0.com/',
  audience: 'https://api.test-domain.com',
  scopes: ['openid', 'profile', 'email'],
  permissions: ['*'],
  roles: [SYSTEM_ROLES.SUPER_ADMIN],
  claims: {
    email: 'superadmin@example.com',
    email_verified: true,
    name: 'Root Administrator',
  },
};

export const MOCK_USER_CONTEXT: CurrentUserContext = {
  id: '11111111-1111-4111-8111-111111111111',
  auth0UserId: MOCK_AUTH0_USER.sub,
  email: 'testuser@example.com',
  isActive: true,
  isBlocked: false,
  roles: [SYSTEM_ROLES.USER],
  permissions: [PERMISSIONS.USERS_READ, PERMISSIONS.USERS_UPDATE],
};

export const MOCK_ADMIN_CONTEXT: CurrentUserContext = {
  id: '22222222-2222-4222-8222-222222222222',
  auth0UserId: MOCK_ADMIN_USER.sub,
  email: 'admin@example.com',
  isActive: true,
  isBlocked: false,
  roles: [SYSTEM_ROLES.ADMIN],
  permissions: Object.values(PERMISSIONS),
};

export const MOCK_SUPER_ADMIN_CONTEXT: CurrentUserContext = {
  id: '33333333-3333-4333-8333-333333333333',
  auth0UserId: MOCK_SUPER_ADMIN_USER.sub,
  email: 'superadmin@example.com',
  isActive: true,
  isBlocked: false,
  roles: [SYSTEM_ROLES.SUPER_ADMIN],
  permissions: ['*'],
};

/**
 * Creates a mock Bearer authorization header with a dummy token string.
 */
export function createMockBearerHeader(tokenSuffix = 'valid-token'): { authorization: string } {
  return {
    authorization: `Bearer mock.jwt.${tokenSuffix}`,
  };
}
