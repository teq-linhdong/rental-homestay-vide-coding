---
paths:
  - "backend/**/*.go"
  - "frontend/src/**/*.{ts,tsx}"
  - "frontend/e2e/**"
---

# Test

- Test hành vi, không test chi tiết cài đặt. Tên test nói rõ tình huống và kết quả.
- Sửa lỗi thì viết test tái hiện lỗi trước.
- Test không phụ thuộc thứ tự chạy, giờ hiện tại hay mạng bên ngoài.
- Không dùng `sleep` để chờ; chờ theo điều kiện.

## Chọn loại test

| Cần kiểm tra | Dùng |
|---|---|
| Nghiệp vụ Go | Unit test dạng bảng, repository giả |
| Truy vấn, constraint, migration | Testcontainers với Postgres thật, không mock database |
| Handler | `httptest`, kiểm tra mã trạng thái và nội dung |
| Component client, hook | Vitest, Testing Library, MSW |
| Server Component bất đồng bộ | Playwright, vì Vitest chưa hỗ trợ |
| Luồng quan trọng của khách | Playwright, giữ số lượng ít |

- Tìm phần tử theo vai trò hoặc nhãn, hạn chế `data-testid`.
- Giá và đặt phòng phải có ca biên: khách mới nhận phòng đúng ngày khách cũ trả, qua tháng, qua năm, hai yêu cầu đặt cùng lúc.
