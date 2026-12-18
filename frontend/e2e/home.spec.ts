import { expect, test, type Page } from "@playwright/test";

/** Ngày cách hôm nay (giờ Việt Nam) `offset` ngày, trả về phần ngày tháng năm. */
function vietnamDate(offset: number) {
  const date = new Date(Date.now() + 7 * 3_600_000 + offset * 86_400_000);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = date.getUTCDate();
  return { iso: `${year}-${month}-${String(day).padStart(2, "0")}`, year, month, day };
}

/** Bấm một ngày trên lịch, sang tháng sau nếu ngày đó chưa hiện. */
async function pickDay(page: Page, date: ReturnType<typeof vietnamDate>) {
  const name = new RegExp(`ngày ${date.day} tháng ${date.month} năm ${date.year}`);
  const dialog = page.getByRole("dialog", { name: "Chọn ngày nhận và trả phòng" });
  const day = dialog.getByRole("button", { name });
  for (let attempt = 0; attempt < 2 && !(await day.isVisible()); attempt += 1) {
    await dialog.getByRole("button", { name: "Đến tháng tiếp theo" }).click();
  }
  await day.click();
}

test("khách tìm phòng từ trang chủ và sang danh sách với đúng bộ lọc", async ({ page }) => {
  const checkIn = vietnamDate(3);
  const checkOut = vietnamDate(5);

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Phòng nổi bật" })).toBeVisible();

  const search = page.getByRole("search", { name: "Tìm phòng trống" });
  await search.getByRole("button", { name: /Nhận phòng/ }).click();
  await pickDay(page, checkIn);
  await pickDay(page, checkOut);
  // Điện thoại giữ bảng mở để khách xem lại; máy tính tự đóng lịch.
  const done = page.getByRole("button", { name: "Xong" });
  if (await done.isVisible()) await done.click();

  await search.getByRole("combobox", { name: "Số khách" }).click();
  await page.getByRole("option", { name: "3 khách" }).click();
  await search.getByRole("button", { name: "Tìm phòng trống" }).click();

  await expect(page).toHaveURL(
    new RegExp(`/phong\\?nhan=${checkIn.iso}&tra=${checkOut.iso}&khach=3$`),
  );
});
