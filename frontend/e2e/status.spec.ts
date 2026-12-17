import { expect, test } from "@playwright/test";

test("khách mở trang chủ và xem được trạng thái từ database", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Happy Home");

  await page.getByRole("link", { name: "Xem trạng thái hệ thống" }).click();

  await expect(page.getByRole("status")).toHaveText("Hệ thống hoạt động bình thường");
});
