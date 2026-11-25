import type { AuthenticatedUser } from '../../integrations/auth0/auth0.types.js';

export interface AuthStatusResponse {
  configured: boolean;
  domain: string;
  audience: string;
  issuer: string;
  algorithms: string[];
  jwksUri: string;
}

export interface AuthMeResponse {
  user: AuthenticatedUser;
}
