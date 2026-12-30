# Giai đoạn 3. Tính năng với BE và DB

[← Giai đoạn 2](phase-2-static-frontend.md) · [Tổng quan](README.md) · [Giai đoạn 4 →](phase-4-launch.md)

Nhãn **[GĐ]** là giả định chưa được chốt, xem [bảng giả định](README.md#giả-định-đang-dùng).

**Mục tiêu:** khách đặt được phòng thật, admin quản lý được.

**Cách làm:**

- Mỗi tính năng làm trọn từ database đến giao diện, theo skill `add-feature`.
- Mỗi việc có một file riêng trong [phase-3-features/](phase-3-features/), gồm phạm vi, tiêu chí xong và dòng *Hiện tại*.
- Đánh dấu `[x]` ở file của việc khi PR được merge.

**Chốt trước khi bắt đầu:** quy tắc giá, cọc và hủy; thời gian giữ chỗ.

| Việc | Nội dung | Cần | Đường dẫn |
|---|---|---|---|
| 3.0a | Khởi tạo database và các bảng (làm trước 3.0) | | [3.0a](phase-3-features/3.0a-khoi-tao-database.md) |
| 3.0 | Hợp đồng API cho phía khách **[GĐ]** (dời từ 2.1) | 3.0a | [3.0](phase-3-features/3.0-hop-dong-api.md) |
| 3.1 | Phần dùng chung của backend | | [3.1](phase-3-features/3.1-phan-dung-chung.md) |
| 3.2 | Phòng | 3.1 | [3.2](phase-3-features/3.2-phong.md) |
| 3.3 | Lịch trống **[GĐ]** | 3.2 | [3.3](phase-3-features/3.3-lich-trong.md) |
| 3.4 | Giá **[GĐ]** | 3.2 | [3.4](phase-3-features/3.4-gia.md) |
| 3.5 | Đặt phòng **[GĐ]** | 3.3, 3.4 | [3.5](phase-3-features/3.5-dat-phong.md) |
| 3.6 | Frontend gọi API thật ở mọi trang, gỡ mock | 3.0, 3.2 đến 3.5 | [3.6](phase-3-features/3.6-chuyen-frontend-sang-api.md) |
| 3.7 | Trang chi tiết phòng: lịch, báo giá, chặn ngày kín, gọi API thật | 3.2 đến 3.4 | [3.7](phase-3-features/3.7-chi-tiet-phong.md) |
| 3.8 | Đăng nhập admin | 3.1 | [3.8](phase-3-features/3.8-dang-nhap-admin.md) |
| 3.9 | Admin: đơn và lịch | 3.5, 3.8 | [3.9](phase-3-features/3.9-admin-don-va-lich.md) |
| 3.10 | Thông báo | 3.5 | [3.10](phase-3-features/3.10-thong-bao.md) |
| 3.11 | Admin: phòng và giá | 3.8 | [3.11](phase-3-features/3.11-admin-phong-va-gia.md) |
| 3.12 | Đặt theo combo | 3.11 | [3.12](phase-3-features/3.12-dat-theo-combo.md) |
| 3.13 | Combo 3h, 6h và gói theo từng phòng | 3.12 | [3.13](phase-3-features/3.13-combo-theo-phong.md) |
| 3.14 | ID phòng dùng UUIDv7 | 3.13 | [3.14](phase-3-features/3.14-id-phong-uuid.md) |
| 3.15 | Loại phòng | 3.14 | [3.15](phase-3-features/3.15-loai-phong.md) |
| 3.16 | Lọc theo loại phòng | 3.15 | [3.16](phase-3-features/3.16-loc-loai-phong.md) |
| 3.17 | Icon tiện nghi | 3.7 | [3.17](phase-3-features/3.17-icon-tien-nghi.md) |

- Việc làm theo thứ tự trong bảng, mỗi việc một PR.
- Mã việc giữ nguyên theo tên file, nên thứ tự thực hiện không luôn tăng theo mã: 3.10 làm trước 3.11 (quyết định 2026-12-25).
- Việc sau chỉ bắt đầu khi các việc nó cần đã merge.
