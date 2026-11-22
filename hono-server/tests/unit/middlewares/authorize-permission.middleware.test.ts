import { describe, it, expect, vi } from 'vitest';
import type { Context } from 'hono';
import {
  authorizePermission,
  authorizePermissions,
} from '../../../src/middlewares/authorize-permission.middleware.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { SYSTEM_ROLES } from '../../../src/common/constants/roles.constants.js';

describe('authorizePermission middleware', () => {
  it('throws AUTHENTICATION_REQUIRED if currentUser is missing', async () => {
    const c = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizePermission('users:read');

    await expect(middleware(c, next)).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.AUTHENTICATION_REQUIRED }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('allows access if user has the single required permission', async () => {
    const c = {
      get: vi.fn().mockReturnValue({
        roles: [SYSTEM_ROLES.USER],
        permissions: ['users:read'],
      }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizePermission('users:read');

    await middleware(c, next);
    expect(next).toHaveBeenCalled();
  });

  it('allows SUPER_ADMIN access without checking explicit permissions', async () => {
    const c = {
      get: vi.fn().mockReturnValue({
        roles: [SYSTEM_ROLES.SUPER_ADMIN],
        permissions: [],
      }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizePermission('users:delete');

    await middleware(c, next);
    expect(next).toHaveBeenCalled();
  });

  it('allows access if user has wildcard permission *', async () => {
    const c = {
      get: vi.fn().mockReturnValue({
        roles: [SYSTEM_ROLES.USER],
        permissions: ['*'],
      }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizePermission('roles:delete');

    await middleware(c, next);
    expect(next).toHaveBeenCalled();
  });

  it('denies access if user lacks the required permission', async () => {
    const c = {
      get: vi.fn().mockReturnValue({
        roles: [SYSTEM_ROLES.USER],
        permissions: ['users:read'],
      }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizePermission('users:delete');

    await expect(middleware(c, next)).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.INSUFFICIENT_PERMISSIONS }),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
