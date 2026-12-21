"use client";

import { cn } from "@/utils/cn";

type Option<T extends string> = { value: T; label: string };

type StayKindToggleProps<T extends string> = {
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
  disabled?: boolean;
};

/** Hai nút chọn một, như "Theo đêm" / "Theo giờ". Nút đang chọn có `aria-pressed`. */
export function StayKindToggle<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
  disabled = false,
}: StayKindToggleProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex rounded-lg bg-muted p-1", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-9 flex-1 rounded-md px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
            value === option.value && "bg-card text-primary-deep shadow-xs",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
