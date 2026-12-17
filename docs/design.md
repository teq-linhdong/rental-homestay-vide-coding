# Happy Home: Design Doc

- **Cập nhật:** 2026-12-17
- **Trạng thái:** giai đoạn 1 đã dựng xong ở máy, CI chưa chạy trên GitHub
- **Phạm vi chi tiết:** giai đoạn 1. Các giai đoạn sau mới ở mức định hướng.

Tài liệu này ghi **quyết định và lý do**. Quy định khi viết code nằm ở `.claude/rules/`, còn các bước thêm một tính năng nằm ở `.claude/skills/add-feature/`.

## 1. Mục tiêu

Happy Home là trang web giới thiệu và cho thuê phòng homestay của **một chủ, nhiều phòng** (chốt ngày 2026-12-17). Hệ thống chỉ có khách và admin, không có vai trò chủ nhà, duyệt tin, hoa hồng hay đối soát.

Giai đoạn 1 tạo một source base sạch, có lint, type và test chặn lỗi tự động, để các giai đoạn sau chỉ cần làm theo khuôn có sẵn.

**Ngoài phạm vi giai đoạn 1:** bảng nghiệp vụ, giao diện thật, đăng nhập, thanh toán, deploy.

## 2. Lộ trình

| Giai đoạn | Nội dung | Xong khi |
|---|---|---|
| 1. Nền tảng | Cấu trúc source, lint, type, test, CI | Đạt mục 9 |
| 2. Frontend tĩnh | Các trang phía khách, chạy với API giả | Giao diện được duyệt trên điện thoại và máy tính; có bản deploy thử |
| 3. Tính năng | Làm trọn từng tính năng từ DB, API đến giao diện | Từng tính năng chạy với dữ liệu thật và có test |
| 4. Ra mắt (đề xuất thêm) | Tên miền, sao lưu, theo dõi lỗi, rà soát bảo mật | Trang chạy thật |

Thứ tự trong giai đoạn 3: danh sách và chi tiết phòng → lịch trống và giá → đặt phòng → quản trị → thông báo.

## 3. Kiến trúc

```text
Trình duyệt ── /api/* ──> Next.js (rewrite) ──┐
                                              ├──> Go API ──> Postgres
Server Component ── gọi nội bộ ───────────────┘
```

- **Go giữ toàn bộ nghiệp vụ.** Next.js không truy cập database.
- **Trình duyệt gọi API qua cùng tên miền**, nên không cần CORS và cookie đăng nhập đơn giản hơn.
- **Trang cần SEO lấy dữ liệu bằng Server Component.** TanStack Query chỉ dùng cho phần tương tác ở client.
- **Lưu ý:** đích của rewrite được cố định lúc build. Nếu muốn dùng một Docker image cho nhiều môi trường, giai đoạn 4 cần chuyển việc này sang reverse proxy.

**Backend chia theo lớp:** `routes → handler → service → repository`. Cấu trúc do chủ dự án chọn (2026-12-17), thay cho cách chia theo tính năng. `app` nối các module lại với nhau.

Điểm điều chỉnh so với cấu trúc tham khảo:

- **Route sinh từ `openapi.yaml`**, nên không có file route riêng cho từng module. Nhờ vậy, API luôn khớp với kiểu mà frontend dùng.
- **Log ghi ra stdout**, không ghi file. `internal/logs` chứa code tạo logger. Container bị thay thì file log mất theo, còn stdout được nền tảng deploy thu thập.
- **Có thêm** `api` (code sinh từ hợp đồng), `database` (kết nối, migration) và `cmd/migrate`.
- **Không có `utils`.** Nội dung của nó được tách thành `problem` và `requestid`, để logger và service không phụ thuộc gián tiếp vào Gin.
- **Chưa tạo** `validation` và `middleware/auth.go`. Chúng được thêm cùng endpoint đầu tiên nhận dữ liệu và chức năng đăng nhập admin.

**Gin chỉ nằm ở** `routes`, `middleware`, `problem` và code sinh từ hợp đồng. Handler nhận `context.Context` và kiểu từ hợp đồng. `ContextWithFallback` phải luôn bật: thiếu nó, khách ngắt kết nối không hủy được truy vấn database.

**Đánh đổi:** các tính năng nằm chung package trong mỗi lớp, nên lint chặn được import sai lớp nhưng không chặn được tính năng này gọi thẳng vào tính năng kia. Việc đó phải xem khi review.

## 4. Cấu trúc repo

Một repo GitHub, source nằm trong `backend/` và `frontend/`. Thư mục gốc chỉ chứa cấu hình dùng chung.

