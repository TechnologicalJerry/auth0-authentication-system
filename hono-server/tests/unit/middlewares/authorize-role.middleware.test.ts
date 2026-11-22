import { describe, it, expect, vi } from 'vitest';
import type { Context } from 'hono';
import { authorizeRole, authorizeRoles } from '../../../src/middlewares/authorize-role.middleware.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { SYSTEM_ROLES } from '../../../src/common/constants/roles.constants.js';

describe('authorizeRole middleware', () => {
  it('throws AUTHENTICATION_REQUIRED when currentUser is not set', async () => {
    const c = {
      get: vi.fn().mockReturnValue(undefined),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizeRole(SYSTEM_ROLES.ADMIN);

    await expect(middleware(c, next)).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.AUTHENTICATION_REQUIRED }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('allows access when user holds the required role', async () => {
    const c = {
      get: vi.fn().mockReturnValue({ roles: [SYSTEM_ROLES.ADMIN] }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizeRole(SYSTEM_ROLES.ADMIN);

    await middleware(c, next);
    expect(next).toHaveBeenCalled();
  });

  it('allows access for SUPER_ADMIN unconditionally', async () => {
    const c = {
      get: vi.fn().mockReturnValue({ roles: [SYSTEM_ROLES.SUPER_ADMIN] }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizeRole(SYSTEM_ROLES.USER);

    await middleware(c, next);
    expect(next).toHaveBeenCalled();
  });

  it('denies access with INSUFFICIENT_ROLE when user lacks required role', async () => {
    const c = {
      get: vi.fn().mockReturnValue({ roles: [SYSTEM_ROLES.USER] }),
    } as unknown as Context;
    const next = vi.fn();
    const middleware = authorizeRole(SYSTEM_ROLES.ADMIN);

    await expect(middleware(c, next)).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.INSUFFICIENT_ROLE }),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
