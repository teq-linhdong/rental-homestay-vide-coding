# Giai đoạn 2. Frontend tĩnh

[← Giai đoạn 1](phase-1-foundation.md) · [Tổng quan](README.md) · [Giai đoạn 3 →](phase-3-features.md)

Nhãn **[GĐ]** là giả định chưa được chốt, xem [bảng giả định](README.md#giả-định-đang-dùng).

**Mục tiêu:** khách xem được toàn bộ giao diện, chạy với API giả.
**Ngoài phạm vi:** database, lưu đơn thật, trang quản trị.

## Chuẩn bị

- [ ] **2.0 Chốt câu hỏi còn mở** của giai đoạn 2 trong design doc, kèm trang mẫu, logo và ảnh phòng nếu có.
  *Xong khi:* [bảng giả định](README.md#giả-định-đang-dùng) không còn dòng nào thuộc giai đoạn này.

- [ ] **2.1 Hợp đồng API cho phía khách** **[GĐ]**
  - `GET /api/v1/rooms`: danh sách, lọc theo ngày, số khách, giá, tiện nghi
  - `GET /api/v1/rooms/{slug}`: chi tiết, ảnh, tiện nghi, nội quy
  - `GET /api/v1/rooms/{slug}/availability`: các ngày đã kín
  - `GET /api/v1/rooms/{slug}/quote`: giá theo từng đêm và tổng tiền
  - `POST /api/v1/bookings`: gửi yêu cầu đặt phòng
  - Mỗi response có ví dụ thực tế cho Prism, gồm cả trường hợp lỗi
  - Backend phải có handler cho mọi endpoint mới thì mới build được. Tạm trả `501` qua một file riêng, giai đoạn 3 gỡ dần từng cái.

  *Xong khi:* `make dev-mock` trả đủ dữ liệu mẫu, `make check` đạt ở cả hai bên.

- [ ] **2.2 Thiết kế**
  - Sơ đồ trang, bố cục từng trang cho điện thoại và máy tính
  - Màu, kiểu chữ, khoảng cách, đưa vào theme trong `globals.css`

  *Xong khi:* bạn duyệt bố cục **trước** khi viết trang.
  *Hiện tại:* bố cục và theme đã duyệt ngày 2026-12-18, xem [design.md mục 11](../design.md#11-giao-diện). Đánh dấu xong khi PR được merge.

## Các trang

- [ ] **2.3 Khung chung:** header, footer, menu điện thoại, component cơ bản, định dạng tiền và ngày.
  *Xong khi:* mọi trang dùng chung khung, dùng được bằng bàn phím.

- [ ] **2.4 Trang chủ:** ảnh giới thiệu, ô tìm theo ngày và số khách, phòng nổi bật, vị trí, lời mời đặt phòng.
  *Xong khi:* tìm kiếm dẫn sang danh sách với đúng bộ lọc.

- [ ] **2.5 Danh sách phòng:** thẻ phòng, bộ lọc, sắp xếp; trạng thái đang tải, trống, lỗi.
  *Xong khi:* bộ lọc nằm trên URL, tải lại hay chia sẻ link vẫn giữ nguyên.

- [ ] **2.6 Chi tiết phòng** **[GĐ]**: thư viện ảnh, tiện nghi, nội quy, bản đồ, lịch chọn ngày, khung giá.
  *Xong khi:* ngày kín không chọn được; khách mới nhận phòng được đúng ngày khách cũ trả.

- [ ] **2.7 Form đặt phòng** **[GĐ]**: thông tin khách, xem lại đơn, trang xác nhận có mã đơn. Dùng React Hook Form và Zod.
  *Xong khi:* lỗi nhập hiện ngay cạnh ô; xử lý được trường hợp "phòng vừa có người đặt"; bấm hai lần không gửi hai đơn.

- [ ] **2.8 Trang nội dung:** giới thiệu, liên hệ, câu hỏi thường gặp, chính sách hủy, chính sách bảo mật.
  *Xong khi:* đủ trang, phần chưa có nội dung thật được đánh dấu rõ.

## Hoàn thiện

- [ ] **2.9 SEO, tốc độ, truy cập:** metadata, ảnh chia sẻ, sitemap, robots, dữ liệu có cấu trúc, tối ưu ảnh.
  *Xong khi:* Lighthouse trên điện thoại đạt từ 90 ở cả bốn mục cho trang chủ và chi tiết phòng.

- [ ] **2.10 Deploy thử và duyệt:** đưa lên một địa chỉ thử, chặn Google lập chỉ mục.
  *Xong khi:* bạn duyệt trên điện thoại thật và máy tính; E2E đi hết luồng xem phòng đến gửi yêu cầu.

**Giới hạn của API giả:** Prism luôn trả cùng một ví dụ, nên lọc phòng và giá theo ngày chưa thay đổi thật. Giai đoạn này duyệt giao diện, chưa duyệt logic.
