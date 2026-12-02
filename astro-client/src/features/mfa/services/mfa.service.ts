import QRCode from 'qrcode';
import { z } from 'zod';
import {
  MfaChallengeError,
  MfaEnrollmentError,
  MfaVerifyError,
  MyAccountApiError,
  type AuthenticationMethod,
  type EnrollmentChallengeOptions,
  type EnrollmentVerifyOptions,
  type Factor,
  type MfaApiClient,
  type MyAccountApiClient,
} from '@auth0/auth0-react';
import type { ActiveMfaEnrollment } from '../types/mfa.types';

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6,8}$/, 'Verification code must be 6 to 8 digits');

export const recoveryCodeSchema = z
  .string()
  .trim()
  .min(8, 'Recovery code is too short')
  .max(64, 'Recovery code format is invalid');

export const phoneEnrollmentSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{6,14}$/, 'Enter phone number in E.164 format (e.g., +14155552671)'),
  preferredMethod: z.enum(['sms', 'voice']).default('sms'),
});

export const emailEnrollmentSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

/**
 * Generates an offline QR code data URL strictly inside the browser so TOTP secrets
 * inside `otpauth://` URIs are never transmitted to external QR image services.
 */
export async function renderQrDataUrl(barcodeUri?: string | null): Promise<string | null> {
  if (!barcodeUri) return null;
  try {
    return await QRCode.toDataURL(barcodeUri, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
    });
  } catch {
    return null;
  }
}

export function formatMfaErrorMessage(error: unknown): {
  message: string;
  isCapabilityUnavailable: boolean;
} {
  if (error instanceof MyAccountApiError) {
    if (error.status === 401 || error.status === 403 || error.status === 404) {
      return {
        message:
          'Self-service MFA management requires the Auth0 My Account API and authorized scopes to be enabled for this tenant.',
        isCapabilityUnavailable: true,
      };
    }
    if (error.status === 429) {
      return {
        message: 'Too many MFA requests. Please wait a few minutes before trying again.',
        isCapabilityUnavailable: false,
      };
    }
    return {
      message: error.detail || error.title || 'MFA operation could not be completed.',
      isCapabilityUnavailable: false,
    };
  }

  if (error instanceof MfaVerifyError) {
    return {
      message:
        'Verification code is invalid or expired. Check your device clock or request a new challenge.',
      isCapabilityUnavailable: false,
    };
  }

  if (error instanceof MfaChallengeError || error instanceof MfaEnrollmentError) {
    return {
      message: error.error_description || 'Could not initiate MFA factor challenge.',
      isCapabilityUnavailable: false,
    };
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('404') || lower.includes('403') || lower.includes('not enabled')) {
      return {
        message:
          'Auth0 My Account API is not enabled or lacks required scopes in the current tenant configuration.',
        isCapabilityUnavailable: true,
      };
    }
  }

  return {
    message: 'MFA service is currently unavailable. Please verify tenant configuration or try again.',
    isCapabilityUnavailable: false,
  };
}

export async function fetchMfaOverview(myAccount: MyAccountApiClient): Promise<{
  factors: Factor[];
  methods: AuthenticationMethod[];
}> {
  const [factors, methods] = await Promise.all([
    myAccount.getFactors(),
    myAccount.getAuthenticationMethods(),
  ]);
  return { factors, methods };
}

export async function initiateSelfServiceMfaEnrollment(
  myAccount: MyAccountApiClient,
  options: EnrollmentChallengeOptions,
): Promise<ActiveMfaEnrollment> {
  const challenge = await myAccount.enrollmentChallenge(options);

  let barcodeUri: string | null = null;
  let manualCode: string | null = null;

  if (challenge.type === 'totp' || challenge.type === 'push-notification') {
    barcodeUri = challenge.barcode_uri ?? null;
    manualCode = challenge.manual_input_code ?? null;
  }

  const qrCodeDataUrl = await renderQrDataUrl(barcodeUri);

  return {
    factorType:
      challenge.type === 'totp' ||
      challenge.type === 'push-notification' ||
      challenge.type === 'phone' ||
      challenge.type === 'email'
        ? challenge.type
        : 'totp',
    challenge,
    qrCodeDataUrl,
    manualCode,
  };
}

export async function confirmSelfServiceMfaEnrollment(
  myAccount: MyAccountApiClient,
  options: EnrollmentVerifyOptions,
): Promise<AuthenticationMethod> {
  return myAccount.enrollmentVerify(options);
}

export async function removeMfaMethod(
  myAccount: MyAccountApiClient,
  methodId: string,
): Promise<void> {
  await myAccount.deleteAuthenticationMethod(methodId);
}

export async function submitMfaStepUpVerification(
  mfa: MfaApiClient,
  params:
    | { mode: 'otp'; mfaToken: string; otp: string }
    | { mode: 'oob'; mfaToken: string; oobCode: string; bindingCode?: string }
    | { mode: 'recovery'; mfaToken: string; recoveryCode: string },
): Promise<void> {
  if (params.mode === 'otp') {
    await mfa.verify({ mfaToken: params.mfaToken, otp: params.otp });
    return;
  }
  if (params.mode === 'oob') {
    await mfa.verify({
      mfaToken: params.mfaToken,
      oobCode: params.oobCode,
      bindingCode: params.bindingCode,
    });
    return;
  }
  await mfa.verify({ mfaToken: params.mfaToken, recoveryCode: params.recoveryCode });
}
