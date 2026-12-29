# Happy Home

Trang web giới thiệu và cho thuê phòng homestay. Frontend dùng Next.js, backend dùng Go, database dùng Postgres.

Quyết định thiết kế nằm ở [docs/design.md](docs/design.md), việc cần làm nằm ở [docs/plan](docs/plan/README.md).

## Cần có sẵn

- Docker đang chạy
- Go 1.25 trở lên (Go tự tải đúng bản 1.27 của dự án)
- Node 24.18 trở lên, cùng pnpm. Nếu dùng nvm: `nvm install`
- `make` và `git`

## Bắt đầu

```bash
make setup
make dev
```

Mở http://localhost:3000. Trang http://localhost:3000/status cho biết web, API và database đã nối với nhau chưa.

Postgres dùng cổng 5433 để không trùng với bản cài sẵn trên máy. Nếu cổng này đã bị dùng, sửa `POSTGRES_PORT` và cổng trong `DATABASE_URL` ở file `.env`.

## Trang quản trị

Truy cập `/admin/dang-nhap` để đăng nhập vào trang admin, ví dụ http://localhost:3000/admin/dang-nhap khi chạy `make dev`. Đăng nhập xong sẽ chuyển sang trang đơn đặt phòng `/admin/don`.

Không có trang đăng ký. Tạo tài khoản admin bằng dòng lệnh, chạy ở thư mục gốc khi Postgres đang chạy và đã migrate (`make dev` làm cả hai). Đổi `admin@example.com` thành email của bạn, chạy lệnh rồi gõ mật khẩu và nhấn Enter (mật khẩu không hiện lên và không lưu vào lịch sử shell):

```bash
(while IFS= read -r line || [[ -n $line ]]; do [[ $line == [A-Z]*=* ]] && export "$line"; done < .env; cd backend && IFS= read -rs password && printf '%s\n' "$password" | go run ./cmd/admin create -email admin@example.com)
```

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `make dev` | Chạy để phát triển |
| `make dev-mock` | Chạy web với API giả, không cần backend |
| `make up`, `make down` | Chạy và dừng toàn bộ bằng Docker |
| `make generate` | Sinh code sau khi sửa `openapi.yaml` hoặc SQL |
| `make format` | Tự sửa format và lỗi lint đơn giản |
| `make check` | Chạy mọi kiểm tra trước khi mở PR |
| `make e2e` | Chạy E2E trên bản Docker. Cổng 3000 đang bận thì dùng `WEB_PORT=3100 make e2e` |
| `make audit` | Tìm lỗ hổng đã biết trong thư viện |

Chạy `make` để xem đầy đủ.

## Quy ước

- **Thêm tính năng:** theo các bước trong [.claude/skills/add-feature](.claude/skills/add-feature/SKILL.md), lấy `health` làm khuôn.
- **Viết code:** theo [.claude/rules](.claude/rules).
- **Dữ liệu:** tiền VND lưu số nguyên, ngày ở lưu kiểu `date`, mốc thời gian lưu UTC.
- **Commit:** theo Conventional Commits, ví dụ `feat(booking): thêm form đặt phòng`.

## Khi đưa lên GitHub

Bật branch protection cho `main` và đặt **`ci-ok`** là kiểm tra bắt buộc. Nếu không, PR lỗi vẫn merge được.
