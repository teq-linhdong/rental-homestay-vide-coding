import { Button } from "@/components/ui/button";

/** `searchId` là id của ô tìm phòng trên cùng trang. */
export function HomeCta({ searchId }: { searchId: string }) {
  return (
    <section
      aria-labelledby="loi-moi"
      className="flex w-full flex-col gap-4 rounded-xl bg-primary p-6 text-primary-foreground md:flex-row md:items-center md:justify-between md:p-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id="loi-moi" className="text-2xl font-bold tracking-tight md:text-3xl">
          Sẵn sàng cho chuyến đi?
        </h2>
        <p>Chọn ngày để xem phòng còn trống.</p>
      </div>
      <Button asChild variant="accent" size="lg">
        <a href={`#${searchId}`}>Tìm phòng trống</a>
      </Button>
    </section>
  );
}
