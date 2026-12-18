import { expect, test } from "@playwright/test";

test("khách tìm phòng từ trang chủ và sang danh sách với đúng bộ lọc", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Phòng nổi bật" })).toBeVisible();

  const search = page.getByRole("search", { name: "Tìm phòng trống" });
  await search.getByLabel("Nhận phòng").fill("2099-12-31");
  await search.getByLabel("Trả phòng").fill("2100-01-02");
  await search.getByLabel("Số khách").selectOption("3");
  await search.getByRole("button", { name: "Tìm phòng trống" }).click();

  await expect(page).toHaveURL(/\/phong\?nhan=2099-12-31&tra=2100-01-02&khach=3$/);
});
