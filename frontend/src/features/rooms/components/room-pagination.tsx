import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { pageItems } from "@/features/rooms/utils/pagination";
import { toRoomListQuery, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";

type RoomPaginationProps = {
  search: RoomListSearch;
  /** Trang API trả về (đã chỉnh nếu yêu cầu vượt quá), không phải số trên URL. */
  page: number;
  pageSize: number;
  total: number;
};

/** Phân trang bằng liên kết thật (đọc được khi chưa chạy JS, bấm giữ được bộ lọc trên URL). */
export function RoomPagination({ search, page, pageSize, total }: RoomPaginationProps) {
  const lastPage = Math.ceil(total / pageSize);
  if (lastPage <= 1) return null;

  const href = (target: number) => {
    const query = toRoomListQuery({ ...search, page: target });
    return query ? `${paths.rooms}?${query}` : paths.rooms;
  };
  const linkClass = (isCurrent: boolean) =>
    buttonVariants({
      variant: isCurrent ? "default" : "outline",
      size: "icon",
      className: "size-11 md:size-10",
    });

  return (
    <nav aria-label="Phân trang" className="flex flex-col items-center gap-3 pt-2">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>
          {page > 1 ? (
            <Link
              href={href(page - 1)}
              rel="prev"
              aria-label="Trang trước"
              className={linkClass(false)}
            >
              <ChevronLeftIcon aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={cn(linkClass(false), "pointer-events-none opacity-40")}
            >
              <ChevronLeftIcon className="size-4" />
            </span>
          )}
        </li>
        {pageItems(page, lastPage).map((item, index) =>
          item === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={href(item)}
                aria-label={`Trang ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={linkClass(item === page)}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li>
          {page < lastPage ? (
            <Link
              href={href(page + 1)}
              rel="next"
              aria-label="Trang sau"
              className={linkClass(false)}
            >
              <ChevronRightIcon aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={cn(linkClass(false), "pointer-events-none opacity-40")}
            >
              <ChevronRightIcon className="size-4" />
            </span>
          )}
        </li>
      </ul>
      <p className="text-sm text-muted-foreground">
        Trang {page} / {lastPage} · {total} phòng
      </p>
    </nav>
  );
}
