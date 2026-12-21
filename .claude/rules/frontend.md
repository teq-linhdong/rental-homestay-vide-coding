---
paths:
  - "frontend/**"
---

# Frontend (Next.js, theo Bulletproof React)

## Ranh giới
Import một chiều: phần dùng chung → `features` → `app`.

- Phần dùng chung (`components`, `config`, `hooks`, `lib`, `types`, `utils`) không import từ `features` hay `app`.
- Tính năng không import lẫn nhau. Cần kết hợp thì ghép ở `app`.
- Component, hook và kiểu của một nghiệp vụ nằm trong tính năng của nó, kể cả khi nhiều nơi dùng. Nơi khác nhận qua props hoặc `children` từ `app`.
- Phần dùng chung không chứa nghiệp vụ cụ thể như phòng hay đặt phòng.
- Không tạo barrel file (`index.ts` gom export). Import thẳng file cần dùng.
- Dùng đường dẫn tuyệt đối `@/`.
- Tính năng chỉ tạo thư mục con khi cần: `api/`, `components/`, `hooks/`, `mocks/` (giai đoạn 2), `types/`, `utils/`.

## Component
- Mặc định là Server Component. Chỉ thêm `"use client"` ở component nhỏ nhất cần tương tác.
- File trong `app` chỉ ghép tính năng và khai báo metadata, không chứa logic.
- Code chỉ dành cho server phải `import "server-only"`.
- Tên file và thư mục dùng kebab-case, trừ tên do Next.js quy định như `[roomId]`.
- Dùng named export. Chỉ dùng default export ở file mà Next.js hoặc công cụ yêu cầu, như `page.tsx`, `layout.tsx`, file cấu hình.
- Truyền dữ liệu bằng props; qua nhiều tầng thì ghép bằng `children`. Chỉ tạo Context cho provider của thư viện hoặc nhóm component luôn đi cùng nhau.
- Prop nhận sự kiện đặt tên `onXxx`, hàm xử lý đặt tên `handleXxx`.

## Dữ liệu và state
- Mọi lời gọi API đi qua `lib/api-client` và nằm trong `features/*/api/`.
- Giai đoạn 2 chưa có API: dữ liệu mock hardcode nằm ở `features/*/mocks/`, chỉ được đọc qua hàm `async` trong `features/*/api/`; kiểu tạm ở `features/*/types/`. Chi tiết ở `docs/design.md` mục 11, "Dữ liệu mock hardcode".
- Nội dung cần SEO lấy ở server. TanStack Query chỉ dùng cho phần tương tác ở client.
- Bộ lọc, ngày và phân trang lưu trên URL.
- Logic ngày tháng dùng dayjs, import từ `@/lib/dayjs`, không import thẳng `dayjs` hay `date-fns`. Chọn khoảng ngày dùng `components/forms/date-range-picker`, chọn một ngày dùng `components/forms/date-picker`; giờ thuê theo giờ xử lý bằng `@/utils/hourly`; đổi giữa `Date` của lịch và chuỗi ngày bằng `toCalendarDate`, `toIsoDate`. Ngày `YYYY-MM-DD` đọc bằng `parseIsoDate`, so sánh theo `"day"`, không đổi sang `Date`. Hôm nay lấy bằng `todayInVietnam()`.
- Đọc biến môi trường qua `config/env`, không dùng `process.env` ở nơi khác.
- Giá, lịch trống và quyền do API quyết định. Frontend chỉ hiển thị, không tự tính lại.
- Giá trị tính được từ props hoặc state khác thì tính khi render, không lưu vào state.
- Không sao chép dữ liệu từ API sang `useState`. State còn lại đặt ở component cha gần nhất cần nó.
- `useEffect` chỉ để đồng bộ với hệ thống ngoài React, như API trình duyệt hay thư viện bản đồ. Không dùng để lấy dữ liệu hay phản ứng với thao tác của người dùng; việc sau đặt trong hàm xử lý sự kiện.
- Dữ liệu từ URL, form và storage được kiểm tra bằng Zod một lần ở nơi nhận, sau đó chỉ dùng kiểu đã kiểm tra. Response của API dùng kiểu sinh từ hợp đồng, không viết lại schema.

## TypeScript
- Không dùng `any` và không ép kiểu để né lỗi. Dữ liệu chưa rõ dùng `unknown` rồi kiểm tra.
- Khai báo kiểu bằng `type`. Chỉ dùng `interface` khi cần mở rộng kiểu của thư viện.
- Dữ liệu có nhiều trạng thái thì dùng discriminated union, không dùng nhiều trường tùy chọn phụ thuộc nhau.
- "Không có" là `null` hoặc `undefined`, không phải `""`. Riêng giá trị đang nhập trong form được dùng `""`.
- Boolean bắt đầu bằng `is`, `has`, `can` hoặc `should`, trừ prop theo tên của HTML hay thư viện như `disabled`, `asChild`.

## Giao diện
- Làm đủ trạng thái đang tải, trống và lỗi.
- Thiết kế cho điện thoại trước.
- Dùng đúng thẻ HTML, có nhãn cho ô nhập, dùng được bằng bàn phím.
- Ảnh dùng `next/image` và có `alt`.
- Dựng giao diện bằng Tailwind CSS 4 và shadcn/ui. Thứ tự ưu tiên: component có sẵn trong `components/ui` → thêm từ shadcn bằng `pnpm dlx shadcn@4.24.1 add <tên>` (chạy trong `frontend/`) → tự viết bằng Tailwind khi shadcn không có.
- Không chạy `shadcn init`. Sau khi `add`: chạy `pnpm eslint src --fix` và `pnpm format`, đổi `from "cn"` thành `@/utils/cn` và gỡ gói `cn`, ghim phiên bản thư viện mới, xem diff `app/globals.css`, chữ tiếng Việt, chỉ dùng màu theme. Ghi phần đã chỉnh ở dòng đầu file. Icon dùng `lucide-react`. `accent` của dự án là màu nhấn, không dùng làm nền hover như mặc định của shadcn. Chi tiết ở `docs/design.md` mục 11, "Thư viện giao diện".
- Chỉ dùng màu từ theme, như `bg-primary`. Không viết mã màu hay màu có sẵn của Tailwind như `bg-red-500`. Cần màu mới thì thêm biến vào `app/globals.css`.
