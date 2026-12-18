---
name: add-feature
description: Quy trình thêm hoặc mở rộng một tính năng trong Happy Home, đi từ hợp đồng API, database, backend Go đến frontend Next.js và test. Dùng khi cần thêm endpoint, bảng, trang hoặc một tính năng như phòng, lịch trống, đặt phòng, quản trị. Không dùng cho sửa lỗi nhỏ, chỉnh giao diện đơn lẻ hay thay đổi cấu hình.
---

# Thêm tính năng

Làm trọn một tính năng nhỏ từ đầu đến cuối, rồi mới sang tính năng tiếp theo. Lấy `health` ở cả hai bên làm khuôn.

Các quy định chi tiết nằm ở `.claude/rules/`. Đọc file tương ứng trước khi sửa mỗi phần.

## 0. Chuẩn bị

1. Kiểm tra `backend/internal/service/health_service.go` và `frontend/src/features/health` đã tồn tại. Nếu chưa, giai đoạn 1 chưa xong: dừng lại và báo người dùng.
2. Đọc `docs/design.md`, nhất là "Câu hỏi còn mở". Nếu tính năng phụ thuộc vào câu chưa chốt, hỏi trước khi làm.
3. Nêu ngắn gọn: người dùng làm được gì, phần nào không làm, tiêu chí hoàn thành.
4. Xác định phạm vi theo giai đoạn:
   - **Giai đoạn 2:** chỉ làm frontend (bước 4, 5) với dữ liệu mock hardcode, theo quy ước "Dữ liệu mock hardcode" ở `docs/design.md` mục 11. Chưa sửa `openapi.yaml`.
   - **Giai đoạn 3:** làm tất cả các bước.

## 1. Hợp đồng API

1. Thêm endpoint, schema, lỗi và `example` vào `backend/openapi.yaml`.
2. Chạy `make generate`.

Nếu tính năng có nhiều cách thiết kế API, cho người dùng xem hợp đồng trước khi đi tiếp.

## 2. Database

Bỏ qua nếu không đổi dữ liệu.

1. Tạo migration mới trong `backend/migrations/`, có `Up` và `Down`.
2. Đặt ràng buộc ở database: khóa ngoại, `NOT NULL`, `CHECK`, `UNIQUE`, exclusion constraint.
3. Thêm index cho truy vấn thật sự cần.
4. Viết truy vấn trong `backend/internal/repository/queries/<module>.sql`, chạy `make generate`.

## 3. Backend

1. Trong `backend/internal/`, thêm kiểu và lỗi vào `models/`, rồi viết `repository/<module>_repository.go`, `service/<module>_service.go`, `handler/<module>_handler.go`. Khai báo interface trong `interfaces.go` của `repository/` và `service/`.
2. Viết test cùng lúc với từng lớp.
3. Tạo `app/<module>_module.go`, nhúng handler mới vào `handler.Handlers` và nối trong `app.New`. Route đã có sẵn từ bước 1.

## 4. Frontend

1. Tạo `frontend/src/features/<tính-năng>/`, chỉ gồm thư mục con cần dùng.
2. Viết hàm gọi API trong `api/`, dùng kiểu được sinh ra.
3. Viết component bằng Tailwind và shadcn/ui, đủ trạng thái đang tải, trống và lỗi. Thiếu component cơ bản thì thêm từ shadcn theo `.claude/rules/frontend.md`, không tự viết lại.
4. Ghép vào route trong `app/`, thêm metadata cho trang công khai.

## 5. Kiểm tra

1. Chạy `make check`.
2. Chạy ứng dụng và tự thử luồng chính, một ca lỗi, và màn hình điện thoại.
3. Thêm E2E nếu đây là luồng quan trọng của khách.
4. Cập nhật `docs/design.md` nếu có quyết định mới.

## Báo cáo

Nói rõ: đã làm được gì, đã kiểm tra bằng cách nào, phần nào chưa làm hoặc chưa kiểm tra được.
