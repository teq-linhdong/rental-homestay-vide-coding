import { z } from "zod";

import { paths } from "@/config/paths";

const searchSchema = z.object({
  "co-so": z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional()
    .catch(undefined),
});

/** Đọc cơ sở đang lọc từ URL. Giá trị sai thì bỏ qua, không báo lỗi. */
export function parseRoomListBranch(
  raw: Record<string, string | string[] | undefined>,
): string | undefined {
  return searchSchema.parse({ "co-so": raw["co-so"] })["co-so"];
}

/** Đường dẫn màn phòng và giá; "tất cả cơ sở" không ghi lên URL. */
export function roomListHref(branch: string | undefined): string {
  return branch
    ? `${paths.adminRooms}?${new URLSearchParams({ "co-so": branch })}`
    : paths.adminRooms;
}
