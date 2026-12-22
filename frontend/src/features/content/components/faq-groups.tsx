import { FaqRow } from "@/features/content/components/faq-list";
import type { FaqGroupSection } from "@/features/content/utils/group-faq-items";

/**
 * Các nhóm câu hỏi và mục lục nhóm. Trên điện thoại mục lục là dải nút cuộn ngang;
 * trên máy tính là cột dính bên trái. Câu hỏi đầu tiên của trang được mở sẵn.
 */
export function FaqGroups({ sections }: { sections: FaqGroupSection[] }) {
  return (
    <div className="flex w-full flex-col gap-8 md:flex-row md:items-start md:gap-16">
      <nav
        aria-label="Nhóm câu hỏi"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:sticky md:top-28 md:mx-0 md:w-64 md:flex-none md:flex-col md:gap-1 md:overflow-visible md:border-l-2 md:border-border md:px-0 md:pb-0"
      >
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#nhom-${section.id}`}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-background px-4 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:rounded-none md:border-0 md:border-l-2 md:border-transparent md:bg-transparent md:px-4"
          >
            {section.title}
          </a>
        ))}
      </nav>

      <div className="flex w-full min-w-0 flex-1 flex-col gap-12">
        {sections.map((section) => (
          <section
            key={section.id}
            id={`nhom-${section.id}`}
            aria-labelledby={`nhom-${section.id}-tieu-de`}
            className="scroll-mt-28"
          >
            <h2
              id={`nhom-${section.id}-tieu-de`}
              className="text-xl font-bold tracking-tight md:text-2xl"
            >
              {section.title}
            </h2>
            <div className="mt-3 w-full border-t border-border">
              {section.items.map((item, index) => (
                <FaqRow
                  key={item.question}
                  item={item}
                  open={section === sections[0] && index === 0}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
