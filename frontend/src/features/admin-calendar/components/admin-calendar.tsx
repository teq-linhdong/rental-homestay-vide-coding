"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { paths } from "@/config/paths";
import {
  getAdminCalendar,
  type AdminCalendar as AdminCalendarData,
  type AdminCalendarItem,
} from "@/features/admin-calendar/api/get-admin-calendar";
import { listBranchOptions } from "@/features/admin-calendar/api/list-branches";
import { createRoomBlock, deleteRoomBlock } from "@/features/admin-calendar/api/room-block";
import { calendarHref, type CalendarSearch } from "@/features/admin-calendar/utils/calendar-search";
import {
  addDays,
  dayMonth,
  itemCoversDay,
  weekDays,
  weekStartOf,
} from "@/features/admin-calendar/utils/calendar-week";
import { todayInVietnam } from "@/utils/date";

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Lịch phòng theo tuần của một cơ sở, kèm khóa và mở ngày. */
export function AdminCalendar({ search }: { search: CalendarSearch }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const branchesQuery = useQuery({
    queryKey: ["admin-branch-options"],
    queryFn: listBranchOptions,
  });
  const branch = search.branch ?? branchesQuery.data?.[0]?.slug;
  const week = weekStartOf(search.week ?? todayInVietnam());
  const days = weekDays(week);
  const nextWeek = addDays(week, 7);

  const calendarQuery = useQuery({
    queryKey: ["admin-calendar", branch, week],
    queryFn: () => getAdminCalendar({ branch: branch ?? "", from: week, to: nextWeek }),
    enabled: Boolean(branch),
  });

  const calendarResult = calendarQuery.data;
  const calendar: AdminCalendarData | undefined =
    calendarResult?.status === "ok" ? calendarResult.data : undefined;

  const [roomSlug, setRoomSlug] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);

  useEffect(() => {
    if (calendarResult?.status === "unauthorized") router.replace(paths.adminLogin);
  }, [calendarResult, router]);

  const selectedBlock = calendar?.rooms
    .flatMap((room) => room.items)
    .find((item) => item.kind === "block" && item.blockId === selectedBlockId);

  async function submitBlock() {
    setFormError(null);
    setNotice(null);

    if (!roomSlug) {
      setFormError("Chọn phòng cần khóa.");
      return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setFormError("Ngày trả phải sau ngày nhận.");
      return;
    }

    const trimmed = reason.trim();
    if (!trimmed) {
      setFormError("Nhập lý do khóa.");
      return;
    }

    const result = await createRoomBlock({ slug: roomSlug, checkIn, checkOut, reason: trimmed });

    if (result.status === "ok") {
      setReason("");
      setNotice("Đã khóa.");
      await queryClient.invalidateQueries({ queryKey: ["admin-calendar"] });
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    setFormError(
      result.status === "conflict"
        ? "Khoảng này đã có đơn hoặc khóa khác. Chọn ngày khác."
        : "Không khóa được. Thử lại sau.",
    );
  }

  async function unblock() {
    if (selectedBlockId === null) return;

    setFormError(null);
    setNotice(null);

    const result = await deleteRoomBlock(selectedBlockId);

    if (result.status === "ok") {
      setSelectedBlockId(null);
      setNotice("Đã mở lại.");
      await queryClient.invalidateQueries({ queryKey: ["admin-calendar"] });
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    setFormError("Không mở lại được. Thử lại sau.");
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Lịch phòng</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            className="rounded-md border border-border px-3 py-1.5 hover:bg-secondary"
            href={calendarHref({ branch, week: addDays(week, -7) })}
          >
            ‹ Tuần trước
          </Link>
          <span className="rounded-full bg-secondary px-3 py-1.5 font-semibold text-primary-deep">
            {dayMonth(days[0] ?? week)} – {dayMonth(days[6] ?? week)}
          </span>
          <Link
            className="rounded-md border border-border px-3 py-1.5 hover:bg-secondary"
            href={calendarHref({ branch, week: nextWeek })}
          >
            Tuần sau ›
          </Link>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        Cơ sở
        <select
          className="rounded-md border border-border bg-card px-2 py-1"
          value={branch ?? ""}
          onChange={(event) => {
            router.push(calendarHref({ branch: event.target.value, week }));
          }}
        >
          {(branchesQuery.data ?? []).map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name}
            </option>
          ))}
        </select>
      </label>

      {calendarResult?.status === "error" || calendarResult?.status === "not_found" ? (
        <p role="alert" className="text-sm text-destructive">
          Không tải được lịch. Thử lại sau.
        </p>
      ) : null}

      {calendar ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <div className="grid min-w-[44rem] grid-cols-[9rem_repeat(7,1fr)] text-sm">
            <div className="bg-secondary p-2 font-semibold text-primary-deep">Phòng</div>
            {days.map((day, i) => (
              <div
                key={day}
                className="bg-secondary p-2 text-center font-semibold text-primary-deep"
              >
                {WEEKDAY_LABELS[i]} {day.slice(8, 10)}
              </div>
            ))}
            {calendar.rooms.map((room) => (
              <RoomRow
                key={room.slug}
                name={room.name}
                items={room.items}
                days={days}
                selectedBlockId={selectedBlockId}
                onSelectBlock={setSelectedBlockId}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-4 rounded bg-secondary" aria-hidden="true" /> Đã xác nhận
        </span>
        <span className="flex items-center gap-2">
          <span className="size-4 rounded bg-accent" aria-hidden="true" /> Chờ duyệt
        </span>
        <span className="flex items-center gap-2">
          <span className="size-4 rounded bg-muted" aria-hidden="true" /> Đã khóa
        </span>
        <span>Ô trống để trắng</span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <form
          aria-label="Khóa hoặc mở ngày"
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void submitBlock();
          }}
        >
          <h2 className="text-lg font-semibold">Khóa hoặc mở ngày</h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-room">Phòng</Label>
              <select
                id="cal-room"
                className="h-10 rounded-md border border-border bg-card px-2"
                value={roomSlug}
                onChange={(event) => {
                  setRoomSlug(event.target.value);
                }}
              >
                <option value="">Chọn phòng</option>
                {(calendar?.rooms ?? []).map((room) => (
                  <option key={room.slug} value={room.slug}>
                    {room.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-reason">Lý do</Label>
              <Input
                id="cal-reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-from">Từ ngày</Label>
              <Input
                id="cal-from"
                type="date"
                value={checkIn}
                onChange={(event) => {
                  setCheckIn(event.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-to">Đến ngày (không gồm)</Label>
              <Input
                id="cal-to"
                type="date"
                value={checkOut}
                onChange={(event) => {
                  setCheckOut(event.target.value);
                }}
              />
            </div>
          </div>

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="text-sm text-primary-deep">
              {notice}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!selectedBlock}
              onClick={() => {
                void unblock();
              }}
            >
              Mở lại
            </Button>
            <Button type="submit">Khóa</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Bấm vào ô “Đã khóa” trong lịch để chọn khóa cần mở lại.
          </p>
        </form>

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Tạo đơn cho khách gọi điện</h2>
          <p className="text-sm text-muted-foreground">
            Chưa có. Đơn tạo tại đây sẽ đi qua cùng luật giữ lịch và giá như đơn trên web (việc
            riêng, chưa làm).
          </p>
        </div>
      </div>
    </section>
  );
}

function RoomRow({
  name,
  items,
  days,
  selectedBlockId,
  onSelectBlock,
}: {
  name: string;
  items: AdminCalendarItem[];
  days: string[];
  selectedBlockId: number | null;
  onSelectBlock: (id: number) => void;
}) {
  return (
    <>
      <div className="flex items-center border-t border-border p-2 font-semibold">{name}</div>
      {days.map((day) => {
        const item = items.find((candidate) => itemCoversDay(candidate, day));

        if (!item) {
          return (
            <div
              key={day}
              className="border-t border-l border-border p-2"
              aria-label={`${name} ${day}: trống`}
            />
          );
        }

        if (item.kind === "block") {
          const id = item.blockId ?? null;
          const selected = id !== null && id === selectedBlockId;

          return (
            <div key={day} className="border-t border-l border-border p-1">
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`${name} ${day}: đã khóa`}
                className={`h-full min-h-9 w-full rounded bg-muted px-1 text-xs text-muted-foreground ${selected ? "ring-2 ring-primary" : ""}`}
                onClick={() => {
                  if (id !== null) onSelectBlock(id);
                }}
              >
                Đã khóa
              </button>
            </div>
          );
        }

        const confirmed = item.status === "confirmed";

        return (
          <div key={day} className="border-t border-l border-border p-1">
            <div
              aria-label={`${name} ${day}: đơn ${item.bookingCode ?? ""}`}
              className={`flex min-h-9 items-center justify-center rounded px-1 text-xs font-semibold ${confirmed ? "bg-secondary text-primary-deep" : "bg-accent text-accent-foreground"}`}
            >
              {item.bookingCode}
            </div>
          </div>
        );
      })}
    </>
  );
}
