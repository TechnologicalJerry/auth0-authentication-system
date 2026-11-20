import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { verifyAccessToken } from '../integrations/auth0/auth0.verifier.js';
import { usersService } from '../modules/users/users.service.js';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
} from '../integrations/auth0/auth0.constants.js';
import type { AuthenticatedUser } from '../integrations/auth0/auth0.types.js';
import type { CurrentUserContext } from '../modules/users/users.types.js';
import { AppError } from '../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../common/constants/http-status.constants.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { logger } from '../services/logger.service.js';

export interface AuthVariables {
  auth?: AuthenticatedUser;
  currentUser?: CurrentUserContext;
}

/**
 * Extracts the raw Bearer token from the incoming Hono request.
 */
export function extractBearerToken(c: Context): string | null {
  const authHeader = c.req.header(AUTHORIZATION_HEADER);

  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  if (!authHeader.startsWith(BEARER_PREFIX)) {
    throw new AppError(
      'Invalid authorization header format. Expected Bearer <token>',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.INVALID_TOKEN_FORMAT,
    );
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim();
  if (token.length === 0) {
    throw new AppError(
      'Bearer token must not be empty',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.INVALID_TOKEN_FORMAT,
    );
  }

  return token;
}

/**
 * Mandatory authentication middleware for Hono:
 * 1. Extracts Bearer token
 * 2. Cryptographically verifies token against Auth0 JWKS
 * 3. Populates c.set('auth', user)
 * 4. Synchronizes/retrieves application user record via usersService
 * 5. Populates c.set('currentUser', currentUser)
 */
export const authenticate = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const token = extractBearerToken(c);

  if (!token) {
    throw new AppError(
      'Authentication token is required',
      HTTP_STATUS.UNAUTHORIZED,
      ErrorCode.AUTHENTICATION_REQUIRED,
    );
  }

  const { user } = await verifyAccessToken(token);
  c.set('auth', user);

  // Synchronize application user and resolve roles/permissions
  const currentUser = await usersService.syncAuth0User(user);
  c.set('currentUser', currentUser);

  logger.debug({ sub: user.sub, userId: currentUser.id }, 'User successfully authenticated and synchronized');
  await next();
});

/**
 * Optional authentication middleware:
 * Populates c.set('auth', user) and c.set('currentUser', currentUser) if a valid Bearer token is provided.
 * Does not reject requests that lack an Authorization header.
 */
export const optionalAuthenticate = createMiddleware<{
  Variables: AuthVariables;
}>(async (c, next) => {
  const token = extractBearerToken(c);

  if (token) {
    try {
      const { user } = await verifyAccessToken(token);
      c.set('auth', user);
      const currentUser = await usersService.syncAuth0User(user);
      c.set('currentUser', currentUser);
    } catch {
      // Optional authentication fails open without attaching identity
    }
  }

  await next();
});
