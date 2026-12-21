# Giai đoạn 2 (tiếp). Chi tiết giao diện từng trang

[← Giai đoạn 2](phase-2-static-frontend.md) · [Tổng quan](README.md) · [Giai đoạn 3 →](phase-3-features.md)

Phần tiếp của [giai đoạn 2](phase-2-static-frontend.md), việc 2.10 đến 2.19. Việc 2.20 (deploy thử và duyệt) nằm ở file giai đoạn 2, làm sau khi xong các việc ở đây.

Làm **sau khi xong các việc 2.0 đến 2.9a**, trước khi deploy thử. Mỗi trang một việc, khoảng một PR. Mục đích: đi lại từng trang đã dựng ở 2.4 đến 2.9a, chỉnh chi tiết giao diện (khoảng cách, kiểu chữ, hình ảnh, trạng thái, chuyển động) cho khớp bản vẽ và đủ tinh tế để duyệt. Chỉ sửa giao diện, không đổi nghiệp vụ hay dữ liệu mock; yêu cầu đổi nghiệp vụ thì dừng và hỏi.

**Làm cho mỗi trang:**
- Đối chiếu bản vẽ trong [docs/ui](../ui/README.md) ở điện thoại (375px) và máy tính (1280px); trang chưa có bản vẽ thì vẽ bổ sung và duyệt bố cục trước khi sửa code.
- Rà đủ trạng thái: đang tải, trống, lỗi, ngày kín, dữ liệu dài, không có ảnh.
- Truy cập: dùng được bằng bàn phím, tương phản đạt, có nhãn cho trình đọc màn hình.
- Chụp lại ảnh ở `docs/ui/screenshots/` nếu bản vẽ đổi; cập nhật E2E nếu luồng đổi.

**Chi tiết cụ thể từng trang** (các điểm cần chỉnh) do bạn bổ sung vào dòng *Hiện tại* của việc đó trước khi bắt đầu; phần dưới chỉ liệt kê phạm vi.

- [ ] **2.10 Trang chủ** (`/`): Ô tìm (cơ sở, ngày, số khách, theo đêm/giờ), phòng nổi bật, khối "Các cơ sở", câu hỏi thường gặp, lời mời đặt phòng.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `home-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.11 Danh sách phòng** (`/phong`): Thanh tìm kiếm dính, bộ lọc giá và tiện nghi, sắp xếp, thẻ phòng, bảng trượt trên điện thoại, trạng thái đang tải, trống, lỗi.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `rooms-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.12 Chi tiết phòng** (`/phong/[slug]`): Thư viện ảnh, tiện nghi, nội quy, bản đồ cơ sở, lịch chọn ngày, khung giá và thanh đặt phòng trên điện thoại, phòng khác.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `room-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.13 Form đặt phòng** (`/dat-phong`): Bước 1 thông tin khách, bước 2 xem lại đơn, thông báo lỗi và trạng thái gửi.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `booking-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.14 Trang đã gửi yêu cầu** (`/dat-phong/da-gui/[ma]`): Mã đơn và nút sao chép, tóm tắt đơn, bước tiếp theo cho khách.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.15 Giới thiệu** (`/gioi-thieu`): Câu chuyện, cơ sở, điểm khác biệt, lời mời đặt phòng.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.16 Liên hệ** (`/lien-he`): Số điện thoại chung, địa chỉ và bản đồ từng cơ sở, cách liên hệ.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.17 Câu hỏi thường gặp** (`/cau-hoi-thuong-gap`): Danh sách câu hỏi, cách nhóm và mở/đóng, liên kết sang liên hệ.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.18 Chính sách hủy phòng** (`/chinh-sach/huy-phong`): Bố cục đọc dài, bảng mốc hủy, ghi chú bản nháp.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.19 Chính sách bảo mật** (`/chinh-sach/bao-mat`): Bố cục đọc dài, mục lục, ghi chú bản nháp.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.
