# Sân khấu "Bóc và ném" trên trang bán Shot & Save (30/12/2026)

- Trang chạy: `Website/AiO ShotSave Web/boc/` (iframe trong section `#peel`). `boc-nem.js`, `boc-nem.css`, `xep-ghim.js`, `phim.css` chép nguyên từ app: app sửa thì chạy `node chep.mjs`, muốn so thì `node chep.mjs kiem`. Riêng của web: `index.html`, `san.css`, `san.js`.
- Hình nền: `nha.jpg`, `poster.jpg` tự dựng bằng Blender (`ve-canh.py`, tranh trên poster cũng tự vẽ: `anh/poster-ve.jpg`); `chan-dung.jpg` là ảnh AI đã dùng ở đầu trang.
- Bài đo (`bai-do/`, cần playwright-core + Chrome): chạy `node phuc-vu.mjs` trước (cổng 8138), rồi `do-boc.cjs` (ném đủ 4 hướng bằng chuột thật của Chromium, 28 mục), `do-cham.cjs` (ngón tay), `do-trang.cjs` (7 khổ màn, 116 mục), `do-rap24.cjs` (24 cảnh, 54 mục).
