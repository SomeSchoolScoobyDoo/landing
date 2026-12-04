"use client";

import { useFormStatus } from "react-dom";

type ActionSubmitButtonProps = {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
};

export function ActionSubmitButton({
  children,
  pendingLabel,
  className,
  disabled = false,
  name,
  value,
}: ActionSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      className={className}
      type="submit"
      name={name}
      value={value}
      disabled={disabled || pending}
      aria-live="polite"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
