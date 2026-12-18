import { expect, test } from "@playwright/test";

const pages = [
  { path: "/gioi-thieu", heading: "Giới thiệu" },
  { path: "/lien-he", heading: "Liên hệ" },
  { path: "/cau-hoi-thuong-gap", heading: "Câu hỏi thường gặp" },
  { path: "/chinh-sach/huy-phong", heading: "Chính sách hủy phòng" },
  { path: "/chinh-sach/bao-mat", heading: "Chính sách bảo mật" },
];

for (const { path, heading } of pages) {
  test(`trang ${path} có đủ tiêu đề và ghi chú nội dung nháp`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByRole("note")).toContainText("Bản nháp");
  });
}

test("liên hệ hiện địa chỉ từng cơ sở", async ({ page }) => {
  await page.goto("/lien-he");
  await expect(page.getByRole("heading", { name: /^Cơ sở / })).toHaveCount(3);
});

test("câu hỏi mở ra bằng bàn phím và hiện câu trả lời", async ({ page }) => {
  await page.goto("/cau-hoi-thuong-gap");
  await page.waitForLoadState("networkidle");
  const question = page.locator("summary", { hasText: "Có chỗ gửi xe không?" });
  await question.focus();
  await page.keyboard.press("Enter");
  const item = page.locator("details", { hasText: "Có chỗ gửi xe không?" });
  await expect(item).toHaveJSProperty("open", true);
  await expect(item.getByText(/Có hay không, phí/)).toBeVisible();
});

test("trang chủ dẫn sang trang câu hỏi thường gặp đầy đủ", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Xem tất cả câu hỏi" }).click();
  await expect(page).toHaveURL(/\/cau-hoi-thuong-gap$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Câu hỏi thường gặp");
});
