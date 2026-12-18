/** Dữ liệu có cấu trúc (JSON-LD) cho công cụ tìm kiếm. Ký tự `<` được thoát để dữ liệu không đóng thẻ script. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"

      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }}
    />
  );
}
