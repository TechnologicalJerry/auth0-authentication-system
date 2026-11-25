import { Injectable } from '@nestjs/common';
import { verifyAccessToken } from './auth0.verifier.js';
import type { TokenVerificationResult } from './auth0.types.js';

@Injectable()
export class Auth0Service {
  async verifyToken(token: string): Promise<TokenVerificationResult> {
    return verifyAccessToken(token);
  }
}
