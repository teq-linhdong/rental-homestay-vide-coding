"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { paths } from "@/config/paths";
import { site } from "@/config/site";
import { createBooking } from "@/features/bookings/api/create-booking";
import { BookingStepper } from "@/features/bookings/components/booking-stepper";
import {
  BookingSummary,
  type BookingSummaryProps,
} from "@/features/bookings/components/booking-summary";
import {
  bookingFormDefaults,
  bookingFormSchema,
  type BookingFormInput,
  type BookingFormValues,
} from "@/features/bookings/utils/booking-schema";

type BookingFlowProps = BookingSummaryProps & {
  roomSlug: string;
  /** Link về trang phòng để chọn ngày khác, đã kèm ngày và số khách hiện tại. */
  changeDatesHref: string;
  /** Link tới danh sách phòng trong cùng khoảng ngày. */
  otherRoomsHref: string;
};

type SubmitError = "room-unavailable" | "failed";

const unavailableMessage = {
  night: "Một vài đêm bạn chọn không còn trống.",
  hour: "Khung giờ bạn chọn không còn trống.",
  overnight: "Đêm bạn chọn không còn trống.",
} as const;

/** Đặt phòng bước 1 (thông tin) và 2 (xem lại). Bước 3 là trang /dat-phong/da-gui/[ma]. */
export function BookingFlow({
  roomSlug,
  changeDatesHref,
  otherRoomsHref,
  ...summary
}: BookingFlowProps) {
  const router = useRouter();
  const hotline = site.contact.phone;
  const [values, setValues] = useState<BookingFormValues | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  // Chặn bấm hai lần ngay lập tức: state cập nhật sau khi render nên chưa đủ.
  const isSendingRef = useRef(false);
  // Cùng một khóa cho mọi lần gửi của đơn này, để gửi lại không tạo thêm đơn.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const form = useForm<BookingFormInput, unknown, BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    mode: "onTouched",
    defaultValues: values ?? bookingFormDefaults,
  });
  const { errors } = form.formState;

  function handleContinue(next: BookingFormValues) {
    setValues(next);
    setSubmitError(null);
    setStep(2);
  }

  async function handleSend() {
    if (!values || isSendingRef.current) return;
    isSendingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const result = await createBooking({
        roomSlug,
        stay: summary.stay,
        guests: summary.guests,
        guest: {
          name: values.name,
          phone: values.phone,
          email: values.email,
          notes: values.notes === "" ? null : values.notes,
        },
        idempotencyKey,
      });
      if (result.status === "created") {
        // Giữ nút khóa cho tới khi chuyển trang.
        router.push(paths.bookingSent(result.code));
        return;
      }
      setSubmitError(result.status);
    } catch {
      setSubmitError("failed");
    }
    isSendingRef.current = false;
    setIsSubmitting(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link href={changeDatesHref} className="text-sm font-semibold text-primary-deep underline">
          ← Quay lại phòng
        </Link>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Gửi yêu cầu đặt phòng</h1>
        <BookingStepper current={step} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px] lg:gap-10">
        <div className="flex flex-col gap-5">
          {submitError === "room-unavailable" && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-card p-4"
            >
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <TriangleAlertIcon aria-hidden="true" className="size-5" />
                Phòng vừa có người đặt
              </p>
              <p className="text-sm text-muted-foreground">
                {unavailableMessage[summary.stay.kind]} Thông tin bạn nhập vẫn được giữ.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href={changeDatesHref}>
                    {summary.stay.kind === "hour" ? "Chọn giờ khác" : "Chọn ngày khác"}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={otherRoomsHref}>Xem phòng khác còn trống</Link>
                </Button>
              </div>
            </div>
          )}
          {submitError === "failed" && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 bg-card p-4 text-destructive"
            >
              Chưa gửi được yêu cầu. Vui lòng thử lại sau ít phút hoặc liên hệ hotline{" "}
              {hotline ? (
                <a href={`tel:${hotline}`} className="font-semibold underline">
                  {hotline}
                </a>
              ) : (
                "(đang cập nhật)"
              )}
              .
            </p>
          )}

          {step === 1 ? (
            <form
              noValidate
              onSubmit={(event) => void form.handleSubmit(handleContinue)(event)}
              className="flex flex-col gap-5"
            >
              <Field data-invalid={errors.name ? true : undefined} className="gap-1.5">
                <FieldLabel htmlFor="dat-phong-ten">Họ và tên</FieldLabel>
                <Input
                  id="dat-phong-ten"
                  autoComplete="name"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "dat-phong-ten-loi" : undefined}
                  {...form.register("name")}
                />
                {errors.name && (
                  <FieldError id="dat-phong-ten-loi">{errors.name.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={errors.phone ? true : undefined} className="gap-1.5">
                <FieldLabel htmlFor="dat-phong-sdt">Số điện thoại</FieldLabel>
                <Input
                  id="dat-phong-sdt"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? "dat-phong-sdt-loi" : undefined}
                  {...form.register("phone")}
                />
                {errors.phone && (
                  <FieldError id="dat-phong-sdt-loi">{errors.phone.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={errors.email ? true : undefined} className="gap-1.5">
                <FieldLabel htmlFor="dat-phong-email">Email</FieldLabel>
                <Input
                  id="dat-phong-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={errors.email ? "dat-phong-email-loi" : undefined}
                  {...form.register("email")}
                />
                {errors.email && (
                  <FieldError id="dat-phong-email-loi">{errors.email.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={errors.notes ? true : undefined} className="gap-1.5">
                <FieldLabel htmlFor="dat-phong-ghi-chu">Ghi chú cho chủ nhà</FieldLabel>
                <Textarea
                  id="dat-phong-ghi-chu"
                  rows={3}
                  aria-invalid={errors.notes ? true : undefined}
                  aria-describedby={errors.notes ? "dat-phong-ghi-chu-loi" : undefined}
                  {...form.register("notes")}
                />
                {errors.notes && (
                  <FieldError id="dat-phong-ghi-chu-loi">{errors.notes.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={errors.hasAcceptedPolicy ? true : undefined} className="gap-1.5">
                <div className="flex items-start gap-3">
                  <Controller
                    control={form.control}
                    name="hasAcceptedPolicy"
                    render={({ field }) => (
                      <Checkbox
                        id="dat-phong-chinh-sach"
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                        onBlur={field.onBlur}
                        aria-invalid={errors.hasAcceptedPolicy ? true : undefined}
                        aria-describedby={
                          errors.hasAcceptedPolicy ? "dat-phong-chinh-sach-loi" : undefined
                        }
                        className="mt-0.5"
                      />
                    )}
                  />
                  <FieldLabel htmlFor="dat-phong-chinh-sach" className="font-normal">
                    <span>
                      Tôi đã đọc nội quy và{" "}
                      <Link
                        href={paths.cancellationPolicy}
                        target="_blank"
                        className="font-semibold text-primary-deep underline"
                      >
                        chính sách hủy phòng
                      </Link>
                      .
                    </span>
                  </FieldLabel>
                </div>
                {errors.hasAcceptedPolicy && (
                  <FieldError id="dat-phong-chinh-sach-loi">
                    {errors.hasAcceptedPolicy.message}
                  </FieldError>
                )}
              </Field>
              <Button type="submit" size="lg">
                Tiếp tục: xem lại
              </Button>
            </form>
          ) : (
            values && (
              <div className="flex flex-col gap-5">
                <h2 className="text-xl font-bold">Xem lại yêu cầu</h2>
                <dl className="divide-y rounded-xl border bg-card">
                  <ReviewRow label="Họ và tên" value={values.name} onEdit={() => setStep(1)} />
                  <ReviewRow label="Số điện thoại" value={values.phone} onEdit={() => setStep(1)} />
                  <ReviewRow label="Email" value={values.email} onEdit={() => setStep(1)} />
                  {values.notes !== "" && (
                    <ReviewRow label="Ghi chú" value={values.notes} onEdit={() => setStep(1)} />
                  )}
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <dt className="text-sm text-muted-foreground">
                      {summary.stay.kind === "hour" ? "Ngày giờ thuê" : "Ngày ở"}
                    </dt>
                    <dd>
                      <Link
                        href={changeDatesHref}
                        className="font-semibold text-primary-deep underline"
                      >
                        {summary.stay.kind === "hour" ? "Đổi ngày giờ" : "Đổi ngày"}
                      </Link>
                    </dd>
                  </div>
                </dl>
                <Button size="lg" onClick={() => void handleSend()} disabled={isSubmitting}>
                  {isSubmitting ? <Spinner /> : null}
                  {isSubmitting ? "Đang gửi…" : "Gửi yêu cầu"}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  Chưa phải trả tiền. Chủ nhà sẽ liên hệ xác nhận.
                </p>
              </div>
            )
          )}
        </div>
        <aside aria-label="Tóm tắt đơn">
          <BookingSummary {...summary} />
        </aside>
      </div>
    </div>
  );
}

function ReviewRow({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="font-medium break-words">{value}</dd>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onEdit}
        aria-label={`Sửa ${label.toLowerCase()}`}
      >
        Sửa
      </Button>
    </div>
  );
}
