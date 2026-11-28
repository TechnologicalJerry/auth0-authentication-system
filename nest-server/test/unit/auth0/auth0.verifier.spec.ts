import { describe, it, expect, vi, beforeEach } from 'vitest';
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
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('successfully verifies a valid token and returns AuthenticatedUser', async () => {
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

  it('rejects token missing the sub claim', async () => {
    vi.mocked(jose.jwtVerify).mockResolvedValueOnce({
      payload: {
        iss: 'https://dev-example.us.auth0.com/',
        aud: 'https://api.auth0-auth-system.local',
      },
      protectedHeader: { alg: 'RS256' },
    } as any);

    await expect(verifyAccessToken('token.without.sub')).rejects.toThrow(AppError);
  });

  it('maps JWTExpired to TOKEN_EXPIRED error code', async () => {
    vi.mocked(jose.jwtVerify).mockRejectedValueOnce(
      new jose.errors.JWTExpired('token expired', { exp: 1234567890 }),
    );

    try {
      await verifyAccessToken('expired.token');
      expect.unreachable('Expected error to be thrown');
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.code).toBe(ErrorCode.TOKEN_EXPIRED);
    }
  });

  it('maps audience claim validation failure to INVALID_TOKEN_AUDIENCE', async () => {
    vi.mocked(jose.jwtVerify).mockRejectedValueOnce(
      new jose.errors.JWTClaimValidationFailed('claim invalid', {}, 'aud', 'mismatch'),
    );

    try {
      await verifyAccessToken('invalid.aud.token');
      expect.unreachable('Expected error to be thrown');
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.code).toBe(ErrorCode.INVALID_TOKEN_AUDIENCE);
    }
  });

  it('maps invalid signature to INVALID_TOKEN_SIGNATURE', async () => {
    vi.mocked(jose.jwtVerify).mockRejectedValueOnce(
      new jose.errors.JWSSignatureVerificationFailed('bad signature'),
    );

    try {
      await verifyAccessToken('tampered.token');
      expect.unreachable('Expected error to be thrown');
    } catch (err: any) {
      expect(err).toBeInstanceOf(AppError);
      expect(err.code).toBe(ErrorCode.INVALID_TOKEN_SIGNATURE);
    }
  });
});
