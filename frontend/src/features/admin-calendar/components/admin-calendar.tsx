"use client";

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

import { AdminTopBar } from "@/components/admin-top-bar";
import { DatePicker } from "@/components/forms/date-picker";
import { StayKindToggle } from "@/components/forms/stay-kind-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingArea, Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { paths } from "@/config/paths";
import {
  getAdminCalendar,
  type AdminCalendar as AdminCalendarData,
  type AdminCalendarItem,
} from "@/features/admin-calendar/api/get-admin-calendar";
import { listBranchOptions } from "@/features/admin-calendar/api/list-branches";
import {
  createRoomBlock,
  deleteRoomBlock,
  type RoomBlockStay,
} from "@/features/admin-calendar/api/room-block";
import {
  CALENDAR_STATUSES,
  filterRooms,
  itemStatus,
  toggleStatus,
  type CalendarStatus,
} from "@/features/admin-calendar/utils/calendar-filter";
import { calendarHref, type CalendarSearch } from "@/features/admin-calendar/utils/calendar-search";
import {
  addDays,
  dayMonth,
  hourRange,
  itemCoversDay,
  weekDays,
  weekStartOf,
} from "@/features/admin-calendar/utils/calendar-week";
import { roomOptionsFor, type RoomOption } from "@/features/admin-calendar/utils/room-options";
import { todayInVietnam } from "@/utils/date";

/** Nền ô đã khóa: sọc chéo theo màu của theme. */
const HATCH = {
  backgroundImage: "repeating-linear-gradient(45deg, var(--muted) 0 4px, var(--card) 4px 8px)",
};

/** Giá trị của mục "Tất cả cơ sở" trong dropdown; Radix không nhận chuỗi rỗng làm giá trị mục. */
const ALL_BRANCHES = "all";

/** Ô màu trên nút lọc, cũng là chú thích màu của lịch. */
const STATUS_SWATCHES: Record<CalendarStatus, { className: string; style?: CSSProperties }> = {
  "da-xac-nhan": { className: "bg-secondary" },
  "cho-duyet": { className: "bg-accent/30" },
  "da-khoa": { className: "", style: HATCH },
  trong: { className: "border border-border bg-card" },
};

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const CONFLICT_MESSAGE = "Khoảng này đã có đơn hoặc khóa khác. Chọn ngày khác.";
const ERROR_MESSAGE = "Không khóa được. Thử lại sau.";
const UNBLOCK_ERROR_MESSAGE = "Không mở lại được. Thử lại sau.";

