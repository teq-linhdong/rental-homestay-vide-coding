# Giai đoạn 1. Nền tảng

[Tổng quan](README.md) · [Giai đoạn 2 →](phase-2-static-frontend.md)

**Mục tiêu:** source sạch, lỗi bị chặn tự động. Phần ở máy đã xong.

- [x] **1.1** Cấu trúc source, luồng mẫu, lint, type, test, Docker, git hook, tài liệu
- [x] **1.2** Push lên GitHub và chạy CI lần đầu. *Xong khi:* job `ci-ok` đạt

  *Ghi chú:*

  - Ngày 21/12/2026 workflow `CI` chưa chạy lần nào dù đã active, cho đến khi bật lại Actions trong tab Actions của repo rồi push lại.
  - Lần chạy đầu trên PR 3 đỏ ở `frontend` vì `eslint` chạy trước `next typegen` nên không nhận kiểu `PageProps`; đã sửa bằng cách chạy `next typegen` trong script `lint`, sau đó `ci-ok` đạt.
- [x] **1.3** Bật branch protection cho `main`, bắt buộc `ci-ok`. *Xong khi:* một PR cố ý có lỗi không merge được

  *Hiện tại:*

  - Đã tạo ruleset `protect-main` (active) trên GitHub: chặn xóa và force push, bắt buộc PR, giải quyết hết thảo luận, bắt buộc `ci-ok` và nhánh phải cập nhật mới nhất.
  - `ci-ok` đã chạy được từ ngày 21/12/2026 (xem 1.2).
  - Còn thiếu: kiểm chứng bằng một PR cố ý có lỗi để xác nhận không merge được.
