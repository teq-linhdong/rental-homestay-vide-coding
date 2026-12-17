import type { Readiness } from "@/features/health/api/get-readiness";
import { cn } from "@/utils/cn";

const MESSAGES: Record<Readiness, string> = {
  ready: "Hệ thống hoạt động bình thường",
  "database-unavailable": "API hoạt động nhưng không kết nối được database",
  "api-unreachable": "Không kết nối được API",
};

export function ReadinessStatus({ readiness }: { readiness: Readiness }) {
  return (
    <p role="status" className="flex items-center gap-3 text-lg">
      <span
        aria-hidden
        className={cn(
          "size-3 shrink-0 rounded-full",
          readiness === "ready" ? "bg-success" : "bg-destructive",
        )}
      />
      {MESSAGES[readiness]}
    </p>
  );
}
