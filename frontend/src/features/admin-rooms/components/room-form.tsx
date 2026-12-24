"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { paths } from "@/config/paths";
import {
  createAdminRoom,
  updateAdminRoom,
  type AdminBranch,
  type AdminRoom,
} from "@/features/admin-rooms/api/rooms";
import {
  roomFormSchema,
  toRoomCreate,
  toRoomUpdate,
  type RoomFormValues,
} from "@/features/admin-rooms/utils/room-form";

type RoomFormProps =
  | {
      mode: "create";
      branches: AdminBranch[];
      room?: undefined;
      onSaved: (room: AdminRoom) => void;
    }
  | { mode: "edit"; branches: AdminBranch[]; room: AdminRoom; onSaved: (room: AdminRoom) => void };

/** Form thêm hoặc sửa phòng, gồm giá chung của phòng. Đổi giá không ảnh hưởng đơn đã đặt. */
export function RoomForm({ mode, branches, room, onSaved }: RoomFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: room ? roomToValues(room) : emptyValues(branches),
  });

  const { register, control, handleSubmit, formState } = form;

  async function submit(values: RoomFormValues) {
    setError(null);
    setNotice(null);

    const result =
      mode === "create"
        ? await createAdminRoom(toRoomCreate(values))
        : await updateAdminRoom(room.slug, toRoomUpdate(values));

    if (result.status === "ok") {
      setNotice(mode === "create" ? "Đã thêm phòng." : "Đã lưu.");
      onSaved(result.data);
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    setError(failureMessage(result.status));
  }

  const idPrefix = mode === "create" ? "room-new" : `room-${room.slug}`;

  return (
    <form
      aria-label={mode === "create" ? "Thêm phòng" : `Sửa phòng ${room.code}`}
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="flex flex-col gap-4"
    >
      <h2 className="text-lg font-semibold">
        {mode === "create" ? "Thêm phòng" : `Sửa phòng ${room.code}`}
      </h2>

      {mode === "create" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-branch`}>Cơ sở</Label>
            <Controller
              control={control}
              name="branchSlug"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id={`${idPrefix}-branch`} className="w-full">
                    <SelectValue placeholder="Chọn cơ sở" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.slug} value={branch.slug}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError message={formState.errors.branchSlug?.message} />
          </div>
          <TextField
            id={`${idPrefix}-slug`}
            label="Đường dẫn"
            error={formState.errors.slug?.message}
          >
            <Input id={`${idPrefix}-slug`} {...register("slug")} />
          </TextField>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idPrefix}-code`} label="Mã phòng" error={formState.errors.code?.message}>
          <Input id={`${idPrefix}-code`} {...register("code")} />
        </TextField>
        <TextField id={`${idPrefix}-name`} label="Tên phòng" error={formState.errors.name?.message}>
          <Input id={`${idPrefix}-name`} {...register("name")} />
        </TextField>
      </div>

      <TextField
        id={`${idPrefix}-description`}
        label="Mô tả"
        error={formState.errors.description?.message}
      >
        <Textarea id={`${idPrefix}-description`} rows={3} {...register("description")} />
      </TextField>

      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id={`${idPrefix}-max`}
          label="Sức chứa (khách)"
          error={formState.errors.maxGuests?.message}
        >
          <Input id={`${idPrefix}-max`} inputMode="numeric" {...register("maxGuests")} />
        </TextField>
        <TextField
          id={`${idPrefix}-included`}
          label="Khách đã gồm"
          error={formState.errors.includedGuests?.message}
        >
          <Input id={`${idPrefix}-included`} inputMode="numeric" {...register("includedGuests")} />
        </TextField>
        <TextField
          id={`${idPrefix}-extra`}
          label="Phụ thu mỗi khách thêm (VND)"
          error={formState.errors.extraGuestFee?.message}
        >
          <Input id={`${idPrefix}-extra`} inputMode="numeric" {...register("extraGuestFee")} />
        </TextField>
      </div>

      <fieldset className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-3">
        <legend className="px-1 text-sm font-medium">Giá chung</legend>
        <TextField
          id={`${idPrefix}-night`}
          label="Giá đêm (VND)"
          error={formState.errors.nightPrice?.message}
        >
          <Input id={`${idPrefix}-night`} inputMode="numeric" {...register("nightPrice")} />
        </TextField>
        <TextField
          id={`${idPrefix}-hour-first`}
          label="Giá giờ đầu (VND)"
          error={formState.errors.hourFirstPrice?.message}
        >
          <Input
            id={`${idPrefix}-hour-first`}
            inputMode="numeric"
            {...register("hourFirstPrice")}
          />
        </TextField>
        <TextField
          id={`${idPrefix}-hour-next`}
          label="Giá mỗi giờ sau (VND)"
          error={formState.errors.hourNextPrice?.message}
        >
          <Input id={`${idPrefix}-hour-next`} inputMode="numeric" {...register("hourNextPrice")} />
        </TextField>
        <p className="text-xs text-muted-foreground sm:col-span-3">
          Để trống cả giá giờ đầu và giá mỗi giờ sau thì phòng chỉ cho thuê theo đêm. Đổi giá không
          ảnh hưởng đơn đã đặt.
        </p>
      </fieldset>

      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox
              id={`${idPrefix}-active`}
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <Label htmlFor={`${idPrefix}-active`}>Hiện phòng cho khách</Label>
          </div>
        )}
      />

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-sm text-primary-deep">
          {notice}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={formState.isSubmitting}>
          {mode === "create" ? "Thêm phòng" : "Lưu"}
        </Button>
      </div>
    </form>
  );
}

function TextField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <FieldError message={error} />
    </div>
  );
}

function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;

  return <p className="text-sm text-destructive">{message}</p>;
}

function failureMessage(status: "not_found" | "conflict" | "error"): string {
  if (status === "conflict") return "Mã hoặc đường dẫn đã có. Đổi rồi lưu lại.";
  if (status === "not_found") return "Không tìm thấy cơ sở hoặc phòng. Tải lại trang rồi thử lại.";

  return "Không lưu được. Kiểm tra lại các giá trị rồi thử lại.";
}

function roomToValues(room: AdminRoom): RoomFormValues {
  return {
    branchSlug: room.branchSlug,
    slug: room.slug,
    code: room.code,
    name: room.name,
    description: room.description,
    maxGuests: String(room.maxGuests),
    includedGuests: String(room.includedGuests),
    extraGuestFee: String(room.extraGuestFeeVnd),
    nightPrice: String(room.nightPrice),
    hourFirstPrice: room.hourFirstPrice === null ? "" : String(room.hourFirstPrice),
    hourNextPrice: room.hourNextPrice === null ? "" : String(room.hourNextPrice),
    isActive: room.isActive,
  };
}

function emptyValues(branches: AdminBranch[]): RoomFormValues {
  return {
    branchSlug: branches[0]?.slug ?? "",
    slug: "",
    code: "",
    name: "",
    description: "",
    maxGuests: "2",
    includedGuests: "2",
    extraGuestFee: "0",
    nightPrice: "",
    hourFirstPrice: "",
    hourNextPrice: "",
    isActive: true,
  };
}
