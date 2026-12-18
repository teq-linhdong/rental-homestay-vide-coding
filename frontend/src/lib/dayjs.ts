import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

// Mọi nơi import dayjs từ file này để plugin luôn được nạp.
dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);

/** Múi giờ hiển thị của hệ thống (docs/design.md, quy định dữ liệu). */
export const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh";

/** Ngày nhận và trả phòng: không kèm giờ hay múi giờ. */
export const ISO_DATE_FORMAT = "YYYY-MM-DD";

export { dayjs };
export type { Dayjs } from "dayjs";
