import {
  MyAccountApiError,
  PasskeyError,
  type MyAccountApiClient,
  type PasskeyCreationOptions,
  type PasskeyCredentialResponse,
} from '@auth0/auth0-react';
import type {
  BrowserWebAuthnCapabilities,
  EnrolledPasskeyCredential,
} from '../types/passkey.types';

function base64UrlToArrayBuffer(base64url: string): ArrayBuffer {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = window.atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function detectWebAuthnCapabilities(): Promise<BrowserWebAuthnCapabilities> {
  if (
    typeof window === 'undefined' ||
    typeof window.PublicKeyCredential === 'undefined' ||
    typeof navigator.credentials === 'undefined'
  ) {
    return { supported: false, platformAuthenticatorAvailable: false };
  }

  let platformAuthenticatorAvailable = false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      platformAuthenticatorAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {
    platformAuthenticatorAvailable = false;
  }

  return {
    supported: true,
    platformAuthenticatorAvailable,
  };
}

function toPublicKeyCreationOptions(
  raw: PasskeyCreationOptions,
): PublicKeyCredentialCreationOptions {
  return {
    challenge: base64UrlToArrayBuffer(raw.challenge),
    rp: {
      id: raw.rp.id,
      name: raw.rp.name,
    },
    user: {
      id: base64UrlToArrayBuffer(raw.user.id),
      name: raw.user.name,
      displayName: raw.user.displayName,
    },
    pubKeyCredParams: raw.pubKeyCredParams.map((param) => ({
      type: 'public-key' as const,
      alg: param.alg,
    })),
    ...(raw.authenticatorSelection && {
      authenticatorSelection: {
        residentKey: raw.authenticatorSelection.residentKey as ResidentKeyRequirement | undefined,
        userVerification: raw.authenticatorSelection.userVerification as
          | UserVerificationRequirement
          | undefined,
      },
    }),
    ...(raw.timeout !== undefined && { timeout: raw.timeout }),
  };
}

function serializeAttestationCredential(
  credential: PublicKeyCredential,
): PasskeyCredentialResponse {
  const attestation = credential.response as AuthenticatorAttestationResponse;
  return {
    id: credential.id,
    rawId: arrayBufferToBase64Url(credential.rawId),
    type: credential.type,
    ...(credential.authenticatorAttachment && {
      authenticatorAttachment: credential.authenticatorAttachment,
    }),
    response: {
      clientDataJSON: arrayBufferToBase64Url(attestation.clientDataJSON),
      attestationObject: arrayBufferToBase64Url(attestation.attestationObject),
    },
  };
}

export function formatPasskeyError(error: unknown): {
  message: string;
  isCapabilityUnavailable: boolean;
} {
  if (error instanceof MyAccountApiError) {
    if (error.status === 401 || error.status === 403 || error.status === 404) {
      return {
        message:
          'Passkey management requires Auth0 My Account API and Passkeys to be enabled in your tenant.',
        isCapabilityUnavailable: true,
      };
    }
    return {
      message: error.detail || error.title || 'Passkey request failed.',
      isCapabilityUnavailable: false,
    };
  }

  if (error instanceof PasskeyError) {
    return {
      message: error.message || 'Passkey operation could not be completed.',
      isCapabilityUnavailable: false,
    };
  }

  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return {
        message: 'Passkey prompt was dismissed or timed out before completion.',
        isCapabilityUnavailable: false,
      };
    }
    if (error.name === 'InvalidStateError') {
      return {
        message: 'This authenticator is already registered with a credential for your account.',
        isCapabilityUnavailable: false,
      };
    }
  }

  return {
    message: 'Unable to complete passkey operation. Ensure WebAuthn and Auth0 Passkeys are configured.',
    isCapabilityUnavailable: false,
  };
}

export async function listEnrolledPasskeys(
  myAccount: MyAccountApiClient,
): Promise<EnrolledPasskeyCredential[]> {
  const allMethods = await myAccount.getAuthenticationMethods();
  return allMethods.filter(
    (method): method is EnrolledPasskeyCredential =>
      method.type === 'passkey' ||
      method.type === 'webauthn-platform' ||
      method.type === 'webauthn-roaming',
  );
}

/**
 * Performs real Auth0 MyAccount passkey challenge -> browser WebAuthn creation ceremony -> verify.
 * Never simulates passkey creation or stores private keys in client storage.
 */
export async function registerPasskeyForCurrentUser(
  myAccount: MyAccountApiClient,
): Promise<void> {
  const capabilities = await detectWebAuthnCapabilities();
  if (!capabilities.supported) {
    throw new PasskeyError('unsupported', 'WebAuthn is not supported in this browser.');
  }

  const challenge = await myAccount.enrollmentChallenge({ type: 'passkey' });
  if (challenge.type !== 'passkey') {
    throw new Error('Unexpected challenge type returned for passkey enrollment.');
  }

  const publicKeyOptions = toPublicKeyCreationOptions(challenge.authn_params_public_key);
  const created = await navigator.credentials.create({ publicKey: publicKeyOptions });

  if (!(created instanceof PublicKeyCredential)) {
    throw new Error('No WebAuthn credential was returned by the browser.');
  }

  const serialized = serializeAttestationCredential(created);

  await myAccount.enrollmentVerify({
    type: 'passkey',
    auth_session: challenge.auth_session,
    location: challenge.location,
    authn_response: serialized,
  });
}

export async function deletePasskeyCredential(
  myAccount: MyAccountApiClient,
  methodId: string,
): Promise<void> {
  await myAccount.deleteAuthenticationMethod(methodId);
}
