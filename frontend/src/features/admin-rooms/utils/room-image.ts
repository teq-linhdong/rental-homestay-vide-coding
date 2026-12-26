const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export const ACCEPT_ATTRIBUTE = ACCEPTED_TYPES.join(",");
export const MAX_ALT_LENGTH = 200;

/** Lỗi của file được chọn, `null` nếu gửi được. API vẫn kiểm tra lại theo nội dung file. */
export function imageFileError(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "chỉ nhận JPG, PNG hoặc WebP.";
  if (file.size === 0) return "file rỗng.";
  if (file.size > MAX_BYTES) return `${formatMegabytes(file.size)}, vượt 5 MB.`;

  return null;
}

export function formatMegabytes(bytes: number): string {
  const megabytes = bytes / (1024 * 1024);

  return `${megabytes.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;
}

/** Đổi chỗ ảnh ở `index` với ảnh cách nó `offset` vị trí. */
export function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  const current = items[index];
  const other = items[target];
  if (current === undefined || other === undefined) return items;

  const next = [...items];
  next[index] = other;
  next[target] = current;

  return next;
}
