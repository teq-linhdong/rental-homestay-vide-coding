"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { paths } from "@/config/paths";
import {
  createAdminBranch,
  updateAdminBranch,
  type AdminBranch,
} from "@/features/admin-rooms/api/rooms";
import {
  branchFormSchema,
  toBranchCreate,
  toBranchUpdate,
  type BranchFormValues,
} from "@/features/admin-rooms/utils/room-form";

type BranchFormProps =
  | { mode: "create"; branch?: undefined; onSaved: (branch: AdminBranch) => void }
  | { mode: "edit"; branch: AdminBranch; onSaved: (branch: AdminBranch) => void };

/** Form thêm hoặc sửa cơ sở. Ẩn cơ sở là bỏ chọn "Hiện cơ sở", không xóa. */
export function BranchForm({ mode, branch, onSaved }: BranchFormProps) {
  const router = useRouter();
  const { notify } = useToast();

  const form = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: branch
      ? {
          slug: branch.slug,
          name: branch.name,
          district: branch.district,
          address: branch.address,
          mapUrl: branch.mapUrl ?? "",
          isActive: branch.isActive,
        }
      : { slug: "", name: "", district: "", address: "", mapUrl: "", isActive: true },
  });

  const { register, control, handleSubmit, formState } = form;
  const idPrefix = mode === "create" ? "branch-new" : `branch-${branch.slug}`;

  async function submit(values: BranchFormValues) {
    const result =
      mode === "create"
        ? await createAdminBranch(toBranchCreate(values))
        : await updateAdminBranch(branch.slug, toBranchUpdate(values));

    if (result.status === "ok") {
      notify({
        tone: "success",
        title:
          mode === "create"
            ? `Đã thêm cơ sở ${result.data.name}.`
            : `Đã lưu cơ sở ${result.data.name}.`,
      });
      onSaved(result.data);
      return;
    }

    if (result.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    // Lỗi giữ form mở để người dùng sửa và gửi lại.
    notify({
      tone: "error",
      title:
        result.status === "conflict"
          ? "Đường dẫn cơ sở đã có. Đổi rồi lưu lại."
          : result.status === "not_found"
            ? "Không tìm thấy cơ sở. Tải lại trang rồi thử lại."
            : "Không lưu được. Kiểm tra lại các giá trị rồi thử lại.",
    });
  }

  return (
    <form
      aria-label={mode === "create" ? "Thêm cơ sở" : `Sửa cơ sở ${branch.name}`}
      onSubmit={(event) => void handleSubmit(submit)(event)}
      className="flex flex-col gap-4"
    >
      {mode === "create" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-slug`}>Đường dẫn</Label>
          <Input id={`${idPrefix}-slug`} {...register("slug")} />
          {formState.errors.slug ? (
            <p className="text-sm text-destructive">{formState.errors.slug.message}</p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-name`}>Tên cơ sở</Label>
        <Input id={`${idPrefix}-name`} {...register("name")} />
        {formState.errors.name ? (
          <p className="text-sm text-destructive">{formState.errors.name.message}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-district`}>Quận, huyện</Label>
          <Input id={`${idPrefix}-district`} {...register("district")} />
          {formState.errors.district ? (
            <p className="text-sm text-destructive">{formState.errors.district.message}</p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-map`}>Link bản đồ (tùy chọn)</Label>
          <Input id={`${idPrefix}-map`} inputMode="url" {...register("mapUrl")} />
          {formState.errors.mapUrl ? (
            <p className="text-sm text-destructive">{formState.errors.mapUrl.message}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-address`}>Địa chỉ</Label>
        <Input id={`${idPrefix}-address`} {...register("address")} />
        {formState.errors.address ? (
          <p className="text-sm text-destructive">{formState.errors.address.message}</p>
        ) : null}
      </div>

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
            <Label htmlFor={`${idPrefix}-active`}>Hiện cơ sở cho khách</Label>
          </div>
        )}
      />

      <div className="flex justify-end">
        <Button type="submit" disabled={!formState.isDirty || formState.isSubmitting}>
          {formState.isSubmitting ? <Spinner /> : null}
          {mode === "create" ? "Thêm cơ sở" : "Lưu"}
        </Button>
      </div>
    </form>
  );
}
