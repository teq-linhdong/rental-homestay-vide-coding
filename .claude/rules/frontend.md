---
paths:
  - "frontend/**"
---

# Frontend (Next.js, theo Bulletproof React)

## Ranh giới
Import một chiều: phần dùng chung → `features` → `app`.

- Phần dùng chung (`components`, `config`, `hooks`, `lib`, `types`, `utils`) không import từ `features` hay `app`.
- Tính năng không import lẫn nhau. Cần kết hợp thì ghép ở `app`.
- Không tạo barrel file (`index.ts` gom export). Import thẳng file cần dùng.
- Dùng đường dẫn tuyệt đối `@/`.
- Tính năng chỉ tạo thư mục con khi cần: `api/`, `components/`, `hooks/`, `types/`, `utils/`.

## Component
- Mặc định là Server Component. Chỉ thêm `"use client"` ở component nhỏ nhất cần tương tác.
- File trong `app` chỉ ghép tính năng và khai báo metadata, không chứa logic.
- Code chỉ dành cho server phải `import "server-only"`.
- Tên file và thư mục dùng kebab-case, trừ tên do Next.js quy định như `[roomId]`.

## Dữ liệu và state
- Mọi lời gọi API đi qua `lib/api-client` và nằm trong `features/*/api/`.
- Nội dung cần SEO lấy ở server. TanStack Query chỉ dùng cho phần tương tác ở client.
- Bộ lọc, ngày và phân trang lưu trên URL.
- Đọc biến môi trường qua `config/env`, không dùng `process.env` ở nơi khác.

## TypeScript
- Không dùng `any` và không ép kiểu để né lỗi. Dữ liệu chưa rõ dùng `unknown` rồi kiểm tra.

## Giao diện
- Làm đủ trạng thái đang tải, trống và lỗi.
- Thiết kế cho điện thoại trước.
- Dùng đúng thẻ HTML, có nhãn cho ô nhập, dùng được bằng bàn phím.
- Ảnh dùng `next/image` và có `alt`.
- Dùng component trong `components/ui` và màu từ theme trước khi tự viết mới.
