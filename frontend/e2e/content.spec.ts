import { expect, test } from "@playwright/test";

const pages = [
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

test("trang /gioi-thieu có tiêu đề hero và các khối chính", async ({ page }) => {
  await page.goto("/gioi-thieu");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Happy Home");
  await expect(page.getByRole("heading", { name: "Điều chúng tôi chú trọng" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Các cơ sở" })).toBeVisible();
});

test("liên hệ hiện địa chỉ từng cơ sở", async ({ page }) => {
  await page.goto("/lien-he");
  await expect(page.getByRole("heading", { name: /^Cơ sở / })).toHaveCount(3);
});

test("liên hệ dẫn sang danh sách phòng đúng cơ sở", async ({ page }) => {
  await page.goto("/lien-he");
  await page.getByRole("link", { name: "Xem phòng ở Hồ Tây" }).click();
  await expect(page).toHaveURL(/\/phong\?.*co-so=/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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

test("câu hỏi thường gặp chia nhóm và mở sẵn câu đầu tiên", async ({ page }) => {
  await page.goto("/cau-hoi-thuong-gap");
  await expect(page.getByRole("heading", { name: "Đặt phòng và thanh toán" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nhận và trả phòng" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Trong thời gian ở" })).toBeVisible();
  const first = page.locator("details", { hasText: "Đặt phòng xong có phải trả tiền ngay không?" });
  await expect(first).toHaveJSProperty("open", true);
  const second = page.locator("details", { hasText: "Yêu cầu đặt phòng được giữ chỗ bao lâu?" });
  await expect(second).toHaveJSProperty("open", false);
});

test("trang chủ dẫn sang trang câu hỏi thường gặp đầy đủ", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Xem tất cả câu hỏi" }).click();
  await expect(page).toHaveURL(/\/cau-hoi-thuong-gap$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Câu hỏi thường gặp");
});

test("robots.txt chặn lập chỉ mục khi chưa ra mắt", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(await response.text()).toContain("Disallow: /");
});

test("sitemap liệt kê trang tĩnh và từng phòng", async ({ request }) => {
  const body = await (await request.get("/sitemap.xml")).text();
  expect(body).toContain("/phong/phong-ban-cong");
  expect(body).toContain("/lien-he");
  expect(body).not.toContain("/dat-phong");
});

test("metadata của chi tiết phòng nằm trong head của HTML trả về", async ({ request }) => {
  const html = await (await request.get("/phong/phong-ban-cong")).text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toContain('<meta name="description"');
  expect(head).toContain('rel="canonical"');
});

test("chi tiết phòng có canonical không kèm ngày và dữ liệu có cấu trúc", async ({ page }) => {
  await page.goto("/phong/phong-ban-cong?nhan=2099-12-20&tra=2099-12-22&khach=2");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/phong\/phong-ban-cong$/,
  );
  const json = await page.locator('script[type="application/ld+json"]').textContent();
  const data: unknown = JSON.parse(json ?? "{}");
  expect(data).toMatchObject({
    "@graph": expect.arrayContaining([expect.objectContaining({ "@type": "HotelRoom" })]),
  });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test.describe("chính sách hủy phòng", () => {
  test("bảng mốc hoàn tiền ghi đúng ba mức", async ({ page }) => {
    await page.goto("/chinh-sach/huy-phong");
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(1)).toContainText("Trước 3 ngày nhận phòng");
    await expect(rows.nth(1)).toContainText("100%");
    await expect(rows.nth(2)).toContainText("Từ 1 đến 2 ngày trước khi nhận phòng");
    await expect(rows.nth(2)).toContainText("50%");
    await expect(rows.nth(3)).toContainText("Không hoàn");
  });

  test("mục lục trên máy tính dẫn tới đúng mục", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/chinh-sach/huy-phong");
    await page
      .getByRole("navigation", { name: "Trong trang" })
      .getByRole("link", { name: "Đổi ngày" })
      .click();
    await expect(page).toHaveURL(/#muc-doi$/);
    await expect(page.getByRole("heading", { name: "Đổi ngày" })).toBeInViewport();
  });

  test("khối cuối trang dẫn sang trang liên hệ", async ({ page }) => {
    await page.goto("/chinh-sach/huy-phong");
    await page.getByRole("link", { name: "Xem liên hệ" }).click();
    await expect(page).toHaveURL(/\/lien-he$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Liên hệ");
  });
});
