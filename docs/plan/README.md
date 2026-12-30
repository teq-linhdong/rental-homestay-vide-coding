# Happy Home: Plan triển khai

- **Cập nhật:** 2026-12-23
- **Trạng thái:** bản nháp, chờ duyệt

Thư mục này ghi **việc cần làm và thứ tự**, mỗi giai đoạn một file. Lý do của các quyết định nằm ở [design.md](../design.md).

## Các giai đoạn

| Giai đoạn | Kết quả | Chờ |
|---|---|---|
| [1. Nền tảng](phase-1-foundation.md) | Source sạch, lỗi bị chặn tự động | Push lên GitHub |
| [2. Frontend tĩnh](phase-2-static-frontend.md) | Khách xem được toàn bộ giao diện, dữ liệu hardcode tạm | Chốt giả định, logo và màu |
| [2 (tiếp). Chi tiết giao diện từng trang](phase-2-page-ui.md) | Mỗi trang đã dựng được chỉnh giao diện chi tiết, duyệt riêng (2.10 đến 2.19) | Giai đoạn 2 đến 2.9a |
| [3. Tính năng với BE và DB](phase-3-features.md) | Khách đặt được phòng thật, admin quản lý được | Giai đoạn 2, quy tắc giá và hủy |
| [4. Ra mắt](phase-4-launch.md) | Trang chạy thật | Giai đoạn 3, nơi deploy và tên miền |

## Cách dùng

- Mỗi mã việc (như `2.4`) tương ứng khoảng một PR. Xong việc và sub agent review `OK` (xem `.claude/rules/general.md`) thì commit ngay, kèm dòng *Hiện tại* ghi trạng thái; đánh dấu `[x]` khi PR được merge.
- Mỗi việc chỉ xong khi đạt tiêu chí ghi kèm **và** `make check` đạt.
- **Giai đoạn 2 dựng khung và giao diện tĩnh trước**, dữ liệu dùng mock hardcode (chốt ngày 2026-12-18).
  - Hợp đồng API và dữ liệu thật làm từ giai đoạn 3.
  - Quy ước mock ở [design.md mục 11](../design.md#dữ-liệu-mock-hardcode-giai-đoạn-2-chốt-ngày-2026-12-18).
- **[GĐ]** là giả định: plan đang theo đề xuất trong design doc vì bạn chưa chốt. Đổi câu trả lời thì sửa các việc có nhãn này.

### Giả định đang dùng

| Giả định | Nếu đổi thì ảnh hưởng |
|---|---|
| Thuê **theo ngày và theo combo** (chốt ngày 2026-12-29, thay đặt theo giờ tự do; combo 2h, 3h, 4h, 6h, 7h, thêm giờ, combo đêm; giá và gói bán riêng từng phòng (việc 3.13); xem [design.md mục 11](../design.md#đặt-theo-ngày-và-theo-combo-chốt-2026-12-29-thay-cách-đặt-theo-giờ)) | Theo tháng: thêm kiểu thuê, giá và lịch riêng. Khung giờ 08:00–22:00 và giờ nhận/trả 14:00/12:00 nằm trong `settings`; giờ của combo đêm và combo 7h cố định trong code (3.12) |
| Khách gửi yêu cầu, admin duyệt | Thanh toán online: thêm cổng thanh toán, hoàn tiền và tài khoản merchant (2.7, 3.0, 3.5) |
| Chỉ tiếng Việt | Song ngữ: nên làm từ 2.3, vì thêm sau phải sửa mọi trang |
| Đơn chờ duyệt giữ chỗ 12 giờ | Chỉ đổi một cấu hình (3.5) |

### Thứ tự tổng thể

```text
1 Nền tảng ─> 2.0 Chốt ─> 2.2 Thiết kế ─> 2.3…2.9a Các trang (mock) ─> 2.10…2.19 Chi tiết UI từng trang ─> 2.20 Duyệt
                                                                          │
   ┌──────────────────────────────────────────────────────────────────────┘
   └─> 3.0a Database ─> 3.0 Hợp đồng ─> 3.1 Phần chung ─> 3.2 Phòng ─> 3.3 Lịch ─> 3.4 Giá ─> 3.5 Đặt phòng
        ─> 3.6 Frontend gọi API thật, gỡ mock ─> 3.7 Chi tiết phòng ─> 3.8 Đăng nhập admin ─> 3.9 Admin đơn và lịch
        ─> 3.10 Thông báo ─> 3.11 Admin phòng và giá ─> 4 Ra mắt
```

## Sau ra mắt

Chưa lên plan chi tiết, chọn theo nhu cầu thật: thanh toán và đặt cọc online, tài khoản khách, đánh giá, song ngữ, mã giảm giá, báo cáo doanh thu.

## Rủi ro chính

| Rủi ro | Giảm thiểu ở |
|---|---|
| Giao diện làm xong phải sửa vì nghiệp vụ đổi | 2.0 chốt trước, 2.2 duyệt bố cục trước khi viết |
| Trùng lịch | 3.3 chặn ở database, test yêu cầu cùng lúc |
| Trùng đơn với Airbnb, Booking | Khóa ngày bằng tay ở 3.9 (không có đồng bộ tự động) |
| Mất đơn do không ai biết có đơn mới | 3.10 làm trước khi mở cho khách |
| Mất dữ liệu | 4.2 khôi phục thử |
