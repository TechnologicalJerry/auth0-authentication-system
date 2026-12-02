import { useState, type FormEvent } from 'react';
import { Loader2, KeyRound } from 'lucide-react';
import { getButtonClasses, getInputClasses } from '@/lib/utils/ui-classes';
import { otpCodeSchema } from '../services/mfa.service';

interface MFAVerificationFormProps {
  label?: string;
  helperText?: string;
  submitLabel?: string;
  busy?: boolean;
  onSubmitOtp: (otp: string) => Promise<void>;
  onCancel?: () => void;
}

export function MFAVerificationForm({
  label = 'One-Time Verification Code',
  helperText = 'Enter the 6-digit code shown in your authenticator app or received via OTP.',
  submitLabel = 'Verify Code',
  busy = false,
  onSubmitOtp,
  onCancel,
}: MFAVerificationFormProps) {
  const [code, setCode] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = otpCodeSchema.safeParse(code);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Invalid verification code.');
      return;
    }

    await onSubmitOtp(parsed.data);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label
          htmlFor="mfa-otp-input"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
        <input
          id="mfa-otp-input"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={busy}
          aria-invalid={validationError ? 'true' : undefined}
          aria-describedby={validationError ? 'mfa-otp-error' : 'mfa-otp-helper'}
          className={getInputClasses(Boolean(validationError), 'font-mono tracking-widest')}
        />
        {validationError ? (
          <p id="mfa-otp-error" role="alert" className="text-xs text-red-600 dark:text-red-400">
            {validationError}
          </p>
        ) : (
          <p id="mfa-otp-helper" className="text-xs text-slate-500 dark:text-slate-400">
            {helperText}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button type="submit" disabled={busy} className={getButtonClasses('primary', 'md')}>
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{busy ? 'Verifying...' : submitLabel}</span>
        </button>

        {onCancel && (
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={getButtonClasses('ghost', 'md')}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
