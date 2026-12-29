import type { QuoteRequest } from "@/features/rooms/api/get-room-quote";

/** Tham số truy vấn báo giá ứng với một lựa chọn. */
export function toQuoteQuery(request: QuoteRequest) {
  switch (request.kind) {
    case "night":
      return { nhan: request.checkIn, tra: request.checkOut };
    case "overnight":
      return { kieu: "qua-dem" as const, ngay: request.date };
    case "hour":
      return {
        kieu: "gio" as const,
        ngay: request.date,
        tu: request.startHour,
        "so-gio": request.hours,
        ...(request.combo && { combo: request.combo }),
      };
  }
}
