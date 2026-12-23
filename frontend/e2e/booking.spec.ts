import { expect, test, type Page } from "@playwright/test";

const stay = "nhan=2099-12-20&tra=2099-12-22&khach=2";

async function fillGuest(page: Page) {
  await page.getByLabel("Họ và tên").fill("Nguyễn Văn A");
  await page.getByLabel("Số điện thoại").fill("0912 345 678");
  await page.getByLabel("Email").fill("khach@example.com");
  await page.getByRole("checkbox", { name: /Tôi đã đọc nội quy/ }).click();
  await page.getByRole("button", { name: "Tiếp tục: xem lại" }).click();
}

test("đặt phòng đi hết ba bước và hiện mã đơn", async ({ page }, testInfo) => {
  // Đơn thật được ghi vào database, nên mỗi project đặt một phòng và khoảng ngày riêng để không tranh nhau.
  const isMobile = testInfo.project.name === "mobile";
  const happyStay = isMobile
    ? "nhan=2099-11-05&tra=2099-11-07&khach=2"
    : "nhan=2099-11-01&tra=2099-11-03&khach=2";
  await page.goto(`/dat-phong?phong=e2e-phong-1&${happyStay}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gửi yêu cầu đặt phòng");
  await expect(page.getByRole("complementary", { name: "Tóm tắt đơn" })).toContainText("2 đêm");

  await fillGuest(page);
  await expect(page.getByRole("heading", { name: "Xem lại yêu cầu" })).toBeVisible();
  await page.getByRole("button", { name: "Gửi yêu cầu" }).click();

  await expect(page).toHaveURL(/\/dat-phong\/da-gui\/HH-[A-Z0-9]{6}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Đã gửi yêu cầu");
});

test("lỗi nhập hiện cạnh ô và chặn sang bước xem lại", async ({ page }) => {
  await page.goto(`/dat-phong?phong=phong-ban-cong&${stay}`);
  await page.getByLabel("Số điện thoại").fill("123");
  await page.getByRole("button", { name: "Tiếp tục: xem lại" }).click();

  await expect(page.getByText("Nhập họ và tên (ít nhất 2 ký tự)")).toBeVisible();
  await expect(page.getByText(/Số điện thoại cần đủ 10 chữ số/)).toBeVisible();
  await expect(page.getByText("Nhập email để nhận xác nhận đơn")).toBeVisible();
  await expect(page.getByText(/Cần đồng ý nội quy/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Xem lại yêu cầu" })).toHaveCount(0);
});

test("phòng đã kín trong ngày khách chọn: không hiện form, báo không đặt được và có link chọn phòng khác", async ({
  page,
}) => {
  await page.goto(`/dat-phong?phong=e2e-phong-20&${stay}`);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chưa thể đặt phòng này");
  await expect(page.getByRole("button", { name: "Gửi yêu cầu" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Chọn phòng và ngày khác" })).toBeVisible();
});

test("link đặt phòng thiếu thông tin thì báo chưa thể đặt", async ({ page }) => {
  await page.goto("/dat-phong?phong=phong-ban-cong");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chưa thể đặt phòng này");
});

test("mã đơn sai dạng thì báo không tìm thấy", async ({ page }) => {
  await page.goto("/dat-phong/da-gui/abc");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
});
