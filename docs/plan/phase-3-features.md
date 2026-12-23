# Giai đoạn 3. Tính năng với BE và DB

[← Giai đoạn 2](phase-2-static-frontend.md) · [Tổng quan](README.md) · [Giai đoạn 4 →](phase-4-launch.md)

Nhãn **[GĐ]** là giả định chưa được chốt, xem [bảng giả định](README.md#giả-định-đang-dùng).

**Mục tiêu:** khách đặt được phòng thật, admin quản lý được.
**Cách làm:** mỗi tính năng làm trọn từ database đến giao diện, theo skill `add-feature`. Mỗi việc có một file riêng trong [phase-3-features/](phase-3-features/), gồm phạm vi, tiêu chí xong và dòng *Hiện tại*. Đánh dấu `[x]` ở file của việc khi PR được merge.

**Chốt trước khi bắt đầu:** quy tắc giá, cọc và hủy; thời gian giữ chỗ; có bán trên Airbnb, Booking không.

| Việc | Nội dung | Cần | Đường dẫn |
|---|---|---|---|
| 3.0a | Khởi tạo database và các bảng (làm trước 3.0) | | [3.0a](phase-3-features/3.0a-khoi-tao-database.md) |
| 3.0 | Hợp đồng API cho phía khách **[GĐ]** (dời từ 2.1) | 3.0a | [3.0](phase-3-features/3.0-hop-dong-api.md) |
| 3.1 | Phần dùng chung của backend | | [3.1](phase-3-features/3.1-phan-dung-chung.md) |
| 3.2 | Phòng | 3.1 | [3.2](phase-3-features/3.2-phong.md) |
| 3.3 | Lịch trống **[GĐ]** | 3.2 | [3.3](phase-3-features/3.3-lich-trong.md) |
| 3.4 | Giá **[GĐ]** | 3.2 | [3.4](phase-3-features/3.4-gia.md) |
| 3.5 | Đặt phòng **[GĐ]** | 3.3, 3.4 | [3.5](phase-3-features/3.5-dat-phong.md) |
| 3.6 | Đăng nhập admin | 3.1 | [3.6](phase-3-features/3.6-dang-nhap-admin.md) |
| 3.7 | Admin: đơn và lịch | 3.5, 3.6 | [3.7](phase-3-features/3.7-admin-don-va-lich.md) |
| 3.8 | Admin: phòng và giá | 3.6 | [3.8](phase-3-features/3.8-admin-phong-va-gia.md) |
| 3.9 | Thông báo | 3.5 | [3.9](phase-3-features/3.9-thong-bao.md) |
| 3.10 | Đồng bộ lịch Airbnb, Booking (chỉ làm nếu có bán ở đó) | 3.3 | [3.10](phase-3-features/3.10-dong-bo-airbnb-booking.md) |
| 3.11 | Chuyển frontend sang API thật, gỡ mock (làm từng phần khi BE xong) | 3.0, 3.2 đến 3.5; 3.7, 3.8 | [3.11](phase-3-features/3.11-chuyen-frontend-sang-api.md) |
