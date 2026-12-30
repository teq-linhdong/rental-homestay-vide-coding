# Giai đoạn 4. Ra mắt

[← Giai đoạn 3](phase-3-features.md) · [Tổng quan](README.md)

**Mục tiêu:** trang chạy thật, có cách phát hiện và khắc phục sự cố.

**Chốt trước:** nơi deploy, tên miền, ngân sách hằng tháng, dịch vụ email.

- [ ] **4.1 Môi trường thật:** máy chủ, database, tên miền, HTTPS, quản lý secret. Chuyển việc nối API từ rewrite sang reverse proxy nếu dùng một image cho nhiều môi trường.
  *Xong khi:* deploy và quay lại bản trước đều bằng một thao tác.
- [ ] **4.2 Sao lưu:** tự động hằng ngày, lưu ở nơi khác máy chủ.
  *Xong khi:* đã **khôi phục thử** thành công, không chỉ sao lưu.
- [ ] **4.3 Giám sát:** theo dõi trang còn sống, lỗi ở web và API, cảnh báo.
  *Xong khi:* cố ý gây lỗi và nhận được cảnh báo.
- [ ] **4.4 Bảo mật:** rà soát toàn bộ, header bảo mật, quyền database tối thiểu, thử các endpoint công khai.
  *Xong khi:* không còn lỗi mức cao.
- [ ] **4.5 Nội dung và pháp lý:** ảnh và nội dung thật, chính sách bảo mật, thời hạn lưu dữ liệu khách. Bạn cần tự xác nhận các thủ tục áp dụng cho website nhận đặt phòng và dữ liệu cá nhân.
  *Xong khi:* không còn nội dung tạm.
  Đã có `backend/seed/kove.sql` cho Kove Home 1, 2 và Kove Living. Còn thiếu: ảnh, địa chỉ đầy đủ, quận và tọa độ của cơ sở, nội dung hủy phòng.
- [ ] **4.6 Chạy thử:** vài khách quen đặt thật, admin vận hành thử.
  *Xong khi:* một đơn đi trọn từ đặt đến trả phòng mà không phải sửa tay trong database.
- [ ] **4.7 Mở chính thức:** cho Google lập chỉ mục, khai báo sitemap, đo lượt truy cập.
