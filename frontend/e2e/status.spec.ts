import { expect, test } from "@playwright/test";

test("trang trạng thái lấy được trạng thái từ database", async ({ page }) => {
  await page.goto("/status");

  await expect(page.getByRole("status")).toHaveText("Hệ thống hoạt động bình thường");
});
