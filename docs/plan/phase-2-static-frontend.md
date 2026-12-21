# Giai đoạn 2. Frontend tĩnh

[← Giai đoạn 1](phase-1-foundation.md) · [Tổng quan](README.md) · [Giai đoạn 3 →](phase-3-features.md)

Nhãn **[GĐ]** là giả định chưa được chốt, xem [bảng giả định](README.md#giả-định-đang-dùng).

**Mục tiêu:** khách xem được toàn bộ giao diện. Dựng khung và thành phần tĩnh trước; chỗ cần dữ liệu từ API dùng dữ liệu mock hardcode, theo [quy ước mock](../design.md#dữ-liệu-mock-hardcode-giai-đoạn-2-chốt-ngày-2026-12-18).
**Ngoài phạm vi:** hợp đồng API (dời sang [3.0](phase-3-features.md)), database, lưu đơn thật, trang quản trị.

## Chuẩn bị

- [ ] **2.0 Chốt câu hỏi còn mở** của giai đoạn 2 trong design doc, kèm trang mẫu, logo và ảnh phòng nếu có.
  *Xong khi:* [bảng giả định](README.md#giả-định-đang-dùng) không còn dòng nào thuộc giai đoạn này.

- **2.1 Hợp đồng API cho phía khách:** dời sang [3.0](phase-3-features.md) (chốt ngày 2026-12-18). Giai đoạn này dùng dữ liệu mock hardcode.

- [ ] **2.2 Thiết kế**
  - Sơ đồ trang, bố cục từng trang cho điện thoại và máy tính
  - Màu, kiểu chữ, khoảng cách, đưa vào theme trong `globals.css`

  *Xong khi:* bạn duyệt bố cục **trước** khi viết trang.
  *Hiện tại:* bố cục và theme đã duyệt ngày 2026-12-18, xem [design.md mục 11](../design.md#11-giao-diện). Đánh dấu xong khi PR được merge.

## Các trang

- [ ] **2.3 Khung chung:** header, footer, menu điện thoại, component cơ bản, định dạng tiền và ngày.
  *Xong khi:* mọi trang dùng chung khung, dùng được bằng bàn phím.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell`, chờ PR merge. Component cơ bản sau đó được thay bằng bản shadcn/ui, xem [design.md mục 11](../design.md#thư-viện-giao-diện-chốt-ngày-2026-12-18).

- [ ] **2.4 Trang chủ:** ảnh giới thiệu, ô tìm theo cơ sở, ngày và số khách, phòng nổi bật, các cơ sở, lời mời đặt phòng.
  *Xong khi:* tìm kiếm dẫn sang danh sách với đúng bộ lọc.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell` với dữ liệu mock, chờ PR merge. Ô tìm dùng Select và bộ chọn khoảng ngày custom; E2E đi hết luồng tìm phòng. `/phong` còn trả 404 cho tới 2.5. Ngày 2026-12-18 thêm ô cơ sở và khối "Các cơ sở" thay khối vị trí một địa chỉ.

- [ ] **2.5 Danh sách phòng:** thẻ phòng, bộ lọc (có cơ sở), sắp xếp; trạng thái đang tải, trống, lỗi.
  *Xong khi:* bộ lọc nằm trên URL, tải lại hay chia sẻ link vẫn giữ nguyên.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell` với dữ liệu mock, chờ PR merge. Bố cục đã đổi theo trang tham khảo: thanh tìm kiếm dính đầu trang, cột bộ lọc giá và tiện nghi (máy tính), nút mở bảng trượt Tiện nghi / Giá / Sắp xếp (điện thoại), thẻ phòng nằm ngang có cơ sở, tổng tiền hoặc "đã kín"; lọc theo cơ sở trong ô tìm kiếm; trạng thái đang tải, trống, lỗi. E2E kiểm tra tải lại vẫn giữ bộ lọc. Mock chỉ lọc theo cơ sở, chưa lọc theo bộ lọc khác hay sắp xếp thật. `/phong/[slug]` còn trả 404 cho tới 2.6.

- [ ] **2.6 Chi tiết phòng** **[GĐ]**: thư viện ảnh, tiện nghi, nội quy, cơ sở và bản đồ của cơ sở, lịch chọn ngày, khung giá.
  *Xong khi:* ngày kín không chọn được; khách mới nhận phòng được đúng ngày khách cũ trả.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell` với dữ liệu mock, chờ PR merge. Có thư viện ảnh (chỗ giữ ảnh), lịch inline làm mờ và gạch ngang ngày kín, khung giá dính bên phải (máy tính), thanh đặt phòng cuối màn hình (điện thoại), phòng khác; ngày và số khách trên URL được giữ làm giá trị ban đầu. Mock: ba đêm kể từ hôm nay luôn kín (trừ phòng "đã kín"), tổng tiền là giá thấp nhất × số đêm, bảng giá theo ngày chỉ là ví dụ. Nút đặt dẫn tới `/dat-phong`, còn 404 cho tới 2.7. Bản đồ chưa có, đang là chỗ giữ.

- [ ] **2.7 Form đặt phòng** **[GĐ]**: thông tin khách, xem lại đơn, trang xác nhận có mã đơn. Dùng React Hook Form và Zod.
  *Xong khi:* lỗi nhập hiện ngay cạnh ô; xử lý được trường hợp "phòng vừa có người đặt"; bấm hai lần không gửi hai đơn.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell` với dữ liệu mock, chờ PR merge. `/dat-phong` có bước 1 (thông tin khách, kiểm tra bằng Zod), bước 2 (xem lại, có nút Sửa), `/dat-phong/da-gui/[ma]` hiện mã đơn `HH-XXXXXX` kèm nút sao chép. Gửi qua server action giả (`features/bookings/api/create-booking.ts`): phòng `phong-cua-so` luôn báo "vừa có người đặt" để dựng giao diện lỗi, còn lại trả mã ngẫu nhiên, chưa lưu gì. Nút gửi khóa bằng ref và state, kèm khóa chống gửi trùng (`idempotencyKey`) để API thật dùng ở 3.5. Đã thêm `react-hook-form` và `@hookform/resolvers`. Link thiếu thông tin hoặc ngày đè đêm kín thì báo "Chưa thể đặt phòng này". Dòng "Chủ nhà sẽ gọi xác nhận trong [thời gian]" chờ nội dung thật.

- [ ] **2.8 Trang nội dung:** giới thiệu, liên hệ (địa chỉ và bản đồ từng cơ sở), câu hỏi thường gặp, chính sách hủy, chính sách bảo mật.
  *Xong khi:* đủ trang, phần chưa có nội dung thật được đánh dấu rõ.
  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell`, chờ PR merge. Đủ năm trang: `/gioi-thieu`, `/lien-he` (số điện thoại chung và địa chỉ, bản đồ từng cơ sở), `/cau-hoi-thuong-gap`, `/chinh-sach/huy-phong`, `/chinh-sach/bao-mat`, dùng chung khung `ContentPage` ở `features/content`. Mỗi trang có ghi chú "Bản nháp" và chữ trong ngoặc vuông là chỗ chờ nội dung thật. Chính sách bảo mật chỉ viết sẵn những gì form đặt phòng thu thập, phần còn lại chờ chủ nhà. Trang chủ lấy 3 câu đầu từ cùng danh sách câu hỏi. Bản đồ chưa có, đang là chỗ giữ; liên hệ hiện "Đang cập nhật" khi chưa có số điện thoại.

## Hoàn thiện

- [ ] **2.9 SEO, tốc độ, truy cập:** metadata, ảnh chia sẻ, sitemap, robots, dữ liệu có cấu trúc, tối ưu ảnh.
  *Xong khi:* Lighthouse trên điện thoại đạt từ 90 ở cả bốn mục cho trang chủ và chi tiết phòng.
  *Hiện tại:* đã làm trên nhánh `feat/ui-design-and-shell`, chờ PR merge. Có `robots.txt`, `sitemap.xml` (trang tĩnh và từng phòng, không có `/dat-phong`), ảnh chia sẻ và icon sinh bằng `next/og`, `metadataBase`, canonical cho `/phong` và `/phong/[slug]` (bỏ ngày và số khách trên URL), JSON-LD `LodgingBusiness` ở trang chủ và `HotelRoom` kèm breadcrumb ở chi tiết phòng. Biến mới `SITE_URL` và `ALLOW_INDEXING` (mặc định `false`: robots chặn toàn bộ và thẻ `noindex`, đặt `true` khi ra mắt thật). Chưa có FAQPage vì câu trả lời còn là chỗ giữ. Lighthouse trên điện thoại (bản build, `ALLOW_INDEXING=true`): trang chủ 100 ở cả bốn mục ba lần đo liên tiếp; chi tiết phòng Truy cập, Thực hành tốt và SEO đều 100, Hiệu năng 87–100 tùy lần đo vì máy đo đang quá tải (load average hơn 20), cần đo lại trên máy rảnh hoặc CI. Đã sửa hai lỗi tìm thấy khi đo: lịch trên trang phòng tự cướp focus làm trang cuộn xuống, và chân trang bị đẩy xuống khi khung chờ được thay bằng nội dung (CLS 0,26 về 0).

- [x] **2.9a Thuê theo giờ** *(yêu cầu thêm ngày 2026-12-18)*: bổ sung đặt theo giờ bên cạnh đặt theo đêm, chung lịch phòng. Quy tắc ở `docs/design.md` mục 11, "Thuê theo đêm và theo giờ".

  *Hiện tại:* đã xong trên nhánh `feat/ui-design-and-shell` với dữ liệu mock. Có nút Theo đêm / Theo giờ ở ô tìm kiếm và trang chi tiết phòng, chọn ngày + giờ nhận + số giờ, danh sách và thẻ phòng hiện giá theo giờ, form đặt phòng và tóm tắt đơn theo giờ. Logic khung giờ ở `utils/hourly.ts` có test; đơn giá giờ và giờ kín là mock. Chưa làm mờ lịch đêm theo đơn giờ, chưa có khoảng giá lọc riêng cho giờ, bản vẽ `docs/ui/` chưa cập nhật.

## Chi tiết giao diện từng trang

Làm **sau khi xong các việc 2.0 đến 2.9a**, trước khi deploy thử. Mỗi trang một việc, khoảng một PR. Mục đích: đi lại từng trang đã dựng ở 2.4 đến 2.9a, chỉnh chi tiết giao diện (khoảng cách, kiểu chữ, hình ảnh, trạng thái, chuyển động) cho khớp bản vẽ và đủ tinh tế để duyệt. Chỉ sửa giao diện, không đổi nghiệp vụ hay dữ liệu mock; yêu cầu đổi nghiệp vụ thì dừng và hỏi.

**Làm cho mỗi trang:**
- Đối chiếu bản vẽ trong [docs/ui](../ui/README.md) ở điện thoại (375px) và máy tính (1280px); trang chưa có bản vẽ thì vẽ bổ sung và duyệt bố cục trước khi sửa code.
- Rà đủ trạng thái: đang tải, trống, lỗi, ngày kín, dữ liệu dài, không có ảnh.
- Truy cập: dùng được bằng bàn phím, tương phản đạt, có nhãn cho trình đọc màn hình.
- Chụp lại ảnh ở `docs/ui/screenshots/` nếu bản vẽ đổi; cập nhật E2E nếu luồng đổi.

**Chi tiết cụ thể từng trang** (các điểm cần chỉnh) do bạn bổ sung vào dòng *Hiện tại* của việc đó trước khi bắt đầu; phần dưới chỉ liệt kê phạm vi.

- [ ] **2.10 Trang chủ** (`/`): Ô tìm (cơ sở, ngày, số khách, theo đêm/giờ), phòng nổi bật, khối "Các cơ sở", câu hỏi thường gặp, lời mời đặt phòng.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `home-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.11 Danh sách phòng** (`/phong`): Thanh tìm kiếm dính, bộ lọc giá và tiện nghi, sắp xếp, thẻ phòng, bảng trượt trên điện thoại, trạng thái đang tải, trống, lỗi.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `rooms-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.12 Chi tiết phòng** (`/phong/[slug]`): Thư viện ảnh, tiện nghi, nội quy, bản đồ cơ sở, lịch chọn ngày, khung giá và thanh đặt phòng trên điện thoại, phòng khác.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `room-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.13 Form đặt phòng** (`/dat-phong`): Bước 1 thông tin khách, bước 2 xem lại đơn, thông báo lỗi và trạng thái gửi.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng bản vẽ `booking-*.html`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.14 Trang đã gửi yêu cầu** (`/dat-phong/da-gui/[ma]`): Mã đơn và nút sao chép, tóm tắt đơn, bước tiếp theo cho khách.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.15 Giới thiệu** (`/gioi-thieu`): Câu chuyện, cơ sở, điểm khác biệt, lời mời đặt phòng.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.16 Liên hệ** (`/lien-he`): Số điện thoại chung, địa chỉ và bản đồ từng cơ sở, cách liên hệ.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.17 Câu hỏi thường gặp** (`/cau-hoi-thuong-gap`): Danh sách câu hỏi, cách nhóm và mở/đóng, liên kết sang liên hệ.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.18 Chính sách hủy phòng** (`/chinh-sach/huy-phong`): Bố cục đọc dài, bảng mốc hủy, ghi chú bản nháp.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

- [ ] **2.19 Chính sách bảo mật** (`/chinh-sach/bao-mat`): Bố cục đọc dài, mục lục, ghi chú bản nháp.
  *Xong khi:* bạn duyệt trang ở điện thoại và máy tính, đúng chưa có bản vẽ, vẽ bổ sung trong `docs/ui/`; mọi trạng thái hiển thị đúng; `make check` đạt.

## Duyệt

- [ ] **2.20 Deploy thử và duyệt:** đưa lên một địa chỉ thử, chặn Google lập chỉ mục.
  *Xong khi:* bạn duyệt trên điện thoại thật và máy tính; E2E đi hết luồng xem phòng đến gửi yêu cầu (với dữ liệu mock).

**Giới hạn của dữ liệu mock:** dữ liệu hardcode không đổi theo bộ lọc hay ngày, nên lọc phòng, lịch trống và giá chưa thay đổi thật. Giai đoạn này duyệt giao diện, chưa duyệt logic. Các trường hợp lỗi như "phòng vừa có người đặt" được giả lập bằng mock để dựng giao diện.
