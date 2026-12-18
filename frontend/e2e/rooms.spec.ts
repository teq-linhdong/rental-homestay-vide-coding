import { expect, test } from "@playwright/test";

test("bộ lọc danh sách phòng nằm trên URL, tải lại vẫn giữ nguyên", async ({ page }) => {
  await page.goto("/phong?nhan=2099-12-20&tra=2099-12-22&khach=2");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng trống 20/12 – 22/12");
  await expect(page.getByRole("status")).toContainText("2 đêm · 2 khách");

  await page.getByRole("button", { name: "Bồn tắm" }).click();
  await expect(page).toHaveURL(/tien-nghi=bon-tam/);

  await page.getByRole("combobox", { name: "Sắp xếp" }).click();
  await page.getByRole("option", { name: "Giá cao trước" }).click();
  await expect(page).toHaveURL(
    /\/phong\?nhan=2099-12-20&tra=2099-12-22&khach=2&tien-nghi=bon-tam&xep=gia-giam$/,
  );

  await page.reload();
  await expect(page.getByRole("button", { name: "Bồn tắm" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("combobox", { name: "Sắp xếp" })).toHaveText("Giá cao trước");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng trống 20/12 – 22/12");
});

test("thẻ phòng dẫn sang trang chi tiết", async ({ page }) => {
  await page.goto("/phong");
  await page.getByRole("link", { name: "Phòng Ban Công" }).click();
  await expect(page).toHaveURL(/\/phong\/phong-ban-cong$/);
});
