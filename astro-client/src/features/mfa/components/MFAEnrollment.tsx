import { useState, type FormEvent } from 'react';
import { Check, Copy, QrCode, ShieldPlus, Smartphone, Mail } from 'lucide-react';
import type { EnrollmentChallengeOptions, EnrollmentVerifyOptions, Factor } from '@auth0/auth0-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses, getInputClasses } from '@/lib/utils/ui-classes';
import { emailEnrollmentSchema, phoneEnrollmentSchema } from '../services/mfa.service';
import type { ActiveMfaEnrollment, MfaCapabilityStatus } from '../types/mfa.types';
import { MFAVerificationForm } from './MFAVerificationForm';

interface MFAEnrollmentProps {
  status: MfaCapabilityStatus;
  factors: Factor[];
  activeEnrollment: ActiveMfaEnrollment | null;
  busy: boolean;
  onStartEnrollment: (options: EnrollmentChallengeOptions) => Promise<ActiveMfaEnrollment | null>;
  onConfirmEnrollment: (options: EnrollmentVerifyOptions) => Promise<boolean>;
  onCancelEnrollment: () => void;
}

export function MFAEnrollment({
  status,
  factors,
  activeEnrollment,
  busy,
  onStartEnrollment,
  onConfirmEnrollment,
  onCancelEnrollment,
}: MFAEnrollmentProps) {
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneMethod, setPhoneMethod] = useState<'sms' | 'voice'>('sms');
  const [emailInput, setEmailInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const supportsFactor = (type: string) =>
    factors.some((factor) => factor.type === type);

  const handleCopyManualCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handlePhoneEnroll = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = phoneEnrollmentSchema.safeParse({
      phoneNumber: phoneInput,
      preferredMethod: phoneMethod,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid phone number');
      return;
    }
    await onStartEnrollment({
      type: 'phone',
      phone_number: parsed.data.phoneNumber,
      preferred_authentication_method: parsed.data.preferredMethod,
    });
  };

  const handleEmailEnroll = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = emailEnrollmentSchema.safeParse({ email: emailInput });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid email');
      return;
    }
    await onStartEnrollment({
      type: 'email',
      email: parsed.data.email,
    });
  };

  if (status === 'unavailable' || status === 'unauthenticated') {
    return null;
  }

  return (
    <div className={getCardClasses(true, 'space-y-5')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Enroll Multi-Factor Authentication
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Available factors reflect your Auth0 tenant MFA and My Account API configuration.
          </p>
        </div>
        <span className={getBadgeClasses('primary')}>Auth0 My Account</span>
      </div>

      {activeEnrollment ? (
        <div className="space-y-5 rounded-xl border border-blue-200 bg-blue-50/40 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Complete {activeEnrollment.factorType.toUpperCase()} Enrollment
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {activeEnrollment.qrCodeDataUrl
                ? 'Scan the QR code below with your authenticator app (or Auth0 Guardian), then enter the generated verification code.'
                : 'Enter the verification code sent to your selected factor to confirm enrollment.'}
            </p>
          </div>

          {activeEnrollment.qrCodeDataUrl && (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <img
                src={activeEnrollment.qrCodeDataUrl}
                alt="MFA enrollment QR code"
                className="h-44 w-44 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700"
              />
              {activeEnrollment.manualCode && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Manual setup key:
                  </p>
                  <code className="block break-all rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    {activeEnrollment.manualCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyManualCode(activeEnrollment.manualCode ?? '')}
                    className={getButtonClasses('outline', 'sm')}
                  >
                    {copiedSecret ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedSecret ? 'Copied Key' : 'Copy Manual Key'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeEnrollment.challenge.type === 'push-notification' ? (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void onConfirmEnrollment({
                    type: 'push-notification',
                    auth_session: activeEnrollment.challenge.auth_session,
                    location: activeEnrollment.challenge.location,
                  })
                }
                className={getButtonClasses('primary', 'md')}
              >
                Confirm Push Device Paired
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onCancelEnrollment}
                className={getButtonClasses('ghost', 'md')}
              >
                Cancel
              </button>
            </div>
          ) : (
            <MFAVerificationForm
              busy={busy}
              submitLabel="Confirm Enrollment"
              onCancel={onCancelEnrollment}
              onSubmitOtp={async (otp) => {
                if (activeEnrollment.challenge.type === 'totp') {
                  await onConfirmEnrollment({
                    type: 'totp',
                    auth_session: activeEnrollment.challenge.auth_session,
                    location: activeEnrollment.challenge.location,
                    otp_code: otp,
                  });
                } else if (activeEnrollment.challenge.type === 'phone') {
                  await onConfirmEnrollment({
                    type: 'phone',
                    auth_session: activeEnrollment.challenge.auth_session,
                    location: activeEnrollment.challenge.location,
                    otp_code: otp,
                  });
                } else if (activeEnrollment.challenge.type === 'email') {
                  await onConfirmEnrollment({
                    type: 'email',
                    auth_session: activeEnrollment.challenge.auth_session,
                    location: activeEnrollment.challenge.location,
                    otp_code: otp,
                  });
                }
              }}
            />
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {formError && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy || (factors.length > 0 && !supportsFactor('totp'))}
              onClick={() => void onStartEnrollment({ type: 'totp' })}
              className={getButtonClasses('outline', 'md', 'justify-start')}
            >
              <QrCode className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Enroll Authenticator App (TOTP)</span>
            </button>

            <button
              type="button"
              disabled={busy || (factors.length > 0 && !supportsFactor('push-notification'))}
              onClick={() => void onStartEnrollment({ type: 'push-notification' })}
              className={getButtonClasses('outline', 'md', 'justify-start')}
            >
              <ShieldPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Enroll Push Notification (Guardian)</span>
            </button>
          </div>

          {(factors.length === 0 || supportsFactor('phone')) && (
            <form
              onSubmit={(e) => void handlePhoneEnroll(e)}
              className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-3 dark:border-slate-800"
            >
              <div className="sm:col-span-2">
                <label
                  htmlFor="mfa-phone-input"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  SMS / Voice Phone Number (E.164)
                </label>
                <input
                  id="mfa-phone-input"
                  type="tel"
                  placeholder="+14155552671"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className={getInputClasses(false)}
                />
              </div>
              <div className="flex flex-col justify-end gap-2">
                <select
                  aria-label="Phone delivery channel"
                  value={phoneMethod}
                  onChange={(e) => setPhoneMethod(e.target.value === 'voice' ? 'voice' : 'sms')}
                  className={getInputClasses(false)}
                >
                  <option value="sms">SMS OTP</option>
                  <option value="voice">Voice Call</option>
                </select>
                <button
                  type="submit"
                  disabled={busy}
                  className={getButtonClasses('secondary', 'sm', 'w-full')}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enroll Phone</span>
                </button>
              </div>
            </form>
          )}

          {(factors.length === 0 || supportsFactor('email')) && (
            <form
              onSubmit={(e) => void handleEmailEnroll(e)}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-end dark:border-slate-800"
            >
              <div className="flex-1">
                <label
                  htmlFor="mfa-email-input"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Email OTP Factor Address
                </label>
                <input
                  id="mfa-email-input"
                  type="email"
                  placeholder="user@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className={getInputClasses(false)}
                />
              </div>
              <button type="submit" disabled={busy} className={getButtonClasses('secondary', 'md')}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Enroll Email OTP</span>
              </button>
            </form>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Looking to register a WebAuthn device authenticator or passkey? Manage hardware/device
            credentials on the{' '}
            <a
              href={APP_ROUTES.ACCOUNT_SECURITY_PASSKEYS}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Passkeys &amp; WebAuthn page
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}
