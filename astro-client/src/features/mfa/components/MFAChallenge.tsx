import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { getButtonClasses, getCardClasses, getInputClasses } from '@/lib/utils/ui-classes';
import {
  formatMfaErrorMessage,
  recoveryCodeSchema,
  submitMfaStepUpVerification,
} from '../services/mfa.service';
import { MFAVerificationForm } from './MFAVerificationForm';

interface MFAChallengeProps {
  mfaToken?: string | null;
  onChallengeCompleted?: () => void;
}

/**
 * Handles Auth0 `mfa_required` step-up verification via official Auth0 `mfa` sub-client
 * (OTP, OOB binding code, or Recovery Code).
 */
export function MFAChallenge({ mfaToken = null, onChallengeCompleted }: MFAChallengeProps) {
  const { mfaClient } = useAuthentication();
  const [challengeMode, setChallengeMode] = useState<'otp' | 'recovery'>('otp');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  if (!mfaToken || !mfaClient) {
    return (
      <div className={getCardClasses(true, 'space-y-2')}>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Step-Up MFA Challenge Status
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          No active <code className="font-mono">mfa_required</code> challenge token is pending.
          Interactive challenges appear automatically when Auth0 policy requests step-up
          verification during login or silent token renewal.
        </p>
      </div>
    );
  }

  const handleOtpSubmit = async (otp: string) => {
    setBusy(true);
    setError(null);
    try {
      await submitMfaStepUpVerification(mfaClient, {
        mode: 'otp',
        mfaToken,
        otp,
      });
      setVerified(true);
      onChallengeCompleted?.();
    } catch (err) {
      setError(formatMfaErrorMessage(err).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = recoveryCodeSchema.safeParse(recoveryInput);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid recovery code.');
      return;
    }

    setBusy(true);
    try {
      await submitMfaStepUpVerification(mfaClient, {
        mode: 'recovery',
        mfaToken,
        recoveryCode: parsed.data,
      });
      setVerified(true);
      onChallengeCompleted?.();
    } catch (err) {
      setError(formatMfaErrorMessage(err).message);
    } finally {
      setBusy(false);
    }
  };

  if (verified) {
    return (
      <div className={getCardClasses(true, 'flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-300')}>
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>MFA challenge verified successfully.</span>
      </div>
    );
  }

  return (
    <div className={getCardClasses(true, 'space-y-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Multi-Factor Challenge Required
        </h3>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setChallengeMode((prev) => (prev === 'otp' ? 'recovery' : 'otp'));
          }}
          className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          {challengeMode === 'otp' ? 'Use a recovery code instead' : 'Use OTP verification code'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50/80 p-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p>{error}</p>
              <p className="opacity-80">
                If your challenge has expired, restart sign-in or request a new verification code.
              </p>
            </div>
          </div>
        </div>
      )}

      {challengeMode === 'otp' ? (
        <MFAVerificationForm busy={busy} onSubmitOtp={handleOtpSubmit} />
      ) : (
        <form onSubmit={(e) => void handleRecoverySubmit(e)} className="space-y-3" noValidate>
          <label
            htmlFor="mfa-recovery-input"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Recovery Code
          </label>
          <input
            id="mfa-recovery-input"
            type="text"
            value={recoveryInput}
            onChange={(e) => setRecoveryInput(e.target.value)}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className={getInputClasses(false, 'font-mono')}
          />
          <button type="submit" disabled={busy} className={getButtonClasses('primary', 'md')}>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{busy ? 'Verifying...' : 'Verify Recovery Code'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
