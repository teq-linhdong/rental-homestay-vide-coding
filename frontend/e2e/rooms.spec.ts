import { expect, test, type Page } from "@playwright/test";

/** Máy tính dùng cột bộ lọc; điện thoại dùng nút mở bảng trượt rồi bấm "Áp dụng". */
async function chooseAmenity(page: Page, isMobile: boolean, label: string) {
  if (isMobile) {
    await page.getByRole("button", { name: /Tiện nghi/ }).click();
    const sheet = page.getByRole("dialog", { name: "Tiện nghi" });
    await sheet.getByRole("checkbox", { name: label }).click();
    await sheet.getByRole("button", { name: "Áp dụng" }).click();
  } else {
    await page.getByRole("checkbox", { name: label }).click();
  }
}

async function chooseSort(page: Page, isMobile: boolean, label: string) {
  if (isMobile) {
    await page.getByRole("button", { name: /Sắp xếp/ }).click();
    const sheet = page.getByRole("dialog", { name: "Sắp xếp" });
    await sheet.getByRole("radio", { name: label }).click();
    await sheet.getByRole("button", { name: "Áp dụng" }).click();
  } else {
    await page.getByRole("combobox", { name: "Sắp xếp" }).click();
    await page.getByRole("option", { name: label }).click();
  }
}

test("bộ lọc danh sách phòng nằm trên URL, tải lại vẫn giữ nguyên", async ({ page, isMobile }) => {
  await page.goto("/phong?nhan=2099-12-20&tra=2099-12-22&khach=2");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng trống 20/12 – 22/12");
  await expect(page.getByRole("status")).toContainText("2 đêm · 2 khách");

  await chooseAmenity(page, isMobile, "Bồn tắm");
  await expect(page).toHaveURL(/tien-nghi=bon-tam/);

  await chooseSort(page, isMobile, "Giá cao trước");
  await expect(page).toHaveURL(
    /\/phong\?nhan=2099-12-20&tra=2099-12-22&khach=2&tien-nghi=bon-tam&xep=gia-giam$/,
  );

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng trống 20/12 – 22/12");
  if (isMobile) {
    await expect(page.getByRole("button", { name: /Tiện nghi/ })).toContainText("1");
    await expect(page.getByRole("button", { name: /Sắp xếp/ })).toContainText("1");
  } else {
    await expect(page.getByRole("checkbox", { name: "Bồn tắm" })).toBeChecked();
    await expect(page.getByRole("combobox", { name: "Sắp xếp" })).toHaveText("Giá cao trước");
  }
});

test("thẻ phòng dẫn sang trang chi tiết", async ({ page }) => {
  await page.goto("/phong");
  await page.getByRole("link", { name: "Phòng Ban Công" }).click();
  await expect(page).toHaveURL(/\/phong\/phong-ban-cong$/);
});

test("trang chủ dẫn sang phòng của một cơ sở, tải lại vẫn giữ cơ sở", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Xem phòng ở Cầu Giấy" }).click();

  await expect(page).toHaveURL(/\/phong\?co-so=cau-giay$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng tại cơ sở Cầu Giấy");

  await page.reload();
  if (isMobile) {
    await expect(page.getByRole("button", { name: /Cơ sở Cầu Giấy/ })).toBeVisible();
  } else {
    await expect(page.getByRole("combobox", { name: "Cơ sở" })).toHaveText("Cầu Giấy");
  }
});

test("chọn cơ sở thì chỉ thấy phòng của cơ sở đó; cơ sở lạ thì thấy mọi phòng", async ({
  page,
}) => {
  await page.goto("/phong?co-so=hoan-kiem");
  await expect(page.getByRole("link", { name: "Phòng Ăn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Phòng Ban Công" })).toHaveCount(0);

  await page.goto("/phong?co-so=khong-co");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tất cả phòng");
  await expect(page.getByRole("link", { name: "Phòng Ban Công" })).toBeVisible();
});

test("chi tiết phòng giữ ngày từ URL, hiện tổng tiền và dẫn sang form đặt phòng", async ({
  page,
}) => {
  await page.goto("/phong/phong-ban-cong?nhan=2099-12-20&tra=2099-12-22&khach=2");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Phòng Ban Công");

  // Máy tính: nút ở khung giá; điện thoại: nút ở thanh cuối màn hình.
  await expect(page.locator('a[href^="/dat-phong?phong="]:visible')).toHaveAttribute(
    "href",
    "/dat-phong?phong=phong-ban-cong&nhan=2099-12-20&tra=2099-12-22&khach=2",
  );
});

test("phòng đã kín trong ngày khách chọn: báo đã kín, khóa lịch và không cho đặt", async ({
  page,
}) => {
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  await page.goto(`/phong/e2e-phong-20?nhan=${day(10)}&tra=${day(12)}&khach=2`);

  await expect(page.getByText("Phòng đã kín trong ngày bạn chọn").first()).toBeVisible();
  await expect(page.locator('a[href^="/dat-phong?phong="]')).toHaveCount(0);
  await expect(
    page
      .getByRole("button", { name: "Đặt phòng" })
      .or(page.getByRole("button", { name: "Phòng đã kín trong ngày bạn chọn" }))
      .locator("visible=true")
      .first(),
  ).toBeDisabled();
});

test("slug không có thì báo không tìm thấy", async ({ page }) => {
  await page.goto("/phong/khong-co");
  await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();
});

test("danh sách nhiều phòng được phân trang, mỗi trang tối đa 8 phòng", async ({ page }) => {
  await page.goto("/phong?nhan=2099-12-20&tra=2099-12-22&khach=2");
  const cards = page.getByRole("list").filter({ has: page.getByRole("heading", { level: 3 }) });
  await expect(cards.getByRole("heading", { level: 3 })).toHaveCount(8);
  await expect(page.getByText("Trang 1 / 4")).toBeVisible();

  await page.getByRole("link", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/nhan=2099-12-20&tra=2099-12-22&khach=2&trang=2$/);
  await expect(page.getByText("Trang 2 / 4")).toBeVisible();
  await expect(page.getByRole("link", { name: "Trang 2" })).toHaveAttribute("aria-current", "page");

  await page.getByRole("link", { name: "Trang 4" }).click();
  await expect(cards.getByRole("heading", { level: 3 })).toHaveCount(2);
  await expect(page.getByText("Đã kín").first()).toBeVisible();
});

test("đặt combo: danh sách và trang phòng giữ combo trên URL, không lọc theo giá đêm", async ({
  page,
}) => {
  await page.goto("/phong?kieu=gio&ngay=2099-12-20&tu=14&so-gio=4&combo=4h&khach=2");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Phòng trống 20/12, 14:00 – 18:00",
  );
  await expect(page.getByRole("status").first()).toContainText("Combo 4h · 2 khách");
  await expect(page.getByRole("radiogroup", { name: "Giá mỗi đêm" })).toHaveCount(0);

  await page.goto("/phong/phong-ban-cong?kieu=gio&ngay=2099-12-20&tu=14&so-gio=4&combo=4h&khach=2");
  await expect(page.getByRole("heading", { name: "Bảng giá" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Giờ còn trống ngày 20/12" })).toBeVisible();
  // Máy tính: nút ở khung giá; điện thoại: nút ở thanh cuối màn hình.
  await expect(page.locator('a[href^="/dat-phong?phong="]:visible')).toHaveAttribute(
    "href",
    "/dat-phong?phong=phong-ban-cong&kieu=gio&ngay=2099-12-20&tu=14&so-gio=4&combo=4h&khach=2",
  );
});
