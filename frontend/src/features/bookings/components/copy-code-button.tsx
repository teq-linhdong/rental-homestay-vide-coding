"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Sao chép mã đơn. Trình duyệt không cho thì báo để khách tự chép. */
export function CopyCodeButton({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" variant="outline" onClick={() => void handleCopy()}>
        {state === "copied" ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
        Sao chép mã
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {state === "copied" && "Đã sao chép mã đơn."}
        {state === "failed" && "Chưa sao chép được, bạn hãy chép mã bằng tay."}
      </p>
    </div>
  );
}
