/**
 * Đường dẫn `tel:` từ số điện thoại hiển thị. Bỏ khoảng trắng, gạch nối và dấu chấm, giữ dấu `+`
 * của số quốc tế; có khoảng trắng trong href thì một số trình duyệt không gọi được.
 */
export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
