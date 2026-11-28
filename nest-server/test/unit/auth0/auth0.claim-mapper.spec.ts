import { describe, it, expect } from 'vitest';
import type { JWTPayload } from 'jose';
import {
  mapClaimsToUser,
  extractScopes,
  extractPermissions,
  extractRoles,
} from '../../../src/integrations/auth0/auth0.claim-mapper.js';
import { appConfig } from '../../../src/config/app.config.js';

describe('Auth0 Claim Mapper', () => {
  it('extracts OAuth2 scopes correctly', () => {
    expect(extractScopes({ scope: 'openid profile email' })).toEqual(['openid', 'profile', 'email']);
    expect(extractScopes({ scope: '' })).toEqual([]);
    expect(extractScopes({})).toEqual([]);
  });

  it('extracts Auth0 RBAC permissions safely', () => {
    expect(extractPermissions({ permissions: ['users:read', 'users:update'] })).toEqual([
      'users:read',
      'users:update',
    ]);
    expect(extractPermissions({ permissions: ['users:read', 123 as any] })).toEqual(['users:read']);
    expect(extractPermissions({})).toEqual([]);
  });

  it('extracts custom namespaced roles when configured', () => {
    const ns = 'https://api.auth0-auth-system.local/roles';
    expect(extractRoles({ [ns]: ['ADMIN', 'MANAGER'] }, ns)).toEqual(['ADMIN', 'MANAGER']);
    expect(extractRoles({ [ns]: ['ADMIN'] }, undefined)).toEqual([]);
    expect(extractRoles({}, ns)).toEqual([]);
  });

  it('maps complete JWT payload into AuthenticatedUser excluding standard claims', () => {
    const ns = appConfig.auth0.rolesClaimNamespace;
    const payload: JWTPayload & Record<string, unknown> = {
      sub: 'auth0|999',
      iss: 'https://dev-example.us.auth0.com/',
      aud: 'https://api.auth0-auth-system.local',
      exp: 9999999999,
      iat: 1000000000,
      scope: 'openid email',
      permissions: ['users:read'],
      [ns]: ['USER'],
      email: 'user@example.com',
      email_verified: true,
    };

    const mapped = mapClaimsToUser(payload);

    expect(mapped.sub).toBe('auth0|999');
    expect(mapped.scopes).toEqual(['openid', 'email']);
    expect(mapped.permissions).toEqual(['users:read']);
    expect(mapped.roles).toEqual(['USER']);
    expect(mapped.claims).toEqual({
      email: 'user@example.com',
      email_verified: true,
    });
    expect(mapped.claims['sub']).toBeUndefined();
    expect(mapped.claims[ns]).toBeUndefined();
  });
});
