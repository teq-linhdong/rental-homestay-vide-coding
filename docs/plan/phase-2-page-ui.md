# Giai đoạn 2 (tiếp). Chi tiết giao diện từng trang

[← Giai đoạn 2](phase-2-static-frontend.md) · [Tổng quan](README.md) · [Giai đoạn 3 →](phase-3-features.md)

Phần tiếp của [giai đoạn 2](phase-2-static-frontend.md), việc 2.10 đến 2.19. Việc 2.20 (deploy thử và duyệt) nằm ở file giai đoạn 2, làm sau khi xong các việc ở đây.

- Làm **sau khi xong các việc 2.0 đến 2.9a**, trước khi deploy thử.
- Mỗi trang một việc, khoảng một PR.
- Mục đích: đi lại từng trang đã dựng ở 2.4 đến 2.9a, chỉnh chi tiết giao diện (khoảng cách, kiểu chữ, hình ảnh, trạng thái, chuyển động) cho khớp bản vẽ và đủ tinh tế để duyệt.
- Chỉ sửa giao diện, không đổi nghiệp vụ hay dữ liệu mock; yêu cầu đổi nghiệp vụ thì dừng và hỏi.

**Làm cho mỗi trang:**
- Đối chiếu bản vẽ trong [docs/ui](../ui/README.md) ở điện thoại (375px) và máy tính (1280px); trang chưa có bản vẽ thì vẽ bổ sung và duyệt bố cục trước khi sửa code.
- Rà đủ trạng thái: đang tải, trống, lỗi, ngày kín, dữ liệu dài, không có ảnh.
- Truy cập: dùng được bằng bàn phím, tương phản đạt, có nhãn cho trình đọc màn hình.
- Chụp lại ảnh ở `docs/ui/screenshots/` nếu bản vẽ đổi; cập nhật E2E nếu luồng đổi.

Mỗi việc có một file riêng trong [phase-2-pages/](phase-2-pages/), gồm phạm vi, các điểm cần chỉnh (bạn bổ sung trước khi bắt đầu), tiêu chí xong và dòng *Hiện tại*. Đánh dấu `[x]` ở file của việc khi PR được merge.

| Việc | Trang | Đường dẫn |
|---|---|---|
| [2.10](phase-2-pages/2.10-trang-chu.md) | Trang chủ | `/` |
| [2.11](phase-2-pages/2.11-danh-sach-phong.md) | Danh sách phòng | `/phong` |
| [2.12](phase-2-pages/2.12-chi-tiet-phong.md) | Chi tiết phòng | `/phong/[slug]` |
| [2.13](phase-2-pages/2.13-form-dat-phong.md) | Form đặt phòng | `/dat-phong` |
| [2.14](phase-2-pages/2.14-da-gui.md) | Trang đã gửi yêu cầu | `/dat-phong/da-gui/[ma]` |
| [2.15](phase-2-pages/2.15-gioi-thieu.md) | Giới thiệu | `/gioi-thieu` |
| [2.16](phase-2-pages/2.16-lien-he.md) | Liên hệ | `/lien-he` |
| [2.17](phase-2-pages/2.17-cau-hoi-thuong-gap.md) | Câu hỏi thường gặp | `/cau-hoi-thuong-gap` |
| [2.18](phase-2-pages/2.18-chinh-sach-huy-phong.md) | Chính sách hủy phòng | `/chinh-sach/huy-phong` |
| [2.19](phase-2-pages/2.19-chinh-sach-bao-mat.md) | Chính sách bảo mật | `/chinh-sach/bao-mat` |
