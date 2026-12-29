# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Happy Home: web giới thiệu và cho thuê phòng homestay (một chủ, nhiều cơ sở `branch`/`co-so`, mỗi cơ sở nhiều phòng). Go API + Next.js + Postgres. Tài liệu và comment của dự án viết bằng tiếng Việt.

## Đọc trước khi làm

- `docs/design.md`: quyết định và lý do. Yêu cầu trái với tài liệu thì nêu ra và hỏi trước; mục "Câu hỏi còn mở" không được tự trả lời, phải hỏi.
- `docs/plan/`: việc theo giai đoạn (mã như `2.5`). Hiện ở giai đoạn 2: frontend tĩnh với dữ liệu mock hardcode, chưa có API thật ngoài `health`.
- `.claude/rules/` (general, api-contract, backend, frontend, testing): quy định chi tiết, theo đường dẫn file. `.claude/skills/add-feature` là quy trình thêm tính năng, lấy `health` ở cả hai bên làm khuôn.
- `frontend/AGENTS.md`: Next.js 16 có thay đổi phá vỡ; đọc `frontend/node_modules/next/dist/docs/` trước khi viết code Next.

## Lệnh

Mọi thứ đi qua `make` ở thư mục gốc (công cụ Go được ghim phiên bản vào `.bin/`, `GOTOOLCHAIN` cố định trong Makefile).

```bash
make setup          # cài công cụ, thư viện, git hook, tạo .env
make dev            # Postgres + migrate + API + web (http://localhost:3000)
make dev-mock       # web với Prism mock API, không cần backend
make generate       # sinh code từ backend/openapi.yaml và SQL (sqlc)
make check          # generate-check + lint/build/test cả hai bên; chạy trước khi báo xong
make check-backend  # golangci-lint, go build, go test -race
make check-frontend # prettier, eslint, tsc, vitest, next build
make format         # tự sửa format/lint
make e2e            # Playwright trên bản Docker (WEB_PORT=3100 nếu 3000 bận)
```

Chạy một test:

```bash
cd backend && go test -race ./internal/service -run TestName
cd frontend && pnpm exec vitest run src/utils/date.test.ts -t "tên test"
```

Postgres local dùng cổng 5433.

## Kiến trúc

- **Go giữ toàn bộ nghiệp vụ**; Next.js không chạm database. Trình duyệt gọi `/api/*` cùng tên miền, Next rewrite sang Go (đích rewrite cố định lúc build). Trang cần SEO lấy dữ liệu bằng Server Component; TanStack Query chỉ cho phần tương tác ở client.
- **Hợp đồng API là nguồn sự thật**: `backend/openapi.yaml` → `make generate` sinh route/handler interface Go (`internal/api`, oapi-codegen), kiểu TypeScript (`frontend/src/types/api.gen.ts`), và code sqlc (`repository/db`) từ `repository/queries/*.sql`. Không sửa tay file sinh (`*.gen.*`, `db/`); `make generate-check` làm CI fail nếu lệch. Không khai báo route bằng tay.
- **Backend phân lớp** `routes → handler → service → repository`, không đi tắt/ngược (golangci-lint chặn). Mỗi module một file mỗi lớp (`room_handler.go`, ...), nối phụ thuộc ở `app/<module>_module.go`. Handler nhận `context.Context`, không nhận `*gin.Context`; Gin chỉ ở `routes/`, `middleware/`, `problem/`. Lỗi HTTP theo `application/problem+json`. Không có package `utils/common/helpers`. Lint không chặn được module này gọi repository của module khác: phải gọi qua service.
- **Frontend theo Bulletproof React**: import một chiều dùng chung (`components`, `lib`, `utils`...) → `features/*` → `app`; feature không import lẫn nhau, không barrel file, import bằng `@/`. Mọi lời gọi API qua `lib/api-client` trong `features/*/api/`; ở giai đoạn 2 các hàm `async` đó đọc mock từ `features/*/mocks/`. Bộ lọc/ngày/phân trang nằm trên URL. Giá và lịch trống do API quyết định, frontend không tự tính.
- **UI**: Tailwind 4 + shadcn/ui (`components/ui`, được sửa tay; thêm bằng `pnpm dlx shadcn@4.24.1 add`, không `shadcn init`). Chỉ dùng màu từ theme trong `globals.css`. Bản vẽ giao diện ở `docs/ui/`.

## Quy ước dữ liệu

- VND là số nguyên đồng. Ngày ở là `date` (`YYYY-MM-DD`), khoảng `[check_in, check_out)`; thuê theo giờ là một ngày, giờ tròn, `[start, start + hours)`, chung lịch với đơn đêm; đơn giờ tính giá combo rẻ nhất, combo đêm (`overnight`) là 21:00 đến 09:00 hôm sau. Mốc hệ thống `timestamptz` UTC, hiển thị `Asia/Ho_Chi_Minh`.
- Ngày tháng ở frontend qua `@/lib/dayjs`, `parseIsoDate`, `todayInVietnam()`; không import thẳng `dayjs`/`date-fns`. Biến môi trường đọc qua `config/env`; biến mới phải có trong `.env.example`.
- Ràng buộc luôn đúng (như không trùng lịch) phải do database đảm bảo. Không sửa migration đã merge.

## Quy trình git

- Conventional Commits, ví dụ `feat(booking): ...`. Không push thẳng `main`; không `--no-verify` hay tắt lint rule (nếu bắt buộc, chỉ tắt đúng dòng, ghi lý do).
- Xong mỗi mã việc/yêu cầu: cập nhật `docs/plan/`, `docs/design.md` và rules/skill nếu liên quan → `make check` đạt → `git add` → sub agent độc lập review file staged → OK thì commit ngay; chưa OK thì không commit, báo điểm cần sửa (chi tiết ở `.claude/rules/general.md`).
