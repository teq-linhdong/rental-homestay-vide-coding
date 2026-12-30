"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { DatePicker } from "@/components/forms/date-picker";
import { StayKindToggle } from "@/components/forms/stay-kind-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { paths } from "@/config/paths";
import {
  createAdminBooking,
  type AdminBookingStay,
} from "@/features/admin-bookings/api/create-admin-booking";
import {
  ALL_BOOKING_KINDS,
  getRoomBookingKinds,
  type BookingKind,
} from "@/features/admin-bookings/api/get-room-kinds";
import type { BranchOption } from "@/features/admin-bookings/api/list-branches";
import { listRoomOptions } from "@/features/admin-bookings/api/list-rooms";
import {
  createBookingSchema,
  type CreateBookingValues,
} from "@/features/admin-bookings/utils/create-booking-schema";

const KIND_LABELS: Record<BookingKind, string> = {
  night: "Theo ngày",
  hour: "Combo giờ",
  overnight: "Combo đêm",
};

type Outcome = { tone: "ok" | "error"; text: string } | null;

/** Hộp thoại tạo đơn cho khách gọi điện. Form mở lại là khóa gửi mới. */
export function CreatePhoneBookingDialog({ branches }: { branches: BranchOption[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button">+ Tạo đơn cho khách gọi điện</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <CreatePhoneBookingForm branches={branches} />
      </DialogContent>
    </Dialog>
  );
}

function CreatePhoneBookingForm({ branches }: { branches: BranchOption[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Khóa gửi đi cố định trong một lần mở hộp thoại, để gửi lại không tạo đơn trùng.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [outcome, setOutcome] = useState<Outcome>(null);

  const form = useForm<CreateBookingValues>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      branch: branches[0]?.slug ?? "",
      roomSlug: "",
      kind: "night",
      checkIn: "",
      checkOut: "",
      date: "",
      startHour: "10",
      hours: "2",
      guestName: "",
      phone: "",
      guests: "2",
      notes: "",
    },
  });

  const branch = useWatch({ control: form.control, name: "branch" });
  const kind = useWatch({ control: form.control, name: "kind" });

  const roomsQuery = useQuery({
    queryKey: ["admin-booking-rooms", branch],
    queryFn: () => listRoomOptions(branch),
    enabled: Boolean(branch),
  });
  const rooms = roomsQuery.data ?? [];
  // Chưa chọn cơ sở thì query bị tắt nhưng vẫn "pending", nên phải xét cả cơ sở.
  const isLoadingRooms = Boolean(branch) && roomsQuery.isPending;

  // Chỉ cho chọn kiểu đặt mà phòng bán; chưa chọn phòng thì hiện đủ.
  const roomSlug = useWatch({ control: form.control, name: "roomSlug" });
  const kindsQuery = useQuery({
    queryKey: ["admin-booking-room-kinds", roomSlug],
    queryFn: () => getRoomBookingKinds(roomSlug),
    enabled: Boolean(roomSlug),
  });
  const kinds = kindsQuery.data ?? ALL_BOOKING_KINDS;
  const isKindOffered = kinds.includes(kind);
  const { setValue } = form;

  useEffect(() => {
    if (!isKindOffered) setValue("kind", "night");
  }, [isKindOffered, setValue]);

  const submit = form.handleSubmit(async (values) => {
    setOutcome(null);

    let stay: AdminBookingStay;
    if (values.kind === "night") {
      stay = { kind: "night", checkIn: values.checkIn, checkOut: values.checkOut };
    } else if (values.kind === "overnight") {
      stay = { kind: "overnight", date: values.date };
    } else {
      stay = {
        kind: "hour",
        date: values.date,
        startHour: Number(values.startHour),
        hours: Number(values.hours),
      };
    }

    const result = await createAdminBooking({
      roomSlug: values.roomSlug,
      stay,
      guests: Number(values.guests),
      guest: {
        name: values.guestName,
        phone: values.phone,
        notes: values.notes === "" ? null : values.notes,
      },
      idempotencyKey,
    });

    if (result.status === "ok") {
      setOutcome({ tone: "ok", text: `Đã tạo đơn ${result.data.code}, đang chờ duyệt.` });
      await queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    setOutcome({
      tone: "error",
      text:
        result.status === "conflict"
          ? "Khoảng này đã kín hoặc đã khóa. Chọn phòng hoặc ngày khác."
          : "Không tạo được đơn. Thử lại sau.",
    });
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>Tạo đơn cho khách gọi điện</DialogTitle>
        <DialogDescription>
          Đơn đi qua cùng luật giữ lịch và giá như đơn trên web. Email khách không bắt buộc. Đơn vào
          danh sách với trạng thái chờ duyệt.
        </DialogDescription>
      </DialogHeader>

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-co-so">Cơ sở</Label>
            <Controller
              control={form.control}
              name="branch"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    form.setValue("roomSlug", "");
                  }}
                >
                  <SelectTrigger id="don-co-so" className="h-11 w-full">
                    <SelectValue placeholder="Chọn cơ sở" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((option) => (
                      <SelectItem key={option.slug} value={option.slug}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-phong">Phòng</Label>
            <Controller
              control={form.control}
              name="roomSlug"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isLoadingRooms}
                >
                  <SelectTrigger id="don-phong" className="h-11 w-full">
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
                    {rooms.map((room) => (
                      <SelectItem key={room.slug} value={room.slug}>
                        {room.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.roomSlug ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.roomSlug.message}
              </p>
            ) : null}
          </div>
        </div>

        {kinds.length > 1 && (
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <StayKindToggle
                label="Kiểu đặt"
                value={field.value}
                onChange={field.onChange}
                options={kinds.map((value) => ({ value, label: KIND_LABELS[value] }))}
              />
            )}
          />
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {kind === "night" ? (
            <>
              <Controller
                control={form.control}
                name="checkIn"
                render={({ field }) => (
                  <DatePicker
                    label="Ngày nhận phòng"
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value ?? "");
                    }}
                    error={form.formState.errors.checkIn?.message}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="checkOut"
                render={({ field }) => (
                  <DatePicker
                    label="Ngày trả phòng (không gồm)"
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value ?? "");
                    }}
                    error={form.formState.errors.checkOut?.message}
                  />
                )}
              />
            </>
          ) : (
            <>
              <Controller
                control={form.control}
                name="date"
                render={({ field }) => (
                  <DatePicker
                    label={kind === "overnight" ? "Ngày nhận (21:00)" : "Ngày thuê"}
                    value={field.value || undefined}
                    onChange={(value) => {
                      field.onChange(value ?? "");
                    }}
                    error={form.formState.errors.date?.message}
                  />
                )}
              />
              {kind === "hour" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="don-gio-bat-dau">Giờ bắt đầu</Label>
                    <Controller
                      control={form.control}
                      name="startHour"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id="don-gio-bat-dau" className="h-11 w-full">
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
                      )}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="don-so-gio">Số giờ</Label>
                    <Input id="don-so-gio" inputMode="numeric" {...form.register("hours")} />
                    {form.formState.errors.hours ? (
                      <p role="alert" className="text-sm text-destructive">
                        {form.formState.errors.hours.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-ten">Họ tên khách</Label>
            <Input id="don-ten" autoComplete="off" {...form.register("guestName")} />
            {form.formState.errors.guestName ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.guestName.message}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-sdt">Số điện thoại</Label>
            <Input id="don-sdt" inputMode="tel" autoComplete="off" {...form.register("phone")} />
            {form.formState.errors.phone ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.phone.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-so-khach">Số khách</Label>
            <Input id="don-so-khach" inputMode="numeric" {...form.register("guests")} />
            {form.formState.errors.guests ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.guests.message}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="don-ghi-chu">Ghi chú của admin</Label>
            <Textarea id="don-ghi-chu" rows={2} {...form.register("notes")} />
          </div>
        </div>

        {outcome ? (
          <p role={outcome.tone === "ok" ? "status" : "alert"} className="text-sm">
            <span className={outcome.tone === "ok" ? "text-primary-deep" : "text-destructive"}>
              {outcome.text}
            </span>
          </p>
        ) : null}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Đóng
            </Button>
          </DialogClose>
          <Button type="submit" disabled={form.formState.isSubmitting || outcome?.tone === "ok"}>
            {form.formState.isSubmitting ? <Spinner /> : null}
            Tạo đơn
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
