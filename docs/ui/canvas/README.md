# Canvas thiết kế (bản chụp)

Thư mục `project/` là bản chụp các file của canvas "Happy Home – bố cục giao diện (2.2)" tại phiên bản `1798183920-9d54` (2026-12-25). Gồm 33 artboard `*.dc.html` và `canvas.json` (danh sách board, vị trí, thứ tự).

- Nguồn sửa vẫn là canvas trên artifact (https://claude.ai/artifact/4AEMN85Gn4EqtG6KvfhfNt). Bản trong repo chỉ là bản sao để đọc, xem diff và lưu lịch sử cùng code.
- Không gồm runtime của canvas (`support.js`, bộ `artifact-type/*`). Các file `.dc.html` chỉ mở đúng trong canvas, không mở trực tiếp bằng trình duyệt.
- Khi đổi canvas, xuất lại toàn bộ `project/` và commit cùng lúc với `docs/ui/README.md` và `docs/design.md` (theo quy định đổi giao diện trong `.claude/rules/general.md`).
