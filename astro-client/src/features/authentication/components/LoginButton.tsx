import { useState } from 'react';
import { LogIn, Loader2 } from 'lucide-react';
import { getButtonClasses } from '@/lib/utils/ui-classes';
import type { ButtonSize, ButtonVariant } from '@/types/ui.types';
import { useAuthentication } from '../hooks/useAuthentication';

interface LoginButtonProps {
  returnTo?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}

export function LoginButton({
  returnTo,
  variant = 'primary',
  size = 'md',
  className,
  label = 'Sign In',
}: LoginButtonProps) {
  const { login, isLoading } = useAuthentication();
  const [submitting, setSubmitting] = useState(false);

  const handleClick = async () => {
    setSubmitting(true);
    try {
      await login({ returnTo });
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
        <LogIn className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{submitting ? 'Redirecting...' : label}</span>
    </button>
  );
}
