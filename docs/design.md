# Happy Home: Design Doc

- **Cập nhật:** 2026-12-29
- **Trạng thái:** giai đoạn 1 đã dựng xong ở máy, CI chưa chạy trên GitHub
- **Phạm vi chi tiết:** giai đoạn 1. Các giai đoạn sau mới ở mức định hướng.

Tài liệu này ghi **quyết định và lý do**. Quy định khi viết code nằm ở `.claude/rules/`, còn các bước thêm một tính năng nằm ở `.claude/skills/add-feature/`.

## 1. Mục tiêu

Happy Home là trang web giới thiệu và cho thuê phòng homestay của **một chủ, nhiều cơ sở, mỗi cơ sở nhiều phòng** (chốt một chủ ngày 2026-12-17, nhiều cơ sở ngày 2026-12-18). Cơ sở là một địa chỉ có nhiều phòng; trong code và API gọi là `branch`, trên URL là `co-so`. Hệ thống chỉ có khách và admin, không có vai trò chủ nhà, duyệt tin, hoa hồng hay đối soát.

Giai đoạn 1 tạo một source base sạch, có lint, type và test chặn lỗi tự động, để các giai đoạn sau chỉ cần làm theo khuôn có sẵn.

**Ngoài phạm vi giai đoạn 1:** bảng nghiệp vụ, giao diện thật, đăng nhập, thanh toán, deploy.

## 2. Lộ trình

Việc cụ thể của từng giai đoạn nằm ở [plan/](plan/README.md).

| Giai đoạn | Nội dung | Xong khi |
|---|---|---|
| 1. Nền tảng | Cấu trúc source, lint, type, test, CI | Đạt mục 9 |
| 2. Frontend tĩnh | Khung và các trang phía khách, dữ liệu hardcode tạm | Giao diện được duyệt trên điện thoại và máy tính; có bản deploy thử |
| 3. Tính năng | Làm trọn từng tính năng từ DB, API đến giao diện | Từng tính năng chạy với dữ liệu thật và có test |
| 4. Ra mắt (đề xuất thêm) | Tên miền, sao lưu, theo dõi lỗi, rà soát bảo mật | Trang chạy thật |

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
- **Đã tạo** `middleware/auth.go` ở việc 3.8: chặn mọi đường dẫn `/api/v1/admin` không có phiên, và kiểm tra Content-Type khi ghi. **Chưa tạo** `validation`: kiểm tra đầu vào hiện nằm ở handler và service, trả `models.ErrInvalidInput`.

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
| Web | Next.js 16, React 19, Tailwind 4, shadcn/ui (CLI 4.24), radix-ui 1.9, lucide-react, react-day-picker 10, vaul 1.1, tw-animate-css | App Router; UI dựng bằng Tailwind và component shadcn/ui, xem mục 11. Các thư viện sau shadcn/ui là thứ mà component của nó cần: Radix, icon, lịch (Calendar), bảng trượt (Drawer), hiệu ứng mở và đóng |
| Ngày tháng | dayjs 1.11 với plugin `customParseFormat`, `utc`, `timezone` | Chủ dự án chọn ngày 2026-12-18. Nhỏ, API dễ đọc; đọc `YYYY-MM-DD` kiểu chặt và đổi sang giờ `Asia/Ho_Chi_Minh` |
| Dữ liệu ở client | TanStack Query 5, Zod 4 | Cache dữ liệu API; kiểm tra env và form. Chỉ bọc các hàm trong `features/*/api/` cho phần tương tác ở client (đổi ngày, lọc, phân trang); trang cần SEO vẫn lấy ở server |
| Gọi API | openapi-fetch 0.17 | Kiểu sinh từ `openapi.yaml`, lỗi sai đường dẫn hay tham số báo lúc compile. Không dùng axios (chốt 2026-12-23, giữ nguyên khi có yêu cầu đổi HTTP client) |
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
- **Prism** dựng API giả từ hợp đồng, chạy bằng `make dev-mock`, dùng khi hợp đồng đã có endpoint (từ việc 3.0). Prism chạy trong Docker vì gói npm của nó kéo theo thư viện có lỗ hổng mức cao. **MSW** chỉ dùng trong test component.
- **Giai đoạn 2 chưa viết hợp đồng** (chủ dự án chốt ngày 2026-12-18): dựng khung và giao diện tĩnh trước, phần dữ liệu và API làm sau. Chỗ cần dữ liệu từ API dùng dữ liệu mock hardcode, theo quy ước ở mục 11.
- **Trang đọc API ở server (thêm ngày 2026-12-23, việc 3.6):** trang chủ, danh sách phòng, liên hệ, giới thiệu và sơ đồ trang web có `export const dynamic = "force-dynamic"`, nên render theo yêu cầu, không lấy dữ liệu lúc build. Lý do: build Docker không gọi được API. Chi tiết phòng và đặt phòng đã động sẵn vì đọc tham số URL.
- API nghiệp vụ nằm dưới `/api/v1`. `/livez` và `/readyz` nằm ngoài và không được rewrite ra trình duyệt.
- Lỗi trả về theo `application/problem+json` (RFC 9457).
- **Gọi API từ trình duyệt (thêm ngày 2026-12-23, việc 3.7):** chỉ khi khách tương tác cần dữ liệu mới, hiện là báo giá khi đổi ngày. Dùng `lib/browser-api-client` (cùng tên miền, Next rewrite sang Go), không dùng `lib/api-client` vì file đó chứa `server-only` và địa chỉ API nội bộ. Lời gọi vẫn nằm trong `features/*/api/`, bọc bằng hook TanStack Query. Lịch đầu trang và trang SEO vẫn lấy ở server.
- **Hợp đồng giai đoạn 3 (việc 3.0):** có `GET /api/v1/amenities` (tiện nghi để lọc) và `GET /api/v1/featured-rooms` (trang chủ). Tham số danh sách phòng dùng đúng tên trên URL (`co-so`, `nhan`, `tra`, `kieu`, `ngay`, `tu`, `so-gio`, `gia`, `tien-nghi`, `xep`, `trang`) để giao diện chuyển thẳng sang API. Lịch đã kín theo khoảng nằm ở `GET /api/v1/rooms/{slug}/availability` (`tu-ngay`, `den-ngay`); chi tiết phòng vẫn mang lịch của khoảng ban đầu.
- Handler `501` tạm (`handler/pending_handler.go`) đã gỡ, vì mọi endpoint trong hợp đồng giai đoạn 3 đã có xử lý thật. Response 501 còn khai báo trong `openapi.yaml` ở sáu endpoint đọc và sẽ xóa ở một việc dọn riêng.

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
3. **Trước khi Claude commit:** một sub agent độc lập review file đã staged, chỉ kết luận `OK` mới được commit. Lý do: người review không mang theo ngữ cảnh của phiên viết code, nên bắt được lỗi logic, chỗ lệch yêu cầu hoặc docs mà công cụ tự động không thấy. Đây là quy định làm việc (`.claude/rules/general.md`), không có hook chặn lệnh commit.
4. **Trên PR:** GitHub Actions chạy các bước trên, thêm E2E và bảo mật.

CI chỉ chạy phần bị ảnh hưởng; đổi `openapi.yaml` thì chạy cả hai. Lint và type check frontend là hai job riêng, nên lỗi hiện ngay trên PR. Một job tổng kết luôn chạy và là job bắt buộc duy nhất, để job bị bỏ qua không làm PR kẹt.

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

- **Chống trùng lịch bằng database:** exclusion constraint trên khoảng thời gian `tstzrange(start_at, end_at, '[)')` của từng phòng, dùng chung cho đơn theo đêm và theo giờ (xem "Thuê theo đêm và theo giờ" ở mục 11). Đơn đêm có `start_at` là giờ nhận phòng của ngày nhận và `end_at` là giờ trả phòng của ngày trả, nên khách mới nhận được đúng ngày khách cũ trả và đơn giờ không đè được giờ đang có khách ở qua đêm. Extension `btree_gist` đã bật từ migration đầu tiên; kiểu cột và exclusion constraint làm ở 3.3.
- **Đơn chờ duyệt hết hạn:** constraint không tự biết thời gian trôi qua, nên phải chuyển trạng thái đơn hết hạn trước khi nhận đơn mới.
- **Ngày bị khóa:** constraint chỉ có tác dụng trong một bảng. Đơn đặt và ngày khóa nên cùng ghi vào một bảng chiếm chỗ, nếu không vẫn có thể trùng.
- **Giá được lưu lại tại lúc đặt**, để đổi giá sau này không làm sai đơn cũ.
- **Quy tắc giá (chốt 2026-12-23):** khi nhiều mức giá trùng ngày, dùng `priority`, mức cao hơn thắng. Khi trùng `priority`: quy tắc riêng của phòng thắng quy tắc chung; khoảng ngày cụ thể (`date_from`/`date_to`) thắng quy tắc theo thứ; quy tắc có thứ thắng quy tắc không có thứ; nếu vẫn bằng nhau thì quy tắc tạo trước thắng. Phụ thu khách (`extra_guest_fee_vnd`) tính khi đặt phòng vì báo giá không nhận số khách.
- **Cấu hình toàn hệ thống (chốt 2026-12-23):** khung giờ, giờ nhận/trả phòng, thời gian giữ chỗ 12 giờ nằm trong bảng `settings`, không theo cơ sở hay phòng.
- **Tra cứu đơn dùng POST (chốt 2026-12-23, khác đề xuất ban đầu là GET):** số điện thoại không được nằm trên URL, vì URL vào log truy cập. Mã đơn sai hoặc số điện thoại không khớp đều trả 404.
- **Chốt 2026-12-25 (sửa lỗi hoàn thành đơn vẫn giữ lịch):** chỗ chiếm lịch là bảng `room_occupancies` có cột `active`, dùng làm điều kiện `WHERE` của exclusion. Chỉ đơn chờ duyệt và đã xác nhận giữ lịch; đơn bị hủy, từ chối, hết hạn hoặc hoàn thành đặt `active = false`, nên khoảng đó đặt lại được và lịch admin cùng tìm phòng trống cho cùng kết quả. Các bảng khác (`bookings`, `booking_price_lines`, `booking_submissions`, `admin_users`, `notifications`...) xem ở phiên thảo luận 3.0 đến 3.11 và chưa được ghi thành quyết định.

