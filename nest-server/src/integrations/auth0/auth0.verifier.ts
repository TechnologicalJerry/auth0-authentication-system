import { jwtVerify, errors } from 'jose';
import { getJWKSClient } from './auth0.client.js';
import { mapClaimsToUser } from './auth0.claim-mapper.js';
import { appConfig } from '../../config/app.config.js';
import { logger } from '../../services/logger.service.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { TokenVerificationResult } from './auth0.types.js';

/**
 * Verifies an Auth0-issued JWT access token.
 *
 * Performs full cryptographic verification including:
 * - Signature validation against Auth0 JWKS public keys
 * - Algorithm restriction (prevents algorithm confusion)
 * - Issuer validation
 * - Audience validation
 * - Expiration and not-before checks
 * - Clock tolerance allowance
 *
 * @throws AppError on any verification failure
 */
export async function verifyAccessToken(token: string): Promise<TokenVerificationResult> {
  const { auth0 } = appConfig;
  const jwks = getJWKSClient();

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: auth0.issuerBaseUrl,
      audience: auth0.audience,
      algorithms: auth0.algorithms,
      clockTolerance: auth0.clockTolerance,
      ...(auth0.tokenMaxAge !== undefined && { maxTokenAge: auth0.tokenMaxAge }),
    });

    if (!payload.sub) {
      throw new AppError(
        'Token missing required subject claim',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.INVALID_TOKEN,
      );
    }

    const user = mapClaimsToUser(payload);

    logger.debug({ sub: user.sub }, 'Access token verified successfully');

    return { payload, user };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw mapJoseError(error);
  }
}

/**
 * Maps jose library errors to application-specific AppError instances.
 * Ensures no raw cryptographic details leak to API consumers.
 */
function mapJoseError(error: unknown): AppError {
  if (error instanceof errors.JWTExpired) {
    logger.debug('Token verification failed: token expired');
    return new AppError(
      'Access token has expired',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.TOKEN_EXPIRED,
    );
  }

  if (error instanceof errors.JWTClaimValidationFailed) {
    logger.debug({ claim: error.claim, reason: error.reason }, 'Token verification failed: claim validation');

    if (error.claim === 'iss') {
      return new AppError(
        'Token issuer is invalid',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.INVALID_TOKEN_ISSUER,
      );
    }

    if (error.claim === 'aud') {
      return new AppError(
        'Token audience is invalid',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.INVALID_TOKEN_AUDIENCE,
      );
    }

    if (error.claim === 'nbf') {
      return new AppError(
        'Token is not active yet',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.TOKEN_NOT_ACTIVE,
      );
    }

    return new AppError(
      'Token claim validation failed',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.INVALID_TOKEN,
    );
  }

  if (error instanceof errors.JWSSignatureVerificationFailed) {
    logger.warn('Token signature verification failed: invalid signature');
    return new AppError(
      'Token signature is invalid',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.INVALID_TOKEN_SIGNATURE,
    );
  }

  if (error instanceof errors.JWKSNoMatchingKey) {
    logger.warn('JWKS key lookup failed: no matching key found in JWKS');
    return new AppError(
      'Token was signed by an unrecognized key',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.INVALID_TOKEN,
    );
  }

  if (error instanceof errors.JWKSTimeout) {
    logger.error({ err: error }, 'JWKS retrieval timed out');
    return new AppError(
      'Authentication service is temporarily unavailable',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ErrorCode.AUTHENTICATION_SERVICE_UNAVAILABLE,
      { isOperational: true },
    );
  }

  logger.error({ err: error }, 'Unhandled JWT verification error');
  return new AppError(
    'Authentication failed: invalid token',
    HTTP_STATUS.UNAUTHORIZED,
    ErrorCode.INVALID_TOKEN,
  );
}
