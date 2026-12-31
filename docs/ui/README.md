# Bản thiết kế giao diện

Bản lưu của việc 2.2, đã duyệt ngày 2026-12-18. Cập nhật cùng ngày cho bố cục danh sách phòng mới và nhiều cơ sở: trang chủ, danh sách phòng và sơ đồ trang. Lý do các quyết định nằm ở [design.md mục 11](../design.md#11-giao-diện).

Mỗi trang là một file HTML tĩnh, mở thẳng bằng trình duyệt, không cần cài gì. Các trang liên kết với nhau như trang thật. Ảnh chụp trong `screenshots/` để xem nhanh trên GitHub.

| Trang | Máy tính | Điện thoại |
|---|---|---|
| Trang chủ | [HTML](home-desktop.html) · [ảnh](screenshots/home-desktop.png) | [HTML](home-mobile.html) · [ảnh](screenshots/home-mobile.png) |
| Danh sách phòng | [HTML](rooms-desktop.html) · [ảnh](screenshots/rooms-desktop.png) | [HTML](rooms-mobile.html) · [ảnh](screenshots/rooms-mobile.png) |
| Chi tiết phòng | [HTML](room-desktop.html) · [ảnh](screenshots/room-desktop.png) | [HTML](room-mobile.html) · [ảnh](screenshots/room-mobile.png) |
| Xem ảnh phòng toàn màn hình (vẽ và duyệt 2026-12-26; canvas có `RoomLightbox`, `RoomLightboxMobile`) | [HTML](room-lightbox.html) (máy tính, điện thoại, ô +N) | cùng file |
| Đặt phòng | [HTML](booking-desktop.html) · [ảnh](screenshots/booking-desktop.png) | [HTML](booking-mobile.html) · [ảnh](screenshots/booking-mobile.png) |
| Giới thiệu | [HTML](about-desktop.html) · [ảnh](screenshots/about-desktop.png) | [HTML](about-mobile.html) · [ảnh](screenshots/about-mobile.png) |
| Liên hệ | [HTML](contact-desktop.html) | [HTML](contact-mobile.html) |
| Câu hỏi thường gặp | [HTML](faq-desktop.html) | [HTML](faq-mobile.html) |
| Chính sách hủy phòng (bản nháp, chờ duyệt bố cục) | [HTML](refund-policy-desktop.html) | [HTML](refund-policy-mobile.html) |
| Chính sách bảo mật (bản nháp, chờ duyệt bố cục, việc 2.19) | [HTML](privacy-policy-desktop.html) | [HTML](privacy-policy-mobile.html) |
| Sơ đồ trang và theme | [HTML](foundations.html) · [ảnh](screenshots/foundations.png) | |
| Quản trị: đăng nhập, đơn, chi tiết đơn, lịch, phòng và giá (đã duyệt 2026-12-24, có tab Đã từ chối và nhãn lý do cập nhật 2026-12-24; phòng và giá chỉnh 2026-12-24: bảng toàn chiều rộng, sửa trong hộp thoại, bảng điện thoại chữ nhỏ cuộn trong khung; canvas có đăng nhập, đơn, lịch, phòng và giá, tab Ảnh; đã làm đăng nhập, đơn, lịch (khóa cả ngày) và phòng và giá, gồm tab Ảnh; việc 3.8–3.11; thêm 2026-12-30: ô chọn cơ sở ngay trên bảng phòng của màn phòng và giá để lọc bảng, canvas đã cập nhật) | [HTML](admin-desktop.html) (5 màn hình trong một file); [HTML](admin-3-9.html) (3 màn bổ sung việc 3.9, duyệt 2026-12-24); [HTML](admin-calendar-filter.html) (lọc lịch phòng theo trạng thái, máy tính và điện thoại, duyệt 2026-12-31); [HTML](admin-3-11-images.html) (tab Ảnh trong hộp thoại sửa phòng, máy tính, điện thoại, các trạng thái và cảnh báo khi còn ảnh chưa tải lên (mục D), duyệt 2026-12-26) | [HTML](admin-mobile.html) (5 màn hình trong một file) |

## Đặt theo ngày và combo (duyệt 2026-12-29)

Thay phần chọn "Theo đêm / Theo giờ" trong các bản vẽ ở bảng trên bằng "Theo ngày / Combo". Lý do ở [design.md mục 11](../design.md#đặt-theo-ngày-và-theo-combo-chốt-2026-12-29-thay-cách-đặt-theo-giờ).

- [room-combo.html](room-combo.html): các trạng thái của khung giá, bảng trượt điện thoại, ô tìm kiếm và ô giá trong quản trị.
- [room-combo-desktop.html](room-combo-desktop.html), [home-combo-desktop.html](home-combo-desktop.html), [rooms-combo-desktop.html](rooms-combo-desktop.html): trọn trang trên máy tính.
- Canvas: các artboard trang chủ, danh sách, chi tiết phòng và sửa phòng được cập nhật theo.
- [room-combo-3h6h.html](room-combo-3h6h.html) (duyệt 2026-12-30, việc 3.13): thêm combo 3h, 6h, mỗi phòng bán gói riêng, phòng chỉ đặt theo ngày. Canvas: artboard `ComboShort` và hộp thoại sửa phòng.
- [room-type.html](room-type.html) (duyệt 2026-12-30, việc 3.15): nhãn loại phòng trên thẻ và trang chi tiết, ô chọn loại trong form thêm và sửa phòng. Canvas: artboard `RoomType`, `AdminAddRoom`, `AdminRoomEdit`.
- [room-type-filter.html](room-type-filter.html) (duyệt 2026-12-30, việc 3.16): lọc theo loại phòng ở trang danh sách, khối "Loại phòng" trong cột bộ lọc và nút "Loại" trên điện thoại. Canvas: artboard `Rooms`, `RoomsMobile`.

## Trạng thái chờ dữ liệu (duyệt 2026-12-30)

[loading-states.html](loading-states.html): spinner ở trang quản trị, dòng tính giá, nút đang gửi và hai ô chọn phòng; trang chủ, danh sách và chi tiết phòng giữ khung xám. Canvas: artboard `LoadingStates`.

## Lưu ý

- Trang chủ, mục “Phòng nổi bật” (chốt 2026-12-30): hiện tối đa 6 thẻ theo thứ tự hiển thị của phòng (máy tính hai hàng ba thẻ). Bản vẽ chỉ minh họa vài thẻ.
- Chi tiết phòng (việc 3.7): khung giá máy tính có ba dòng trạng thái giá (đang tính, khoảng vừa có khách, lỗi), vẽ trong `room-desktop.html` và artboard `Room` của canvas. Bản điện thoại không có dòng này vì thanh đặt phòng dưới màn hình chỉ hiện giá, không hiện trạng thái báo giá.
- Chi tiết phòng, mục "Tiện nghi trong phòng" (duyệt 2026-12-30): mỗi tiện nghi có một icon riêng thay cho dấu tích; tiện nghi chưa gán icon vẫn hiện dấu tích. Nhãn tiện nghi dưới tên phòng không có icon. Đã vẽ ở `room-desktop.html`, `room-combo-desktop.html`, `room-mobile.html` và artboard của canvas; ảnh trong `screenshots/` chưa chụp lại.
- Danh sách phòng có thanh phân trang (cập nhật 2026-12-21): tối đa 8 phòng mỗi trang trên mọi thiết bị. Bản vẽ chỉ minh họa vài thẻ phòng và thanh phân trang ở trang 2/4, không vẽ đủ 8 thẻ.
- Trang Giới thiệu (thêm 2026-12-22) có chuyển động giữa các khối, mở file HTML và cuộn để xem: ảnh nền hero phóng chậm, mỗi khối hiện dần khi cuộn tới (trượt từ trái hoặc phải, hiện lên, phóng nhẹ), thẻ cùng hàng hiện lệch nhau 120ms, gạch xanh dưới tiêu đề vẽ dần. Con số hiện thẳng, không chạy đếm. Khách bật giảm chuyển động hoặc không có JS thì mọi khối hiện ngay. Ảnh chụp là trạng thái sau khi đã hiện hết. Khối con số là một dải xanh đậm có vạch ngăn, khối "Điều chúng tôi chú trọng" là danh sách có biểu tượng riêng từng mục (vẽ lại 2026-12-22 cho khớp code). Bố cục tham khảo cấu trúc trang giới thiệu của một homestay khác; chữ là chỗ giữ chỗ của Happy Home.
- Trang Liên hệ (thêm 2026-12-22) khớp với code đã làm ở việc 2.16: khối số điện thoại nền xanh, ba thẻ cơ sở (bản đồ là ô xám chờ, không phải iframe thật), lời mời đặt phòng. Bản vẽ đã bỏ nút Zalo vì chưa có số Zalo. Chưa có ảnh chụp trong `screenshots/`. Bản gốc trên canvas có hai artboard `Contact` và `ContactMobile`.
- Mỗi lần cập nhật giao diện (bản vẽ hoặc code trang) thì sửa cả file này và mục 11 của [design.md](../design.md#11-giao-diện) trong cùng commit, để tài liệu đồng nhất với nhau.
- Trang Câu hỏi thường gặp (vẽ 2026-12-22, đã duyệt bố cục cùng ngày và code theo bản vẽ ở việc 2.17): câu hỏi chia ba nhóm, máy tính có cột nhóm bên trái, điện thoại có dải nút nhóm cuộn ngang, câu đầu tiên mở sẵn, cuối trang là khối dẫn sang liên hệ. Chưa có ảnh chụp trong `screenshots/`.
- Quản trị, lịch phòng (cập nhật 2026-12-29, sửa lỗi che đơn theo giờ): một ô ngày hiện mọi đơn và khóa phủ ngày đó, xếp dọc theo giờ bắt đầu; lượt trong ngày ghi khung giờ ở dòng trên, mã đơn (hoặc “Đã khóa”) ở dòng dưới, không ngắt giữa mã. Đã vẽ ở hàng `P.301 (giờ)` trong [admin-desktop.html](admin-desktop.html) và artboard `AdminCalendar` của canvas.
- Quản trị, lịch phòng (duyệt 2026-12-31): hàng nút lọc Đã xác nhận, Chờ duyệt, Đã khóa, Trống nằm trên lưới, thay dòng chú thích màu; có nút “Bỏ lọc” khi đang lọc. Chỉ hiện phòng khớp trong tuần đang xem (“Trống”: còn ít nhất một ngày trống), mục khác trạng thái làm mờ; không phòng nào khớp thì báo một dòng thay cho lưới. Điện thoại: nút xuống dòng, lưới cuộn ngang. Vẽ ở [admin-calendar-filter.html](admin-calendar-filter.html) và artboard `AdminCalendar`, `AdminCalendarFilter` của canvas; [admin-desktop.html](admin-desktop.html) và [admin-mobile.html](admin-mobile.html) còn vẽ dòng chú thích cũ.
- Quản trị (cập nhật 2026-12-25): chi tiết đơn báo kết quả mỗi thao tác bằng toast (xanh khi thành công, đỏ khi lỗi), cùng kiểu với form phòng; không còn dòng thông báo nội tuyến. Bản vẽ [admin-desktop.html](admin-desktop.html) và [admin-mobile.html](admin-mobile.html) và canvas có toast lỗi mẫu trên màn chi tiết đơn (trạng thái 409).
- Quản trị (cập nhật 2026-12-24): thanh tiêu đề của đơn và lịch có dropdown cơ sở (đơn mặc định là tất cả cơ sở). Form khóa ngày có thêm cơ sở (lọc danh sách phòng) và lý do; khung giờ đã bỏ khỏi bản vẽ vì chưa làm. Mục tạo đơn cho khách gọi điện ghi rõ "(chưa làm)". Bản vẽ điện thoại đổi thanh điều hướng: thay vì thanh dưới, mục điều hướng nằm ở đầu trang (logo, đăng xuất, hàng mục cuộn ngang) trên mọi màn quản trị trừ đăng nhập. Thanh bên máy tính có nút thu gọn còn biểu tượng; trạng thái thu gọn chưa được vẽ.
- Đây là bản vẽ, không phải code chạy thật. Chữ trong `[ngoặc vuông]` là chỗ chờ nội dung thật. Ô xám là chỗ cho ảnh.
- Màu trong bản vẽ viết thẳng mã hex. Code dùng biến theme trong `frontend/src/app/globals.css`. Khi đổi màu, sửa cả hai nơi và bảng màu ở design.md.
- Bản gốc để chỉnh sửa trực quan là canvas trên Claude (link ở design.md mục 11). Mỗi lần đổi giao diện, cập nhật cùng lúc cả file HTML ở đây và artboard tương ứng trong canvas: Liên hệ và Câu hỏi thường gặp (`Contact`, `ContactMobile`, `Faq`, `FaqMobile`) đã được đưa vào canvas ngày 2026-12-22. Chính sách hủy phòng (`RefundPolicy`, `RefundPolicyMobile`, việc 2.18) cũng đã vào canvas cùng ngày. Artboard trong canvas là file `.dc.html` cùng nội dung, chỉ đổi phần bọc để canvas đọc được (`x-dc`, script `DCLogic`, liên kết sang tên file canvas). Sau khi sửa canvas, xuất lại các file ở đây và chụp lại ảnh.
- Bản đồ (2026-12-30): các ô "Bản đồ" ở trang chủ, Liên hệ và chi tiết phòng là iframe Google Maps trong code, ghim theo toạ độ, thiếu toạ độ thì theo địa chỉ cơ sở. Bố cục không đổi nên bản vẽ và canvas giữ nguyên ô giữ chỗ.
