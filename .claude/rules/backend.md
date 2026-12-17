---
paths:
  - "backend/**"
---

# Backend (Go)

## Phân lớp
`routes → handler → service → repository`, không đi tắt và không đi ngược. Lint kiểm tra điều này.

| Thư mục | Nhiệm vụ | Không được |
|---|---|---|
| `handler/` | Đọc request, gọi service, đổi kết quả và lỗi thành response | Chứa nghiệp vụ, gọi repository |
| `service/` | Nghiệp vụ | Biết HTTP, pgx |
| `repository/` | Truy cập dữ liệu, nơi duy nhất dùng pgx và code sqlc | Chứa nghiệp vụ, biết HTTP |
| `models/` | Kiểu dữ liệu và lỗi nghiệp vụ dùng chung giữa các lớp | Import lớp khác |
| `middleware/` | Xử lý chung trước và sau handler | Gọi thẳng repository |
| `problem/` | Tạo và gửi lỗi HTTP theo định dạng chung | Được service hay repository dùng |
| `app/` | Nối phụ thuộc của từng module trong `<module>_module.go` | Chứa nghiệp vụ |

- Mỗi module có một file ở mỗi lớp: `room_handler.go`, `room_service.go`, `room_repository.go`.
- Interface khai báo trong `interfaces.go` của `service/` và `repository/`. Lớp trên chỉ dùng interface, hàm khởi tạo trả về interface.
- Module cần dữ liệu của module khác thì gọi qua service của nó, không gọi repository của nó. Lint không kiểm tra được điều này, cần xem khi review.
- Không tạo package `utils`, `common` hay `helpers`. Hàm chỉ một module dùng thì để trong module đó; hàm dùng chung thì đặt vào package có tên nói rõ nội dung, như `requestid`.

## Gin
- Chỉ dùng trực tiếp Gin trong `routes/`, `middleware/` và `problem/`. Handler theo interface sinh từ hợp đồng, nhận `context.Context`, không nhận `*gin.Context`.
- Không khai báo route bằng tay. Thêm vào `openapi.yaml` rồi `make generate`.
- Không dùng `gin.Default()`, `gin.Logger` hay `gin.Recovery`; dự án có middleware riêng để log và lỗi theo định dạng chung.
- Không giữ context của request để dùng trong goroutine chạy sau khi request kết thúc, vì Gin tái sử dụng nó. Cần chạy nền thì lấy giá trị ra trước và tạo context riêng.

## Code
- Truyền `context.Context` làm tham số đầu tiên cho mọi hàm có I/O.
- Bọc lỗi bằng `%w` kèm ngữ cảnh. Service trả lỗi nghiệp vụ khai báo trong `models/`, handler đổi sang mã HTTP.
- Chỉ ghi log lỗi một lần, ở handler hoặc middleware, bằng `slog` kèm request ID.
- Không dùng biến toàn cục có thể thay đổi. Truyền phụ thuộc qua hàm khởi tạo.
- Không gọi `time.Now()` trực tiếp trong nghiệp vụ; truyền đồng hồ vào để test được.

## Database
- SQL viết trong `repository/queries/<module>.sql`. Không ghép chuỗi SQL.
- Không sửa migration đã merge, hãy tạo migration mới. Mỗi migration có cả `Up` và `Down`.
- Điều kiện luôn phải đúng, như không trùng lịch, phải được database đảm bảo, không chỉ kiểm tra trong code.
