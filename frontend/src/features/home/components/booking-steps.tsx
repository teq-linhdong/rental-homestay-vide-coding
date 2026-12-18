const steps = [
  {
    title: "Chọn ngày và phòng",
    description: "Ngày đã kín không chọn được. Giá từng đêm hiện ngay.",
  },
  {
    title: "Gửi yêu cầu đặt phòng",
    description: "Điền tên và số điện thoại, nhận mã đơn.",
  },
  {
    title: "Chờ xác nhận",
    // Thời gian chủ nhà phản hồi chưa chốt (docs/design.md mục 12).
    description: "Chủ nhà liên hệ để xác nhận đơn.",
  },
];

export function BookingSteps() {
  return (
    <section aria-labelledby="cac-buoc" className="flex w-full flex-col gap-5 md:gap-6">
      <h2 id="cac-buoc" className="text-2xl font-bold tracking-tight md:text-3xl">
        Đặt phòng trong 3 bước
      </h2>
      <ol className="grid gap-3 md:grid-cols-3 md:gap-6">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 md:flex-col md:items-start md:gap-3 md:p-6"
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-accent-foreground"
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold md:text-lg">{step.title}</h3>
              <p className="text-sm text-muted-foreground md:text-base">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
