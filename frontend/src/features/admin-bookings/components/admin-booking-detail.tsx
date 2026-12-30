"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { AdminTopBar } from "@/components/admin-top-bar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LoadingArea, Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { paths } from "@/config/paths";
import {
  changeAdminBooking,
  type BookingAction,
} from "@/features/admin-bookings/api/change-admin-booking";
import {
  getAdminBooking,
  listAdminBookingHistory,
  type AdminBookingDetail as AdminBookingDetailData,
  type AdminBookingHistoryEntry,
} from "@/features/admin-bookings/api/get-admin-booking";
import {
  availableActions,
  customerEmailLabel,
  formatDateTime,
  formatStay,
  STATUS_LABELS,
} from "@/features/admin-bookings/utils/booking-display";
import {
  bookingReasonSchema,
  type BookingReasonValues,
} from "@/features/admin-bookings/utils/booking-reason-schema";
import type { AdminResult } from "@/lib/admin-result";
import { formatDate, formatVnd } from "@/utils/format";

const ACTION_LABELS: Record<BookingAction, string> = {
  confirm: "Xác nhận đơn",
  complete: "Đánh dấu hoàn thành",
  reject: "Từ chối",
  cancel: "Hủy đơn",
};

const REASON_SUBMIT_LABELS: Record<"reject" | "cancel", string> = {
  reject: "Xác nhận từ chối",
  cancel: "Xác nhận hủy đơn",
};

const CONFLICT_MESSAGE =
  "Đơn đã đổi trạng thái khi bạn đang xem. Tải lại trang để thấy trạng thái mới.";
const ERROR_MESSAGE = "Không thực hiện được thao tác. Thử lại sau.";

/** Tiêu đề toast khi thao tác thành công, theo mã đơn. */
function successTitle(action: BookingAction, code: string): string {
  switch (action) {
    case "confirm":
      return `Đã xác nhận đơn ${code}.`;
    case "complete":
      return `Đã đánh dấu hoàn thành đơn ${code}.`;
    case "reject":
      return `Đã từ chối đơn ${code}.`;
    case "cancel":
      return `Đã hủy đơn ${code}.`;
  }
}

type AdminBookingDetailProps = {
  code: string;
};

