import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminCalendar = components["schemas"]["AdminCalendar"];
export type AdminCalendarRoom = components["schemas"]["AdminCalendarRoom"];
export type AdminCalendarItem = components["schemas"]["AdminCalendarItem"];

/** Lịch một cơ sở trong khoảng [from, to). Ngày là yyyy-mm-dd. */
export async function getAdminCalendar(input: {
  branch: string;
  from: string;
  to: string;
}): Promise<AdminResult<AdminCalendar>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/calendar", {
      params: { query: { "co-so": input.branch, "tu-ngay": input.from, "den-ngay": input.to } },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
