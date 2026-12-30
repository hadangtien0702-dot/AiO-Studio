/* ===== 30/12/2026 "NĂM CẢNH" (bản gốc: Website/Nhap web ShotSave/nam-canh/nc.js, ghép bằng ghep.mjs).
   5 thẻ dính xếp chồng khi cuộn. Mỗi thẻ: một timeline GSAP dài, chia đoạn theo tính năng; bấm phím nào thì chạy đoạn đó.
   Toạ độ theo khung 1600 x 900; V = phần còn trống của thẻ (trừ dải chữ trên, hàng phím dưới), tính lại khi thẻ đổi cỡ. ===== */
(() => {
  const goc = document.getElementById("nam"), luoi = document.getElementById("featGrid");
  if (!goc || !luoi) return;
  /* Lấy hình và phim MỘT lần, ngay lúc mở trang, rồi giữ trong bộ nhớ (blob): dựng lại cảnh không hỏi máy chủ nữa.
     Đo 30/12 trên trang thật từ máy nhà: hình về đủ rồi mà trình duyệt đi hỏi lại "còn mới không" thì câu hỏi treo luôn, 8 trên 20 lượt mất hình.
     File nào quá 5 giây chưa về thì xin song song ở kho GitHub (công khai), bản nào về trước dùng bản đó. */
  const KHO = "https://raw.githubusercontent.com/hadangtien0702-dot/AiO-Studio/main/Website/AiO%20ShotSave%20Web/nam/", FILE = { "ban": 0, "giay": 0, "cam": 0, "pho": 0, "phim": 0, "tam-o": 0, "sau-khung": 0, "phim.mp4": 0 }, choF = {};
  Object.keys(FILE).forEach(n => {
    const f = n.includes(".") ? n : n + ".webp", kieu = n.includes(".") ? "video/mp4" : "image/webp"; choF[n] = [];
    const lay = u => fetch(u).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (FILE[n]) return; FILE[n] = URL.createObjectURL(b.type === kieu ? b : new Blob([b], { type: kieu })); goc.style.setProperty("--nc-" + n.replace(".", "-"), "url(" + FILE[n] + ")"); choF[n].splice(0).forEach(g => g(FILE[n])); });
    const phu = () => { if (!FILE[n]) lay(KHO + f).catch(() => {}); }; lay("nam/" + f).catch(phu); setTimeout(phu, 5000);
  });
  const coFile = (n, g) => { if (FILE[n]) g(FILE[n]); else choF[n].push(g); };
  const K = (...k) => k.map(x => "<kbd>" + x + "</kbd>").join(" ");
  const LOI = {
    vi: { ten: ["Thấy là chụp.", "Ghi thẳng lên hình.", "Hình động cũng giữ được.", "Chụp rồi, không lạc.", "Lấy ra dùng liền."],
      ngan: { 1: "Chụp", 5: "Hai màn hình", 8: "Chỉnh khung", 16: "Chụp cuộn", 4: "Chú thích", 15: "Bút", 14: "Đánh số", 7: "Làm mờ", 19: "Tự che", 22: "Sửa tiếp", 10: "Storyboard", 12: "Quay", 17: "GIF", 23: "Sửa video", 6: "Khay", 18: "Tìm ảnh", 3: "Ghim", 13: "Tự thu", 9: "Nhớ ảnh", 11: "Lấy chữ", 20: "Hút màu, đo", 21: "Làm đẹp", 24: "Tài liệu", 2: "Kéo thả" },
      mo: { 1: "Bấm " + K("Ctrl", "Shift", "S") + ", kéo một vùng, ảnh nằm ngay trong khay.", 5: "Kéo một vùng vắt qua hai màn hình, ảnh ra liền một mảnh.", 8: "Kéo lệch thì nắm góc sửa lại. Vừa ý rồi mới lưu.", 16: "Bấm " + K(9) + " rồi lăn chuột. Trang dài thành một ảnh.",
        4: K(1) + " khung, " + K(2) + " mũi tên, " + K(3) + " chữ. Khách nhìn là biết sửa chỗ nào.", 15: K(7) + " vẽ tay, " + K(8) + " tô dạ quang. Giữ Shift ra đường thẳng.", 14: "Bấm " + K(6) + " rồi chấm lên hình: 1, 2, 3. Xoá một số, các số sau tự dồn.", 7: "Bấm " + K(4) + " rồi kéo qua chỗ cần giấu.", 19: "Bấm " + K("C") + ", app tự tìm email, số điện thoại, đường link. Một cú bấm là che hết.", 22: "Lưu rồi vẫn sửa được. Bấm " + K("V") + " để dời nét cũ, " + K("X") + " để cắt bỏ khúc thừa.",
        10: "Bấm " + K("S") + ", app quay 3 giây rồi tách ra 6 khung đánh số.", 12: "Bấm " + K("R") + " để quay vùng đã khoanh, tối đa 5 phút, ra file MP4.", 17: "Một cú bấm đổi đoạn quay thành GIF, kéo thẳng vào khung chat.", 23: "Cắt hai đầu, phóng to chỗ con trỏ, thêm nền. Bản gốc giữ nguyên.",
        6: "Tấm nào vừa chụp cũng nằm sẵn trong khay, chờ bạn lấy.", 18: "Gõ một chữ có trong ảnh, tấm cũ hiện ra. App đọc chữ ngay trên máy bạn.", 3: "Bấm một tấm là nó nổi lên góc màn. Lăn chuột để to nhỏ, hình vẫn nét.", 13: "Để yên 5 giây, khay thu về một nút tròn ở góc.", 9: "Tắt app rồi mở lại, mấy tấm gần nhất vẫn nằm đó.",
        11: "Khoanh vùng có chữ, bấm " + K(5) + ", chép được ngay. Không cần mạng.", 20: K("I") + " chép mã màu, " + K("M") + " đo pixel. Rê chuột lên hình để thử.", 21: "Thêm nền, lề, bo góc, đổ bóng. Lưu thành file mới.", 24: "Chọn vài tấm, thêm một dòng cho mỗi tấm, xuất HTML, Markdown hoặc PDF.", 2: "Kéo thả vào Zalo, Messenger, Premiere, Figma hay thư mục nào cũng được." },
      moi: "Kéo thử lên hình", moiMau: "Rê chuột lên hình", xong: "Xong", dung: "Dừng", ghi: "Dây giày thò ra?", cheThay: "Thấy 2 chỗ cần che", tuChe: "Tự che", tieng: "Có tiếng", kTieng: "Không tiếng", hoi: "Gửi anh xem thử nhé?", duyet: "Ổn rồi, duyệt nhé!", xuat: "Xuất video", khay: "Khay ảnh", anh: "ảnh",
      ocr: "Chữ trong vùng chọn", chep: "Sao chép", daChep: "Đã chép", bao: ["Buổi sáng", "chậm rãi"], nho: "3 cam đỏ, 1 chanh", tl: "Bày bàn chụp cam", b: "Bước", buoc: ["Cắt đôi hai quả cam", "Đặt cốc ngược nắng", "Chụp lúc 8 giờ sáng"], viec: "Công cụ" },
    en: { ten: ["See it, grab it.", "Say it on the shot.", "Keep what moves.", "Nothing gets lost.", "Then put it to work."],
      ngan: { 1: "Capture", 5: "Two screens", 8: "Adjust", 16: "Scroll", 4: "Markup", 15: "Pen", 14: "Steps", 7: "Blur", 19: "Redact", 22: "Re-edit", 10: "Storyboard", 12: "Record", 17: "GIF", 23: "Polish", 6: "Shelf", 18: "Find", 3: "Pin", 13: "Tuck away", 9: "Remember", 11: "Copy text", 20: "Color, measure", 21: "Beautify", 24: "Guide", 2: "Drag out" },
      mo: { 1: "Press " + K("Ctrl", "Shift", "S") + ", drag a box, and the shot is in your shelf.", 5: "Drag one box across both monitors. You get one clean picture.", 8: "Missed the edge? Grab a corner and fix it before you save.", 16: "Press " + K(9) + " and scroll. A long page becomes one image.",
        4: K(1) + " box, " + K(2) + " arrow, " + K(3) + " text. Your client sees exactly what to fix.", 15: K(7) + " draws freehand, " + K(8) + " highlights. Hold Shift for a straight line.", 14: "Press " + K(6) + " and click: 1, 2, 3. Delete one and the rest renumber.", 7: "Press " + K(4) + " and drag over anything private.", 19: "Press " + K("C") + ". The app finds emails, phone numbers and links. One click covers them.", 22: "Saved it already? Press " + K("V") + " to move old marks, " + K("X") + " to cut out a strip.",
        10: "Press " + K("S") + ". Three seconds later you have six numbered shots.", 12: "Press " + K("R") + " to record the box, up to 5 minutes, as an MP4.", 17: "One click turns a recording into a GIF. Drag it into any chat.", 23: "Trim both ends, zoom in on the cursor, add a background. The original stays.",
        6: "Every new shot waits in the shelf until you need it.", 18: "Type a word that appears in the image and the old shot comes back. It all runs on your computer.", 3: "Click a shot and it floats in the corner. Scroll to resize, it stays sharp.", 13: "Leave it for 5 seconds and the shelf folds into a small round button.", 9: "Quit the app, open it again, and your latest shots are still there.",
        11: "Box some text, press " + K(5) + ", and copy it. Works offline.", 20: K("I") + " copies a color code, " + K("M") + " measures pixels. Move your mouse over the picture.", 21: "Add a background, margin, round corners and a shadow. Saved as a new file.", 24: "Pick a few shots, add a line to each, export HTML, Markdown or PDF.", 2: "Drop it into Messenger, Premiere, Figma, Photoshop or any folder." },
      moi: "Try drawing on it", moiMau: "Move over the picture", xong: "Done", dung: "Stop", ghi: "Tuck this lace in?", cheThay: "Found 2 to cover", tuChe: "Auto redact", tieng: "With sound", kTieng: "No sound", hoi: "Can you send it over?", duyet: "Looks good, approved!", xuat: "Export video", khay: "Shelf", anh: "shots",
      ocr: "Text in selection", chep: "Copy", daChep: "Copied", bao: ["Slow", "mornings"], nho: "3 oranges, 1 lemon", tl: "Shooting the citrus table", b: "Step", buoc: ["Halve two oranges", "Cup against the light", "Shoot at 8 in the morning"], viec: "Tools" },
  };
  const LG = () => document.documentElement.lang === "vi" ? "vi" : "en", L = k => LOI[LG()][k];
  const PHIM = { 16: 9, 4: 1, 15: 7, 14: 6, 7: 4, 19: "C", 22: "V", 10: "S", 12: "R", 11: 5, 20: "I" };
  const CUR = '<svg viewBox="0 0 24 24"><path d="M4 2.5 19.5 14l-6.8 1.1-3.6 6.1z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const LOGO = '<svg viewBox="0 0 385.89 351.31"><path fill="currentColor" d="M71.66,232.56h61.05v46.15c0,39.55-32.11,71.66-71.66,71.66H0v-46.15C0,264.67,32.11,232.56,71.66,232.56Z"/><path fill="currentColor" d="M385.89,351.31h-53.03c-96.53-2.15-100.18,5.1-136.92-40.6l-116.4-144.82c-36.73-45.7-28.47-110.09,16.24-149.27L116.47,0l269.42,351.31Z"/></svg>';
  const KINH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
  const NS = "http://www.w3.org/2000/svg", giam = matchMedia("(prefers-reduced-motion: reduce)");

  function E(p, cls, css, html) { const e = document.createElement("div"); if (cls) e.className = cls; if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; p.append(e); return e; }
  const H = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
  const oAnh = i => `background-position:${(i % 4) * 100 / 3}% ${(i >> 2) * 100}%;`;
  const oKhung = i => `background-position:${(i % 3) * 50}% ${(i / 3 | 0) * 100}%;`;
  const img = (s, css) => `<img ${FILE[s] ? `src="${FILE[s]}"` : ""} data-n="${s}" alt="" draggable="false" style="position:absolute;${css}">`;

  /* bộ đồ nghề của một cảnh */
  function nghe(sc) {
    const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
    const cur = E(sc, "nc-cur", "opacity:0", CUR); let t0 = 0;
    const o = {
      tl, cur, moc: [], dep: [],   // dep = lúc cảnh của đoạn đó đã đủ hình, trước khi dọn sang đoạn sau
      doan() { t0 = tl.duration(); o.moc.push(t0); return t0; },
      get t() { return t0; },
      a: x => t0 + x,
      den(x, y, d, at) { tl.to(cur, { x, y, duration: d }, t0 + at); return o; },
      hien(at, x, y) { if (x != null) tl.set(cur, { x, y }, t0 + at); tl.to(cur, { opacity: 1, duration: .18 }, t0 + at); return o; },
      an(at) { tl.to(cur, { opacity: 0, duration: .18 }, t0 + at); return o; },
      bam(at) { tl.to(cur, { scale: .8, duration: .09, transformOrigin: "20% 10%" }, t0 + at).to(cur, { scale: 1, duration: .14 }, t0 + at + .1); return o; },
      nghi(d) { tl.to({}, { duration: d }, tl.duration()); o.dep[o.moc.length - 1] = tl.duration(); return o; },
      /* khung chọn: kéo từ (x,y) tới w,h ; trả về phần tử */
      chon(x, y, w, h, d, at, giu) {
        const s = E(sc, "nc-sel", H(x, y, 0, 0) + "opacity:0", "<em></em>"), em = s.firstChild, ve = () => { em.textContent = Math.round(parseFloat(s.style.width) * 2.06) + " × " + Math.round(parseFloat(s.style.height) * 2.06); };
        o.den(x, y, .5, at - .5); tl.set(s, { opacity: 1 }, t0 + at).to(s, { width: w, height: h, duration: d, onUpdate: ve }, t0 + at).to(cur, { x: x + w, y: y + h, duration: d }, t0 + at);
        if (!giu) tl.set(s, { opacity: 0 }, t0 + at + d + .3);
        return s;
      },
      chop(x, y, w, h, at) { const f = E(sc, "nc-chop", H(x, y, w, h)); tl.to(f, { opacity: .9, duration: .05, ease: "none" }, t0 + at).to(f, { opacity: 0, duration: .4, ease: "power1.out" }, t0 + at + .05); },
      go(e, chu, at, nhip) { const p = { n: 0 }; tl.to(p, { n: chu.length, duration: chu.length * (nhip || .05), ease: "none", onUpdate() { const s = chu.slice(0, Math.round(p.n)); if (e.textContent !== s) e.textContent = s; } }, t0 + at); },
    };
    return o;
  }
  function net(sc, d, mau, day, mo) {
    const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("class", "nc-net"); s.setAttribute("viewBox", "0 0 1600 900");
    p.setAttribute("d", d); p.setAttribute("stroke", mau); p.setAttribute("stroke-width", day); if (mo) s.style.opacity = mo; s.append(p); sc.append(s);
    const n = p.getTotalLength(); p.style.strokeDasharray = n + " " + (n + 60); p.style.strokeDashoffset = n + 30; p.dai = n; return p;
  }
  function veNet(o, p, d, at, tay) { const q = { t: 0 }; o.tl.to(q, { t: 1, duration: d, onUpdate() { p.style.strokeDashoffset = (p.dai + 30) * (1 - q.t); if (tay && q.t > 0 && q.t < 1) { const v = p.getPointAtLength(p.dai * q.t); gsap.set(o.cur, { x: v.x, y: v.y }); } } }, o.t + at); }
  function kham(sc, x, y, w, h, bang) {
    const c = document.createElement("canvas"), n = 13; c.width = Math.ceil(w / n); c.height = Math.ceil(h / n); const g = c.getContext("2d"); let r = 7;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { r = (r * 73 + 41) % 997; g.fillStyle = bang[r % bang.length]; g.fillRect(i, j, 1, 1); }
    c.className = "nc-kham"; c.style.cssText = H(x, y, w, h) + "clip-path:inset(0 100% 0 0)"; sc.append(c); return c;
  }
  /* phép chiếu: đặt một khung w x h khít vào 4 góc của màn hình trong ảnh */
  function chieu(w, h, q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, m = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / m, k = (dx1 * dy3 - dx3 * dy1) / m;
    return "matrix3d(" + [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(8)).join(",") + ")";
  }
  const khayTrong = (x, y, w, h, n, cot, tw, kh) => i => { const th = tw * .5625; return { x: x + 22 + (i % cot) * (tw + kh), y: y + 62 + (i / cot | 0) * (th + kh) }; };

  /* ---------------- NĂM CẢNH ---------------- */
  const CANH = [
    { ks: [1, 5, 8, 16], den: "14 12 11", nen: "#0d0c0c", rong: 840, cao: 660, cx: 783, cy: 470,
      dung(sc, V, doc) {
        E(sc, null, "inset:0", img("ban", "").replace("<img", '<img class="nc-nen"'));
        const TRANG = '<div style="' + H(0, 0, 940, 540) + '">' + img("pho", "inset:0;width:100%;height:100%;object-fit:cover") + '</div><h4 style="left:48px;top:330px;font-size:118px;color:#fff">Night<br>shift</h4>' +
          '<h4 style="left:48px;top:600px;font-size:92px">Field<br>notes</h4><div style="' + H(400, 600, 492, 277) + '">' + img("cam", "inset:0;width:100%;height:100%") + '</div><div class="nc-o" style="' + H(48, 930, 844, 475) + oAnh(4) + '"></div>' +
          '<div class="nc-o" style="' + H(48, 1450, 410, 300) + "background-size:auto 200%;background-position:33.3% 100%" + '"></div><div class="nc-o" style="' + H(482, 1450, 410, 300) + "background-size:auto 200%;background-position:66% 100%" + '"></div><h4 style="left:48px;top:1800px;font-size:92px">Say<br>hello</h4><div style="' + H(400, 1800, 492, 277) + '">' + img("giay", "inset:0;width:100%;height:100%") + "</div>";
        const A = E(sc, "nc-man", "transform:" + chieu(940, 528, [[305.8, 309.3], [774.2, 315.6], [774.2, 575.9], [305.8, 582.8]]), img("phim", "inset:0;width:100%;height:100%;object-fit:cover"));
        const B = E(sc, "nc-man", "transform:" + chieu(940, 528, [[786.8, 316.2], [1257.2, 308.5], [1259.3, 582.2], [786.8, 575.9]])), tr = E(B, "nc-trang", "height:2140px", TRANG);
        E(sc, "nc-anhsang");
        const o = nghe(sc), tl = o.tl, d = 1, yB = doc ? Math.min(V.y1 - 176, 648) : V.y1 - 176;
        /* một tấm in: cắt đúng vùng đang thấy, rồi rơi xuống mặt bàn */
        const PH = "left:%px;top:%px;width:469px;height:264px".split("%"), film = (x, y) => img("phim", PH[0] + (305.8 - x) + PH[1] + (314 - y) + PH[2]), pho = (x, y) => img("pho", PH[0] + (786.8 - x) + PH[1] + (314 - y) + PH[2]);
        const tam = (x, y, w, h, html, at, nx, k, xoay) => { const p = E(sc, "nc-tam", `width:${w}px;height:${h}px;opacity:0`, html);
          tl.set(p, { x, y, scale: 1, rotation: 0, opacity: 1 }, o.a(at)).to(p, { y: y - 46, scale: 1.05, duration: .28, ease: "power2.out" }, o.a(at + .05)).to(p, { x: nx, y: yB + (150 * d - h * k) / 2, scale: k, rotation: xoay, duration: .75, ease: "power3.inOut" }, o.a(at + .36)); return p; };
        const nx = doc ? [V.x0 + 16, V.x0 + 268, V.x0 + 588] : [330, 610, 985];
        // 1. chụp
        o.doan(); o.hien(.1, 1010, 700); const x1 = doc ? 385 : 345, w1 = doc ? 350 : 385; let s = o.chon(x1, 340, w1, 212, .8, .75); o.chop(x1, 340, w1, 212, 1.75); tam(x1, 340, w1, 212, film(x1, 340), 1.85, nx[0], .62, -5); o.nghi(1.1);
        // 2. hai màn hình
        o.doan(); o.chon(500, 334, 580, 222, 1, .6); o.chop(500, 334, 580, 222, 1.8);
        const p2 = tam(500, 334, 580, 222, film(500, 334) + '<div style="inset:0">' + pho(500, 334) + "</div>", 1.9, nx[1], (doc ? .5 : .56), 2); tl.to(p2.lastChild, { x: -13, duration: .4 }, o.a(1.95)); o.nghi(1.2);
        // 3. chỉnh khung
        o.doan(); s = o.chon(960, 390, 120, 80, .5, .6, true); ["left:0;top:0", "left:100%;top:0", "left:0;top:100%", "left:100%;top:100%"].forEach(c => { const u = document.createElement("u"); u.style.cssText = c; s.append(u); });
        o.bam(1.4); const em = s.firstChild, viet = () => { em.textContent = Math.round(parseFloat(s.style.width) * 2.06) + " × " + Math.round(parseFloat(s.style.height) * 2.06); };
        tl.to(s, { width: doc ? 230 : 268, height: 164, duration: .7, onUpdate: viet }, o.a(1.55)).to(o.cur, { x: doc ? 1190 : 1228, y: 554, duration: .7 }, o.a(1.55)); o.den(966, 396, .5, 2.4); o.bam(2.9);
        tl.to(s, { left: 938, top: 340, width: doc ? 252 : 290, height: 214, duration: .55, onUpdate: viet }, o.a(3.05)).to(o.cur, { x: 944, y: 346, duration: .55 }, o.a(3.05)).set(s, { opacity: 0 }, o.a(3.95));
        o.chop(938, 340, doc ? 252 : 290, 214, 3.95); tam(938, 340, doc ? 252 : 290, 214, pho(938, 340), 4.05, nx[2], .62, -3); o.nghi(1.1);
        // 4. chụp cuộn
        o.doan(); s = o.chon(806, 332, doc ? 384 : 432, 228, .6, .6, true); const kd = 2140 * 210 / 940, dw = doc ? 168 : 210, dx = Math.min(1322, V.x1 - dw - 14), dc = 2140 * dw / 940, dy = doc ? Math.max(V.y0 + 4, 296 - dc) : Math.max(V.y0 + 6, Math.min(170, V.y1 - dc - 20));
        const dai = E(sc, "nc-tam", H(dx, dy, dw, 40) + "opacity:0;z-index:34", '<div class="nc-trang" style="height:2140px;transform-origin:0 0;transform:scale(' + dw / 940 + ')">' + TRANG + "</div>");
        const nut = E(sc, "nc-gio nc-the", `left:${doc ? 760 : 806}px;top:${doc ? 574 : 266}px;opacity:0;z-index:35`, "<b></b><i style='font-style:normal'>9</i><span>" + L("xong") + "</span>");
        tl.set(nut, { opacity: 1 }, o.a(1.35)).set(dai, { opacity: 1 }, o.a(1.4)); o.den(1030, 450, .3, 1.3);
        const cu = { v: 0 }; tl.to(cu, { v: 1, duration: 2.6, ease: "sine.inOut", onUpdate() { tr.style.transform = "translateY(" + -(2140 - 528) * cu.v + "px)"; dai.style.height = dc * (.247 + .753 * cu.v) + "px"; nut.children[1].textContent = Math.round(1100 + 3300 * cu.v).toLocaleString("en-US") + " px"; } }, o.a(1.5));
        o.den(doc ? 940 : 946, doc ? 608 : 294, .4, 4.2); o.bam(4.65); tl.to([s, nut], { opacity: 0, duration: .2 }, o.a(4.8)).to(dai, { rotation: 2.5, scale: 1.03, duration: .5, ease: "back.out(2)" }, o.a(4.8)); o.an(5); o.nghi(2);
        tl.fromTo(sc, { "--nc-day": 1 }, { "--nc-day": doc ? 1 : 1.07, duration: tl.duration(), ease: "sine.inOut" }, 0);
        return o;
      } },

    { ks: [4, 15, 14, 7, 19, 22], den: "78 30 12", nen: "#c07a50", rong: 760, cao: 940, cx: 1235, cy: 435, ve: true,
      dung(sc, V, doc) {
        E(sc, null, "inset:0", img("giay", "").replace("<img", '<img class="nc-nen"'));
        const tx = doc ? 900 : Math.max(118, V.x0 + 14), ty = doc ? V.y0 + 6 : Math.max(292, V.y0 + 24), co = doc ? 104 : 172, T = E(sc, "nc-tit", `left:${tx}px;top:${ty}px;font-size:${co}px`, "Run<br><span>warm.</span>");
        const ly = doc ? V.y1 - 112 : Math.min(ty + co * 1.72 + 62, V.y1 - 112), lx = doc ? 880 : tx + 6, dong = ["Out 14 March", "hello@runwarm.co", "+1 408 555 0123", "runwarm.co/launch"].map((t, i) => E(sc, "nc-lh", `left:${lx + (doc && i > 1 ? 330 : 0)}px;top:${ly + (doc ? i % 2 : i) * (doc ? 46 : 38) - (doc ? 0 : 38)}px`, t));
        dong[0].style.color = "#3a1608"; dong[0].style.fontWeight = 800; if (!doc) dong[0].style.top = ty - 44 + "px";
        const o = nghe(sc), tl = o.tl, r = e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }), w = T.lastChild, W = { x: tx + w.offsetLeft, y: ty + w.offsetTop, w: w.offsetWidth, h: w.offsetHeight }, GIAY = ["#ffeedd", "#d79a72", "#a5613d", "#f0c4a2", "#8b4a2b"];
        // 1. khung, mũi tên, chữ
        o.doan(); const hop = E(sc, "nc-box", H(980, 208, 0, 0) + "opacity:0");
        o.hien(.1, 1180, 640); o.den(980, 208, .5, .2); tl.set(hop, { opacity: 1 }, o.a(.75)).to(hop, { width: 152, height: 222, duration: .6 }, o.a(.75)).to(o.cur, { x: 1137, y: 435, duration: .6 }, o.a(.75));
        const gx = doc ? 868 : 640, gy = doc ? 520 : 246, dau = net(sc, doc ? "M1010 476 L1036 450 L1062 476" : "M938 330 L968 348 L940 370", "#fff", 7), mt = net(sc, doc ? "M980 514 Q 1034 506 1036 456" : "M800 306 Q 850 356 962 348", "#fff", 7), md = doc ? [980, 514] : [800, 306];
        o.den(md[0], md[1], .35, 1.5); veNet(o, mt, .5, 1.9, true); tl.to(dau, { strokeDashoffset: 0, duration: .15 }, o.a(2.38));
        const ghi = E(sc, "nc-ghi", `left:${gx}px;top:${gy}px;opacity:0`, ""); tl.set(ghi, { opacity: 1 }, o.a(2.75)); o.an(2.6); o.go(ghi, L("ghi"), 2.75, .055); o.nghi(1.2);
        // 2. bút và dạ quang
        o.doan(); const ex = W.x + W.w / 2, ey = W.y + W.h * .56, rx = W.w / 2 + 26, ry = W.h * .47;
        const but = net(sc, `M ${ex + rx * .72} ${ey - ry * .8} C ${ex - rx * .3} ${ey - ry * 1.35} ${ex - rx * 1.1} ${ey - ry * .8} ${ex - rx} ${ey + ry * .1} C ${ex - rx * .9} ${ey + ry * 1.1} ${ex + rx * .8} ${ey + ry * 1.25} ${ex + rx} ${ey} C ${ex + rx * 1.05} ${ey - ry * .8} ${ex + rx * .3} ${ey - ry * 1.15} ${ex - rx * .1} ${ey - ry * 1.02}`, "#fff", 8);
        const d0 = r(dong[0]), hl = net(sc, `M${d0.x - 2} ${d0.y + d0.h / 2} L ${d0.x + d0.w + 6} ${d0.y + d0.h / 2 - 1}`, "#ffcc00", 42, .62); hl.parentNode.style.zIndex = 3;
        o.hien(.2, ex + rx, ey - ry * 1.4); o.den(ex + rx * .72, ey - ry * .8, .4, .2); veNet(o, but, 1.1, .7, true); o.den(d0.x, d0.y + d0.h / 2, .5, 2); veNet(o, hl, .5, 2.6, true); o.nghi(1);
        // 3. đánh số
        o.doan(); [[1238, 300], [Math.min(1492, V.x1 - 34), 420], doc ? [1034, 742] : [1078, Math.min(690, V.y1 - 40)]].forEach(([x, y], i) => { const at = .3 + i * .75, b = E(sc, "nc-so", `left:${x}px;top:${y}px`, i + 1); o.den(x, y, .45, at); o.bam(at + .47); tl.fromTo(b, { scale: 0 }, { scale: 1, duration: .4, ease: "back.out(2.6)" }, o.a(at + .52)); }); o.nghi(1);
        // 4. làm mờ email
        o.doan(); const m = r(dong[1]), k1 = kham(sc, m.x - 8, m.y - 7, m.w + 16, m.h + 14, GIAY); o.den(m.x - 8, m.y + m.h / 2, .55, .2); tl.to(k1, { clipPath: "inset(0 0% 0 0)", duration: .8, ease: "sine.inOut" }, o.a(.85)).to(o.cur, { x: m.x + m.w + 8, duration: .8, ease: "sine.inOut" }, o.a(.85)); o.nghi(1);
        // 5. tự che
        o.doan(); const h2 = [2, 3].map(i => r(dong[i])), vien = h2.map(q => E(sc, "nc-box", H(q.x - 9, q.y - 8, q.w + 18, q.h + 16) + "border-width:3px;border-color:#F86820;opacity:0")), kk = h2.map(q => kham(sc, q.x - 8, q.y - 7, q.w + 16, q.h + 14, GIAY));
        const ch = E(sc, "nc-che nc-the", `left:${doc ? 900 : 440}px;top:${doc ? ly - 92 : ly + 24}px;opacity:0`, "<span>" + L("cheThay") + '</span><span class="nc-nut">' + L("tuChe") + "</span>"), cn = ch.lastChild;
        tl.to(vien, { opacity: 1, duration: .25, stagger: .15 }, o.a(.35)).fromTo(ch, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, ease: "power3.out" }, o.a(.7)); o.den(ch.offsetLeft + cn.offsetLeft + cn.offsetWidth / 2, ch.offsetTop + cn.offsetTop + cn.offsetHeight / 2, .6, 1.1); o.bam(1.75);
        tl.set(vien, { opacity: 0 }, o.a(1.9)).to(kk, { clipPath: "inset(0 0% 0 0)", duration: .35, stagger: .08 }, o.a(1.88)).to(ch, { opacity: 0, duration: .25 }, o.a(2.3)); o.nghi(1.1);
        // 6. sửa tiếp
        o.doan(); o.hien(.1); o.bam(.85); o.den(988, 214, .3, .5); tl.to(hop, { boxShadow: "0 0 0 8px rgba(255,255,255,.36)", duration: .15 }, o.a(.9)).to(hop, { left: 1068, top: 384, width: 210, height: 190, duration: .9 }, o.a(1.1)).to(o.cur, { x: 1074, y: 390, duration: .9 }, o.a(1.1));
        tl.to([mt.parentNode, dau.parentNode], { opacity: 0, duration: .3 }, o.a(1.1)).to(ghi, { x: doc ? 0 : 96, y: doc ? 80 : 196, duration: .8 }, o.a(1.2)).to(hop, { boxShadow: "0 0 0 0px rgba(255,255,255,0)", duration: .2 }, o.a(2.2)); o.an(2.3); o.nghi(2.2);
        return o;
      } },

    { ks: [10, 12, 17, 23], den: "18 18 38", nen: "#23254a", rong: 0, cx: 905, fy: .62,
      dung(sc, V, doc) {
        const mau = E(sc, "nc-mau", "background:radial-gradient(46% 60% at 24% 22%,#ff8a4a,transparent),radial-gradient(50% 60% at 82% 80%,#3d46c9,transparent),linear-gradient(120deg,#f86820,#c23a6d 52%,#4a3bb8)");
        const F = E(sc, "nc-phim"), tr = E(F), ph = document.createElement("video"); Object.assign(ph, { muted: true, loop: true, playsInline: true, preload: "none", }); ph.setAttribute("muted", ""); ph.setAttribute("playsinline", ""); coFile("phim", u => { ph.poster = u; }); ph.addEventListener("error", () => { if (ph.src.startsWith("blob:") && ph.isConnected) { ph.src = "nam/phim.mp4"; if (ph.canChay) { const p = ph.play(); if (p) p.catch(() => {}); } } }); coFile("phim.mp4", u => { ph.src = u; ph.preload = "auto"; if (ph.canChay && ph.isConnected) { const p = ph.play(); if (p) p.catch(() => {}); } }); tr.append(ph); sc.phim = ph;
        const o = nghe(sc), tl = o.tl, vw = V.x1 - V.x0, xc = (V.x0 + V.x1) / 2;
        // 1. storyboard
        const nk = doc ? 3 : 6, kh = 14, kw = Math.min(236, (vw - (nk - 1) * kh) / nk), kc = kw * .5625, hang = doc ? 2 : 1, ky = V.y1 - 8 - hang * kc - (hang - 1) * kh, kx = xc - (nk * kw + (nk - 1) * kh) / 2;
        const f = doc ? { x: V.x0 + 26, y: V.y0 + 20, w: vw - 52, h: ky - V.y0 - 60 } : { x: 470, y: V.y0 + 34, w: 760, h: ky - V.y0 - 76 };
        o.doan(); o.hien(.1, f.x + f.w * .7, f.y + f.h); const s = o.chon(f.x, f.y, f.w, f.h, .75, .75, true);
        const xoe = [1, 2, 3, 4, 5].map(i => E(sc, "nc-sel", H(f.x, f.y, f.w, f.h) + "box-shadow:none;opacity:0;z-index:19")); xoe.forEach((e, i) => tl.fromTo(e, { x: 0, y: 0, opacity: 0 }, { x: (i + 1) * 15, y: -(i + 1) * 13, opacity: .9 - i * .15, duration: .4, ease: "power3.out" }, o.a(1.75 + i * .04)).to(e, { x: 0, y: 0, opacity: 0, duration: .3 }, o.a(2.5)));
        o.an(1.7);
        const kn = [0, 1, 2, 3, 4, 5].map(i => { const x = kx + (i % nk) * (kw + kh), y = ky + (i / nk | 0) * (kc + kh), e = E(sc, "nc-kh", H(x, y, kw, kc) + oKhung(i) + "opacity:0", "<b>" + (i + 1) + "</b>"), k = f.w / kw;
          tl.fromTo(e, { x: f.x - x, y: f.y - y, scale: k, opacity: 0, transformOrigin: "0 0" }, { opacity: 1, duration: .08 }, o.a(2.75 + i * .42)).to(e, { x: 0, y: 0, scale: 1, duration: .5, ease: "power3.inOut" }, o.a(2.83 + i * .42)); return e; });
        tl.to(s, { opacity: 0, duration: .25 }, o.a(5.3)); const q = { i: -1 }; tl.to(q, { i: 5.99, duration: 1.8, ease: "none", onUpdate() { kn.forEach((e, i) => e.classList.toggle("nay", i === Math.floor(q.i))); } }, o.a(5.7)); o.nghi(.9);
        tl.to(kn, { y: 80, opacity: 0, duration: .35, stagger: .03, ease: "power2.in" }, tl.duration());
        // 2. quay
        o.doan(); const v2 = doc ? { x: V.x0 + 26, y: V.y0 + 24, w: vw - 52, h: V.y1 - V.y0 - 118 } : { x: 420, y: V.y0 + 14, w: 860, h: V.y1 - V.y0 - 92 };
        o.hien(.1, v2.x + 90, v2.y + 90); const s2 = o.chon(v2.x, v2.y, v2.w, v2.h, .7, .7); const ve = E(sc, "nc-vien", H(v2.x - 7, v2.y - 7, v2.w + 4, v2.h + 4) + "opacity:0"), gio = E(sc, "nc-gio nc-the", `left:${v2.x}px;top:${v2.y + v2.h + 14}px;opacity:0`, "<b></b><i style='font-style:normal'>0:00</i><span>" + L("dung") + "</span>"), gd = gio.lastChild;
        tl.set([ve, gio], { opacity: 1 }, o.a(1.7)); const g = { s: 0 }; tl.to(g, { s: 3.2, duration: 3.2, ease: "none", onUpdate() { gio.children[1].textContent = "0:0" + Math.floor(g.s); } }, o.a(1.75)); o.den(v2.x + gd.offsetLeft + gd.offsetWidth / 2, v2.y + v2.h + 42, .6, 3.9); o.bam(4.75);
        tl.set([ve, gio], { opacity: 0 }, o.a(4.95)); o.chop(v2.x, v2.y, v2.w, v2.h, 4.95);
        const cw = doc ? Math.min(vw - 16, 392) : 470, cx = doc ? xc - cw / 2 : V.x1 - cw - 20, cc = cw * .5 + 92, cy = doc ? V.y0 + 6 : (V.y0 + V.y1) / 2 - cc / 2;
        const the = E(sc, "nc-vd nc-the", `left:${cx}px;top:${cy}px;width:${cw}px;opacity:0`, "<div>" + (doc ? "" : "<span>Video 01</span>") + '<span class="nc-ranh"><i class="on">' + L("tieng") + "</i><i>" + L("kTieng") + '</i><i>GIF</i></span></div><div class="nc-hinh"><em>0:03</em></div>'), R3 = [...the.querySelectorAll(".nc-ranh i")];
        tl.fromTo(the, { opacity: 0, scale: 1.5, x: v2.x + v2.w / 2 - cx - cw / 2, y: v2.y + v2.h / 2 - cy - cc / 2 }, { opacity: 1, scale: 1, x: 0, y: 0, duration: .7, ease: "power3.inOut" }, o.a(5)); o.nghi(1);
        // 3. GIF
        o.doan(); const on = n => R3.forEach((e, i) => e.classList.toggle("on", i === n)), ch = doc ? { w: cw, h: Math.min(360, V.y1 - cy - cc - 24), x: cx, y: cy + cc + 18 } : { w: 470, h: 430, x: cx - 530, y: (V.y0 + V.y1) / 2 - 215 };
        const chat = E(sc, "nc-chat", H(ch.x, ch.y, ch.w, ch.h) + "opacity:0", '<div class="nc-bong t" style="top:22px">' + L("hoi") + "</div>"), gw = Math.min(290, (ch.h - (doc ? 176 : 170)) / .5625), bg = E(chat, "nc-bong p", `top:${doc ? 86 : 92}px;width:${gw + 14}px;opacity:0`, '<div class="nc-hinh" style="border-radius:18px"><em>GIF</em></div>'), dy = E(chat, "nc-bong t", "bottom:18px;opacity:0", L("duyet"));
        const rr = R3[2], gx = cx + 16 + cw - 60, gy = cy + 40; tl.fromTo(chat, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .5, ease: "power3.out" }, o.a(.1)); o.den(gx, gy, .5, .3); o.bam(.85);
        const pc = { v: 0 }; tl.to(pc, { v: 100, duration: 1, ease: "none", onUpdate() { on(pc.v > 0 ? 2 : 0); rr.textContent = pc.v > 0 && pc.v < 99 ? Math.round(pc.v) + "%" : "GIF"; } }, o.a(.95));
        const bay = E(sc, "nc-th", `width:${cw * .62}px;height:${cw * .35}px;opacity:0;z-index:50;background:var(--nc-phim) center/cover;box-shadow:0 0 0 4px #F86820,0 24px 40px -10px #000`), bx = cx + cw * .19, byy = cy + 90;
        o.den(cx + cw / 2, cy + cc * .6, .4, 2.05); o.bam(2.45); tl.set(bay, { x: bx, y: byy, opacity: 1, scale: 1, rotation: 0 }, o.a(2.5)).to(bay, { rotation: -4, duration: .2 }, o.a(2.5)).to(bay, { x: ch.x + ch.w - 24 - gw, y: ch.y + (doc ? 92 : 98), scale: gw / (cw * .62), rotation: 0, duration: .9 }, o.a(2.7)).to(o.cur, { x: ch.x + ch.w - 24 - gw / 2, y: ch.y + (doc ? 92 : 98) + gw * .3, duration: .9 }, o.a(2.7));
        tl.set(bay, { opacity: 0 }, o.a(3.65)).set(bg, { opacity: 1 }, o.a(3.65)).fromTo(bg, { scale: .94 }, { scale: 1, duration: .35, ease: "back.out(3)" }, o.a(3.65)).fromTo(dy, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, ease: "power3.out" }, o.a(4.5)); o.an(4); o.nghi(1.4);
        tl.to([chat, the], { opacity: 0, y: 30, duration: .35, ease: "power2.in" }, tl.duration());
        // 4. sửa video
        o.doan(); const bar = 78, fk = doc ? vw / 1000 : Math.min((V.y1 - V.y0 - bar - 26) / 900, .6), fw = doc ? vw - 10 : 1600 * fk, fh = doc ? Math.min(fw * .8, V.y1 - V.y0 - bar - 90) : 900 * fk, fx = xc - fw / 2, fy = doc ? V.y0 + 20 : V.y0 + 2;
        const nho = doc ? { x: fx, y: fy, width: fw, height: fh, borderRadius: 24 } : { x: fx, y: fy, scale: fk, borderRadius: 40 };
        tl.to(mau, { opacity: 1, duration: .5 }, o.a(0)).to(F, { ...nho, boxShadow: "0 60px 110px -20px rgba(0,0,0,.65)", duration: .9, ease: "power3.inOut" }, o.a(0));
        const cat = E(sc, "nc-cat nc-the", `left:${doc ? fx : fx + fw * .06}px;top:${fy + fh + 20}px;width:${doc ? fw : fw * .88}px;box-sizing:border-box;opacity:0`, '<div><s style="left:0;width:0"></s><s style="right:0;width:0"></s><u style="left:0;right:0"></u></div><span class="nc-nut">' + L("xuat") + "</span>"), [sa, sb, u] = cat.firstChild.children, nu = cat.lastChild, bl = cat.offsetLeft + 12, bw = cat.firstChild.offsetWidth, bm = cat.offsetTop + 40;
        tl.fromTo(cat, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out" }, o.a(.6)); o.hien(1, bl + bw + 60, bm - 90); o.den(bl + 6, bm, .4, 1.1); o.bam(1.5); tl.to([sa], { width: bw * .16, duration: .5 }, o.a(1.6)).to(u, { left: bw * .16, duration: .5 }, o.a(1.6)).to(o.cur, { x: bl + bw * .16, duration: .5 }, o.a(1.6));
        o.den(bl + bw - 6, bm, .45, 2.2); o.bam(2.65); tl.to(sb, { width: bw * .22, duration: .5 }, o.a(2.75)).to(u, { right: bw * .22, duration: .5 }, o.a(2.75)).to(o.cur, { x: bl + bw * .78, duration: .5 }, o.a(2.75));
        o.den(fx + fw * .6, fy + fh * .62, .5, 3.4); o.bam(3.9); tl.to(tr, { scale: 1.75, duration: 1, ease: "power3.inOut" }, o.a(3.95)).to(tr, { scale: 1, duration: .9, ease: "power3.inOut" }, o.a(5.4)); o.den(cat.offsetLeft + nu.offsetLeft + nu.offsetWidth / 2, bm, .6, 5.6); o.bam(6.25);
        tl.to(nu, { backgroundImage: "linear-gradient(180deg,#41cf78,#1c8f49)", duration: .2 }, o.a(6.35)); o.an(6.6); o.nghi(2);
        return o;
      } },

    { ks: [6, 18, 3, 13, 9], den: "9 14 18", nen: "#0c1418", rong: 0, cx: 800,
      dung(sc, V, doc) {
        E(sc, null, "inset:0", img("pho", "").replace("<img", '<img class="nc-nen day"') + '<div style="position:absolute;inset:0;background:radial-gradient(70% 80% at 45% 60%,rgb(6 10 14/30%),rgb(6 10 14/62%))"></div>');
        const o = nghe(sc), tl = o.tl, vw = V.x1 - V.x0, DS = [1, 2, 5, 4, 6], cot = doc ? 3 : 5, kh = doc ? 12 : 16, tw = doc ? (vw - 20 - 44 - kh * 2) / 3 : Math.min(206, (vw - 360 - 44 - kh * 4) / 5), th = tw * .5625, kw = cot * tw + (cot - 1) * kh + 44, hg = doc ? 2 : 1, kc = 62 + hg * th + (hg - 1) * kh + 22, kx = doc ? (V.x0 + V.x1) / 2 - kw / 2 : V.x0 + 14, ky = V.y1 - kc - (doc ? 8 : 26), slot = khayTrong(kx, ky, kw, kc, 5, cot, tw, kh), tk = tw / 200;
        const Kh = E(sc, "nc-khay", H(kx, ky, kw, kc) + "transform-origin:100% 100%", '<div class="nc-kb">' + LOGO + "<b>" + L("khay") + '</b><em></em></div><div class="nc-tim" style="left:22px;right:22px;top:62px;opacity:0">' + KINH + "<span></span><i></i></div>"), dem = Kh.querySelector("em"), tim = Kh.children[1], chuTim = tim.querySelector("span");
        const soAnh = n => { dem.textContent = n + " " + L("anh"); }; soAnh(0);
        const tamO = (i, z) => E(sc, "nc-th", `width:200px;height:112.5px;${z || ""}`, '<div class="nc-o" style="inset:0;' + oAnh(i) + '"></div>' + (i === 1 ? '<div class="khop"></div><div class="chu">Run<br>warm.</div>' : ""));
        // 1. khay: năm tấm từ khắp nơi bay về
        o.doan(); const XA = doc ? [[.02, .02, -8, 1.1], [.5, .0, 7, 1.0], [.06, .3, 5, .8], [.62, .26, -9, .9], [.3, .16, 3, 1.25]] : [[.01, .06, -7, 1.5], [.27, .0, 5, 1.15], [.47, .2, -4, 1.7], [.72, .02, 8, 1.3], [.8, .4, -6, 1.6]];
        const ds = DS.map((i, j) => { const e = tamO(i), [fx, fy, x, k] = XA[j], p = { x: V.x0 + vw * fx, y: V.y0 + (V.y1 - V.y0) * fy }; e.em = E(e, null, "left:8px;bottom:8px;padding:0 8px;border-radius:7px;background:rgb(12 12 13/80%);font:700 16px/24px Inter,sans-serif;opacity:0", "#" + (j + 1));
          tl.fromTo(e, { x: p.x, y: p.y + 40, scale: k * (doc ? .85 : 1), rotation: x, opacity: 0 }, { y: p.y, opacity: 1, duration: .6, ease: "power3.out" }, o.a(.1 + j * .1)); return e; });
        const sl = { n: 0 };
        ds.forEach((e, j) => { const s = slot(j), at = 1.4 + j * .5; tl.to(e, { x: s.x, y: s.y, scale: tk, rotation: 0, duration: .8, ease: "power3.inOut" }, o.a(at)).to(Kh, { y: 7, duration: .1, ease: "power2.out" }, o.a(at + .74)).to(Kh, { y: 0, duration: .35, ease: "back.out(3)" }, o.a(at + .84)); });
        tl.to(sl, { n: 5, duration: 2, ease: "steps(5)", onUpdate() { soAnh(Math.round(sl.n)); } }, o.a(2.1)); o.nghi(1);
        // 2. tìm
        o.doan(); const len = 76; tl.to(Kh, { top: ky - len, height: kc + len, duration: .4, ease: "power3.inOut" }, o.a(.1)).to(tim, { opacity: 1, duration: .25 }, o.a(.4)); o.go(chuTim, "warm", .7, .14);
        tl.to(ds.slice(1), { opacity: .16, duration: .35 }, o.a(1.35)).to(ds[0], { y: "-=14", scale: tk * 1.1, duration: .45, ease: "back.out(2)" }, o.a(1.35)).to(ds[0].querySelector(".khop"), { opacity: 1, duration: .25 }, o.a(1.6)); o.nghi(1.5);
        const t = tl.duration(); tl.to(ds[0].querySelector(".khop"), { opacity: 0, duration: .2 }, t).to(ds[0], { y: slot(0).y, scale: tk, duration: .3 }, t).to(ds, { opacity: 1, duration: .3 }, t).to(tim, { opacity: 0, duration: .2 }, t).to(Kh, { top: ky, height: kc, duration: .35 }, t + .1);
        // 3. ghim: ba tấm nổi lên, xếp cột ở góc phải; lăn chuột trên tấm đầu
        o.doan(); const gk = doc ? .92 : Math.min(1.36, (V.y1 - V.y0 - 168) / 337.5), gw = 200 * gk, gh = 112.5 * gk, gx = V.x1 - gw - 6, gh0 = V.y0 + 8, P = { k: 1 };
        const pin = [0, 2, 1].map((j, i) => { const e = tamO(DS[j], "z-index:28;opacity:0"), s = slot(j), at = .35 + i * .85; e.y0 = gh0 + i * (gh + 14); o.den(s.x + tw / 2, s.y + th / 2, .4, at - .3); o.bam(at + .12); if (!i) o.hien(0, V.x0 + vw * .4, V.y0 + 200);
          tl.set(e, { x: s.x, y: s.y, scale: tk, opacity: 1 }, o.a(at + .2)).to(e, { x: gx, y: e.y0, scale: gk, duration: .75, ease: "power3.inOut" }, o.a(at + .22)); return e; });
        const cham = E(sc, "nc-cham", `left:${gx - 150}px;top:${gh0 + 6}px;opacity:0`, "100%"); o.den(gx + gw / 2, gh0 + gh * .6, .6, 3); tl.set(cham, { opacity: 1 }, o.a(3.6));
        const lan = () => { gsap.set(pin[0], { scale: gk * P.k, x: gx - gw * (P.k - 1) }); pin.slice(1).forEach(e => gsap.set(e, { y: e.y0 + gh * (P.k - 1) })); cham.textContent = Math.round(P.k * 100) + "%"; cham.style.left = gx - gw * (P.k - 1) - 92 + "px"; };
        tl.to(P, { k: doc ? 1.35 : 1.42, duration: .9, ease: "steps(8)", onUpdate: lan }, o.a(3.7)).to(P, { k: 1, duration: .7, ease: "steps(6)", onUpdate: lan }, o.a(5)).to(cham, { opacity: 0, duration: .2 }, o.a(5.8)); o.an(5.8); o.nghi(.6);
        // 4. tự thu về nút tròn
        o.doan(); const nx = V.x1 - 66, ny = V.y1 - 62, tr = E(sc, "nc-tron", `left:${nx}px;top:${ny}px;opacity:0;z-index:29`, '<div class="nc-o" style="' + "background-position:33.33% 0" + '"></div><b>5</b>');
        tl.to(ds, { x: nx - 20, y: ny - 12, scale: .2, opacity: 0, duration: .55, stagger: .06, ease: "power3.in" }, o.a(.5)).to(Kh, { scale: .1, opacity: 0, x: nx + 40 - kx - kw, y: ny + 40 - ky - kc, duration: .6, ease: "power3.in" }, o.a(.75)).fromTo(tr, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, ease: "back.out(2.2)" }, o.a(1.2)); o.nghi(1.5);
        // 5. tắt app, mở lại
        o.doan(); tl.to([tr, ...pin], { opacity: 0, scale: "*=.8", duration: .35, stagger: .05, ease: "power2.in" }, o.a(.2)).fromTo(tr, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, ease: "back.out(2.2)", immediateRender: false }, o.a(1.7)); o.hien(1.8, V.x1 - 320, V.y1 - 220); o.den(nx, ny, .5, 2); o.bam(2.55);
        tl.to(tr, { scale: 0, opacity: 0, duration: .25 }, o.a(2.7)).to(Kh, { scale: 1, opacity: 1, x: 0, y: 0, duration: .6, ease: "power3.out" }, o.a(2.7)); ds.forEach((e, j) => tl.to(e, { x: slot(j).x, y: slot(j).y, scale: tk, opacity: 1, duration: .55, ease: "back.out(1.4)" }, o.a(2.85 + j * .07)).to(e.em, { opacity: 1, duration: .25 }, o.a(3.4 + j * .07))); o.an(3); o.nghi(2.4);
        return o;
      } },

    { ks: [11, 20, 21, 24, 2], den: "38 50 36", nen: "linear-gradient(180deg,#55644a 42%,#c6bcb0 58%)", rong: 940, cao: 900, cx: 925, cy: 520, mau: true,
      dung(sc, V, doc) {
        const mau = E(sc, "nc-mau", "background:radial-gradient(40% 50% at 28% 30%,#ffb63d,transparent),radial-gradient(46% 56% at 78% 74%,#5f8fb4,transparent),linear-gradient(125deg,#e6670e,#c44a2c 48%,#3f6078)");
        const Q = E(sc, null, "left:0;top:0;width:1600px;height:900px;transform-origin:0 0;overflow:hidden;z-index:2", img("cam", "").replace("<img", '<img class="nc-nen"')); if (doc) Q.style.overflow = "visible";
        const o = nghe(sc), tl = o.tl, vw = V.x1 - V.x0, xc = (V.x0 + V.x1) / 2, vh = V.y1 - V.y0;
        const bc = doc ? 84 : V.x0 > 74 ? 78 : 92, lh = LG() === "vi" ? 1.02 : .9, bx = doc ? 480 : Math.max(84, V.x0 + 10), by = doc ? 735 : Math.max(376, V.y0 + 20), b = L("bao"), Bao = E(Q, "nc-bao", `position:absolute;left:${bx}px;top:${by}px;font-size:${bc}px;line-height:${lh}`, b.map(d => [...d].map(c => "<span>" + (c === " " ? "&nbsp;" : c) + "</span>").join("")).join("<br>"));
        E(Q, "nc-lh", `position:absolute;left:${bx + 5}px;top:${by + bc * lh * 2 + 16}px;color:#2a201a;font-size:25px;font-weight:700`, L("nho"));
        // 1. lấy chữ
        const w = Bao.offsetWidth, h = Bao.offsetHeight; o.doan(); o.hien(.1, bx + w + 200, by + h + 120); o.chon(bx - 22, by - 16, w + 44, h + 32, .75, .75);
        const pw = doc ? 560 : 400, ps = doc ? 58 : 34, px = doc ? V.x1 - pw - 6 : Math.min(1130, V.x1 - pw - 10), py = doc ? V.y0 + 6 : V.y0 + 40, oc = E(sc, "nc-ocr nc-the", `left:${px}px;top:${py}px;width:${pw - 44}px;opacity:0`, "<small>" + L("ocr") + "</small><p>" + b.map(d => [...d].map(c => "<span>" + (c === " " ? "&nbsp;" : c) + "</span>").join("")).join("<br>") + '</p><span class="nc-nut">' + L("chep") + "</span>"), nu = oc.lastChild, tu = [...Bao.querySelectorAll("span")], ve = [...oc.querySelectorAll("p span")];
        tl.fromTo(oc, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, ease: "power3.out" }, o.a(1.75)).set(ve, { opacity: 0 }, 0);
        tu.forEach((s, i) => { const e = E(sc, "nc-bay", `font-size:${bc}px;opacity:0`); e.textContent = s.textContent; const at = 2 + i * .045, d = ve[i], pp = d.parentNode;
          tl.set(e, { x: bx + s.offsetLeft, y: by + s.offsetTop, scale: 1, opacity: 1, color: "#2a201a" }, o.a(at)).to(e, { x: px + (d.offsetParent === oc ? 0 : pp.offsetLeft) + d.offsetLeft, y: py + (d.offsetParent === oc ? 0 : pp.offsetTop) + d.offsetTop, scale: ps / bc, color: "#ffffff", duration: .7, ease: "power3.inOut" }, o.a(at)).set(e, { opacity: 0 }, o.a(at + .71)).set(d, { opacity: 1 }, o.a(at + .7)); });
        o.den(px + nu.offsetLeft + nu.offsetWidth / 2, py + nu.offsetTop + nu.offsetHeight / 2, .6, 3.1); o.bam(3.75); const cp = { v: 0 }; tl.to(cp, { v: 1, duration: .05, onUpdate() { const x = cp.v > .5; nu.classList.toggle("xanh", x); nu.textContent = L(x ? "daChep" : "chep"); } }, o.a(3.85)); o.nghi(1.2); tl.to(oc, { opacity: 0, y: -16, duration: .3 }, tl.duration());
        // 2. hút màu, đo
        o.doan(); const MAU = [["#E6670E", 545, 600], ["#EFB702", 1330, 690], ["#7EA0B4", 1130, 470], ["#6D7C5E", 884, doc ? 190 : 236]], lup = E(sc, "nc-lup", "opacity:0", '<canvas width="13" height="13"></canvas>'); sc.lup = lup; sc.mau = E(sc, "nc-cham", "opacity:0;z-index:41", "");
        const vv = doc ? (vw - 48) / 4 : 126, vx = doc ? V.x0 + 6 : bx, vy = doc ? V.y0 + 6 : V.y1 - vv - 6, soi = (x, y) => { if (sc.soi) sc.soi(x, y); }, L0 = { x: MAU[0][1] - 240, y: MAU[0][2] - 60 };
        o.an(0); if (!doc) tl.to(Bao.nextSibling, { opacity: 0, duration: .2 }, o.a(.2)); tl.set(lup, { opacity: 1 }, o.a(.35)); const vs = MAU.map(([m, x, y], i) => { const at = .4 + i * .85, e = E(sc, "nc-v", H(vx + i * (vv + 12), vy, vv, vv) + "background:" + m, "<b>" + m + "</b>"); if (doc) e.firstChild.style.cssText = "left:9px;bottom:9px;font-size:30px;line-height:44px;padding:0 9px";
          tl.to(L0, { x, y, duration: .6, onUpdate() { gsap.set(lup, { x: L0.x, y: L0.y }); soi(L0.x, L0.y); } }, o.a(at)); tl.fromTo(e, { x: x - vx - i * (vv + 12) - vv / 2, y: y - vy - vv / 2, scale: 0, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: .55, ease: "power3.inOut" }, o.a(at + .6)); return e; });
        tl.to(lup, { opacity: 0, duration: .2 }, o.a(3.9)); const thu = E(sc, "nc-thuoc", "left:1044px;top:352px;width:264px"), sp = E(sc, "nc-cham", "left:1130px;top:290px;opacity:0;z-index:42", "0 px"), dd = { w: 0 }; o.hien(3.8, 960, 420); o.den(1044, 354, .4, 3.9);
        tl.set(thu, { opacity: 0 }, 0).set(thu, { opacity: 1 }, o.a(4.35)).set(sp, { opacity: 1 }, o.a(4.35)).fromTo(thu, { width: 4 }, { width: 264, duration: .7 }, o.a(4.35)).to(dd, { w: 264, duration: .7, onUpdate() { sp.textContent = Math.round(dd.w * 2) + " px"; } }, o.a(4.35)).to(o.cur, { x: 1308, duration: .7 }, o.a(4.35)); o.nghi(1.4);
        const t = tl.duration(); tl.to([thu, sp], { opacity: 0, duration: .2 }, t); o.an(0 + t - o.t);
        // 3. làm đẹp: ba màu vừa hút thành nền
        o.doan(); const k = doc ? (vw - 40) / 1040 : Math.min((vh - 40) / 900, .62), cw = doc ? 1040 * k : 1600 * k, cx = xc - cw / 2, cy = V.y0 + (vh - (doc ? 780 * k : 900 * k)) / 2; if (doc) tl.to([Bao, Bao.nextSibling], { opacity: 0, duration: .25 }, o.a(0)).set(Q, { clipPath: "inset(60px 160px 60px 400px)" }, o.a(0));
        tl.to(vs, { x: i => xc - vx - i * (vv + 12) - vv / 2, y: V.y0 + vh / 2 - vy - vv / 2, scale: .2, opacity: 0, duration: .5, stagger: .05, ease: "power3.in" }, o.a(.1)).to(mau, { opacity: 1, duration: .6 }, o.a(.4));
        const den3 = doc ? { x: cx - 400 * k, y: cy - 60 * k } : { x: cx, y: cy }; if (!doc) tl.to(Bao.nextSibling, { opacity: 1, duration: .3 }, o.a(.4)); tl.to(Q, { ...den3, scale: k, duration: .9, ease: "power3.inOut" }, o.a(.4));
        if (doc) tl.to(Q, { clipPath: "inset(60px 160px 60px 400px round 36px)", duration: .4 }, o.a(1.5)); else tl.to(Q, { borderRadius: 42, duration: .4 }, o.a(1.5)).to(Q, { boxShadow: "0 80px 130px -20px rgba(20,8,2,.75)", duration: .5 }, o.a(2)); o.nghi(1.3);
        // 4. tài liệu từng bước
        o.doan(); const gw = doc ? Math.min(vw - 30, 460) : 440, gh = 508, gk = doc ? Math.min((vw - 70) / gw, (vh - 30) / gh) : Math.min(1, (vh - 16) / gh), gx = doc ? xc - gw * gk / 2 : 800 - gw * gk / 2, gy = V.y0 + (vh - gh * gk) / 2, bu = L("buoc");
        const G = E(sc, "nc-giay", `width:${gw}px;height:${gh}px;opacity:0`, `<h5 style="left:28px;top:28px;font-size:${LG() === "vi" ? 27 : 25}px">` + L("tl") + '</h5><span class="pdf" style="opacity:0">PDF</span>' + bu.map((s, i) => `<div class="o" style="${H(28, 88 + i * 134, 210, 118)}border-radius:10px;opacity:0;background:var(--nc-cam) ${["22% 78%", "82% 50%", "50% 40%"][i]}/${["260%", "280%", "100%"][i]}"></div><div class="b" style="left:256px;top:${104 + i * 134}px;width:${gw - 280}px;opacity:0"><b>` + L("b") + " " + (i + 1) + "</b>" + s + "</div>").join(""));
        tl.set(G, { x: gx, y: gy, scale: gk }, 0).fromTo(G, { opacity: 0, y: gy + 60 }, { opacity: 1, y: gy, duration: .5, ease: "power3.out", immediateRender: false }, o.a(.15));
        if (doc) tl.to(Q, { opacity: 0, duration: .4 }, o.a(.2)); else tl.to(Q, { x: gx + 28 * gk, y: gy + 88 * gk, scale: 210 * gk / 1600, opacity: 0, duration: .8, ease: "power3.inOut" }, o.a(.15)).set(Q, { zIndex: 31 }, o.a(.1));
        bu.forEach((s, i) => tl.to(G.querySelectorAll(".o")[i], { opacity: 1, duration: .3 }, o.a(.8 + i * .55)).fromTo(G.querySelectorAll(".b")[i], { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: .35, ease: "power3.out" }, o.a(1 + i * .55))); tl.fromTo(G.querySelector(".pdf"), { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: "back.out(2.4)" }, o.a(2.8)); o.nghi(1.1);
        // 5. kéo thả vào khung chat
        o.doan(); const cd = doc ? { w: vw - 20, h: vh - 20, x: V.x0 + 10, y: V.y0 + 10 } : { w: 460, h: Math.min(500, vh - 20), x: 830, y: 0 }; if (!doc) cd.y = V.y0 + (vh - cd.h) / 2; const nk = doc ? Math.min((cd.h - 250) / gh, (vw - 90) / gw) : (cd.h - 210) / gh;
        const C = E(sc, "nc-chat", H(cd.x, cd.y, cd.w, cd.h) + `opacity:0;z-index:${doc ? 28 : 29}`, '<div class="nc-bong t" style="top:22px' + (doc ? ";font-size:38px" : "") + '">' + L("hoi") + '</div><div class="nc-bong t" style="bottom:20px;opacity:0' + (doc ? ";font-size:38px" : "") + '">' + L("duyet") + "</div>"), cu = C.lastChild;
        tl.fromTo(C, { opacity: 0, x: doc ? 0 : 70 }, { opacity: 1, x: 0, duration: .5, ease: "power3.out" }, o.a(.1)); const gl = doc ? gx : gx - 262; if (doc) tl.to(G, { scale: gk * .8, x: gx + gw * gk * .1, duration: .5 }, o.a(.1)); else tl.to(G, { x: gl, duration: .5, ease: "power3.out" }, o.a(.05));
        o.hien(.5, gl + gw * gk * .5, gy + gh * gk + 40); o.den(gl + gw * gk * .55, gy + gh * gk * .5, .4, .5); o.bam(.95); const dx = cd.x + cd.w - gw * nk - 26, dy = cd.y + (doc ? 118 : 104);
        tl.to(G, { rotation: -4, scale: gk * (doc ? .7 : .85), duration: .25 }, o.a(1)).to(G, { x: dx, y: dy, scale: nk, rotation: 0, boxShadow: "0 0 0 8px #245bdb", duration: .95, ease: "power3.inOut" }, o.a(1.25)).to(o.cur, { x: dx + gw * nk * .55, y: dy + gh * nk * .5, duration: .95, ease: "power3.inOut" }, o.a(1.25)).fromTo(cu, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, ease: "power3.out" }, o.a(2.9)); o.an(2.4); if (!doc) { const v = 800 - cd.x - cd.w / 2; tl.to(C, { x: v, duration: .7, ease: "power3.inOut" }, o.a(2.3)).to(G, { x: dx + v, duration: .7, ease: "power3.inOut" }, o.a(2.3)); } o.nghi(2.6);
        return o;
      } },
  ];

  function batDau() {
    if (!window.gsap) return;                       // GSAP hỏng thì giữ lưới thẻ cũ
    const icon = k => { const s = luoi.querySelector(`[data-i="f${k}t"]`).parentNode.querySelector(".ico svg").cloneNode(true); s.setAttribute("aria-hidden", "true"); return s.outerHTML; };
    const T = CANH.map((c, ci) => {
      const e = document.createElement("article"); e.className = "nc"; e.style.background = c.nen; e.style.setProperty("--nc-den", c.den);
      e.innerHTML = '<div class="nc-canh" aria-hidden="true"><div class="nc-sc"></div></div><div class="nc-tren"><h3></h3><div class="nc-mo" aria-live="off"><b></b><span></span></div></div><div class="nc-ban" role="group"></div>' + (c.ve || c.mau ? '<div class="nc-moi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 4 7 17 2.5-7.5L21 11z"/></svg><span></span></div>' : "");
      const ban = e.querySelector(".nc-ban"); const nut = c.ks.map((k, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "nc-k"; b.innerHTML = icon(k) + "<span></span>" + (PHIM[k] ? "<kbd>" + PHIM[k] + "</kbd>" : "") + "<i></i>"; b.addEventListener("click", () => xem(k)); b.addEventListener("focus", () => { if (b.matches(":focus-visible")) toiThe(ci); }); ban.append(b); return b; });
      goc.append(e);
      return { c, e, nut, canh: e.querySelector(".nc-canh"), h: e.querySelector("h3"), mo: e.querySelector(".nc-mo"), moi: e.querySelector(".nc-moi span"), nay: -1, o: null, co: [0, 0], thay: false };
    });
    goc.hidden = false;
    const dong = q => { const k = q.c.ks[q.nay]; q.mo.firstChild.textContent = window.ssT("f" + k + "t"); q.mo.lastChild.innerHTML = k === 20 && !matchMedia("(hover:hover)").matches ? L("mo")[k].replace(/\. .*$/, ".") : L("mo")[k]; };
    function chu() { T.forEach((q, i) => { q.h.textContent = L("ten")[i]; q.e.querySelector(".nc-ban").setAttribute("aria-label", L("viec") + ": " + L("ten")[i]); if (q.moi) q.moi.textContent = L(q.c.ve ? "moi" : "moiMau"); q.nut.forEach((b, j) => { const k = q.c.ks[j]; b.children[1].textContent = L("ngan")[k]; b.setAttribute("aria-label", window.ssT("f" + k + "t")); b.title = window.ssT("f" + k + "t"); }); if (q.nay < 0) q.nay = 0; dong(q); }); }
    /* đoạn đang diễn = mốc cuối cùng đã qua */
    function nhip(q) {
      const t = q.o.tl.time(), m = q.o.moc; let i = 0; while (i < m.length - 1 && t >= m[i + 1] - .001) i++;
      const het = i < m.length - 1 ? m[i + 1] : q.o.tl.duration(); q.nut[i].style.setProperty("--p", Math.min(1, (t - m[i]) / (het - m[i])).toFixed(3));
      if (i !== q.nay || !q.nut[i].classList.contains("on")) { q.nay = i; q.nut.forEach((b, j) => { b.classList.toggle("on", j === i); if (j === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); dong(q); if (!giam.matches) gsap.fromTo(q.mo.children, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .35, stagger: .05, ease: "power2.out", overwrite: true }); if (q.lopVe) q.lopVe.classList.toggle("duoc", true); }
    }
    function xep(q) {
      const W = q.e.clientWidth, HH = q.e.clientHeight, doc = W / HH < 1.12, c = q.c; q.e.classList.toggle("doc", doc); q.e.classList.toggle("nho", !!(doc && c.rong));
      const tren = q.e.querySelector(".nc-tren").offsetHeight + 10, duoi = HH - q.e.querySelector(".nc-ban").offsetTop + 12, sc = q.canh.firstElementChild; let s, tx, ty;
      if (doc && c.rong) { s = Math.min(W / c.rong, (HH - tren - duoi) / c.cao); tx = W / 2 - c.cx * s; ty = (tren + HH - duoi) / 2 - c.cy * s; }
      else { s = Math.max(W / 1600, HH / 900); tx = doc ? Math.min(0, Math.max(W - 1600 * s, W / 2 - c.cx * s)) : (W - 1600 * s) / 2; ty = (HH - 900 * s) * (c.fy || .5); }
      const le = doc ? 12 : 34; sc.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; q.phep = { s, tx, ty };
      return { doc, V: { x0: (le - tx) / s, x1: (W - le - tx) / s, y0: (tren - ty) / s, y1: (HH - duoi - ty) / s } };
    }
    function dung(i) {
      const q = T[i], cu = q.o ? q.o.tl.time() : 0; if (q.o) q.o.tl.kill(); if (q.lap) { q.lap.kill(); q.lap = null; } q.giu = 0; clearTimeout(q.hen);   // đang vẽ dở mà thẻ dựng lại thì không được giữ cờ, kẻo đứng luôn
      const old = q.canh.firstElementChild, sc = document.createElement("div"); sc.className = "nc-sc"; if (old.phim) { old.phim.canChay = false; old.phim.pause(); old.phim.removeAttribute("src"); old.phim.load(); } old.replaceWith(sc); q.co = [q.e.clientWidth, q.e.clientHeight];
      const giuNay = Math.max(0, q.nay), { V, doc } = xep(q); q.o = q.c.dung(sc, V, doc); q.sc = sc;
      if (q.c.ve) { q.lopVe = E(sc, "nc-ve duoc"); ganVe(q); } if (q.c.mau) ganMau(q, doc);
      q.o.tl.progress(1, true).progress(0, true).eventCallback("onUpdate", () => nhip(q)).eventCallback("onComplete", () => { q.lap = gsap.timeline().to(sc, { opacity: 0, duration: .35 }, 1.2).add(() => { xoaVe(q); q.o.tl.time(0); }).to(sc, { opacity: 1, duration: .35 }).add(() => { q.lap = null; if (q.thay) q.o.tl.play(); }); });
      sc.querySelectorAll("img[data-n]:not([src])").forEach(m => coFile(m.dataset.n, u => { m.src = u; }));
      nhip(q);
      if (giam.matches) { toi(q, giuNay); return; }
      if (cu > 0) q.o.tl.time(Math.min(cu, q.o.tl.duration() - .1)); if (q.thay) phat(q);
    }
    const het = (q, j) => q.o.dep[j] - .02;
    function toi(q, j) { if (giam.matches) { q.o.tl.pause(het(q, j)); nhip(q); } }
    const phat = q => { if (!giam.matches && !q.lap && !q.giu) { if (q.o.tl.progress() >= 1) { xoaVe(q); q.o.tl.time(0); } q.o.tl.play(); } const v = q.sc && q.sc.phim; if (v && !giam.matches) { v.canChay = true; if (v.src) { v.preload = "auto"; const p = v.play(); if (p) p.catch(() => {}); } } };
    const nghi = q => { q.o.tl.pause(); const v = q.sc && q.sc.phim; if (v) { v.canChay = false; v.pause(); } };
    function chay(i, j) { const q = T[i]; if (!q.o) dung(i); if (q.lap) { q.lap.kill(); q.lap = null; gsap.set(q.sc, { opacity: 1 }); } xoaVe(q); q.giu = 0; clearTimeout(q.hen); if (giam.matches) return toi(q, j); q.o.tl.time(q.o.moc[j] + .001).play(); nhip(q); }

    /* ---- khách tự vẽ lên tấm quảng cáo (chuột) ---- */
    const diem = (q, ev) => { const r = q.e.getBoundingClientRect(), k = r.width / q.e.clientWidth, p = q.phep; return { x: ((ev.clientX - r.left) / k - p.tx) / p.s, y: ((ev.clientY - r.top) / k - p.ty) / p.s }; };
    function xoaVe(q) { if (q.lopVe) q.lopVe.innerHTML = ""; q.dem = 3; }
    function ganVe(q) {
      const lop = q.lopVe; q.dem = 3; let a = null, e = null, d = "";
      lop.addEventListener("pointerdown", ev => { if (ev.pointerType === "touch" || ev.button) return; ev.preventDefault(); lop.setPointerCapture(ev.pointerId); if (q.lap) { q.lap.kill(); q.lap = null; gsap.set(q.sc, { opacity: 1 }); } q.o.tl.pause(); gsap.set(q.o.cur, { opacity: 0 }); q.giu = 1; clearTimeout(q.hen);
        const p = diem(q, ev), loai = q.c.ks[q.nay]; a = p;
        if (loai === 14) { q.dem = q.dem % 9 + 1; const b = E(lop, "nc-so", `position:absolute;left:${p.x}px;top:${p.y}px`, q.dem); gsap.from(b, { scale: 0, duration: .35, ease: "back.out(2.6)" }); a = null; }
        else if (loai === 15) { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "nc-net"); s.setAttribute("viewBox", "0 0 1600 900"); s.style.position = "absolute"; e = document.createElementNS(NS, "path"); e.setAttribute("stroke", "#fff"); e.setAttribute("stroke-width", 8); d = `M${p.x} ${p.y}`; e.setAttribute("d", d + " l.1 0"); s.append(e); lop.append(s); }
        else if (loai === 7 || loai === 19) { e = E(lop, null, "position:absolute;border-radius:4px;backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);background:rgb(190 120 80/25%)"); }
        else e = E(lop, "nc-box", "position:absolute"); });
      lop.addEventListener("pointermove", ev => { if (!a || !e) return; const p = diem(q, ev); if (e.tagName === "path") { d += ` L${p.x.toFixed(1)} ${p.y.toFixed(1)}`; e.setAttribute("d", d); } else { e.style.left = Math.min(a.x, p.x) + "px"; e.style.top = Math.min(a.y, p.y) + "px"; e.style.width = Math.abs(p.x - a.x) + "px"; e.style.height = Math.abs(p.y - a.y) + "px"; } });
      const tha = () => { if (e && e.tagName !== "path" && a && e.offsetWidth < 8) e.remove(); a = e = null; clearTimeout(q.hen); q.hen = setTimeout(() => { q.giu = 0; if (q.thay) phat(q); }, 5000); };
      lop.addEventListener("pointerup", tha); lop.addEventListener("pointercancel", tha);
    }
    /* ---- kính lúp đọc màu thật của ảnh ---- */
    let bang = null; const nap = new Image(); nap.onload = () => { const c = document.createElement("canvas"); c.width = 1600; c.height = 900; bang = c.getContext("2d", { willReadFrequently: true }); bang.drawImage(nap, 0, 0, 1600, 900); };
    function ganMau(q, doc) {
      const sc = q.sc, g = sc.lup.firstChild.getContext("2d"); if (!nap.src) coFile("cam", u => { nap.src = u; });
      sc.soi = (x, y) => { if (!bang) return ""; g.imageSmoothingEnabled = false; x = Math.max(6, Math.min(1592, x)); y = Math.max(6, Math.min(892, y)); g.drawImage(bang.canvas, x - 6, y - 6, 13, 13, 0, 0, 13, 13); const p = bang.getImageData(x, y, 1, 1).data; return "#" + [0, 1, 2].map(i => p[i].toString(16).padStart(2, "0")).join("").toUpperCase(); };
      q.canh.onpointermove = q.canh.onpointerleave = null; if (doc) return; let tay = null;
      const kinh = E(sc, "nc-lup", "opacity:0;z-index:46", '<canvas width="13" height="13"></canvas>'), kg = kinh.firstChild.getContext("2d"), nhan = E(sc, "nc-cham", "left:0;top:0;opacity:0;z-index:47", "");
      q.canh.onpointermove = ev => { if (ev.pointerType === "touch" || q.c.ks[q.nay] !== 20 || !bang || q.sc !== sc) { roi(); return; } const p = diem(q, ev); if (!tay) { q.o.tl.pause(); q.giu = 1; gsap.set([sc.lup, q.o.cur], { opacity: 0 }); } tay = 1; kg.imageSmoothingEnabled = false; kg.drawImage(bang.canvas, Math.max(0, Math.min(1586, p.x - 6)), Math.max(0, Math.min(886, p.y - 6)), 13, 13, 0, 0, 13, 13); nhan.textContent = sc.soi(Math.max(0, Math.min(1599, p.x)), Math.max(0, Math.min(899, p.y))); gsap.set(kinh, { x: p.x, y: p.y, opacity: 1 }); gsap.set(nhan, { x: p.x + 88, y: p.y - 18, opacity: 1 }); clearTimeout(q.hen); q.hen = setTimeout(roi, 6000); };
      function roi() { if (!tay) return; tay = null; gsap.set([kinh, nhan], { opacity: 0 }); q.giu = 0; clearTimeout(q.hen); if (q.o && q.thay) phat(q); } q.canh.onpointerleave = roi;
    }

    /* ---- cuộn: thẻ nào chiếm giữa màn thì diễn; thẻ bị thẻ sau đè lên thì lùi và tối dần ---- */
    let hen = 0; const LE = 76, dinhDuoc = () => getComputedStyle(T[0].e).position === "sticky";
    function cuon() {
      hen = 0; const hh = innerHeight, dd = dinhDuoc(), r = T.map(q => q.e.offsetHeight ? q.e.getBoundingClientRect().top : 0), cao = T[0].e.offsetHeight;
      T.forEach((q, i) => {
        const sau = i < T.length - 1 ? r[i + 1] : 1e6, p = dd ? Math.max(0, Math.min(1, 1 - (sau - LE) / cao)) : 0, k = giam.matches ? 0 : p;
        if (q.lui !== k) { q.lui = k; q.e.style.transform = k ? `scale(${1 - k * .055})` : ""; q.e.style.setProperty("--nc-toi", (k * 62).toFixed(1) + "%"); }
        const gan = r[i] < hh * 1.6 && r[i] + cao > -hh * .6, thay = r[i] < hh * .5 && r[i] + cao * .5 > 0 && sau > hh * .5;
        if (gan && !q.o) dung(i);
        if (thay !== q.thay) { q.thay = thay; if (q.o) { if (thay) phat(q); else nghi(q); } }
        const kin = p >= .999; if (q.kin !== kin) { q.kin = kin; q.canh.style.visibility = kin ? "hidden" : ""; }
      });
    }
    const goi = () => { if (!hen) hen = requestAnimationFrame(cuon); };
    addEventListener("scroll", goi, { passive: true });
    let hr = 0; new ResizeObserver(() => { clearTimeout(hr); hr = setTimeout(() => { T.forEach((q, i) => { if (q.o && (Math.abs(q.e.clientWidth - q.co[0]) > 2 || Math.abs(q.e.clientHeight - q.co[1]) > 2)) dung(i); }); goi(); }, 180); }).observe(goc);
    const dinh = i => goc.getBoundingClientRect().top + scrollY + (parseFloat(getComputedStyle(goc).paddingTop) || 0) + i * (T[0].e.offsetHeight + parseFloat(getComputedStyle(T[1].e).marginTop)) - LE;
    const tim = k => { const i = CANH.findIndex(c => c.ks.includes(k)); return [i, CANH[i].ks.indexOf(k)]; };
    function xem(k) { const [i, j] = tim(k); toiThe(i); chay(i, j); if (T[i].thay) phat(T[i]); else nghi(T[i]); }
    /* thẻ còn khuất hay mới ló một phần thì cuộn cho nó vào đúng chỗ; đang xem rồi thì để yên */
    function toiThe(i) { const y = dinh(i); if (dinhDuoc() ? Math.abs(y - scrollY) > T[0].e.offsetHeight * .3 : !T[i].thay) scrollTo({ top: y, behavior: giam.matches ? "instant" : "smooth" }); }
    /* phím thật: chỉ khi phần này đang chiếm giữa màn */
    const MA = { Digit1: 4, Digit2: 4, Digit3: 4, Digit4: 7, Digit5: 11, Digit6: 14, Digit7: 15, Digit8: 15, Digit9: 16, KeyC: 19, KeyV: 22, KeyX: 22, KeyS: 10, KeyR: 12, KeyI: 20, KeyM: 20 };
    addEventListener("keydown", e => { if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") || (document.activeElement && document.activeElement.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return; const r = goc.getBoundingClientRect(); if (r.top > innerHeight * .5 || r.bottom < innerHeight * .5) return; const k = MA[e.code.replace("Numpad", "Digit")]; if (!k) return; e.preventDefault(); xem(k); });
    const CU = [1, 5, 4, 7, 8, 6, 3, 2, 9, 11, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];   // số thứ tự cảnh của rạp cũ → tính năng
    window.ssRapToi = i => xem(CU[i]);
    window.ssRapRelang = () => { chu(); T.forEach((q, i) => { if (q.o) dung(i); }); };
    window.ssNam = { T, dung, chay, xem, dinh, CANH };   // chỉ để đo
    /* dựng sẵn từng cảnh lúc máy rảnh: để tới lúc cuộn mới dựng thì khựng 120 đến 130 ms (đo 30/12) */
    const ranh = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
    const sanSang = () => { const i = T.findIndex(q => !q.o); if (i < 0) return; if (performance.now() - lanCuoi > 250) dung(i); setTimeout(() => ranh(sanSang), 120); };
    let lanCuoi = -1e4, daGoi = false; const goiSan = () => { if (!daGoi) { daGoi = true; ranh(sanSang); } };
    addEventListener("scroll", () => { lanCuoi = performance.now(); goiSan(); }, { passive: true }); setTimeout(goiSan, 2500);
    chu(); cuon(); document.fonts.ready.then(() => T.forEach((q, i) => { if (q.o) dung(i); }));
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", batDau); else batDau();
})();
