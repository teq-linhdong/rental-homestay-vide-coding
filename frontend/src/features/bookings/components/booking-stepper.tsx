import { cn } from "@/utils/cn";

const steps = ["Thông tin khách", "Xem lại", "Đã gửi"] as const;

/** Ba bước đặt phòng; `current` đếm từ 1. */
export function BookingStepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Các bước đặt phòng" className="flex items-center gap-2 text-sm">
      {steps.map((label, index) => {
        const step = index + 1;
        const isCurrent = step === current;
        return (
          <li
            key={label}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex items-center gap-2",
              isCurrent ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs font-semibold",
                step <= current && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {step}
            </span>
            <span className={cn(!isCurrent && "hidden sm:inline")}>{label}</span>
            {step < steps.length && (
              <span aria-hidden="true" className="h-px w-4 bg-border sm:w-8" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
