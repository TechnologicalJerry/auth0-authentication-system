import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { AuthGuard } from '../../../src/common/guards/auth.guard.js';
import type { Auth0Service } from '../../../src/integrations/auth0/auth0.service.js';
import type { UsersService } from '../../../src/modules/users/users.service.js';
import { AppError } from '../../../src/common/utils/app-error.util.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { MOCK_AUTH0_USER, MOCK_USER_CONTEXT } from '../../helpers/mock-auth0.js';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let mockAuth0Service: { verifyToken: ReturnType<typeof vi.fn> };
  let mockUsersService: { syncAuth0User: ReturnType<typeof vi.fn> };
  let mockReflector: { getAllAndOverride: ReturnType<typeof vi.fn> };

  function createMockContext(headers: Record<string, string | undefined> = {}): {
    context: ExecutionContext;
    request: Record<string, any>;
  } {
    const request: Record<string, any> = { headers };
    const context = {
      getHandler: () => vi.fn(),
      getClass: () => vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
    return { context, request };
  }

  beforeEach(() => {
    mockAuth0Service = { verifyToken: vi.fn() };
    mockUsersService = { syncAuth0User: vi.fn() };
    mockReflector = { getAllAndOverride: vi.fn().mockReturnValue(false) };

    guard = new AuthGuard(
      mockAuth0Service as unknown as Auth0Service,
      mockUsersService as unknown as UsersService,
      mockReflector as unknown as Reflector,
    );
  });

  it('bypasses authentication when route is decorated with @Public()', async () => {
    mockReflector.getAllAndOverride.mockReturnValueOnce(true);
    const { context } = createMockContext();

    const allowed = await guard.canActivate(context);

    expect(allowed).toBe(true);
    expect(mockAuth0Service.verifyToken).not.toHaveBeenCalled();
  });

  it('throws AUTHENTICATION_REQUIRED when Authorization header is missing', async () => {
    const { context } = createMockContext({});

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      code: ErrorCode.AUTHENTICATION_REQUIRED,
    });
  });

  it('throws INVALID_TOKEN_FORMAT when scheme is not Bearer', async () => {
    const { context } = createMockContext({ authorization: 'Basic abc123' });

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      code: ErrorCode.INVALID_TOKEN_FORMAT,
    });
  });

  it('throws INVALID_TOKEN_FORMAT when Bearer token is empty', async () => {
    const { context } = createMockContext({ authorization: 'Bearer   ' });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(AppError);
  });

  it('verifies token, JIT syncs user, and attaches auth + currentUser to request', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_USER_CONTEXT);
    const { context, request } = createMockContext({ authorization: 'Bearer valid.jwt.token' });

    const allowed = await guard.canActivate(context);

    expect(allowed).toBe(true);
    expect(mockAuth0Service.verifyToken).toHaveBeenCalledWith('valid.jwt.token');
    expect(mockUsersService.syncAuth0User).toHaveBeenCalledWith(MOCK_AUTH0_USER);
    expect(request['auth']).toEqual(MOCK_AUTH0_USER);
    expect(request['currentUser']).toEqual(MOCK_USER_CONTEXT);
  });
});
