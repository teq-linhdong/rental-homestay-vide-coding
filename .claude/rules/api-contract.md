---
paths:
  - "backend/openapi.yaml"
  - "backend/internal/api/**"
  - "backend/internal/handler/**"
  - "frontend/src/types/**"
  - "frontend/src/lib/api-client*"
  - "frontend/src/features/*/api/**"
---

# Hợp đồng API

- Sửa `backend/openapi.yaml` trước, rồi `make generate`, sau đó mới viết code. Commit hợp đồng và code sinh ra cùng nhau.
- Không viết tay kiểu request hay response đã có trong hợp đồng.
- API nghiệp vụ nằm dưới `/api/v1`, tên tài nguyên số nhiều: `/api/v1/rooms/{roomId}`.
- Trường JSON dùng `camelCase`. Mỗi operation có `operationId`.
- Mỗi response có `example` thực tế, vì Prism dùng chúng làm dữ liệu giả.
- Lỗi dùng `application/problem+json`. Không trả về lỗi SQL hay stack trace.
- Danh sách có thể dài phải phân trang.
- Không đổi hoặc xóa trường đang được dùng mà không sửa cả hai bên trong cùng PR.
