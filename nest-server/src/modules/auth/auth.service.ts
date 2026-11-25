import { Injectable } from '@nestjs/common';
import { appConfig } from '../../config/app.config.js';
import type { AuthStatusResponse, AuthMeResponse } from './auth.types.js';
import type { AuthenticatedUser } from '../../integrations/auth0/auth0.types.js';

@Injectable()
export class AuthService {
  getStatus(): AuthStatusResponse {
    const { auth0 } = appConfig;
    return {
      configured: Boolean(auth0.domain && auth0.audience),
      domain: auth0.domain,
      audience: auth0.audience,
      issuer: auth0.issuerBaseUrl,
      algorithms: auth0.algorithms,
      jwksUri: auth0.jwksUri,
    };
  }

  getMe(user: AuthenticatedUser): AuthMeResponse {
    return { user };
  }
}
