"use client";

import { Button } from "@/components/ui/button";

export function RoomListError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex max-w-xl flex-col items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6"
    >
      <h2 className="text-lg font-semibold text-destructive">Không tải được danh sách phòng</h2>
      <p>Có lỗi khi kết nối. Bạn thử lại sau ít phút.</p>
      <Button onClick={onRetry}>Thử lại</Button>
    </div>
  );
}
