import type {
  PasskeyAuthenticationMethod,
  WebAuthnPlatformAuthenticationMethod,
  WebAuthnRoamingAuthenticationMethod,
} from '@auth0/auth0-react';

export type EnrolledPasskeyCredential =
  | PasskeyAuthenticationMethod
  | WebAuthnPlatformAuthenticationMethod
  | WebAuthnRoamingAuthenticationMethod;

export type PasskeyCapabilityStatus =
  | 'loading'
  | 'available'
  | 'unavailable'
  | 'unauthenticated'
  | 'error';

export interface BrowserWebAuthnCapabilities {
  supported: boolean;
  platformAuthenticatorAvailable: boolean;
}