```text
happy-home/
├── backend/
│   ├── cmd/
│   │   ├── api/               # khởi chạy API
│   │   └── migrate/           # áp dụng migration rồi thoát
│   ├── internal/
│   │   ├── app/               # app.go, server.go, <module>_module.go
│   │   ├── api/               # code sinh từ openapi.yaml
│   │   ├── config/            # đọc biến môi trường
│   │   ├── database/          # kết nối, chạy migration
│   │   ├── handler/           # handler.go, <module>_handler.go
│   │   ├── logs/              # tạo logger
│   │   ├── middleware/        # request_id, logger, recovery
│   │   ├── models/            # kiểu dữ liệu, lỗi nghiệp vụ
│   │   ├── problem/           # lỗi HTTP theo định dạng chung
│   │   ├── repository/        # interfaces.go, <module>_repository.go
│   │   │   ├── queries/       # <module>.sql
│   │   │   └── db/            # code sinh từ sqlc
│   │   ├── requestid/         # mã của từng request
│   │   ├── routes/            # router, gắn middleware
│   │   └── service/           # interfaces.go, <module>_service.go
│   ├── migrations/
│   ├── openapi.yaml           # hợp đồng API
│   ├── oapi-codegen.yaml
│   ├── sqlc.yaml
│   ├── .golangci.yml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/               # route, layout, provider
│   │   ├── components/        # ui/, layouts/, errors/
│   │   ├── config/            # env, đường dẫn
│   │   ├── features/health/   # tính năng mẫu: api/, components/
│   │   ├── hooks/             # tạo khi có hook dùng chung đầu tiên
│   │   ├── lib/               # api-client, react-query
│   │   ├── testing/           # setup, MSW
│   │   ├── types/             # gồm kiểu sinh từ openapi.yaml
│   │   └── utils/
│   ├── e2e/
│   ├── eslint.config.mjs
│   └── Dockerfile
├── docs/design.md
├── .claude/                   # rules, skills
├── .github/workflows/
├── .env.example
├── compose.yaml
├── lefthook.yml
├── Makefile
└── README.md
```

