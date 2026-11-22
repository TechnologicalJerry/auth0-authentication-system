import { describe, it, expect, vi } from 'vitest';
import * as jose from 'jose';
import { verifyAccessToken } from '../../../src/integrations/auth0/auth0.verifier.js';
import { AppError } from '../../../src/common/utils/app-error.util.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

vi.mock('jose', async () => {
  const actual = await vi.importActual<typeof jose>('jose');
  return {
    ...actual,
    jwtVerify: vi.fn(),
    createRemoteJWKSet: vi.fn().mockReturnValue(vi.fn()),
  };
});

describe('Auth0 Token Verifier', () => {
  it('should successfully verify a valid token and return AuthenticatedUser', async () => {
    vi.mocked(jose.jwtVerify).mockResolvedValueOnce({
      payload: {
        sub: 'auth0|user-123',
        iss: 'https://dev-example.us.auth0.com/',
        aud: 'https://api.auth0-auth-system.local',
        scope: 'openid email',
      },
      protectedHeader: { alg: 'RS256' },
    } as any);

    const result = await verifyAccessToken('valid.mock.token');

    expect(result.user).toBeDefined();
    expect(result.user.sub).toBe('auth0|user-123');
    expect(result.user.scopes).toContain('openid');
  });

  it('should reject token missing the sub claim', async () => {
    vi.mocked(jose.jwtVerify).mockResolvedValueOnce({
      payload: {
        iss: 'https://dev-example.us.auth0.com/',
        aud: 'https://api.auth0-auth-system.local',
      },
      protectedHeader: { alg: 'RS256' },
    } as any);

    await expect(verifyAccessToken('token.without.sub')).rejects.toThrow(AppError);
  });

  it('should map JWTExpired to TOKEN_EXPIRED error code', async () => {
    vi.mocked(jose.jwtVerify).mockRejectedValueOnce(
      new jose.errors.JWTExpired('token expired', { exp: 1234567890 }),
    );

    try {
      await verifyAccessToken('expired.token');
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.code).toBe(ErrorCode.TOKEN_EXPIRED);
    }
  });

  it('should map invalid claim to INVALID_TOKEN', async () => {
    vi.mocked(jose.jwtVerify).mockRejectedValueOnce(
      new jose.errors.JWTClaimValidationFailed('claim invalid', { claim: 'aud', reason: 'mismatch' }),
    );

    try {
      await verifyAccessToken('invalid.claim.token');
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.code).toBe(ErrorCode.INVALID_TOKEN);
    }
  });
});