/** Lịch phòng theo tuần của một cơ sở, kèm khóa và mở ngày. */
export function AdminCalendar({ search }: { search: CalendarSearch }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { notify } = useToast();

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
  // Danh sách phòng cho form khóa lấy từ mọi cơ sở, để chọn cơ sở khác trong form mà không đổi trang.
  const branchCalendarQueries = useQueries({
    queries: (branchesQuery.data ?? []).map((option) => ({
      queryKey: ["admin-calendar", option.slug, week],
      queryFn: () => getAdminCalendar({ branch: option.slug, from: week, to: nextWeek }),
    })),
  });

  const roomOptions: RoomOption[] = branchCalendarQueries.flatMap((query, index) => {
    const branchSlug = branchesQuery.data?.[index]?.slug;
    if (!branchSlug || query.data?.status !== "ok") return [];

    return query.data.data.rooms.map((room) => ({ slug: room.slug, name: room.name, branchSlug }));
  });

  const calendar: AdminCalendarData | undefined =
    calendarResult?.status === "ok" ? calendarResult.data : undefined;

  const [formBranch, setFormBranch] = useState("");
  const [roomSlug, setRoomSlug] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [reason, setReason] = useState("");
  const [stayKind, setStayKind] = useState<"night" | "hour">("night");
  const [hourDate, setHourDate] = useState("");
  const [startHour, setStartHour] = useState("10");
  const [hours, setHours] = useState("2");
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<"block" | "unblock" | null>(null);

  const isLoadingRooms =
    branchesQuery.isPending ||
    branchCalendarQueries.some(
      (query, index) =>
        query.isPending && (!formBranch || branchesQuery.data?.[index]?.slug === formBranch),
    );

  useEffect(() => {
    if (calendarResult?.status === "unauthorized") router.replace(paths.adminLogin);
  }, [calendarResult, router]);

  const { statuses } = search;
  const visibleRooms = calendar ? filterRooms(calendar.rooms, days, statuses) : [];

  function applyStatuses(next: CalendarStatus[]) {
    router.push(calendarHref({ branch: search.branch, week: search.week, statuses: next }), {
      scroll: false,
    });
  }

  // Chỉ mở lại được khóa đang hiện; phòng bị bộ lọc ẩn thì không tính.
  const selectedBlock = visibleRooms
    .flatMap((room) => room.items)
    .find((item) => item.kind === "block" && item.blockId === selectedBlockId);

  async function submitBlock() {
    setFormError(null);

    if (!roomSlug) {
      setFormError("Chọn phòng cần khóa.");
      return;
    }

    let stay: RoomBlockStay;

    if (stayKind === "night") {
      if (!checkIn || !checkOut || checkOut <= checkIn) {
        setFormError("Ngày trả phải sau ngày nhận.");
        return;
      }
      stay = { kind: "night", checkIn, checkOut };
    } else {
      const hourCount = Number(hours);
      if (!hourDate) {
        setFormError("Chọn ngày cần khóa.");
        return;
      }
      if (!Number.isInteger(hourCount) || hourCount < 1) {
        setFormError("Số giờ phải là số nguyên từ 1 trở lên.");
        return;
      }
      stay = { kind: "hour", date: hourDate, startHour: Number(startHour), hours: hourCount };
    }

    const trimmed = reason.trim();
    if (!trimmed) {
      setFormError("Nhập lý do khóa.");
      return;
    }

    setPendingAction("block");
    const result = await createRoomBlock({ slug: roomSlug, stay, reason: trimmed });
    setPendingAction(null);

    if (result.status === "ok") {
      resetBlockForm();
      notify({ tone: "success", title: "Đã khóa." });
      await queryClient.invalidateQueries({ queryKey: ["admin-calendar"] });
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    // Giữ nguyên form để người dùng sửa và thử lại.
    notify({
      tone: "error",
      title: result.status === "conflict" ? CONFLICT_MESSAGE : ERROR_MESSAGE,
    });
  }

  function resetBlockForm() {
    setFormBranch("");
    setRoomSlug("");
    setCheckIn("");
    setCheckOut("");
    setReason("");
    setStayKind("night");
    setHourDate("");
    setStartHour("10");
    setHours("2");
  }

  async function unblock() {
    if (selectedBlockId === null) return;

    setPendingAction("unblock");
    const result = await deleteRoomBlock(selectedBlockId);
    setPendingAction(null);

    if (result.status === "ok") {
      setSelectedBlockId(null);
      notify({ tone: "success", title: "Đã mở lại." });
      await queryClient.invalidateQueries({ queryKey: ["admin-calendar"] });
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    // Giữ nguyên khóa đang chọn để người dùng thử lại.
    notify({ tone: "error", title: UNBLOCK_ERROR_MESSAGE });
  }

  const branchSelect = (
    <div className="flex items-center gap-2">
      <Label htmlFor="co-so-lich">Cơ sở:</Label>
      <Select
        value={branch ?? ""}
        onValueChange={(value) => {
          router.push(calendarHref({ branch: value, week, statuses }));
        }}
      >
        <SelectTrigger id="co-so-lich" className="h-9 w-auto min-w-40 text-sm">
          <SelectValue placeholder="Chọn cơ sở" />
        </SelectTrigger>
        <SelectContent align="end">
          {(branchesQuery.data ?? []).map((option) => (
            <SelectItem key={option.slug} value={option.slug}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <>
      <AdminTopBar left="Lịch phòng" right={branchSelect} />
      <section className="flex flex-col gap-5 p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Lịch phòng</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              className="rounded-md border border-border px-3 py-1.5 hover:bg-secondary"
              href={calendarHref({ branch, week: addDays(week, -7), statuses })}
            >
              ‹ Tuần trước
            </Link>
            <span className="rounded-full bg-secondary px-3 py-1.5 font-semibold text-primary-deep">
              {dayMonth(days[0] ?? week)} – {dayMonth(days[6] ?? week)}
            </span>
            <Link
              className="rounded-md border border-border px-3 py-1.5 hover:bg-secondary"
              href={calendarHref({ branch, week: nextWeek, statuses })}
            >
              Tuần sau ›
            </Link>
          </div>
        </div>

        <div
          role="group"
          aria-label="Lọc theo trạng thái"
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="text-muted-foreground">Lọc:</span>
          {CALENDAR_STATUSES.map(({ slug, label }) => {
            const pressed = statuses.includes(slug);
            const swatch = STATUS_SWATCHES[slug];

            return (
              <button
                key={slug}
                type="button"
                aria-pressed={pressed}
                className={`flex h-9 items-center gap-2 rounded-full border bg-card px-3.5 hover:bg-secondary ${pressed ? "border-primary font-semibold ring-1 ring-primary" : "border-border"}`}
                onClick={() => {
                  applyStatuses(toggleStatus(statuses, slug));
                }}
              >
                <span
                  className={`size-3.5 rounded ${swatch.className}`}
                  style={swatch.style}
                  aria-hidden="true"
                />
                {label}
              </button>
            );
          })}
          {statuses.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                applyStatuses([]);
              }}
            >
              Bỏ lọc
            </Button>
          ) : null}
        </div>

        {calendarResult?.status === "error" || calendarResult?.status === "not_found" ? (
          <p role="alert" className="text-sm text-destructive">
            Không tải được lịch. Thử lại sau.
          </p>
        ) : null}

        {!calendar && (branchesQuery.isPending || (branch && calendarQuery.isPending)) ? (
          <LoadingArea label="Đang tải lịch" />
        ) : null}

        {calendar && statuses.length > 0 && visibleRooms.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-7 text-center text-sm text-muted-foreground">
            Không có phòng nào khớp bộ lọc trong tuần này.
          </p>
        ) : null}

        {calendar && (statuses.length === 0 || visibleRooms.length > 0) ? (
          <div className="max-h-[32rem] overflow-auto rounded-xl border border-border bg-card">
            <div className="grid min-w-[44rem] grid-cols-[9rem_repeat(7,1fr)] text-sm">
              <div className="sticky top-0 left-0 z-20 bg-secondary p-2 font-semibold text-primary-deep">
                Phòng
              </div>
              {days.map((day, i) => (
                <div
                  key={day}
                  className="sticky top-0 z-10 bg-secondary p-2 text-center font-semibold text-primary-deep"
                >
                  {WEEKDAY_LABELS[i]} {day.slice(8, 10)}
                </div>
              ))}
              {visibleRooms.map((room) => (
                <RoomRow
                  key={room.slug}
                  name={room.name}
                  items={room.items}
                  days={days}
                  statuses={statuses}
                  selectedBlockId={selectedBlockId}
                  onSelectBlock={setSelectedBlockId}
                />
              ))}
            </div>
          </div>
        ) : null}

        <p className="text-sm text-muted-foreground">Ô trống để trắng.</p>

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

            <StayKindToggle
              label="Kiểu khóa"
              value={stayKind}
              onChange={setStayKind}
              options={[
                { value: "night", label: "Theo đêm" },
                { value: "hour", label: "Khung giờ" },
              ]}
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cal-co-so-form">Cơ sở</Label>
                <Select
                  value={formBranch || ALL_BRANCHES}
                  onValueChange={(value) => {
                    setFormBranch(value === ALL_BRANCHES ? "" : value);
                    setRoomSlug("");
                  }}
                >
                  <SelectTrigger id="cal-co-so-form" className="h-12 w-full text-base">
                    <SelectValue placeholder="Tất cả cơ sở" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_BRANCHES}>Tất cả cơ sở</SelectItem>
                    {(branchesQuery.data ?? []).map((option) => (
                      <SelectItem key={option.slug} value={option.slug}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cal-room">Phòng</Label>
                <Select value={roomSlug} onValueChange={setRoomSlug} disabled={isLoadingRooms}>
                  <SelectTrigger id="cal-room" className="h-12 w-full text-base">
                    {isLoadingRooms ? (
                      <span className="flex items-center gap-2">
                        <Spinner className="size-4" />
                        Đang tải phòng…
                      </span>
                    ) : (
                      <SelectValue placeholder="Chọn phòng" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {roomOptionsFor(roomOptions, formBranch).map((room) => (
                      <SelectItem key={room.slug} value={room.slug}>
                        {room.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              {stayKind === "night" ? (
                <>
                  <DatePicker
                    label="Từ ngày"
                    value={checkIn || undefined}
                    onChange={(value) => {
                      setCheckIn(value ?? "");
                    }}
                  />
                  <DatePicker
                    label="Đến ngày (không gồm)"
                    value={checkOut || undefined}
                    minDate={checkIn ? addDays(checkIn, 1) : undefined}
                    onChange={(value) => {
                      setCheckOut(value ?? "");
                    }}
                  />
                </>
              ) : (
                <>
                  <DatePicker
                    label="Ngày"
                    value={hourDate || undefined}
                    onChange={(value) => {
                      setHourDate(value ?? "");
                    }}
                  />
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cal-gio-bat-dau">Giờ bắt đầu</Label>
                    <Select value={startHour} onValueChange={setStartHour}>
                      <SelectTrigger id="cal-gio-bat-dau" className="h-12 w-full text-base">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, hour) => (
                          <SelectItem key={hour} value={String(hour)}>
                            {String(hour).padStart(2, "0")}:00
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cal-so-gio">Số giờ</Label>
                    <Input
                      id="cal-so-gio"
                      inputMode="numeric"
                      value={hours}
                      onChange={(event) => {
                        setHours(event.target.value);
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!selectedBlock || pendingAction !== null}
                onClick={() => {
                  void unblock();
                }}
              >
                {pendingAction === "unblock" ? <Spinner /> : null}
                Mở lại
              </Button>
              <Button type="submit" disabled={pendingAction !== null}>
                {pendingAction === "block" ? <Spinner /> : null}
                Khóa
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Bấm vào ô “Đã khóa” trong lịch để chọn khóa cần mở lại.
            </p>
          </form>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">Tạo đơn cho khách gọi điện</h2>
            <p className="text-sm text-muted-foreground">
              Tạo đơn ở trang Đơn đặt phòng bằng nút “Tạo đơn cho khách gọi điện”. Đơn đi qua cùng
              luật giữ lịch và giá như đơn trên web.
            </p>
            <Link
              className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-secondary"
              href={paths.adminBookings}
            >
              Mở Đơn đặt phòng
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function RoomRow({
  name,
  items,
  days,
  statuses,
  selectedBlockId,
  onSelectBlock,
}: {
  name: string;
  items: AdminCalendarItem[];
  days: string[];
  statuses: CalendarStatus[];
  selectedBlockId: number | null;
  onSelectBlock: (id: number) => void;
}) {
  return (
    <>
      <div className="sticky left-0 z-10 flex items-center border-t border-border bg-card p-2 font-semibold">
        {name}
      </div>
      {days.map((day) => {
        // Một ngày có thể có nhiều lượt theo giờ, nên hiện mọi mục phủ ngày đó, sớm trước.
        const dayItems = items
          .filter((item) => itemCoversDay(item, day))
          .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

        if (dayItems.length === 0) {
          return (
            <div
              key={day}
              className="border-t border-l border-border p-2"
              aria-label={`${name} ${day}: trống`}
            />
          );
        }

        return (
          <div key={day} className="flex flex-col gap-1 border-t border-l border-border p-1">
            {dayItems.map((item) => (
              <CalendarChip
                key={`${item.startAt}-${item.bookingCode ?? item.blockId ?? ""}`}
                label={`${name} ${day}`}
                item={item}
                dimmed={statuses.length > 0 && !statuses.includes(itemStatus(item))}
                selectedBlockId={selectedBlockId}
                onSelectBlock={onSelectBlock}
              />
            ))}
          </div>
        );
      })}
    </>
  );
}

/** Chữ trong một mục: khung giờ (nếu có) và mã đơn hoặc "Đã khóa" ở hai dòng, không ngắt giữa chừng. */
function ChipText({ range, text }: { range: string | null; text: string }) {
  return (
    <>
      {range ? <span className="whitespace-nowrap">{range}</span> : null}
      <span className="whitespace-nowrap">{text}</span>
    </>
  );
}

/** Một đơn hoặc một khóa trong ô ngày. Lượt theo giờ ghi kèm khung giờ. */
function CalendarChip({
  label,
  item,
  dimmed,
  selectedBlockId,
  onSelectBlock,
}: {
  label: string;
  item: AdminCalendarItem;
  /** Không thuộc trạng thái đang lọc: làm mờ chứ không ẩn, để ô đã kín không trông như ô trống. */
  dimmed: boolean;
  selectedBlockId: number | null;
  onSelectBlock: (id: number) => void;
}) {
  const range = hourRange(item);
  const labelSuffix = range ? ` ${range}` : "";

  if (item.kind === "block") {
    const id = item.blockId ?? null;
    const selected = id !== null && id === selectedBlockId;

    return (
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${label}: đã khóa${labelSuffix}`}
        className={`flex min-h-9 w-full grow flex-col items-center justify-center rounded px-1 text-xs text-muted-foreground ${selected ? "ring-2 ring-primary" : ""} ${dimmed ? "opacity-25" : ""}`}
        style={HATCH}
        onClick={() => {
          if (id !== null) onSelectBlock(id);
        }}
      >
        <ChipText range={range} text="Đã khóa" />
      </button>
    );
  }

  const confirmed = item.status === "confirmed";

  return (
    <div
      aria-label={`${label}: đơn ${item.bookingCode ?? ""}${labelSuffix}`}
      className={`flex min-h-9 grow flex-col items-center justify-center rounded px-1 text-center text-xs font-semibold ${confirmed ? "bg-secondary text-primary-deep" : "bg-accent/30 text-accent-foreground"} ${dimmed ? "opacity-25" : ""}`}
    >
      <ChipText range={range} text={item.bookingCode ?? ""} />
    </div>
  );
}