export function AdminBookingDetail({ code }: AdminBookingDetailProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const detailKey = ["admin-booking", code];
  const historyKey = ["admin-booking-history", code];

  const detailQuery = useQuery({
    queryKey: detailKey,
    queryFn: () => getAdminBooking(code),
  });
  const historyQuery = useQuery({
    queryKey: historyKey,
    queryFn: () => listAdminBookingHistory(code),
  });

  const [reasonAction, setReasonAction] = useState<"reject" | "cancel" | null>(null);
  const { notify } = useToast();

  const form = useForm<BookingReasonValues>({
    resolver: zodResolver(bookingReasonSchema),
    defaultValues: { reason: "" },
  });

  const mutation = useMutation({
    mutationFn: (input: { action: BookingAction; reason?: string }) =>
      changeAdminBooking({ code, ...input }),
    onSuccess: (result, input) => {
      if (result.status === "unauthorized") {
        router.replace(paths.adminLogin);
        return;
      }
      if (result.status === "ok") {
        queryClient.setQueryData<AdminResult<AdminBookingDetailData>>(detailKey, result);
        void queryClient.invalidateQueries({ queryKey: historyKey });
        void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
        setReasonAction(null);
        form.reset({ reason: "" });
        notify({ tone: "success", title: successTitle(input.action, code) });
        return;
      }
      notify({
        tone: "error",
        title: result.status === "conflict" ? CONFLICT_MESSAGE : ERROR_MESSAGE,
      });
    },
    onError: () => notify({ tone: "error", title: ERROR_MESSAGE }),
  });

  const isDetailUnauthorized = detailQuery.data?.status === "unauthorized";

  // Chuyển sang trang đăng nhập là đồng bộ với router, nên dùng effect ở đây.
  useEffect(() => {
    if (isDetailUnauthorized) router.replace(paths.adminLogin);
  }, [isDetailUnauthorized, router]);

  if (!detailQuery.data) {
    return <LoadingArea label="Đang tải đơn" />;
  }

  const detail = detailQuery.data;

  if (detail.status === "unauthorized") return null;
  if (detail.status === "not_found") return <p role="alert">Không tìm thấy đơn {code}.</p>;
  if (detail.status !== "ok") {
    return (
      <p role="alert" className="text-destructive">
        Không tải được đơn. Thử lại sau.
      </p>
    );
  }

  const order = detail.data;
  const actions = availableActions(order.status);

  const handleAction = (action: BookingAction) => {
    if (action === "reject" || action === "cancel") {
      setReasonAction(action);
      return;
    }
    mutation.mutate({ action });
  };

  const submitReason = form.handleSubmit((values) => {
    if (reasonAction === null) return;
    mutation.mutate({ action: reasonAction, reason: values.reason });
  });

  return (
    <>
      <AdminTopBar
        left={`Đơn đặt phòng / ${order.code}`}
        right={`Tạo lúc ${formatDateTime(order.createdAt)}`}
      />
      <section aria-labelledby="admin-don-chi-tiet" className="flex flex-col gap-6 p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 id="admin-don-chi-tiet" className="font-mono text-2xl font-semibold">
              {order.code}
            </h1>
            <span className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
              {STATUS_LABELS[order.status]}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action}
                type="button"
                variant={
                  action === "reject" ? "destructive" : action === "cancel" ? "outline" : "default"
                }
                disabled={mutation.isPending}
                onClick={() => handleAction(action)}
              >
                {mutation.isPending && mutation.variables.action === action ? <Spinner /> : null}
                {ACTION_LABELS[action]}
              </Button>
            ))}
          </div>
        </div>

        {reasonAction ? (
          <form
            aria-label={reasonAction === "reject" ? "Từ chối đơn" : "Hủy đơn"}
            onSubmit={(event) => {
              void submitReason(event);
            }}
            className="flex flex-col gap-3 rounded-xl border border-destructive bg-card p-4"
          >
            <Label htmlFor="admin-ly-do">Lý do (bắt buộc)</Label>
            {reasonAction === "reject" ? (
              <p className="text-sm text-muted-foreground">Lý do sẽ gửi cho khách qua email.</p>
            ) : null}
            <Textarea
              id="admin-ly-do"
              rows={3}
              aria-invalid={!!form.formState.errors.reason}
              {...form.register("reason")}
            />
            {form.formState.errors.reason ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.reason.message}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" variant="destructive" disabled={mutation.isPending}>
                {mutation.isPending ? <Spinner /> : null}
                {REASON_SUBMIT_LABELS[reasonAction]}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setReasonAction(null)}>
                Bỏ
              </Button>
            </div>
          </form>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="text-base font-semibold">Khách và lưu trú</h2>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-muted-foreground">Khách</dt>
                <dd>{order.customer.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Số điện thoại</dt>
                <dd>{order.customer.phone}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd>{customerEmailLabel(order.customer.email)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Số khách</dt>
                <dd>{order.guests}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Phòng</dt>
                <dd>
                  {order.roomName} · {order.branchName}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Lưu trú</dt>
                <dd>{formatStay(order.stay)}</dd>
              </div>
            </dl>
            {order.customer.notes ? (
              <p className="rounded-md bg-secondary p-3 text-secondary-foreground">
                Ghi chú: {order.customer.notes}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="text-base font-semibold">Giá đã chốt lúc đặt</h2>
            {order.lines.length > 0 ? (
              <table className="w-full">
                <tbody>
                  {order.lines.map((line) => (
                    <tr key={line.stayDate} className="border-t border-border">
                      <td className="py-2">{formatDate(line.stayDate)} · đêm</td>
                      <td className="py-2 text-right">{formatVnd(line.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            <p className="flex justify-between border-t border-border pt-2 font-semibold">
              <span>Tổng</span>
              <span>{formatVnd(order.totalPrice)}</span>
            </p>
            {order.holdExpiresAt ? (
              <p>Giữ chỗ đến {formatDateTime(order.holdExpiresAt)}, tự nhả nếu chưa duyệt.</p>
            ) : null}
          </div>
        </div>

        <HistoryCard result={historyQuery.data} />
      </section>
    </>
  );
}

type HistoryCardProps = {
  result: AdminResult<AdminBookingHistoryEntry[]> | undefined;
};

function HistoryCard({ result }: HistoryCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
      <h2 className="text-base font-semibold">Lịch sử</h2>
      {!result ? <LoadingArea label="Đang tải lịch sử" className="py-4" /> : null}
      {result?.status === "ok" ? (
        <ol className="flex flex-col gap-3">
          {result.data.map((entry, index) => (
            <li key={`${entry.changedAt}-${index}`} className="border-l-2 border-accent pl-3">
              <p>
                {entry.fromStatus
                  ? `${STATUS_LABELS[entry.fromStatus]} → ${STATUS_LABELS[entry.toStatus]}`
                  : `Tạo đơn: ${STATUS_LABELS[entry.toStatus]}`}{" "}
                <span className="text-muted-foreground">· {formatDateTime(entry.changedAt)}</span>
              </p>
              {entry.reason ? <p className="text-muted-foreground">Lý do: {entry.reason}</p> : null}
              {entry.adminEmail ? <p className="text-muted-foreground">Bởi quản trị viên</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {result && result.status !== "ok" && result.status !== "unauthorized" ? (
        <p role="alert" className="text-destructive">
          Không tải được lịch sử.
        </p>
      ) : null}
    </div>
  );
}
