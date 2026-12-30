# Phần "Năm cảnh" của trang bán Shot & Save (30/12/2026)

Thay rạp 24 cảnh cũ ở `#features`. Bản chạy nằm trong `Website/AiO ShotSave Web/index.html`, giữa các mốc `NC-CSS`, `NC-JS`; hình ở `Website/AiO ShotSave Web/nam/`.

- Sửa `nc.css`, `nc.js` ở đây rồi chạy `node ghep.mjs`. Đừng sửa thẳng trong `index.html`.
- `CANH` trong `nc.js`: 5 cảnh, mỗi cảnh một timeline. `ks` là số tính năng (f1 tới f24, tên lấy từ lưới thẻ dự phòng `#featGrid`). Chữ trong cảnh ở `LOI`, đủ hai tiếng.
- Toạ độ theo khung 1600 x 900. `V` là phần còn trống của thẻ, thứ gì nổi thì đặt theo `V`.
- Hình: 5 ảnh AI trong `anh/` (Google Flow), cắt và nén bằng `python chuan-bi.py <thư mục khung phim>`. Đoạn phim người xách đèn tự dựng: `ve-phim.py` (Blender, 96 khung, chừng 10 phút).
- Bài đo: chạy `node "../boc-nem/bai-do/phuc-vu.mjs"` (cổng 8138), rồi `node do-nam-canh.cjs` (270 mục, 9 cỡ màn, chừng 2 phút, đừng bọc `timeout` ngắn) và `node do-muot.cjs` (4 loại máy).
