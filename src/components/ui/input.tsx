import type { InputHTMLAttributes } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className = "", ...props }: InputProps) {
  return (
    <input
      className={`block w-full border border-border bg-background px-3 text-foreground placeholder:text-muted ${className}`}
      {...props}
    />
  );
}