### Trạng thái đơn (mô tả theo luật hiện tại, 2026-12-25)

Cột `bookings.status` có sáu giá trị. Chuyển trạng thái do admin làm chỉ đi theo các cạnh sau (kiểm tra ở `canChangeStatus`); trạng thái "hết hạn" do hệ thống đặt.

```text
chờ duyệt ─┬─> đã xác nhận ─┬─> hoàn thành
           ├─> từ chối      └─> đã hủy
           ├─> đã hủy
           └─> hết hạn
```

| Trạng thái (`status`) | Ý nghĩa | Giữ lịch (`room_occupancies.active`) | Gửi email cho khách | Đi tiếp được không |
|---|---|---|---|---|
| `pending` (chờ duyệt) | Khách đã gửi đơn, chủ nhà chưa xử lý. Có `hold_expires_at` = thời điểm tạo + 12 giờ (`settings`). | Có | Có, xác nhận đã nhận đơn (chỉ đơn web) | Có: xác nhận, từ chối, hủy |
| `confirmed` (đã xác nhận) | Chủ nhà nhận đơn; khách sẽ đến theo lịch. | Có | Có | Có: hoàn thành, hủy |
| `rejected` (từ chối) | Chủ nhà không nhận đơn. Bắt buộc có lý do, lý do gửi cho khách. | Không | Có, kèm lý do | Không |
| `cancelled` (đã hủy) | Đơn bị hủy sau khi đang chờ duyệt hoặc đã xác nhận. Bắt buộc có lý do, lưu trong lịch sử. | Không | Có, không kèm lý do | Không |
| `expired` (hết hạn) | Đơn chờ duyệt quá `hold_expires_at` mà chưa được xử lý. Hệ thống chuyển khi có đơn mới, admin không đặt tay được. Không xác nhận được đơn đã hết hạn. | Không | Có, không kèm lý do (chốt 2026-12-25) | Không |
| `completed` (hoàn thành) | Khách đã lưu trú xong; đơn kết thúc bình thường. | Không | Có | Không |

Quy ước:
- Trạng thái kết thúc (`rejected`, `cancelled`, `expired`, `completed`) không đổi nữa. Mọi lần đổi ghi một dòng vào `booking_status_history` (kèm `admin_user_id`, hoặc null nếu hệ thống đổi) và `audit_events`.
- Từ chối và hủy khác nhau ở điều kiện đi vào: từ chối chỉ từ chờ duyệt, hủy đi được từ chờ duyệt hoặc đã xác nhận.
- Đơn chờ duyệt hết hạn được nhả lịch trước mỗi lần nhận đơn mới (xem mục "Đơn chờ duyệt hết hạn" ở trên). Việc chuyển sang hết hạn và xếp email cho khách nằm trong cùng một giao dịch.
- Chốt 2026-12-25: đơn có email khách thì mọi lần chuyển sang hết hạn đều gửi email cho khách. Đơn không có email (đơn admin tạo qua điện thoại) thì không gửi, theo cùng quy tắc với các trạng thái khác.

### Kiểu ID (chốt 2026-12-30, việc 3.14)

- `rooms.id` và mọi cột `room_id` là `uuid`, dùng UUIDv7 do Postgres 18 sinh (`uuidv7()`). UUIDv7 tăng theo thời gian nên `ORDER BY id` vẫn là thứ tự tạo phòng.
- Các bảng khác giữ `bigint` identity.
- ID phòng không lộ ra API: URL và API vẫn gọi phòng bằng `slug`.

### Sơ đồ quan hệ (đề xuất, chưa chốt)

Sơ đồ chỉ gồm các bảng và cột chính. Kiểu cột và ràng buộc đầy đủ sẽ viết ở migration của từng việc 3.x. Ký hiệu: `PK` khóa chính, `FK` khóa ngoại, `UK` duy nhất.

```mermaid
erDiagram
    branches ||--o{ rooms : "có"
    rooms ||--o{ room_images : "có"
    rooms ||--o{ room_amenities : "có"
    amenities ||--o{ room_amenities : "gắn"
    rooms |o--o{ price_rules : "áp dụng"
    rooms ||--o| room_combo_prices : "giá combo"
    rooms ||--o{ room_occupancies : "chiếm"
    rooms ||--o{ bookings : "được đặt"
    bookings ||--o{ booking_price_lines : "có"
    bookings ||--o{ booking_status_history : "ghi"
    bookings |o--o| room_occupancies : "chiếm lịch"
    bookings ||--o{ notifications : "gửi"
    admin_users ||--o{ admin_sessions : "có"
    admin_users |o--o{ booking_status_history : "đổi trạng thái"
    admin_users |o--o{ audit_events : "thực hiện"

    branches {
        bigint id PK
        text slug UK
        text name
        text address
        boolean is_active
    }
    rooms {
        uuid id PK "UUIDv7"
        bigint branch_id FK
        text slug UK
        text code "UK trong cơ sở"
        int max_guests
        boolean is_active
    }
    room_images {
        bigint id PK
        uuid room_id FK
        text storage_key "khóa trên R2"
        int sort_order
    }
    amenities {
        bigint id PK
        text code UK
        text name
    }
    room_amenities {
        uuid room_id PK, FK
        bigint amenity_id PK, FK
    }
    price_rules {
        bigint id PK
        uuid room_id FK "null là toàn hệ thống"
        text kind
        date date_from
        date date_to
        bigint amount_vnd
        int priority
    }
    room_combo_prices {
        uuid room_id PK, FK
        bigint two_hours_vnd "null là không bán"
        bigint three_hours_vnd "null là không bán"
        bigint four_hours_vnd "null là không bán"
        bigint six_hours_vnd "null là không bán"
        bigint seven_hours_vnd "null là không bán"
        bigint overnight_vnd "null là không bán"
        bigint extra_hour_vnd "bắt buộc khi có combo giờ"
    }
    room_occupancies {
        bigint id PK
        uuid room_id FK
        bigint booking_id FK "null nếu là ngày khóa"
        timestamptz start_at
        timestamptz end_at
        boolean active
    }
    bookings {
        bigint id PK
        text code UK "HH-XXXXXX"
        uuid room_id FK
        text stay_kind "night, hour hoặc overnight"
        date booking_date "ngày ở; đơn đêm là ngày nhận"
        date check_in "chỉ đơn đêm"
        date check_out "chỉ đơn đêm"
        int start_hour "chỉ đơn giờ, 0 đến 23"
        int hours "chỉ đơn giờ"
        timestamptz start_at "UTC, khớp với room_occupancies"
        timestamptz end_at "UTC, khớp với room_occupancies"
        int guests
        text customer_name
        text customer_phone "lưu đầy đủ, không ghi log"
        text customer_email
        text note
        bigint total_vnd
        text status
        text idempotency_key UK
        timestamptz hold_expires_at
    }
    booking_price_lines {
        bigint id PK
        bigint booking_id FK
        date stay_date
        bigint amount_vnd
    }
    booking_status_history {
        bigint id PK
        bigint booking_id FK
        bigint admin_user_id FK "null nếu khách đổi"
        text from_status
        text to_status
        text reason "có khi từ chối, hết hạn hoặc hủy"
        timestamptz changed_at
    }
    booking_submissions {
        bigint id PK
        text ip_hash
        text phone
        timestamptz created_at
    }
    notifications {
        bigint id PK
        bigint booking_id FK
        text kind
        text status
        int attempts
        timestamptz next_attempt_at
    }
    admin_users {
        bigint id PK
        text email UK
        text password_hash
        int failed_attempts
        timestamptz locked_until
    }
    admin_sessions {
        bigint id PK
        bigint admin_user_id FK
        text token_hash UK
        timestamptz expires_at
    }
    audit_events {
        bigint id PK
        bigint admin_user_id FK
        text entity
        text action
        jsonb before
        jsonb after
        timestamptz created_at
    }
    settings {
        text key PK
        text value
    }
```

`settings` và `booking_submissions` không có quan hệ khóa ngoại với bảng nào: `settings` là cấu hình toàn hệ thống, còn `booking_submissions` đếm lần gửi theo IP băm hoặc số điện thoại.

## 11. Giao diện

