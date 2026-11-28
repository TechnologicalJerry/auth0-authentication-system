import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { RolesGuard } from '../../../src/common/guards/roles.guard.js';
import { SYSTEM_ROLES } from '../../../src/common/constants/roles.constants.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { MOCK_SUPER_ADMIN_CONTEXT, MOCK_USER_CONTEXT } from '../../helpers/mock-auth0.js';

describe('RolesGuard', () => {
  let guard: RolesGuard;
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
    guard = new RolesGuard(mockReflector as unknown as Reflector);
  });

  it('allows access when no @Roles metadata is set', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce(undefined);
    expect(guard.canActivate(createContext(MOCK_USER_CONTEXT))).toBe(true);
  });

  it('rejects unauthenticated requests when roles are required', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([SYSTEM_ROLES.ADMIN]);
    expect(() => guard.canActivate(createContext(undefined))).toThrowError();
  });

  it('unconditionally allows SUPER_ADMIN regardless of required role', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([SYSTEM_ROLES.MANAGER]);
    expect(guard.canActivate(createContext(MOCK_SUPER_ADMIN_CONTEXT))).toBe(true);
  });

  it('allows user holding one of the required roles', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.USER]);
    expect(guard.canActivate(createContext(MOCK_USER_CONTEXT))).toBe(true);
  });

  it('throws INSUFFICIENT_ROLE when user lacks required roles', () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce([SYSTEM_ROLES.ADMIN]);
    try {
      guard.canActivate(createContext(MOCK_USER_CONTEXT));
      expect.unreachable('Expected RolesGuard to throw');
    } catch (err: any) {
      expect(err.code).toBe(ErrorCode.INSUFFICIENT_ROLE);
      expect(err.statusCode).toBe(403);
    }
  });
});
