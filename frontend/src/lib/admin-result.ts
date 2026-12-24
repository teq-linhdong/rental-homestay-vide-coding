/** Kết quả gọi API admin, gom các trường hợp giao diện cần phân biệt. */
export type AdminResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthorized" }
  | { status: "not_found" }
  | { status: "conflict" }
  | { status: "error" };

/** Đổi mã HTTP sang trạng thái giao diện; mã 2xx nhưng thiếu dữ liệu coi là lỗi. */
export function toFailure(httpStatus: number): AdminResult<never> {
  if (httpStatus === 401) return { status: "unauthorized" };
  if (httpStatus === 404) return { status: "not_found" };
  if (httpStatus === 409) return { status: "conflict" };
  return { status: "error" };
}
