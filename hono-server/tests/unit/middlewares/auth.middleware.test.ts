import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Context } from 'hono';
import { extractBearerToken, authenticate } from '../../../src/middlewares/auth.middleware.js';
import { verifyAccessToken } from '../../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../../src/modules/users/users.service.js';
import { AppError } from '../../../src/common/utils/app-error.util.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { MOCK_AUTH0_USER } from '../../helpers/mock-auth0.js';

vi.mock('../../../src/integrations/auth0/auth0.verifier.js', () => ({
  verifyAccessToken: vi.fn(),
}));

vi.mock('../../../src/modules/users/users.service.js', () => ({
  usersService: {
    syncAuth0User: vi.fn(),
  },
}));

vi.mock('../../../src/services/logger.service.js', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe('auth.middleware — authenticate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('extractBearerToken', () => {
    it('returns null when authorization header is missing', () => {
      const c = {
        req: { header: vi.fn().mockReturnValue(undefined) },
      } as unknown as Context;
      expect(extractBearerToken(c)).toBeNull();
    });

    it('throws INVALID_TOKEN_FORMAT when header does not start with Bearer', () => {
      const c = {
        req: { header: vi.fn().mockReturnValue('Basic dXNlcjpwYXNz') },
      } as unknown as Context;

      expect(() => extractBearerToken(c)).toThrowError(
        expect.objectContaining({ code: ErrorCode.INVALID_TOKEN_FORMAT }),
      );
    });

    it('throws INVALID_TOKEN_FORMAT when Bearer token is empty', () => {
      const c = {
        req: { header: vi.fn().mockReturnValue('Bearer   ') },
      } as unknown as Context;

      expect(() => extractBearerToken(c)).toThrowError(
        expect.objectContaining({ code: ErrorCode.INVALID_TOKEN_FORMAT }),
      );
    });

    it('extracts valid Bearer token correctly', () => {
      const c = {
        req: { header: vi.fn().mockReturnValue('Bearer eyJhbGciOiJSUzI1NiJ9.test.sig') },
      } as unknown as Context;

      expect(extractBearerToken(c)).toBe('eyJhbGciOiJSUzI1NiJ9.test.sig');
    });
  });

  describe('authenticate middleware', () => {
    it('throws AUTHENTICATION_REQUIRED when no bearer token is present', async () => {
      const c = {
        req: { header: vi.fn().mockReturnValue(undefined) },
      } as unknown as Context;
      const next = vi.fn();

      await expect(authenticate(c, next)).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.AUTHENTICATION_REQUIRED }),
      );
      expect(next).not.toHaveBeenCalled();
    });

    it('verifies token, syncs user, attaches to context, and calls next', async () => {
      const c = {
        req: { header: vi.fn().mockReturnValue('Bearer valid.jwt.token') },
        set: vi.fn(),
      } as unknown as Context;
      const next = vi.fn();

      const mockContext = {
        id: 'user-uuid-1',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'testuser@example.com',
        isActive: true,
        isBlocked: false,
        roles: ['USER'],
        permissions: ['users:read'],
      };

      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce(mockContext as any);

      await authenticate(c, next);

      expect(verifyAccessToken).toHaveBeenCalledWith('valid.jwt.token');
      expect(usersService.syncAuth0User).toHaveBeenCalledWith(MOCK_AUTH0_USER);
      expect(c.set).toHaveBeenCalledWith('auth', MOCK_AUTH0_USER);
      expect(c.set).toHaveBeenCalledWith('currentUser', mockContext);
      expect(next).toHaveBeenCalled();
    });
  });
});
