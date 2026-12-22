# Giai đoạn 3. Tính năng với BE và DB

[← Giai đoạn 2](phase-2-static-frontend.md) · [Tổng quan](README.md) · [Giai đoạn 4 →](phase-4-launch.md)

Nhãn **[GĐ]** là giả định chưa được chốt, xem [bảng giả định](README.md#giả-định-đang-dùng).

**Mục tiêu:** khách đặt được phòng thật, admin quản lý được.
**Cách làm:** mỗi tính năng làm trọn từ database đến giao diện, theo skill `add-feature`.

**Chốt trước khi bắt đầu:** quy tắc giá, cọc và hủy; thời gian giữ chỗ; có bán trên Airbnb, Booking không.

- [ ] **3.0 Hợp đồng API cho phía khách** **[GĐ]** *(dời từ 2.1)*
  - `GET /api/v1/branches`: danh sách cơ sở, địa chỉ, bản đồ
  - `GET /api/v1/rooms`: danh sách, lọc theo cơ sở, ngày, số khách, giá, tiện nghi; sắp xếp (`xep`); phân trang (`trang` gửi lên, trả `page`, `pageSize`, `total`, `availableTotal`), phòng đã kín xếp cuối khi có ngày
  - `GET /api/v1/rooms/{slug}`: chi tiết, ảnh, tiện nghi, nội quy
  - `GET /api/v1/rooms/{slug}/availability`: các ngày đã kín và các giờ đã kín theo ngày (đã gồm giờ bị đơn đêm chiếm)
  - `GET /api/v1/rooms/{slug}/quote`: giá và tổng tiền cho đơn đêm (theo từng đêm) hoặc đơn giờ (ngày, giờ bắt đầu, số giờ)
  - `POST /api/v1/bookings`: gửi yêu cầu đặt phòng; thời gian thuê là `night` (`check_in`, `check_out`) hoặc `hour` (`date`, `start_hour`, `hours`)
  - Mỗi response có ví dụ thực tế cho Prism, gồm cả trường hợp lỗi
  - Lấy hình dạng dữ liệu từ kiểu tạm ở `frontend/src/features/*/types/` làm điểm xuất phát, rồi thay kiểu tạm bằng kiểu sinh từ hợp đồng
  - Backend phải có handler cho mọi endpoint mới thì mới build được. Tạm trả `501` qua một file riêng, các việc sau gỡ dần từng cái.

  *Xong khi:* `make dev-mock` trả đủ dữ liệu mẫu, frontend dùng kiểu sinh ra thay cho kiểu tạm, `make check` đạt ở cả hai bên.

- [ ] **3.1 Phần dùng chung của backend**
  - Kiểm tra dữ liệu đầu vào theo ràng buộc trong `openapi.yaml`
  - Đổi lỗi nghiệp vụ sang mã HTTP ở một chỗ
  - Transaction dùng chung cho nhiều repository
  - Đồng hồ truyền vào được, để test theo thời gian

  *Xong khi:* mỗi phần có test. Làm chung PR với 3.2 nếu nhỏ, để có chỗ dùng thật.

- [ ] **3.2 Phòng** *(cần 3.1)*
  - Bảng `branches` (cơ sở), `rooms` (có `branch_id`; `slug` duy nhất toàn hệ thống, mã phòng duy nhất trong một cơ sở), `room_images`, `amenities`, `room_amenities`; dữ liệu mẫu cho máy phát triển
  - API cơ sở, danh sách và chi tiết phòng; trang chủ, danh sách và chi tiết bỏ mock, chuyển sang dữ liệu thật

  *Xong khi:* lọc, sắp xếp và phân trang đúng với Postgres thật (các bộ lọc giá, tiện nghi, sắp xếp đang chưa có tác dụng với mock); phòng đang ẩn không lộ ra API.

- [ ] **3.3 Lịch trống** **[GĐ]** *(cần 3.2)*
  - Một bảng `room_occupancies` cho cả đơn đặt và ngày khóa, có exclusion constraint trên `tstzrange(start_at, end_at)` để đơn đêm và đơn giờ không đè nhau
  - API ngày kín; lọc danh sách theo ngày
  - API từ chối đơn đặt phòng đã kín hoặc đè lịch; giao diện chặn chọn ngày và đặt ở phòng đã được đặt (chốt 2026-12-21)

  *Xong khi:* test chứng minh hai yêu cầu cùng lúc chỉ một cái thành công; đúng ở ca nối tiếp, qua tháng, qua năm; đơn giờ liền sau giờ trả phòng được nhận, đơn giờ đè đêm bị từ chối và ngược lại.

- [ ] **3.4 Giá** **[GĐ]** *(cần 3.2)*
  - Bảng `price_rules`: giá thường, cuối tuần, lễ, mùa cao điểm; phụ thu thêm khách
  - API báo giá theo từng đêm và theo giờ (giờ đầu + giờ tiếp theo, tối thiểu 2 giờ, không vượt giá một đêm)

  *Xong khi:* độ phủ test từ 80%; có quy tắc rõ khi nhiều mức giá trùng ngày; giá chỉ tính ở backend.

- [ ] **3.5 Đặt phòng** **[GĐ]** *(cần 3.3, 3.4)*
  - Bảng `bookings`, lưu giá tại lúc đặt

  ```text
  chờ duyệt ─┬─> đã xác nhận ─┬─> hoàn thành
             ├─> từ chối      └─> đã hủy
             ├─> đã hủy
             └─> hết hạn
  ```

  - Đơn quá hạn giữ chỗ tự nhả lịch
  - Gửi lại cùng yêu cầu không tạo đơn thứ hai
  - Giới hạn số lần gửi để chống spam
  - Khách tra cứu đơn bằng mã đơn và số điện thoại

  *Xong khi:* độ phủ test từ 80%; chuyển trạng thái sai bị từ chối; log không chứa thông tin khách. Chưa mở cho khách thật đến khi xong 3.7 và 3.9.

- [ ] **3.6 Đăng nhập admin** *(cần 3.1)*
  - Tài khoản tạo bằng lệnh, không có trang đăng ký
  - Mật khẩu được băm; phiên đăng nhập lưu ở cookie `HttpOnly`; chống CSRF; giới hạn số lần thử
  - Quyền khai báo trong `openapi.yaml`

  *Xong khi:* có test duyệt qua mọi endpoint admin và xác nhận đều từ chối khi chưa đăng nhập.

- [ ] **3.7 Admin: đơn và lịch** *(cần 3.5, 3.6)*
  - Danh sách đơn, lọc theo trạng thái; xác nhận, từ chối, hủy
  - Xem lịch theo phòng; khóa và mở ngày; tạo đơn cho khách gọi điện

  *Xong khi:* mỗi thay đổi ghi lại ai làm, lúc nào; dùng được trên điện thoại.

- [ ] **3.8 Admin: phòng và giá** *(cần 3.6)*
  - Thêm, sửa, ẩn cơ sở và phòng; tải và sắp xếp ảnh; sửa giá
  - Cần chọn nơi lưu ảnh trước khi làm

  *Xong khi:* đổi giá không làm thay đổi đơn cũ; chỉ nhận đúng loại và dung lượng ảnh cho phép.

- [ ] **3.9 Thông báo** *(cần 3.5)*
  - Email cho admin khi có đơn mới, cho khách khi trạng thái đổi (email của khách là bắt buộc từ 2026-12-22, nên đây là kênh chính; cần quyết thêm cách báo đơn bị từ chối hoặc hết hạn)
  - Thông báo được ghi cùng lúc với đơn rồi gửi sau, nên dịch vụ email lỗi không làm mất đơn
  - Zalo làm sau, vì cần tài khoản Official Account

  *Xong khi:* tắt dịch vụ email thì đơn vẫn lưu, bật lại thì email được gửi.

- [ ] **3.10 Đồng bộ lịch Airbnb, Booking** *(chỉ làm nếu có bán ở đó, cần 3.3)*
  - Nhập và xuất lịch iCal. Lịch iCal có độ trễ, nên vẫn có thể trùng đơn giữa các kênh.

  *Xong khi:* ngày bán ở kênh khác tự khóa, trùng đơn thì admin được cảnh báo.
