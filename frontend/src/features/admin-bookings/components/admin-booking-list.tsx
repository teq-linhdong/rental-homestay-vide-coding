"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Badge } from "@/components/ui/badge";
import { paths } from "@/config/paths";
import {
  listAdminBookings,
  type AdminBookingPage,
  type AdminBookingStatus,
} from "@/features/admin-bookings/api/list-admin-bookings";
import { formatStay, STATUS_LABELS } from "@/features/admin-bookings/utils/booking-display";
import {
  bookingListHref,
  type BookingListSearch,
} from "@/features/admin-bookings/utils/booking-list-search";
import type { AdminResult } from "@/lib/admin-result";

const TABS: { status: AdminBookingStatus | undefined; label: string }[] = [
  { status: "pending", label: "Chờ duyệt" },
  { status: "confirmed", label: "Đã xác nhận" },
  { status: "completed", label: "Hoàn thành" },
  { status: "cancelled", label: "Đã hủy" },
  { status: "rejected", label: "Đã từ chối" },
  { status: "expired", label: "Hết hạn" },
  { status: undefined, label: "Tất cả" },
];

type AdminBookingListProps = {
  search: BookingListSearch;
};

export function AdminBookingList({ search }: AdminBookingListProps) {
  const router = useRouter();
  const query = useQuery({
    queryKey: ["admin-bookings", search.status ?? "all", search.page],
    queryFn: () => listAdminBookings({ status: search.status, page: search.page }),
  });

  const isUnauthorized = query.data?.status === "unauthorized";

  // Chuyển trang là đồng bộ với router, không phải lấy dữ liệu, nên dùng effect ở đây.
  useEffect(() => {
    if (isUnauthorized) router.replace(paths.adminLogin);
  }, [isUnauthorized, router]);

  return (
    <section aria-labelledby="admin-don-tieu-de" className="flex flex-col gap-4">
      <h1 id="admin-don-tieu-de" className="text-2xl font-semibold tracking-tight">
        Đơn đặt phòng
      </h1>

      <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const isActive = tab.status === search.status;
          return (
            <Link
              key={tab.label}
              href={bookingListHref({ status: tab.status })}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-primary-deep"
                  : "rounded-full border border-border bg-card px-4 py-2 text-sm"
              }
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <ListBody isPending={query.isPending} result={query.data} search={search} />
    </section>
  );
}

type ListBodyProps = {
  isPending: boolean;
  result: AdminResult<AdminBookingPage> | undefined;
  search: BookingListSearch;
};

function ListBody({ isPending, result, search }: ListBodyProps) {
  if (isPending || !result) {
    return <p className="text-muted-foreground">Đang tải đơn…</p>;
  }

  if (result.status === "unauthorized") {
    // Đang chuyển sang trang đăng nhập.
    return null;
  }

  if (result.status !== "ok") {
    return (
      <p role="alert" className="text-destructive">
        Không tải được danh sách đơn. Thử lại sau.
      </p>
    );
  }

  const { items, page, total, pageSize } = result.data;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (items.length === 0) {
    return <p className="text-muted-foreground">Chưa có đơn nào trong mục này.</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.code}>
            <Link
              href={paths.adminBooking(item.code)}
              className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 hover:border-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold">{item.code}</span>
                <Badge variant="secondary">{STATUS_LABELS[item.status]}</Badge>
              </div>
              <span>
                {item.customerName} · {item.roomName}
              </span>
              <span className="text-sm text-muted-foreground">{formatStay(item.stay)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <nav aria-label="Phân trang" className="flex items-center justify-between gap-2 text-sm">
        {page > 1 ? (
          <Link
            className="rounded-md border border-border px-3 py-2"
            href={bookingListHref({ ...search, page: page - 1 })}
          >
            Trước
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">
          Trang {page} / {totalPages} · {total} đơn
        </span>
        {page < totalPages ? (
          <Link
            className="rounded-md border border-border px-3 py-2"
            href={bookingListHref({ ...search, page: page + 1 })}
          >
            Sau
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
