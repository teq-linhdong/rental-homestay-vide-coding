import type { FaqItem } from "@/features/content/utils/faq-items";

/** Danh sách câu hỏi mở ra đóng lại bằng thẻ `details`, dùng được bằng bàn phím. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="w-full border-t border-border">
      {items.map((item) => (
        <details key={item.question} className="group border-b border-border">
          <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 rounded-md font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="text-xs transition-transform group-open:rotate-90">
              ▶
            </span>
            {item.question}
          </summary>
          <p className="pb-4 pl-6 text-muted-foreground">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
