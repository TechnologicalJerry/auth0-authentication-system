import { useState } from 'react';
import { UserPlus, Loader2 } from 'lucide-react';
import { getButtonClasses } from '@/lib/utils/ui-classes';
import type { ButtonSize, ButtonVariant } from '@/types/ui.types';
import { useAuthentication } from '../hooks/useAuthentication';

interface SignupButtonProps {
  returnTo?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}

export function SignupButton({
  returnTo,
  variant = 'primary',
  size = 'md',
  className,
  label = 'Create Account',
}: SignupButtonProps) {
  const { signup, isLoading } = useAuthentication();
  const [submitting, setSubmitting] = useState(false);

  const handleClick = async () => {
    setSubmitting(true);
    try {
      await signup({ returnTo });
    } finally {
      setSubmitting(false);
    }
  };

  const disabled = isLoading || submitting;

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={disabled}
      className={getButtonClasses(variant, size, className)}
    >
      {disabled ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <UserPlus className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{submitting ? 'Redirecting...' : label}</span>
    </button>
  );
}
