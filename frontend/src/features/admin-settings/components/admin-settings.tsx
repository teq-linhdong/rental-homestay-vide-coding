"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AdminTopBar } from "@/components/admin-top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingArea, Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import {
  listSettings,
  updateSetting,
  type AdminSetting,
  type AffectedBooking,
} from "@/features/admin-settings/api/settings";
import { settingRuleOf, validateSettingValue } from "@/features/admin-settings/utils/setting-rules";

export function AdminSettings() {
  const router = useRouter();
  const settingsQuery = useQuery({ queryKey: ["admin-settings"], queryFn: listSettings });

  const result = settingsQuery.data;

  if (result?.status === "unauthorized") {
    router.replace(paths.adminLogin);
  }

  const items = result?.status === "ok" ? result.data : [];
  const known = items.filter((item) => settingRuleOf(item.key) !== undefined);

  return (
    <>
      <AdminTopBar left="Cấu hình" />
      <section className="flex flex-col gap-5 p-7">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Cấu hình</h1>
          <p className="text-sm text-muted-foreground">
            Thay đổi chỉ áp dụng cho đơn và báo giá mới. Đơn đang giữ lịch giữ nguyên giờ đã đặt.
          </p>
        </div>

        {settingsQuery.isPending ? <LoadingArea label="Đang tải cấu hình" /> : null}

        {result?.status === "error" || result?.status === "not_found" ? (
          <p role="alert" className="text-sm text-destructive">
            Không tải được cấu hình. Thử lại sau.
          </p>
        ) : null}

        {result?.status === "ok" ? (
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
            {known.map((setting) => (
              <SettingRow key={setting.key} setting={setting} />
            ))}
          </ul>
        ) : null}
      </section>
    </>
  );
}

function SettingRow({ setting }: { setting: AdminSetting }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const rule = settingRuleOf(setting.key);
  const [draft, setDraft] = useState(setting.value);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [affected, setAffected] = useState<AffectedBooking[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  if (!rule) return null;

  const inputId = `setting-${setting.key}`;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rule) return;

    setError(null);
    setNotice(null);
    setAffected([]);

    const invalid = validateSettingValue(rule, draft);
    if (invalid) {
      setError(invalid);
      return;
    }

    setIsSaving(true);
    const saved = await updateSetting({ key: setting.key, value: draft.trim() });
    setIsSaving(false);

    if (saved.status === "ok") {
      setNotice("Đã lưu.");
      setAffected(saved.data.affectedBookings);
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      return;
    }

    if (saved.status === "unauthorized") {
      router.replace(paths.adminLogin);
      return;
    }

    setError(
      saved.status === "not_found"
        ? "Cấu hình này không còn tồn tại."
        : "Không lưu được. Kiểm tra giá trị, ví dụ giờ đóng cửa phải sau giờ mở cửa, rồi thử lại.",
    );
  }

  return (
    <li className="flex flex-col gap-3 p-5">
      <form
        aria-label={rule.label}
        onSubmit={(event) => void save(event)}
        className="grid gap-3 md:grid-cols-[1fr_9rem_auto] md:items-end"
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor={inputId}>{rule.label}</Label>
          <p className="text-xs text-muted-foreground">
            Từ {rule.min} đến {rule.max} {rule.unit}
          </p>
        </div>
        <Input
          id={inputId}
          inputMode="numeric"
          value={draft}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        <Button type="submit" disabled={isSaving}>
          {isSaving ? <Spinner /> : null}
          Lưu
        </Button>
      </form>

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
      {affected.length > 0 ? (
        <div
          role="alert"
          className="rounded-lg border border-accent bg-secondary p-3 text-sm text-primary-deep"
        >
          <p className="font-semibold">
            Có {affected.length} đơn theo giờ đang giữ lịch nằm ngoài khung mới. Đơn vẫn giữ nguyên,
            không bị hủy:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {affected.map((booking) => (
              <li key={booking.code}>
                <span className="font-mono">{booking.code}</span> · {booking.roomName} ·{" "}
                {booking.status === "pending" ? "chờ duyệt" : "đã xác nhận"}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}