**Trang mẫu: [lahomes.vn](https://lahomes.vn/)** (chủ dự án chọn ngày 2026-12-18). Các trang cùng kiểu đã xem: lagomhouse.vn, xanha.vn, bachlinh.com.vn, hanopalais.com.

Chỉ học bố cục và cách sắp xếp thông tin. Không chép logo, ảnh hay câu chữ của Lahomes. Riêng tông màu, chủ dự án chọn theo Lahomes (xem mục Theme bên dưới).

Những phần lấy theo:

- **Trang chủ:** ảnh lớn có ô tìm kiếm nổi đè lên ảnh, thẻ phòng nổi bật (tối đa 6 thẻ, theo thứ tự hiển thị của phòng; chốt 2026-12-30), khối giải thích cách thuê và giá, các bước đặt phòng, lời mời đặt phòng.
- **Danh sách phòng:** thẻ có mã phòng, tên, cơ sở, số khách, diện tích, nhãn tiện nghi và giá từng đêm; lọc theo cơ sở và theo nhãn như ban công, bồn tắm.
- **Thư viện ảnh phòng** ([room-lightbox.html](ui/room-lightbox.html), vẽ và duyệt 2026-12-26): đầu trang hiện tối đa 5 ảnh; có hơn 5 thì ô thứ 5 phủ lớp "+số ảnh còn lại" (thay nút "Xem tất cả ảnh"). Bấm ảnh nào thì xem toàn màn hình từ ảnh đó, đi qua mọi ảnh của phòng bằng nút trước/sau, phím mũi tên hoặc vuốt; hết ảnh cuối quay về ảnh đầu; đóng bằng nút × hoặc Esc. Trên điện thoại, đầu trang vẫn là dải vuốt ngang năm ảnh; ảnh thứ 6 trở đi xem trong chế độ toàn màn hình.
- **Chi tiết phòng:** thư viện ảnh, nhãn tiện nghi, bảng giá theo ngày trong tuần, tiện ích trong phòng, chính sách tóm tắt, phòng khác. Trên máy tính có khung giá và nút đặt dính bên phải.
- **Khung giá chi tiết phòng (thêm ngày 2026-12-23, việc 3.7):** khi khách chọn ngày, khung giá hiện "Đang tính giá…" trong lúc chờ API. Khoảng đã kín (409) hiện "Khoảng bạn chọn vừa có khách", lỗi hiện "Chưa tính được giá"; cả hai đều không hiện giá, và nút đặt bị khóa. Đã cập nhật `docs/ui/room-desktop.html`, `docs/ui/README.md` và artboard `Room` của canvas; bản điện thoại không đổi vì thanh đặt phòng không hiện trạng thái báo giá.
- **Đặt phòng:** các bước có đánh số, tổng tiền luôn hiện.
- Câu hỏi thường gặp ngay trên trang. Đánh giá của khách để sau ra mắt, theo [plan/](plan/README.md#sau-ra-mắt).

**Không theo Lahomes ở những điểm còn là giả định** (xem bảng ở [plan/](plan/README.md#giả-định-đang-dùng)): thuê theo tháng và thanh toán bằng QR. Thuê theo giờ đã được chốt ngày 2026-12-18, xem "Thuê theo đêm và theo giờ". Nếu muốn có, cần chốt lại câu hỏi tương ứng trước.

### Đặt theo ngày và theo combo (chốt 2026-12-29, thay cách đặt theo giờ)

Bản vẽ được duyệt ngày 2026-12-29: [room-combo.html](ui/room-combo.html), [room-combo-desktop.html](ui/room-combo-desktop.html), [home-combo-desktop.html](ui/home-combo-desktop.html), [rooms-combo-desktop.html](ui/rooms-combo-desktop.html).

- Khách có hai kiểu đặt: **Theo ngày** (đơn đêm như cũ, nhận 14:00, trả 12:00, đặt được nhiều ngày) và **Combo**. Đặt theo giờ tự do được **ẩn**; cột `price_rules.hour_first_vnd`, `hour_next_vnd` và dữ liệu giữ nguyên nhưng không còn dùng để tính giá.
- Combo theo giờ 2h, 4h, 7h và thêm giờ. Giá ban đầu: 390.000, 510.000, 760.000, thêm giờ 80.000. Combo đêm 21:00 đến 09:00 hôm sau: 810.000. Combo ngày 14:00–12:00 chính là "Theo ngày", giá lấy từ quy tắc giá đêm (bảng khách đưa: 1.100.000; migration không ghi đè giá đang có).
- Giá riêng từng phòng, bảng `room_combo_prices`, sửa ở trang Phòng và giá. Giá combo không đổi vào cuối tuần hay ngày lễ.
- Giữ trần đã có của thuê theo giờ: tổng combo theo giờ không vượt giá một đêm của ngày đó (với giá ban đầu, 14 giờ tính 1.100.000 thay vì 1.310.000). Combo đêm cũng vậy: một đêm đã bao trọn 21:00–09:00, nên giá combo đêm không vượt giá một đêm của ngày nhận. Phòng có giá đêm thấp hơn giá combo đêm thì combo đêm tính bằng giá đêm.
- Đơn theo giờ lưu như cũ (`stay_kind = hour`, ngày, giờ bắt đầu, số giờ). **API tính giá rẻ nhất** trên mọi combo: giá combo cộng số giờ vượt nhân giá giờ thêm. Vì vậy combo khách bấm không làm đổi giá; API trả thêm giá của combo đó để giao diện báo số tiền tiết kiệm. Với giá ban đầu, 7 giờ tính 750.000 (4h + 3 giờ), không phải 760.000.
- Combo 7h chỉ được tính khi cả khoảng thuê nằm trong 10:00–21:00. Giờ thêm chỉ áp dụng cho combo theo giờ. Combo theo giờ vẫn trong khung giờ của `settings` (08:00–22:00).
- Combo đêm là loại đơn mới (`stay_kind = overnight`, `check_out` = `check_in` + 1), chung lịch với mọi đơn khác. Giờ 21:00, 09:00 và khung 10:00–21:00 cố định trong code, chưa đưa vào `settings`.
- URL: `kieu=gio&ngay=&tu=&so-gio=&combo=2h|3h|4h|6h|7h` cho combo theo giờ, `kieu=qua-dem&ngay=` cho combo đêm.
- Tìm theo combo thì ẩn bộ lọc giá một đêm.
- **Dữ liệu phòng thật (2026-12-30):** `backend/seed/kove.sql` (`make db-seed-kove`) thêm Kove Home 1, 2 và Kove Living, ẩn cơ sở mẫu, không xóa dữ liệu. Giá một ngày lấy từ "Combo ngày". Không nạp giảm giá, điểm đánh giá; ảnh chưa nạp. Loại phòng nạp theo nguồn từ việc 3.15; phòng PREMIUM được đánh dấu nổi bật.

### Loại phòng (chốt 2026-12-30, việc 3.15)

Bản vẽ được duyệt ngày 2026-12-30: [room-type.html](ui/room-type.html).

- Bốn loại cố định: Standard, Deluxe, Premium, Family Sky Villa. Lưu ở `rooms.room_type` (`standard`, `deluxe`, `premium`, `family-sky-villa`), mỗi phòng đúng một loại, mặc định `standard`. Thêm hay đổi tên loại cần migration và sửa hợp đồng; chưa có màn quản lý loại.
- Quản trị chọn loại trong form thêm và sửa phòng. Khách thấy nhãn loại trên thẻ phòng và trang chi tiết.
- **Lọc theo loại ở `/phong` (chốt 2026-12-30, việc 3.16, bản vẽ [room-type-filter.html](ui/room-type-filter.html)):** chọn được nhiều loại, phòng thuộc một trong các loại đã chọn; không chọn là mọi loại. Dùng cho cả theo ngày và combo. Luôn hiện đủ bốn loại, kể cả loại cơ sở đang chọn không có. URL và API dùng `loai=deluxe,premium`; API lọc trước khi phân trang, giá trị lạ không khớp phòng nào (trang web bỏ giá trị lạ trước khi gọi). "Xóa bộ lọc" xóa cả loại phòng.
- Loại phòng không ảnh hưởng giá và không tự đánh dấu nổi bật.

### Combo 3h, 6h và gói theo từng phòng (chốt 2026-12-30, việc 3.13)

Bản vẽ được duyệt ngày 2026-12-30: [room-combo-3h6h.html](ui/room-combo-3h6h.html). Phần này thay các điểm tương ứng ở mục combo phía trên.

- Combo theo giờ có 2h, 3h, 4h, 6h, 7h; mỗi phòng **tự chọn bán gói nào** (kể cả combo đêm). Trong `room_combo_prices` giá để trống là không bán; có ít nhất một combo theo giờ thì bắt buộc có giá thêm giờ (database kiểm tra). Kove Living bán 3h, 6h, đêm.
- Phòng chỉ cần giá một ngày là hiện cho khách. Phòng không có combo nào (Kove Living 501) chỉ đặt theo ngày. Đổi lại, phòng admin quên nhập combo cũng hiện ra ở dạng chỉ đặt theo ngày.
- Combo 3h, 6h không bị giới hạn khung giờ riêng (vẫn trong khung của `settings`); chỉ combo 7h bị giới hạn 10:00–21:00. Vì vậy phòng bán combo 7h phải bán thêm một combo giờ ngắn hơn (trang quản trị và API chặn).
- Giá vẫn là cách ghép rẻ nhất trong các gói phòng bán, không vượt giá một ngày. Thuê ngắn hơn gói nhỏ nhất thì tính giá gói đó (Kove Living thuê 2 giờ trả giá 3h).
- Khách chọn gói mà phòng không bán (ví dụ tìm "Combo 2h" rồi mở phòng Kove Living): API bỏ qua lựa chọn, không báo lỗi; giao diện ghi rõ phòng tính theo gói nào.
- Trong kết quả tìm, thẻ phòng ghi "cho N giờ" dưới tổng tiền, không ghi tên combo, vì phòng có thể không bán đúng gói khách tìm. Ô tìm vẫn giữ gói đang có trên URL.
- Tìm theo combo giờ chỉ liệt kê phòng có combo theo giờ; tìm combo đêm chỉ liệt kê phòng có giá combo đêm. Danh sách gói ở ô tìm kiếm là hợp các gói của cơ sở đang chọn (`Branch.combos`).
- Tìm chưa chọn ngày vẫn lọc theo kiểu đặt như trên.
- Khách vào phòng với số giờ ngắn hơn gói (2 giờ ở gói 3h): bấm thêm giờ rồi vẫn bớt lại được về số giờ đó.
- Trang quản trị tạo đơn điện thoại chỉ cho chọn kiểu đặt mà phòng bán; phòng chỉ có giá ngày thì không có nút chọn kiểu.
- Thẻ phòng ghi giá gói theo giờ ngắn nhất kèm số giờ (`hourlyPriceFrom`, `hourlyFromHours`); hai trường này null khi phòng không có combo giờ, thẻ ghi giá ngày.

### Tiện nghi nổi bật (chốt 2026-12-31)

Thẻ phòng và hàng nhãn dưới tên phòng ở trang chi tiết chỉ hiện tiện nghi nổi bật (`amenities.is_highlight`, API trả ở `amenities`); mục "Tiện nghi trong phòng" hiện đủ (`features`). Danh sách nổi bật: Ban công, Bồn tắm, Cửa sổ, Sân vườn, Máy giặt riêng, Landmark View, City View. Bếp không còn nổi bật. Cờ này đặt trong seed (`backend/seed/kove.sql`, chạy lại là đặt lại theo danh sách), trang admin chưa sửa được.

### Icon tiện nghi (duyệt 2026-12-30)

Mục "Tiện nghi trong phòng" ở trang chi tiết phòng hiện một icon `lucide-react` cho từng tiện nghi (`features/rooms/components/room-feature-list.tsx`). Nhãn tiện nghi dưới tên phòng và trên thẻ phòng không có icon.

- Icon chọn theo **tên** tiện nghi (không phân biệt hoa thường), vì API chỉ trả `features` là danh sách tên và chưa cần đổi hợp đồng cho việc trang trí.
- Tên chưa gán thì hiện dấu tích. Thêm hay đổi tên tiện nghi (hiện chỉ làm bằng SQL, seed) thì sửa bảng icon cùng lúc.
- Không dùng logo thương hiệu (Netflix, YouTube); ban công dùng hình lan can vì bộ icon không có hình ban công.

### Trạng thái chờ dữ liệu (duyệt 2026-12-30)

Bản vẽ [loading-states.html](ui/loading-states.html). Spinner dùng chung ở `components/ui/spinner.tsx` (`Spinner`, `LoadingArea`); không tự viết chữ "Đang tải…" thay cho nó.

- Trang chủ, danh sách phòng, chi tiết phòng giữ khung xám (skeleton): giữ đúng chỗ nên chân trang không nhảy.
- Chuyển trang quản trị và vùng dữ liệu trong quản trị: spinner giữa vùng, chữ chỉ dành cho trình đọc màn hình. Trang công khai còn lại giữ spinner toàn trang.
- "Đang tính giá…" và nút đang gửi: spinner nhỏ kèm chữ, khóa nút.
- Ô chọn phòng (tạo đơn gọi điện, form khóa lịch): đang tải thì khóa ô, hiện spinner nhỏ kèm "Đang tải phòng…". Ô chọn khác không cần.

### Thuê theo đêm và theo giờ (chốt ngày 2026-12-18, phần theo giờ được thay bằng combo ở trên)

Phòng cho thuê theo đêm (mặc định, như cũ) và thêm thuê theo giờ. Hai kiểu **chung một lịch phòng**: đã kín theo đêm thì không thuê giờ được và ngược lại.

- **Thuê theo giờ:** trong một ngày, giờ tròn, tối thiểu 2 giờ, trong khung giờ cho thuê theo giờ của phòng (giả định 08:00–22:00; đơn phải kết thúc không muộn hơn giờ đóng cửa). Không thuê qua đêm bằng đơn giờ; qua đêm là đơn đêm.
- **Chung lịch:** đêm ngày D chiếm từ giờ nhận phòng ngày D tới giờ trả phòng ngày D+1 (giả định 14:00 và 12:00). Khoảng đó không thuê giờ được. Khách đặt giờ liền sau giờ khách trước kết thúc, giống quy tắc "nhận đúng ngày khách cũ trả" của đơn đêm. API trả cả giờ đã kín (đã gồm phần đơn đêm đè sang) để giao diện làm mờ; API vẫn là nơi quyết định phòng còn trống.
- **Không đặt lùi (chốt 2026-12-29):** API từ chối (400) báo giá và đơn của khách khi ngày nhận trước hôm nay, hoặc giờ bắt đầu của đơn giờ và combo đêm không còn ở phía trước (giờ Việt Nam). Đơn đã nhận vẫn trả lại khi gửi lại cùng `idempotencyKey`. Quản trị được tạo đơn và khóa phòng lùi ngày, để ghi lại khách đã đến.
- **Giá theo giờ:** giờ đầu một mức, mỗi giờ tiếp theo một mức, tổng không vượt giá một đêm (trần). Số liệu giả định, chờ quy tắc giá ở giai đoạn 3. Danh sách phòng hiện "Từ X / 2 giờ" khi khách chọn theo giờ.
- **Giao diện:** nút "Theo đêm / Theo giờ" ở ô tìm kiếm (trang chủ, thanh đầu danh sách, bảng trượt điện thoại) và ở trang chi tiết phòng (lịch và khung giá). Theo giờ chọn một ngày (`DatePicker`), giờ nhận và số giờ (`HourlySlotFields`); giờ kín và ngày không còn chỗ không chọn được, hôm nay chỉ chọn giờ sau giờ hiện tại.
- **URL:** `kieu=gio` (theo đêm là mặc định, không ghi lên URL), `ngay=YYYY-MM-DD`, `tu=14` (giờ bắt đầu, 0–23), `so-gio=3`. Theo giờ thì bỏ qua `nhan`/`tra`, theo đêm thì bỏ qua `ngay`/`tu`/`so-gio`; giá trị sai bị bỏ qua như các bộ lọc khác. Form đặt phòng dùng cùng tham số: `/dat-phong?phong=&kieu=gio&ngay=&tu=&so-gio=&khach=`.
- **Dữ liệu:** `RoomSummary.hourlyPriceFrom` (giá thấp nhất cho số giờ tối thiểu); `RoomDetail.hourly` (khung giờ, số giờ tối thiểu, giá giờ đầu và giờ tiếp theo) và `bookedHours` (ngày → các giờ 0–23 đã kín). Đơn gửi đi mang `stay` là `night` hoặc `hour` thay cho `checkIn`/`checkOut`. Logic khung giờ ở `utils/hourly.ts`.
- **Chưa làm / hạn chế ở giai đoạn 2:** lịch đêm chưa làm mờ ngày bị một đơn giờ chiếm (API sẽ từ chối khi gửi đơn); bộ lọc giá `gia` vẫn là giá một đêm, chưa có khoảng giá riêng cho giờ; bản vẽ trong `docs/ui/` chưa có nút "Theo giờ" (cập nhật canvas rồi xuất lại).

### Quản trị (đã duyệt 2026-12-24)

Bản vẽ được duyệt ngày 2026-12-24. Chưa có quyết định nào về màu hay bố cục quản trị ngoài bản vẽ này.

**Bản vẽ chính** ([admin-desktop.html](ui/admin-desktop.html), [admin-mobile.html](ui/admin-mobile.html)) gồm năm màn hình:
- Đăng nhập (3.8).
- Danh sách đơn.
- Chi tiết đơn với thao tác xác nhận, từ chối, hủy và hoàn thành (3.9).
- Lịch phòng với khóa ngày và tạo đơn gọi điện (3.9).
- Phòng và giá với ảnh (3.11).

**Giao diện:**
- Dùng cùng bảng màu và font với trang khách.
- Máy tính: thanh bên dính, thu gọn được còn biểu tượng.
- Điện thoại: thanh điều hướng nằm ở đầu trang (logo, đăng xuất và hàng mục cuộn ngang), thay cho thanh dưới của bản vẽ ban đầu vì chiếm quá nhiều chiều cao.
- Khu quản trị có khung riêng, không có header, footer và thanh tab của trang khách (xem mục 12).
- Khung theo canvas: thanh bên xanh đậm, mục đang mở được tô sáng, mục chưa làm (phòng và giá, cấu hình) mờ; mỗi trang có thanh tiêu đề trên cùng.

**Canvas:** đã có artboard đăng nhập, danh sách đơn và chi tiết đơn (máy tính và điện thoại). Artboard phòng và giá (3.11) cũng đã có, máy tính và điện thoại, kèm bốn artboard tab Ảnh (máy tính, điện thoại, các trạng thái, còn ảnh chờ).

**Code đã làm:**
- Truy cập `/admin/dang-nhap` để đăng nhập vào trang admin (cách tạo tài khoản ở [README](../README.md#trang-quản-trị)). Trang đăng nhập theo màn 1. Đăng nhập thành công chuyển thẳng sang `/admin/don`.
- Danh sách `/admin/don` và chi tiết `/admin/don/[code]` theo màn 2 và 3: tab trạng thái (có tab Đã từ chối), phân trang trên URL, thao tác theo trạng thái, giá từng đêm đã chốt, lịch sử.
- Chân khung quản trị có email admin đang đăng nhập và nút Đăng xuất (`DELETE /api/v1/admin/session`, gửi kèm `Content-Type: application/json` như mọi yêu cầu ghi trong `/api/v1/admin` trừ tải ảnh phòng).
- Lịch phòng `/admin/lich`: một lần gọi `GET /api/v1/admin/calendar` theo cơ sở; đơn chờ duyệt và đơn đã xác nhận giữ lịch; khóa của admin hiện trên lưới; khóa cả ngày và mở lại khóa đã chọn. Sửa 2026-12-29: một ô ngày hiện mọi đơn và khóa phủ ngày đó, xếp dọc theo giờ bắt đầu; lượt trong ngày ghi kèm khung giờ (`14–17`) như bản vẽ màn lịch; khung giờ và mã đơn nằm hai dòng, mã không bị ngắt.
- Lọc lịch phòng theo trạng thái (chốt 2026-12-31): bốn nút Đã xác nhận, Chờ duyệt, Đã khóa, Trống, chọn được nhiều, thay dòng chú thích màu. Kết quả tính trong tuần đang xem: hiện phòng có ít nhất một mục thuộc trạng thái đã chọn; "Trống" là phòng còn ít nhất một ngày không có đơn hay khóa. Mục khác trạng thái trong phòng còn hiện thì làm mờ chứ không ẩn, để ô đã kín không trông như ô trống. Bộ lọc nằm trên URL (`trang-thai`, phân cách bằng dấu phẩy), giữ khi đổi tuần hay cơ sở. Lọc ở giao diện trên dữ liệu `GET /api/v1/admin/calendar` đã trả, không đổi API.
- Phòng và giá `/admin/phong-va-gia`: cơ sở, danh sách phòng, thêm và sửa phòng, ẩn/hiện. Ảnh làm theo bản vẽ ảnh phòng bên dưới (2026-12-26). Thêm 2026-12-30: ô chọn cơ sở ngay trên bảng phòng (cùng hàng tiêu đề "Phòng") lọc bảng (danh sách cơ sở giữ nguyên), lưu trên URL `?co-so=`; slug không còn khớp cơ sở nào thì hiện tất cả.

**Bản vẽ bổ sung** [admin-3-9.html](ui/admin-3-9.html) (duyệt 2026-12-24) gồm ba màn:
- Tạo đơn cho khách gọi điện: nằm ở trang đơn đặt phòng, không ở lịch; email không bắt buộc.
- Cấu hình hệ thống: sáu khóa trong bảng `settings`, mỗi dòng có ô giá trị và nút lưu. Khi thu hẹp khung giờ thuê theo giờ thì hiện cảnh báo liệt kê đơn bị ảnh hưởng, không chặn.
- Khóa lịch theo khung giờ: công tắc Theo đêm / Khung giờ trong panel khóa.

**Bản vẽ ảnh phòng** [admin-3-11-images.html](ui/admin-3-11-images.html) (duyệt 2026-12-26):
- Hộp thoại sửa phòng có hai tab: "Thông tin và giá" và "Ảnh". Phòng mới chưa lưu thì chưa có tab Ảnh.
- Chọn hoặc kéo thả nhiều ảnh, nhập mô tả cho từng ảnh (không bắt buộc) rồi tải lên lần lượt. File sai loại hoặc quá 5 MB báo ngay, không gửi.
- Đổi thứ tự bằng nút mũi tên, không kéo thả, để dùng được bằng bàn phím và trên điện thoại. Ảnh đầu tiên là ảnh bìa.
- Xóa phải xác nhận. Tải lên, xóa và đổi thứ tự được lưu ngay, không qua nút "Lưu".
- Mô tả ảnh không sửa được sau khi tải, vì API chưa có.
- Khi hộp thoại sửa phòng đang mở, thả file ra ngoài khung thì bỏ qua, để trình duyệt không mở file và rời trang (bổ sung 2026-12-26).
- Còn ảnh đã chọn chưa tải (duyệt 2026-12-26, mục D của bản vẽ): đóng hộp thoại thì hỏi ngay trong hộp thoại; bấm "Lưu" thì lưu nhưng giữ hộp thoại và chuyển sang tab Ảnh; đang tải thì không đóng được; tải lại trang hay đóng tab thì dùng hộp hỏi của trình duyệt.

**Danh sách đơn và bộ lọc:**
- Là bảng. Chưa có cột Tổng vì danh sách chưa trả giá tổng (cần đổi hợp đồng nếu muốn có).
- Có dropdown cơ sở trên thanh tiêu đề, mặc định là tất cả cơ sở. Lọc qua tham số `co-so` của `GET /api/v1/admin/bookings`, giữ trên URL cùng bộ lọc trạng thái.
- Thanh tiêu đề của đơn và lịch có dropdown cơ sở; bản vẽ đã cập nhật theo.

**Form khóa ngày:** có cơ sở (lọc danh sách phòng) và lý do. Khung giờ đã bỏ khỏi bản vẽ vì chưa làm; mục tạo đơn gọi điện ghi "(chưa làm)".

**Bố cục đã chỉnh so với bản vẽ 2026-12-24** (bản vẽ và canvas đã cập nhật cùng ngày):
- Bảng phòng chiếm toàn bộ chiều rộng.
- Bấm Sửa mở form trong hộp thoại rộng (sm:max-w-4xl); các ô giá nằm cùng hàng từ 640px.
- Điện thoại: bảng dùng chữ 12px, các ô số không xuống dòng, bảng cuộn ngang trong khung của nó; form sửa là tấm trượt từ dưới lên.
- Khung bao bảng có `position: relative` để nội dung ẩn của tiêu đề không làm trang rộng ra.

**Form phòng và cơ sở:**
- Nút Lưu tắt cho đến khi có thay đổi so với giá trị ban đầu.
- Lưu thành công: đóng form và báo toast xanh. Lỗi: giữ form mở và báo toast đỏ.
- Toast dựng trên Radix Toast; provider đặt ở khung quản trị.

**Chi tiết đơn (cập nhật 2026-12-25):**
- Mỗi thao tác đổi trạng thái (xác nhận, từ chối, hủy, hoàn thành) báo toast xanh kèm mã đơn khi thành công.
- Khi lỗi hoặc đơn đã đổi trạng thái (409) báo toast đỏ.
- Không còn dòng thông báo nội tuyến trong trang.
- Bản vẽ `docs/ui/admin-desktop.html`, `admin-mobile.html` và canvas đã có toast lỗi mẫu trên màn chi tiết đơn.

### Bố cục (việc 2.2, duyệt ngày 2026-12-18)

Bản vẽ cho máy tính và điện thoại lưu trong repo ở [docs/ui/](ui/README.md): HTML mở thẳng bằng trình duyệt, kèm ảnh chụp. Bản gốc để chỉnh sửa là [canvas thiết kế](https://claude.ai/artifact/4AEMN85Gn4EqtG6KvfhfNt); sửa canvas xong thì xuất lại vào `docs/ui/`. Chữ trong ngoặc vuông như `[giá]` là chỗ chờ nội dung thật. Mỗi lần đổi giao diện, canvas được cập nhật cùng lúc với bản trong repo.

| Trang | Đường dẫn | Việc |
|---|---|---|
| Trang chủ | `/` | 2.4 |
| Danh sách phòng | `/phong?co-so=&nhan=&tra=&khach=&gia=&loai=&tien-nghi=&xep=` | 2.5 |
| Chi tiết phòng | `/phong/[slug]` | 2.6 |
| Đặt phòng, bước 1–2 | `/dat-phong?phong=&nhan=&tra=&khach=` | 2.7 |
| Đã gửi, bước 3 | `/dat-phong/da-gui/[ma]` | 2.7 |
| Giới thiệu, liên hệ, câu hỏi | `/gioi-thieu`, `/lien-he`, `/cau-hoi-thuong-gap` | 2.8 |
| Chính sách | `/chinh-sach/huy-phong`, `/chinh-sach/bao-mat` | 2.8 |

- **Đường dẫn tiếng Việt không dấu** vì khách tìm bằng tiếng Việt. API vẫn giữ tên tiếng Anh như `/api/v1/rooms`.
- **Điện thoại:** ô tìm kiếm thu gọn thành một nút, chạm vào mở bảng chọn ngày từ dưới lên.
- **Bộ lọc danh sách phòng nằm trên URL** (việc 2.5): `co-so` là slug của một cơ sở, không có nghĩa là mọi cơ sở; `nhan`, `tra` dạng `YYYY-MM-DD`; `khach` 1–6; `gia` là `duoi-500`, `500-800` hoặc `tren-800`; `tien-nghi` là các slug cách nhau bằng dấu phẩy; `loai` là các loại phòng cách nhau bằng dấu phẩy; `xep` là `gia-tang` (mặc định, không ghi lên URL), `gia-giam` hoặc `rong-nhat`. Giá trị sai bị bỏ qua thay vì báo lỗi, để link cũ hay gõ tay vẫn mở được; hai ngày chỉ giữ khi đủ cả hai và ngày trả sau ngày nhận. Cơ sở, ngày và số khách đổi khi bấm "Tìm phòng"; giá, loại phòng, tiện nghi và cách sắp xếp đổi URL mà không cuộn lên đầu trang.
- **Bố cục danh sách phòng (chốt ngày 2026-12-18, bản vẽ trong `docs/ui/` đã cập nhật theo):** bố cục tham khảo trang danh sách phòng của một chuỗi homestay khác, chỉ lấy cách sắp xếp, không lấy nhận diện thương hiệu.
  - Thanh tìm kiếm có cơ sở, ngày và số khách, dính ở đầu trang khi cuộn. Trên điện thoại nó thu gọn thành nút mở bảng trượt.
  - Máy tính (từ `lg`): cột "Bộ lọc" bên trái gồm loại phòng (chọn nhiều), giá mỗi đêm (chọn một) và tiện nghi (chọn nhiều). Chọn đến đâu URL đổi đến đó. Ô sắp xếp nằm bên phải tiêu đề.
  - Dưới `lg`: hàng nút "Loại", "Tiện nghi", "Giá", "Sắp xếp" (tìm combo thì không có "Giá"), mỗi nút mở một bảng trượt; khi đủ bốn nút thì ẩn icon trên màn hẹp hơn 480px. Lựa chọn chỉ áp dụng khi bấm "Áp dụng". Nút hiện số bộ lọc đang chọn.
  - Danh sách một cột. Từ `md`, thẻ nằm ngang với ảnh bên trái. Trên ảnh có nhãn "Còn phòng" hoặc "Đã kín" khi khách đã chọn ngày. Thẻ có mã, tên, ô sức chứa và diện tích kèm icon, nhãn tiện nghi, giá và nút "Xem phòng".
  - Dưới danh sách là thanh phân trang: nút trước/sau, số trang (trang đầu, trang cuối và các trang kề trang hiện tại, chỗ hở là "…") và dòng "Trang N / M · tổng số phòng". Tối đa 8 phòng mỗi trang, giống nhau ở điện thoại và máy tính; nút cao 44px trên điện thoại. Bản vẽ cập nhật ngày 2026-12-21.
  - Giá lọc theo ba khoảng có sẵn thay vì thanh kéo, vì ba khoảng ghi lên URL gọn hơn và dễ chia sẻ hơn.
  - Không có đánh giá sao hay nút yêu thích, vì nằm ngoài phạm vi.
- **Nhiều cơ sở trên giao diện (chốt ngày 2026-12-18):**
  - Ô tìm kiếm ở trang chủ và trang danh sách có ô "Cơ sở" đứng đầu, chọn một cơ sở hoặc "Tất cả cơ sở". Chọn một vì khách thường đã biết muốn ở khu nào; muốn so sánh thì để "Tất cả cơ sở".
  - Thẻ phòng hiện tên cơ sở và quận. Phòng vẫn có đường dẫn riêng `/phong/[slug]`, slug là duy nhất trên mọi cơ sở. Mã phòng như "P.201" chỉ duy nhất trong một cơ sở.
  - Trang chủ thay khối "Vị trí" một địa chỉ bằng khối "Các cơ sở": mỗi cơ sở có địa chỉ, nút mở bản đồ và liên kết sang `/phong?co-so=`.
  - Bản đồ từng cơ sở (thêm ngày 2026-12-21): iframe Google Maps nhúng (`components/maps/google-map-embed.tsx`), ghim theo toạ độ `Branch.location`; cơ sở chưa có toạ độ thì để Google tìm theo `Branch.address` (chốt 2026-12-30, vì form quản trị không có ô toạ độ; địa chỉ nhập không rõ thì ghim có thể lệch). Nằm trong thẻ cơ sở ở trang chủ, trang Liên hệ và mục "Vị trí" ở trang chi tiết phòng (thêm 2026-12-30). Chọn iframe vì không cần API key, thư viện hay tài khoản thanh toán; đổi lại mỗi iframe chỉ ghim một điểm, không có một bản đồ chung nhiều ghim. Nếu sau này cần bản đồ chung thì dùng Maps JavaScript API (cần key, bật thanh toán, giới hạn key theo tên miền). Đã thử Leaflet/OpenStreetMap rồi bỏ. Iframe tải từ google.com ở trình duyệt khách. Toạ độ trong mock hiện là toạ độ tạm theo quận.
  - Footer bỏ dòng địa chỉ chung, chỉ giữ số điện thoại chung. Địa chỉ từng cơ sở nằm ở khối "Các cơ sở" và trang liên hệ.
  - Trang Liên hệ (chốt bố cục 2026-12-22): khối số điện thoại chung nền xanh, ba thẻ cơ sở (bản đồ, địa chỉ, "Mở bản đồ", "Xem phòng ở …"), lời mời đặt phòng. Chưa có nút Zalo vì dữ liệu chưa có số Zalo; thêm khi có số. Đường dẫn "Xem phòng ở" do trang `app` tính, vì feature `content` không import `rooms` (quy tắc ở `.claude/rules/frontend.md`).
  - Trang Câu hỏi thường gặp (chốt bố cục 2026-12-22, làm ở việc 2.17): câu hỏi chia ba nhóm (Đặt phòng và thanh toán; Nhận và trả phòng; Trong thời gian ở), trường `group` nằm ở mock. Máy tính có cột nhóm dính bên trái; điện thoại có dải nút nhóm cuộn ngang. Câu hỏi đầu tiên của trang mở sẵn, các câu còn lại đóng. Cuối trang là khối "Chưa thấy câu trả lời?" dẫn sang trang Liên hệ. Trang chủ vẫn hiện danh sách phẳng ba câu đầu.
  - Chưa có trang riêng cho từng cơ sở; khi cần thì thêm `/co-so/[slug]`.
- **Chính sách hủy phòng (chốt phương án 2, ngày 2026-12-22, bản vẽ `docs/ui/refund-policy-*.html`, làm ở việc 2.18):** hủy trước 3 ngày nhận phòng hoàn 100%; từ 1 đến 2 ngày trước hoàn 50%; trong ngày nhận phòng hoặc không đến thì không hoàn. Đổi ngày miễn phí một lần trước 3 ngày, nếu còn phòng trống. Mốc tham khảo từ chính sách linh hoạt và trung bình của Airbnb và cách ghi mốc hủy của khách sạn trên Rakuten; không có nguồn riêng của homestay Việt Nam. Chốt cùng ngày 2026-12-22 theo đề xuất: đơn theo giờ quy đổi theo số giờ trước giờ nhận phòng (trước 72 giờ hoàn 100%, từ 24 đến 72 giờ hoàn 50%, dưới 24 giờ không hoàn); chưa có gói không hoàn tiền giảm giá cho đến khi có nhu cầu; đơn chờ xác nhận hủy miễn phí cho đến khi chủ nhà xác nhận; không thu cọc.
- **Thanh điều hướng dưới trên điện thoại:** Trang chủ, Phòng, Tìm phòng (nút nổi ở giữa), Câu hỏi, Liên hệ. Ẩn ở chi tiết phòng và đặt phòng, nơi thanh giá và nút đặt nằm cuối màn hình thay chỗ. Không có mục "Đơn của tôi" như Lahomes vì chưa có tài khoản khách.
- **Đặt phòng 3 bước:** thông tin khách, xem lại, đã gửi kèm mã đơn. Lỗi "phòng vừa có người đặt" giữ nguyên thông tin đã nhập.
  - Quyết định ngày 2026-12-22: **email bắt buộc** (kênh gửi xác nhận và đổi trạng thái đơn, xem việc 3.10; khách chưa có tài khoản nên không tra cứu đơn được ở nơi khác). Trang đã gửi ghi chủ nhà gọi xác nhận trong **1 giờ**; con số này khác với thời gian giữ chỗ đơn chờ duyệt (câu hỏi mở, đề xuất 12 giờ). Khi gửi lỗi, thông báo hiện hotline `site.contact.phone` để khách gọi trực tiếp (số thật chưa có, hiện "đang cập nhật").
  - Chưa quyết, làm sau: nội dung chính sách cọc, hủy và hiển thị trên trang đã gửi; có trang tra cứu đơn bằng mã hay không. Cách khách biết đơn bị từ chối hoặc hết hạn: email, chốt 2026-12-25 (xem mục 10). Chưa làm: cuộn tới ô lỗi đầu tiên khi bấm tiếp tục; xử lý link `/dat-phong` cũ hết hiệu lực.

### Theme (duyệt ngày 2026-12-18, đổi theo tông Lahomes cùng ngày)

Chủ dự án chọn theo tông màu Lahomes: xanh lá, xanh rừng và nền kem. Thay cho quyết định trước đó là không dùng màu nhận diện của Lahomes. Màu lấy từ trang lahomes.vn, chỉnh nhẹ những màu chưa đạt độ tương phản AA. Đã đưa vào `frontend/src/app/globals.css`.

| Biến | Màu | Dùng cho | So với Lahomes |
|---|---|---|---|
| `primary` | `#388534` xanh lá | Nút chính, ngày đang chọn | Đậm hơn `#3F8F3A` một chút để chữ trắng đạt AA |
| `primary-deep` | `#1F4D3A` xanh rừng | Liên kết, mục đang chọn, nút khi trỏ chuột, nền footer | Giống |
| `accent` | `#7DBB4F` xanh non | Điểm nhấn nhỏ, luôn đi với chữ tối | Giống |
| `secondary` | `#E4EFE7`, chữ `#1F4D3A` | Nhãn tiện nghi | Giống |
| `background`, `card` | `#F7F3EA` kem, `#FFFFFF` | Nền trang, thẻ và form | Giống |
| `foreground`, `muted-foreground` | `#1D2A22`, `#5E6A62` | Chữ chính, chữ phụ | Chữ phụ đậm hơn `#7A857D`, vì màu đó chỉ đạt 3,5:1 |
| `border` | `#E3DDD0` | Viền | Giống |
| `destructive`, `success` | `#B3261E`, `#2E7D4F` | Lỗi, thành công | |

- Mọi cặp chữ và nền đạt độ tương phản AA: chữ trắng trên `primary` 4,6:1, `primary-deep` trên nền kem 8,7:1, chữ phụ trên nền kem 5,1:1. Chữ màu (liên kết, mục đang chọn) dùng `primary-deep`; `primary` trên nền kem chỉ đạt 4,2:1 nên chỉ dùng làm nền nút.
- **Font Be Vietnam Pro**, tải bằng `next/font` để có đủ dấu tiếng Việt và không gọi Google lúc khách mở trang. Bước build cần mạng để tải font.
- Bo góc 10px cho nút và ô nhập, 14–16px cho thẻ. Vùng bấm tối thiểu 44px. Ô nhập cỡ chữ 16px để iPhone không tự phóng to.

### Thư viện giao diện (chốt ngày 2026-12-18)

Chủ dự án chọn **Tailwind CSS 4 và shadcn/ui** để dựng toàn bộ giao diện.

- **Tailwind 4** cấu hình bằng CSS trong `frontend/src/app/globals.css` (`@theme inline`), không có `tailwind.config`. Chỉ dùng class sinh từ biến theme, không viết mã màu.
- **shadcn/ui** không phải gói npm: CLI chép mã nguồn component vào `frontend/src/components/ui/`, nên component thuộc về repo và sửa được. Cấu hình CLI ở `frontend/components.json` (kiểu `new-york`, RSC, đường dẫn `@/components/ui`, hàm `cn` ở `@/utils/cn`).
- **Thêm component:** chạy trong `frontend/` lệnh `pnpm dlx shadcn@4.24.1 add <tên>` (ghim phiên bản CLI), rồi `pnpm eslint src --fix` và `pnpm format` để theo quy ước import và format của repo. Chỉ thêm khi có chỗ dùng thật.
- **CLI 4.24 import `cn` từ gói npm `cn`** và tự cài gói đó, cùng `radix-ui` với dấu `^`. Repo giữ hàm `cn` ở `@/utils/cn` (clsx và tailwind-merge): đổi import sang `@/utils/cn`, gỡ gói `cn`, và ghim phiên bản chính xác cho thư viện mới. Icon dùng `lucide-react` theo `iconLibrary` trong `components.json`.
- **Không chạy lại `shadcn init`**, vì lệnh này ghi đè `globals.css` và theme đã duyệt. Sau mỗi lần `add`, xem diff của `globals.css` và bỏ các biến màu CLI tự thêm nếu trùng theme. `globals.css` đã có sẵn quy tắc `* { border-border }` mà component shadcn cần, vì chúng viết `border` không kèm màu.
- **Sau khi thêm, chỉnh cho khớp dự án:** named export, chữ tiếng Việt, vùng bấm tối thiểu 44px, ô nhập cỡ chữ 16px, chỉ dùng màu theme. Component shadcn không phải code sinh tự động theo nghĩa của `make generate`, nên được sửa tay; khi sửa nhiều so với bản gốc thì ghi chú ngắn đầu file.
- **Khác biệt về tên màu cần để ý:** shadcn dùng `accent` làm nền khi trỏ chuột (nút `ghost`, menu, lịch), còn ở dự án này `accent` là xanh non nổi bật. Component mới dùng `hover:bg-accent` thì đổi sang `hover:bg-muted` hoặc `hover:bg-secondary`. Component cần biến chưa có như `popover` thì thêm biến vào theme, chọn từ bảng màu ở trên.
- **Component hiện có** trong `components/ui/` đều lấy từ CLI (ngày 2026-12-18, thay bản tự viết ở việc 2.3): Button, Input, Textarea, Label, Badge, Card, Select, Field, Separator, Calendar, Popover, Drawer, Checkbox, RadioGroup. Phần đã chỉnh so với bản gốc ghi ở dòng đầu mỗi file. Button có thêm biến thể `accent`, cỡ mặc định cao 44px. `ImagePlaceholder` là component riêng của dự án.
- **Ô chọn và chọn ngày dùng component custom** (chủ dự án chốt ngày 2026-12-18, thay quyết định dùng `<select>` và `<input type="date">` gốc): giao diện đồng nhất trên mọi máy theo theme, và lịch phải làm mờ được ngày đã kín cho việc 2.6, ô ngày gốc không làm được. Đổi lại tốn thêm JavaScript và cần tự lo truy cập; Radix và react-day-picker đã có sẵn bàn phím và ARIA.
  - Ô chọn: `Select` (Radix). Lỗi của ô nhập: `Field`, `FieldLabel`, `FieldError`.
  - Chọn ngày: `DateRangePicker` ở `components/forms/`, ghép `Calendar` với `Popover` và `Drawer`. Một lịch chọn liền ngày nhận và ngày trả. Máy tính mở lịch hai tháng ngay dưới ô và tự đóng khi chọn đủ; điện thoại mở bảng trượt từ dưới lên một tháng, giữ mở để khách xem lại rồi bấm "Xong". Giá trị gửi kèm form qua ô ẩn dạng `YYYY-MM-DD`.
- **Ưu tiên theo thứ tự:** component đã có trong `components/ui/` → thêm từ shadcn/ui → tự viết bằng Tailwind khi shadcn không có. Thẻ HTML gốc như `<details>` vẫn được dùng khi đủ nhu cầu và không cần giao diện riêng.

### Ngày tháng ở frontend (chốt ngày 2026-12-18)

- Mọi logic ngày tháng ở frontend dùng **dayjs**, import từ `@/lib/dayjs` để plugin luôn được nạp. ESLint chặn import thẳng gói `dayjs`.
- Ngày nhận và trả phòng là chuỗi `YYYY-MM-DD`. Đọc bằng `parseIsoDate` trong `@/utils/date` (kiểu chặt, ngày không tồn tại như 30/02 trả `null`) và so sánh theo đơn vị `"day"`. Không đổi sang `Date` hay timestamp, để không bị lệch ngày theo múi giờ của máy khách.
- "Hôm nay" lấy theo giờ Việt Nam bằng `todayInVietnam()`. Mốc thời gian hệ thống (`timestamptz`) hiển thị bằng `dayjs(value).tz(VIETNAM_TIME_ZONE)`.
- Định dạng hiển thị đặt trong `@/utils/format`, như `formatDate` ra `05/12/2026`.
- **Chỗ nối với lịch:** react-day-picker làm việc với `Date` và tự dùng date-fns bên trong. Code của dự án không import date-fns (ESLint chặn); chỉ đổi qua lại ở ranh giới bằng `toCalendarDate` và `toIsoDate` trong `@/utils/date`.

### Dữ liệu mock hardcode (giai đoạn 2, chốt ngày 2026-12-18)

Giai đoạn 2 dựng giao diện trước, chưa có hợp đồng API. Để khi có API chỉ phải sửa một chỗ:

- Dữ liệu mock nằm trong tính năng của nó, ở `features/<tính năng>/mocks/`. Trang và component không import thẳng file mock.
- Trang lấy dữ liệu qua hàm trong `features/<tính năng>/api/`, khai báo `async` như lời gọi API thật. Giai đoạn 2 hàm này trả dữ liệu mock; khi có API thì thay ruột hàm bằng lời gọi qua `lib/api-client`, giữ nguyên chữ ký.
- Kiểu dữ liệu ở `features/<tính năng>/types/` lấy từ kiểu sinh ra của hợp đồng (`types/api.gen.ts`) từ việc 3.0; trước đó là kiểu tạm viết tay. Mock phải khớp kiểu sinh ra, nên lệch hợp đồng sẽ báo lỗi biên dịch.
- Đầu mỗi file mock ghi `// MOCK: thay bằng API ở việc 3.x` để tìm lại bằng `grep -r "MOCK:"`.
- Thuê theo giờ: đơn giá giờ suy từ `hourlyPriceFrom` (giờ tiếp theo bằng 40% giá đơn tối thiểu), nhận 14:00 và trả 12:00, mỗi phòng có khung 08:00–22:00; hai ngày giờ kín giả lập: đơn giờ 10:00–13:00 sau hôm nay hai ngày, và giờ bị đơn đêm kín chiếm (14:00 hôm đó tới 12:00 hôm sau).
- Mock không giả lập logic như lọc, sắp xếp hay tính lịch trống. Riêng các trường trả lời theo truy vấn được điền bằng phép tính đơn giản để giao diện có số liệu hợp lý: danh sách phòng có tổng tiền bằng giá đêm × số đêm, và một phòng luôn "đã kín" khi khách chọn ngày. Ngoại lệ duy nhất về lọc: danh sách phòng lọc theo cơ sở (thêm ngày 2026-12-18), vì tiêu đề ghi tên cơ sở mà danh sách hiện phòng nơi khác thì khó duyệt. Các bộ lọc khác vẫn không lọc. Trang chi tiết phòng không còn mock từ việc 3.7: lịch và giá lấy từ API. Quy tắc chọn ngày không đè lên đêm kín (`utils/availability.ts`) chỉ chặn sớm trên giao diện; API vẫn là nơi quyết định phòng còn trống. Giai đoạn này duyệt giao diện, chưa duyệt logic.
- **Phân trang danh sách phòng (thêm ngày 2026-12-21):** backend phân trang, frontend không cắt trang. URL có `trang=N` (từ 2; trang đầu không ghi); đổi bộ lọc thì về trang đầu. `getRooms` trả `RoomListPage` gồm `items`, `page`, `pageSize`, `total`, `availableTotal` (số phòng còn trống mọi trang, null khi chưa chọn ngày). Thứ tự (phòng đã kín xếp cuối) và đếm tổng do API làm trước khi cắt trang; số phòng mỗi trang do API quyết định (mock: 8, `MOCK_ROOMS_PAGE_SIZE`; chốt 2026-12-21: tối đa 8 phòng mỗi trang trên mọi thiết bị, vì server không biết thiết bị và link `trang=N` phải giống nhau giữa điện thoại và máy tính), trang vượt quá thì API trả trang cuối. Mock có 26 phòng, 11 phòng đã kín rải ở các trang cuối, để duyệt cả hai trạng thái và phân trang. Bộ lọc giá, tiện nghi và sắp xếp ở giai đoạn 2 chỉ đổi URL, mock chưa áp dụng; việc 3.2 làm ở API. Thanh phân trang là liên kết thật (`RoomPagination`). Sitemap lấy slug qua `getAllRoomSlugs`.
- **Phòng đã được đặt không cho chọn ngày và đặt (chốt ngày 2026-12-21, làm ở việc 2.12):** với phòng đã kín trong ngày giờ khách mang từ URL, trang chi tiết báo đã kín, khóa lịch và nút đặt, kèm liên kết sang phòng khác cùng ngày giờ (`RoomUnavailable` trong `RoomBookingProvider`). Giao diện chỉ chặn sớm; chặn thật do API và database (exclusion constraint ở việc 3.3), vì ràng buộc không trùng lịch luôn do database đảm bảo.

- **SEO (việc 2.9):** `SITE_URL` là địa chỉ công khai dùng cho canonical, sitemap và ảnh chia sẻ; `ALLOW_INDEXING` mặc định `false` để bản thử không lọt vào Google, chỉ đặt `true` khi ra mắt. Cả hai được cố định lúc build với trang tĩnh (xem `ARG` trong `frontend/Dockerfile`). Tắt stream metadata (`htmlLimitedBots: /.*/`, thêm ngày 2026-12-30): Next 16 mặc định đẩy metadata của trang động xuống `<body>`, Lighthouse báo thiếu mô tả; đổi lại trang chi tiết phòng chờ API trả phòng rồi mới bắt đầu trả HTML. `tsconfig.json` loại `.next/dev` khỏi kiểm tra kiểu vì file `validator.ts` do Next sinh cho chế độ dev có import thừa khi app có route metadata (robots, sitemap, ảnh).

## 12. Câu hỏi còn mở

| Câu hỏi | Cần trước | Đề xuất |
|---|---|---|
| Thuê theo đêm, giờ hay tháng? | Giai đoạn 2 | Đã chốt 2026-12-18: theo đêm và theo giờ; đổi 2026-12-29: theo ngày và theo combo (mục 11); theo tháng chưa làm |
| Khung giờ cho thuê theo giờ, giờ nhận/trả phòng đêm, giá giờ đầu/giờ tiếp theo | Giai đoạn 3 | Chốt 2026-12-23: cấu hình toàn hệ thống trong bảng `settings`; giá trị hiện tại 08:00–22:00, 14:00/12:00, số liệu mock |
| Cần thời gian dọn phòng giữa hai đơn (cả đơn giờ) không? | Việc 3.3 | Chưa có; hiện đơn sau được bắt đầu ngay khi đơn trước kết thúc |
| Khoảng giá lọc khi thuê theo giờ? | Giai đoạn 3 | Chốt 2026-12-29: tìm theo combo thì ẩn bộ lọc giá |
| Admin duyệt hay thanh toán online? | Giai đoạn 2 | Admin duyệt |
| Có song ngữ không? | Giai đoạn 2 | Chưa có đề xuất, tùy tệp khách |
| Logo, ảnh phòng thật? | Giai đoạn 2 | Chưa có; màu và font đã chốt ở mục 11 |
| Đơn chờ duyệt giữ chỗ bao lâu? | Giai đoạn 3 | Chốt 2026-12-23: 12 giờ, cấu hình trong bảng `settings` |
| Quy tắc giá khi nhiều mức trùng ngày? | Việc 3.4 | Chốt 2026-12-23: dùng `priority`, mức cao hơn thắng; cách xử lý khi trùng `priority` chưa chốt |
| Quy tắc giá, cọc, hủy? | Giai đoạn 3 | Chưa có |
| Có bán trên Airbnb, Booking không? | Giai đoạn 3 | Đã bỏ việc đồng bộ lịch khỏi giai đoạn 3 (đã bỏ khỏi plan). Nếu sau này bán trên đó thì lập plan riêng |
| Lưu ảnh phòng ở đâu? | Việc 3.11 | Chốt 2026-12-23: Cloudflare R2 (tương thích S3), MinIO khi chạy dev; gói miễn phí đủ cho quy mô dự kiến. Database chỉ lưu khóa của ảnh. Web chỉ cho `next/image` đọc dưới `STORAGE_PUBLIC_BASE_URL` (`config/images.ts`, cố định lúc build); kho ảnh chạy trên máy (`localhost`) thì tắt tối ưu ảnh, vì Next chặn địa chỉ nội bộ. Từ 2026-12-26 MinIO dùng image `pgsty/minio` và `pgsty/mc` (dự án Pigsty, bên thứ ba), ghim theo digest, vì image chính thức không còn kéo được; chỉ dùng cho máy dev và CI. |
| Admin có một hay nhiều tài khoản? | Việc 3.8 | Chốt 2026-12-23: nhiều tài khoản, có vai trò. Đổi 2026-12-24: nhiều tài khoản nhưng **chỉ có một vai trò admin**, không còn cột `role` |
| Admin đăng nhập bằng gì? | Việc 3.8 | Chốt 2026-12-24: email và mật khẩu. Mọi endpoint admin từ chối khi chưa đăng nhập; có khóa tạm sau nhiều lần sai (`failed_attempts`, `locked_until`) |
| Admin nhận thông báo qua đâu? | Việc 3.10 | Chốt 2026-12-24: qua email |
| Gửi email bằng dịch vụ nào? | Việc 3.10 | Chốt 2026-12-25: Resend, gọi HTTP API bằng `net/http` (không thêm SDK). Cấu hình `MAIL_API_KEY`, `MAIL_FROM`. Thông báo nằm trong bảng `notifications` cùng giao dịch với đơn, worker gửi sau; lỗi thì thử lại tối đa 8 lần, lùi dần, không làm mất đơn |
| Đơn mới gửi email cho ai? | Việc 3.10 | Chốt 2026-12-25: mọi tài khoản admin đang hoạt động (lấy từ `admin_users`), kể cả đơn admin tạo qua điện thoại. Khách đặt trên web nhận thêm email xác nhận đã nhận đơn, khớp dòng "nhận xác nhận đơn" ở form đặt phòng |
| Khách có nhận lý do từ chối qua email không? | Việc 3.10 | Chốt 2026-12-24: có. Email gửi cho khách khi đơn bị từ chối, nội dung gồm lý do admin nhập. Đơn không có email khách (đơn admin tạo qua điện thoại) thì bỏ qua, không gửi |
| Phiên đăng nhập admin lưu và gửi thế nào? | Việc 3.8 | Chốt 2026-12-24 khi làm 3.8: cookie `hh_admin` HttpOnly, Secure, SameSite=Strict, sống 12 giờ; database chỉ lưu SHA-256 của token. Chống CSRF bằng SameSite và bắt buộc `Content-Type: application/json` cho mọi yêu cầu ghi trong `/api/v1/admin`. Đổi 2026-12-26 (3.11): tải ảnh phòng (`POST /api/v1/admin/rooms/{slug}/images`) nhận `multipart/form-data` thay cho base64 trong JSON, để body không phình 33%. Đây là ngoại lệ duy nhất; route này chỉ còn SameSite=Strict và kiểm tra `Sec-Fetch-Site` chống CSRF, body giới hạn 5 MB cộng 64 KB |
| Mật khẩu admin băm thế nào, khóa khi đăng nhập sai ra sao? | Việc 3.8 | Chốt 2026-12-24 khi làm 3.8: argon2id theo tham số tối thiểu của OWASP; sai 5 lần liên tiếp thì khóa 15 phút, trong thời gian khóa trả 429 kể cả khi đúng mật khẩu |
| Màn admin gồm những gì? | Việc 3.9, 3.11 | Chốt 2026-12-24: đơn (xác nhận, từ chối, hủy, hoàn thành; xem danh sách theo trạng thái; tạo đơn cho khách gọi điện); lịch theo phòng (khóa và mở ngày hoặc khung giờ); cơ sở và phòng (thêm, sửa, ẩn, quản lý ảnh, sửa giá); cấu hình trong bảng `settings`; xem lịch sử đổi trạng thái và `audit_events`. Mọi admin có đủ quyền như nhau. Đơn hoàn thành hoặc đã hủy không đổi trạng thái; không xóa cứng; từ chối và hủy bắt buộc có lý do |
| Hủy đơn có cần lý do không? | Việc 3.9 | Chốt 2026-12-24: có, như từ chối. Lý do lưu trong lịch sử của đơn. Ô lý do hiện cho cả từ chối và hủy. |
| Admin có xem giá từng đêm của đơn không? | Việc 3.9 | Chốt 2026-12-24: có. Chi tiết đơn lấy giá đã chốt từ `booking_price_lines`. Đơn theo giờ không có dòng nào, chỉ có tổng. |
| Danh sách đơn có những tab lọc nào? | Việc 3.9 | Chốt 2026-12-24: Chờ duyệt, Đã xác nhận, Hoàn thành, Đã hủy, Đã từ chối, Hết hạn, Tất cả. Mỗi tab là một trạng thái, riêng Tất cả không lọc. |
| Admin đăng xuất ở đâu? | Việc 3.9 | Chốt 2026-12-24: nút Đăng xuất ở chân khung quản trị, cùng email admin đang đăng nhập. Gọi `DELETE /api/v1/admin/session`, sau đó về trang đăng nhập. |
| Khu công khai và khu quản trị có khung riêng không? | Giai đoạn 2 | Chốt 2026-12-24: có. Trang khách nằm trong nhóm route `app/(site)`, có header, footer và thanh tab trên điện thoại. Khu quản trị và trang đăng nhập không có. Layout gốc chỉ có `html`, `body` và provider. URL không đổi. |
| Phòng và cơ sở xóa cứng hay chỉ ẩn? | Việc 3.11 | Chốt 2026-12-23: chỉ ẩn, không xóa cứng |
| Form sửa giá phòng lưu vào đâu? | Việc 3.11 | Đổi 2026-12-29 (mục 11): giá một ngày vẫn là quy tắc `base`; giá combo lưu ở `room_combo_prices`, không còn ghi giá giờ. Chốt 2026-12-24 (phần giá giờ đã bỏ): giá đêm, giá giờ đầu và giá giờ sau trên form là quy tắc `kind = base` của chính phòng (không theo thứ, không theo ngày, `priority` 0) trong `price_rules`. Quy tắc cuối tuần, lễ và mùa cao điểm không đổi trên form này, vẫn thắng theo `priority` như việc 3.4. Đổi giá chỉ ảnh hưởng báo giá và đơn mới; đơn đã đặt giữ dòng giá đã chốt |
| Danh sách phòng quản trị có phân trang không? | Việc 3.11 | Chưa chốt: hiện chưa phân trang vì số phòng còn ít; quy tắc dự án yêu cầu phân trang cho danh sách dài, cần người dùng xác nhận |
| Đơn admin tạo cho khách gọi điện có bắt buộc email khách không? | Việc 3.9 | Chốt 2026-12-24: không bắt buộc. Đơn do admin tạo lưu `customer_email = ''` (cột vẫn `NOT NULL`, không cần migration). Đơn của khách vẫn bắt buộc email. Thông báo email (3.10) bỏ qua đơn có email rỗng |
| Admin có được sửa bảng `settings` khi đã có đơn đang giữ lịch không? | Việc 3.9 | Chốt 2026-12-24: được sửa. Thay đổi chỉ áp dụng cho đơn mới và báo giá mới; đơn đã đặt giữ nguyên `start_at`, `end_at`, dòng giá và `hold_expires_at`. Mỗi lần sửa ghi `before` và `after` vào `audit_events`. Nếu đổi làm đơn sẵn có nằm ngoài cấu hình mới (ví dụ thu hẹp khung giờ thuê theo giờ) thì cảnh báo và liệt kê đơn bị ảnh hưởng, không chặn |
| Số điện thoại khách lưu đầy đủ hay băm? | Việc 3.5 | Chốt 2026-12-23: lưu đầy đủ để tra cứu; không ghi vào log |
| Giới hạn số lần gửi đơn (theo IP, theo số điện thoại, khoảng thời gian)? | Việc 3.5 | Chốt 2026-12-23: đếm trong bảng `booking_submissions` của Postgres; theo IP băm (HMAC với `IP_HASH_SECRET`) tối đa 10 lần mỗi giờ; theo số điện thoại tối đa 3 đơn đang chờ và 5 lần mỗi 24 giờ. Chỉ các yêu cầu tới bước ghi đơn được tính; yêu cầu bị 409 hoặc 400 bị hoàn tác nên không được đếm |
| Deploy ở đâu, ngân sách hằng tháng? | Giai đoạn 4 | Chưa có |

## 12. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| PR lỗi vẫn merge được | Bật branch protection cho `main`; repo private có thể cần gói trả phí |
| Dữ liệu mock khác API thật | Mock gom trong `features/*/mocks/` sau hàm `api/`; kiểu lấy từ hợp đồng sinh ra nên lệch sẽ báo lỗi biên dịch; CI kiểm tra code sinh ra |
| Thư viện chưa theo kịp TypeScript 7, ESLint 10 | Ghim phiên bản, xem lại khi các plugin hỗ trợ |