Frontend theo [Bulletproof React](https://github.com/alan2207/bulletproof-react). Điểm khác so với bản gốc: ưu tiên Server Component, và dùng lefthook thay Husky vì repo có cả Go.

## 5. Công nghệ

Phiên bản được tra ngày 2026-12-17 và đã ghim trong repo.

| Phần | Lựa chọn | Lý do |
|---|---|---|
| Runtime | Go 1.27, Node 24 | Bản còn được hỗ trợ dài |
| **pnpm** | **11, chưa dùng 12** | pnpm 10 cài sẵn trên máy không tự chuyển lên 12 được, nhưng chuyển lên 11 được |
| Web | Next.js 16, React 19, Tailwind 4, shadcn/ui | App Router; component nằm trong repo nên dễ sửa |
| Dữ liệu ở client | TanStack Query 5, Zod 4 | Cache dữ liệu API; kiểm tra env và form |
| **TypeScript** | **5.9, chưa dùng 7.0** | `openapi-typescript` cần `5.x`, `typescript-eslint` cần `<6.1` |
| **ESLint** | **9, chưa dùng 10** | `import`, `react` và `jsx-a11y` chưa khai báo hỗ trợ bản 10 |
| HTTP | Gin 1.12 | Theo lựa chọn của chủ dự án (2026-12-17, thay cho chi); phổ biến, nhiều tài liệu |
| Database | Postgres, pgx, sqlc | Viết SQL thật, có kiểm tra kiểu; hợp với truy vấn khoảng ngày |
| Migration | goose | File SQL đơn giản |
| Sinh code API | oapi-codegen, openapi-typescript | Hai bên dùng chung một hợp đồng |

Chưa dùng Redis, message queue, Kubernetes, Turborepo, Storybook, Zustand vì chưa có nhu cầu cụ thể. React Hook Form được thêm khi làm form đầu tiên.

## 6. Hợp đồng API

`backend/openapi.yaml` là nguồn duy nhất. Kiểu của Go và TypeScript đều sinh từ file này.

- **`make generate`** sinh lại toàn bộ code từ hợp đồng và từ SQL.
- **Code sinh ra được commit.** Docker của frontend không đọc được file ngoài `frontend/`, nên cần có sẵn kiểu. CI sinh lại và báo lỗi nếu có khác biệt.
- **Prism** dựng API giả từ hợp đồng cho giai đoạn 2, chạy bằng `make dev-mock`. Prism chạy trong Docker vì gói npm của nó kéo theo thư viện có lỗ hổng mức cao. **MSW** chỉ dùng trong test component.
- API nghiệp vụ nằm dưới `/api/v1`. `/livez` và `/readyz` nằm ngoài và không được rewrite ra trình duyệt.
- Lỗi trả về theo `application/problem+json` (RFC 9457).

## 7. Kiểm soát chất lượng

| | Frontend | Backend |
|---|---|---|
| Format | Prettier | gofumpt, goimports |
| Lint | ESLint: Next.js, hooks, accessibility | golangci-lint |
| Type | `strict`, `noUncheckedIndexedAccess`, cấm `any` | Trình biên dịch, sqlc |
| Ranh giới import | `import/no-restricted-paths` | depguard |
| Unit test | Vitest, Testing Library | `go test -race` |
| Integration, E2E | Playwright | Testcontainers với Postgres thật |
| Bảo mật | `pnpm audit` | govulncheck |

Cả repo có thêm quét lộ secret và Dependabot.

**Các lớp kiểm tra:**

1. **Khi commit:** lefthook format và lint file vừa sửa.
2. **Ở máy:** `make check` chạy lint, type, test, build và kiểm tra code sinh ra.
3. **Trên PR:** GitHub Actions chạy các bước trên, thêm E2E và bảo mật.

CI chỉ chạy phần bị ảnh hưởng; đổi `openapi.yaml` thì chạy cả hai. Một job tổng kết luôn chạy và là job bắt buộc duy nhất, để job bị bỏ qua không làm PR kẹt.

Chưa đặt ngưỡng coverage ở giai đoạn 1 vì gần như chưa có logic. Giai đoạn 3 đặt 80% cho phần giá và đặt phòng.

## 8. Luồng mẫu

Trang trạng thái (Server Component) → `GET /readyz` → handler → service → repository → truy vấn sqlc → Postgres.

Luồng này có unit test, integration test và một E2E, dùng làm khuôn cho mọi tính năng sau. Migration đầu tiên chỉ bật extension `btree_gist`, phục vụ việc chống trùng lịch ở giai đoạn 3.

## 9. Tiêu chí hoàn thành giai đoạn 1

- [x] `make dev` chạy được web, API và Postgres từ một bản clone mới
- [x] `make check` đạt ở máy
- [ ] CI đạt trên GitHub (chỉ xác nhận được sau khi push)
- [x] Luồng mẫu chạy; tắt Postgres thì `/readyz` báo lỗi còn `/livez` vẫn đạt
- [x] Cố ý tạo từng loại lỗi và đều bị chặn: format, lint, type, test, import sai chiều, code sinh ra bị lệch
- [x] README đủ để người mới tự chạy dự án

## 10. Định hướng cho đặt phòng

Phần này chỉ để giai đoạn 1 không đi sai hướng, sẽ thiết kế kỹ trước giai đoạn 3.

- **Chống trùng lịch bằng database:** exclusion constraint trên `daterange(check_in, check_out, '[)')`. Khách mới nhận phòng được đúng ngày khách cũ trả.
- **Đơn chờ duyệt hết hạn:** constraint không tự biết thời gian trôi qua, nên phải chuyển trạng thái đơn hết hạn trước khi nhận đơn mới.
- **Ngày bị khóa:** constraint chỉ có tác dụng trong một bảng. Đơn đặt và ngày khóa nên cùng ghi vào một bảng chiếm chỗ, nếu không vẫn có thể trùng.
- **Giá được lưu lại tại lúc đặt**, để đổi giá sau này không làm sai đơn cũ.

## 11. Câu hỏi còn mở

| Câu hỏi | Cần trước | Đề xuất |
|---|---|---|
| Các phòng nằm ở một hay nhiều cơ sở? | Giai đoạn 2 | Một cơ sở; nếu nhiều thì cần thêm trang và bộ lọc theo cơ sở |
| Thuê theo đêm, giờ hay tháng? | Giai đoạn 2 | Theo đêm |
| Admin duyệt hay thanh toán online? | Giai đoạn 2 | Admin duyệt |
| Có song ngữ không? | Giai đoạn 2 | Chưa có đề xuất, tùy tệp khách |
| Phong cách thiết kế, trang mẫu? | Giai đoạn 2 | Chưa có |
| Đơn chờ duyệt giữ chỗ bao lâu? | Giai đoạn 3 | 12 giờ |
| Quy tắc giá, cọc, hủy? | Giai đoạn 3 | Chưa có |
| Có bán trên Airbnb, Booking không? | Giai đoạn 3 | Nếu có, làm đồng bộ lịch sớm |

## 12. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| PR lỗi vẫn merge được | Bật branch protection cho `main`; repo private có thể cần gói trả phí |
| API giả khác API thật | Cả hai theo cùng hợp đồng, CI kiểm tra code sinh ra |
| Thư viện chưa theo kịp TypeScript 7, ESLint 10 | Ghim phiên bản, xem lại khi các plugin hỗ trợ |
