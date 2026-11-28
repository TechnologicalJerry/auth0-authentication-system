import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { PermissionsGuard } from '../../../src/common/guards/permissions.guard.js';
import { PERMISSIONS } from '../../../src/common/constants/permissions.constants.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { MOCK_SUPER_ADMIN_CONTEXT, MOCK_USER_CONTEXT } from '../../helpers/mock-auth0.js';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let mockReflector: { getAllAndOverride: ReturnType<typeof vi.fn> };

  function createContext(currentUser?: any): ExecutionContext {
    return {
      getHandler: () => vi.fn(),
      getClass: () => vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ currentUser }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    mockReflector = { getAllAndOverride: vi.fn() };
    guard = new PermissionsGuard(mockReflector as unknown as Reflector);
  });

  it('allows access when no @RequirePermissions metadata is defined', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce(undefined);
    expect(guard.canActivate(createContext(MOCK_USER_CONTEXT))).toBe(true);
  });

  it('allows SUPER_ADMIN unconditionally', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([PERMISSIONS.ROLES_DELETE]);
    expect(guard.canActivate(createContext(MOCK_SUPER_ADMIN_CONTEXT))).toBe(true);
  });

  it('allows user with wildcard permission *', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([PERMISSIONS.AUDIT_LOGS_READ]);
    expect(
      guard.canActivate(
        createContext({
          ...MOCK_USER_CONTEXT,
          roles: ['CUSTOM'],
          permissions: ['*'],
        }),
      ),
    ).toBe(true);
  });

  it('allows user holding all required permissions', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([PERMISSIONS.USERS_READ, PERMISSIONS.USERS_UPDATE]);
    expect(guard.canActivate(createContext(MOCK_USER_CONTEXT))).toBe(true);
  });

  it('throws INSUFFICIENT_PERMISSIONS when user is missing at least one required permission', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([PERMISSIONS.USERS_READ, PERMISSIONS.USERS_DELETE]);
    try {
      guard.canActivate(createContext(MOCK_USER_CONTEXT));
      expect.unreachable('Expected PermissionsGuard to throw');
    } catch (err: any) {
      expect(err.code).toBe(ErrorCode.INSUFFICIENT_PERMISSIONS);
      expect(err.statusCode).toBe(403);
    }
  });
});
