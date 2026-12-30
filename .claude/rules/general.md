# Quy định chung

Lý do của các quyết định nằm ở `docs/design.md`. Nếu yêu cầu mới trái với tài liệu đó, nêu ra và hỏi trước khi làm; khi đã đổi quyết định thì cập nhật tài liệu trong cùng thay đổi.

## Phạm vi
- Source code chỉ nằm trong `backend/` và `frontend/`. Thư mục gốc chỉ chứa cấu hình dùng chung.
- Không thêm thư viện hay hạ tầng mới nếu chưa có nhu cầu cụ thể. Khi thêm, nói rõ lý do.
- Không tự chọn câu trả lời cho mục "Câu hỏi còn mở" trong design doc. Hãy hỏi.

## Chất lượng
- Chạy `make check` trước khi báo hoàn thành. Nếu không chạy được hoặc có lỗi, nói rõ.
- Không tắt rule lint, bỏ qua test hay dùng `--no-verify` để qua kiểm tra. Nếu thật sự cần tắt một rule, chỉ tắt đúng dòng đó và ghi lý do.
- Không sửa tay code sinh tự động. Sửa nguồn rồi chạy `make generate`. Component shadcn/ui trong `frontend/src/components/ui/` không thuộc loại này, được sửa tay.

## Dữ liệu
- ID phòng (`rooms.id`, `room_id`) là UUIDv7 (`uuid.UUID` trong Go); các bảng khác dùng `bigint` identity. API và URL gọi phòng bằng `slug`, không bằng ID. Chi tiết ở `docs/design.md` mục 10.
- Tiền VND: số nguyên, đơn vị đồng. Không dùng số thực.
- Ngày nhận và trả phòng: kiểu `date`, dạng `YYYY-MM-DD`, không kèm giờ hay múi giờ.
- Mốc thời gian hệ thống: `timestamptz`, lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`.
- Khoảng ngày ở không tính ngày trả phòng: `[check_in, check_out)`.
- Thuê theo giờ: một ngày, giờ tròn, tối thiểu 2 giờ, `[start, start + hours)`; chung lịch với đơn đêm (đêm chiếm từ giờ nhận phòng tới giờ trả phòng hôm sau). Chi tiết ở `docs/design.md` mục 11.
- Đặt theo combo (chốt 2026-12-29): đặt theo giờ tự do đã ẩn, đơn giờ tính giá combo rẻ nhất; combo đêm là `stay_kind = overnight`, 21:00 đến 09:00 hôm sau (`check_out = check_in + 1`). Chi tiết ở `docs/design.md` mục 11.
- Gói combo theo từng phòng (chốt 2026-12-30): gói 2h, 3h, 4h, 6h, 7h và combo đêm, phòng nào bán gói nào thì có giá gói đó, để trống (NULL) là không bán. Phòng chỉ có giá ngày chỉ đặt theo ngày. Không giả định phòng nào cũng đủ gói. Chi tiết ở `docs/design.md` mục 11.
- Một chủ có nhiều cơ sở, mỗi cơ sở nhiều phòng. Cơ sở trong code, database và API gọi là `branch`, trên URL là `co-so`.

## Bảo mật
- Không commit secret. Biến môi trường mới phải có trong `.env.example` với giá trị mẫu.
- Không ghi log mật khẩu, token, số điện thoại hay email của khách.

## Git
- Commit theo Conventional Commits: `feat(booking): ...`, `fix(room): ...`.
- Xong mỗi bước (một mã việc trong `docs/plan/`, hoặc một yêu cầu thay đổi riêng) thì tạo ngay một commit, sau khi `make check` đạt. Không gộp nhiều bước vào một commit, không để dồn thay đổi chưa commit sang bước sau.
- Cùng commit đó cập nhật docs liên quan: trạng thái việc trong `docs/plan/`, quyết định mới trong `docs/design.md`, và `.claude/rules/` hay skill nếu quy ước đổi.
- Trước mỗi commit phải có một sub agent độc lập review các file thay đổi:
  - Thời điểm: sau khi `make check` đạt và đã `git add` đúng những file sẽ commit.
  - Gọi một sub agent mới (không dùng fork, để không mang theo ngữ cảnh và kết luận của phiên đang làm). Giao cho nó yêu cầu gốc và phạm vi `git diff --cached`; không nói trước là thay đổi đã đúng. Sub agent chỉ đọc và nhận xét, không sửa file, không commit.
  - Nó kiểm tra: đúng yêu cầu, lỗi logic, bảo mật (secret, dữ liệu khách), đúng `CLAUDE.md`, `.claude/rules/` và `docs/design.md`, docs đã cập nhật cùng thay đổi.
  - Nó kết luận `OK` hoặc `CẦN SỬA`, mỗi điểm cần sửa ghi `file:dòng`, vấn đề và lý do. Góp ý không bắt buộc thì ghi riêng, không chặn commit.
  - `OK`: được commit đúng nội dung đã review.
  - Hook pre-commit (lefthook, `stage_fixed`) có thể tự sửa file rồi stage lại ngay lúc commit. Ghi lại `git write-tree` trước khi review và so với `git rev-parse HEAD^{tree}` sau khi commit; nếu khác thì gọi sub agent review lại commit đó (`git show HEAD`) trước khi push hay làm bước tiếp. Nếu lần review này ra `CẦN SỬA` (hoặc không kết luận rõ): không push, báo người dùng, sửa bằng một commit mới (cũng qua review).
  - `CẦN SỬA`: không commit. Báo lại các điểm cần chỉnh sửa cho người dùng. Sau khi sửa (hoặc file staged thay đổi vì bất kỳ lý do gì) thì review lại từ đầu.
  - Không gọi được sub agent hoặc nó không kết luận rõ: không commit, báo người dùng.
- Thứ tự khi đổi giao diện: (1) bản vẽ trong `docs/ui/` được duyệt, (2) canvas thiết kế trên Claude (artifact "Happy Home – bố cục giao diện (2.2)") được cập nhật, (3) mới đến code trang. Không viết code giao diện khi canvas chưa khớp bản vẽ đã duyệt. Canvas cập nhật artboard tương ứng, thêm artboard nếu trang mới.
- Mỗi lần đổi giao diện thì cập nhật cả `docs/ui/README.md`, mục 11 của `docs/design.md` và canvas trong cùng lần làm việc, để các nơi nói cùng một điều.
- Không push thẳng lên `main`.
- Tên nhánh: bắt đầu bằng một tiền tố `feat`, `fix`, `docs`, `chore`, `update` hoặc `refactor`, rồi `/`, rồi mô tả bằng tiếng Anh viết thường, nối bằng dấu gạch ngang. Ví dụ: `feat/room-list-filter`, `fix/booking-date-range`, `docs/branch-naming-rule`.
