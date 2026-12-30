"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminTopBar } from "@/components/admin-top-bar";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingArea } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import {
  listAdminBookings,
  type AdminBookingPage,
  type AdminBookingStatus,
} from "@/features/admin-bookings/api/list-admin-bookings";
import { listBranchOptions } from "@/features/admin-bookings/api/list-branches";
import { CreatePhoneBookingDialog } from "@/features/admin-bookings/components/create-phone-booking-dialog";
import {
  formatDateTime,
  formatStay,
  STATUS_LABELS,
} from "@/features/admin-bookings/utils/booking-display";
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

/** Giá trị của mục "Tất cả cơ sở" trong dropdown; Radix không nhận chuỗi rỗng làm giá trị mục. */
const ALL_BRANCHES = "all";

export function AdminBookingList({ search }: AdminBookingListProps) {
  const router = useRouter();
  const query = useQuery({
    queryKey: ["admin-bookings", search.branch ?? "all", search.status ?? "all", search.page],
    queryFn: () =>
      listAdminBookings({ branch: search.branch, status: search.status, page: search.page }),
  });
  const branchesQuery = useQuery({
    queryKey: ["admin-branch-options"],
    queryFn: listBranchOptions,
  });

  const isUnauthorized = query.data?.status === "unauthorized";

  // Chuyển trang là đồng bộ với router, không phải lấy dữ liệu, nên dùng effect ở đây.
  useEffect(() => {
    if (isUnauthorized) router.replace(paths.adminLogin);
  }, [isUnauthorized, router]);

  return (
    <>
      <AdminTopBar
        left="Đơn đặt phòng"
        right={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <CreatePhoneBookingDialog branches={branchesQuery.data ?? []} />
            <Label htmlFor="co-so-don">Cơ sở:</Label>
            <Select
              value={search.branch ?? ALL_BRANCHES}
              onValueChange={(value) => {
                router.push(
                  bookingListHref({
                    branch: value === ALL_BRANCHES ? undefined : value,
                    status: search.status,
                  }),
                );
              }}
            >
              <SelectTrigger id="co-so-don" className="h-9 w-auto min-w-40 text-sm">
                <SelectValue placeholder="Tất cả cơ sở" />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value={ALL_BRANCHES}>Tất cả cơ sở</SelectItem>
                {(branchesQuery.data ?? []).map((option) => (
                  <SelectItem key={option.slug} value={option.slug}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />
      <section aria-labelledby="admin-don-tieu-de" className="flex flex-col gap-4 p-7">
        <h1 id="admin-don-tieu-de" className="text-2xl font-semibold tracking-tight">
          Đơn đặt phòng
        </h1>

        <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const isActive = tab.status === search.status;
            return (
              <Link
                key={tab.label}
                href={bookingListHref({ branch: search.branch, status: tab.status })}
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
    </>
  );
}

type ListBodyProps = {
  isPending: boolean;
  result: AdminResult<AdminBookingPage> | undefined;
  search: BookingListSearch;
};

function ListBody({ isPending, result, search }: ListBodyProps) {
  if (isPending || !result) {
    return <LoadingArea label="Đang tải đơn" />;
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
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-secondary text-primary-deep">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Mã</th>
              <th className="px-3 py-2.5 font-semibold">Khách</th>
              <th className="px-3 py-2.5 font-semibold">Phòng</th>
              <th className="px-3 py-2.5 font-semibold">Lưu trú</th>
              <th className="px-3 py-2.5 font-semibold">Trạng thái</th>
              <th className="px-3 py-2.5 font-semibold">Tạo lúc</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.code} className="border-t border-border hover:bg-background">
                <td className="px-3 py-2.5">
                  <Link
                    href={paths.adminBooking(item.code)}
                    className="font-mono font-semibold whitespace-nowrap text-primary-deep hover:underline"
                  >
                    {item.code}
                  </Link>
                </td>
                <td className="px-3 py-2.5">{item.customerName}</td>
                <td className="px-3 py-2.5">{item.roomName}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{formatStay(item.stay)}</td>
                <td className="px-3 py-2.5">
                  <Badge variant="secondary">{STATUS_LABELS[item.status]}</Badge>
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">
                  {formatDateTime(item.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
