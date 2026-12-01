import { useState } from 'react';
import { LogOut, Loader2 } from 'lucide-react';
import { getButtonClasses } from '@/lib/utils/ui-classes';
import type { ButtonSize, ButtonVariant } from '@/types/ui.types';
import { useAuthentication } from '../hooks/useAuthentication';

interface LogoutButtonProps {
  returnTo?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}

export function LogoutButton({
  returnTo,
  variant = 'outline',
  size = 'sm',
  className,
  label = 'Sign Out',
}: LogoutButtonProps) {
  const { logout, isLoading } = useAuthentication();
  const [submitting, setSubmitting] = useState(false);

  const handleClick = async () => {
    setSubmitting(true);
    try {
      await logout({ returnTo });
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
      {submitting ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{submitting ? 'Signing out...' : label}</span>
    </button>
  );
}
