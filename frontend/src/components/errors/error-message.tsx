"use client";

import { Button } from "@/components/ui/button";

export function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p className="text-lg">Đã có lỗi xảy ra. Vui lòng thử lại.</p>
      <Button onClick={onRetry}>Thử lại</Button>
    </div>
  );
}
