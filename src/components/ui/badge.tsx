import type { HTMLAttributes } from "react";

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const tones: Record<BadgeTone, string> = {
  neutral: "border-border bg-surface text-foreground",
  success: "border-success bg-[#eaf6ef] text-success",
  warning: "border-warning bg-[#fff7e6] text-warning",
  danger: "border-danger bg-[#fff0ec] text-danger",
  info: "border-info bg-[#edf4ff] text-info",
};

export function Badge({
  className = "",
  tone = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex min-h-6 items-center border px-2 text-xs font-medium ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
