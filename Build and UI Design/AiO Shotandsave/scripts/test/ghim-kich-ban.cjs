'use strict'
/* Kich ban do ANH GHIM tren app that o che do an (chay boi do-ghim.cjs qua ghim-main.cjs). Ghi so do vao T.kq, viec cham dat / truot o do-ghim.cjs. */
const crypto = require('crypto')
const bam = (b) => crypto.createHash('md5').update(b).digest('hex')

/** Thu anh bang Lanczos 3 tu viet (thuoc NGOAI, khong dung ham cua app): nen a (BGRA w x h) ve W x H. */
function lanczos(a, w, h, W, H) {
  const L = (x) => { x = Math.abs(x); if (x < 1e-6) return 1; if (x >= 3) return 0; const p = Math.PI * x; return 3 * Math.sin(p) * Math.sin(p / 3) / (p * p) }
  const nhan = (n, N) => Array.from({ length: N }, (_, i) => { const k = n / N, r = Math.max(1, k), c = (i + .5) * k - .5, d = []; let t = 0; for (let j = Math.ceil(c - 3 * r); j <= c + 3 * r; j++) { const q = L((c - j) / r); if (!q) continue; t += q; d.push([Math.max(0, Math.min(n - 1, j)), q]) } return d.map(([j, q]) => [j, q / t]) })
  const X = nhan(w, W), Y = nhan(h, H), g = new Float32Array(W * h * 3), ra = new Float32Array(W * H * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) for (const [j, q] of X[x]) { const s = (y * w + j) * 4, o = (y * W + x) * 3; g[o] += a[s] * q; g[o + 1] += a[s + 1] * q; g[o + 2] += a[s + 2] * q }
  for (let y = 0; y < H; y++) for (const [j, q] of Y[y]) for (let x = 0; x < W * 3; x++) ra[y * W * 3 + x] += g[j * W * 3 + x] * q
  return ra.map((v) => Math.max(0, Math.min(255, v)))
}
/** So cua so ghim (bo le) voi hinh chuan: lech trung binh moi kenh + do tuong phan giua hai diem ke nhau (sac hay nhoe). */
function soSac(anh, sf, chuan, W, H, tranh) {
  // man ti le le: Windows lam tron o cua so nen hinh nam lech toi 2 diem so voi le 12 -> do o vi tri khop nhat
  const c = anh.getSize(), b = anh.toBitmap(), le = Math.round(12 * sf), r = sf % 1 ? 2 : 0; let tot = null
  for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) { const k = motLan(c, b, le + ox, le + oy, chuan, W, H, tranh); if (!tot || k.lech < tot.lech) tot = k }
  return tot
}
function motLan(c, b, lx, ly, chuan, W, H, tranh) {
  let lech = 0, n = 0, s1 = 0, s2 = 0
  for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 7; x++) {
    if (tranh && tranh(x, y)) continue
    const i = ((y + ly) * c.width + x + lx) * 4, k = (y * W + x) * 3
    for (let m = 0; m < 3; m++) { lech += Math.abs(b[i + m] - chuan[k + m]); s1 += Math.abs(b[i + m] - b[i + 4 + m]); s2 += Math.abs(chuan[k + m] - chuan[k + 3 + m]) }
    n += 3
  }
  return { lech: +(lech / n).toFixed(2), sac: +(s1 / s2).toFixed(3) }
}

module.exports = async (T) => {
  const { that, kq, cho, doi, js, ghim, o, yen, path, fs } = T
  const SF = that.screen.getPrimaryDisplay().scaleFactor, RA = process.env.AIO_GIU || ''
  kq.sf = SF; kq.wa = T.manChinh().workArea; kq.bounds = T.manChinh().bounds
  const chup = async (ten, w) => { if (RA) fs.writeFileSync(path.join(RA, ten + '-' + SF + '.png'), (await w.webContents.capturePage()).toPNG()) }
  // "man hinh": trang chu nhieu net manh
  const w0 = new that.BrowserWindow({ show: false, width: 1600, height: 900, webPreferences: { offscreen: true } })
  await w0.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<body style="margin:0;overflow:hidden;background:#1b1d22;font:15px/1.5 Segoe UI,Arial"><div style="columns:3;padding:24px">' + Array.from({ length: 120 }, (_, i) => '<p style="margin:0 0 6px;color:hsl(' + (i * 37 % 360) + ' 60% 72%)">' + (i + 1) + '. Dự án quảng cáo tháng 12, cảnh ' + i + ' cần thêm tiếng động</p>').join('') + '</div>'))
  await cho(300); const nen = that.nativeImage.createFromBuffer((await w0.webContents.capturePage()).toPNG()).resize({ width: 1600, height: 900 }); w0.destroy()
  T.anhMan = (d, s) => nen.resize({ width: s.width, height: s.height })
  const CH = JSON.parse(fs.readFileSync(path.join(process.env.AIO_USERDATA, 'cau-hinh.json'), 'utf8')).thuMucAnh
  const files = () => fs.readdirSync(CH).filter((f) => /\.(png|jpg)$/.test(f))

  // ── A. nem len ghim tu man chup, 3 lan ──
  kq.nem = []
  for (let i = 0; i < 3; i++) {
    const n0 = ghim().length, i0 = T.thu.length
    that.app.emit('second-instance', {}, ['x', '--chup-lai-vung'], '')
    const ov = await doi(() => T.cua('overlay', true)[0], 5000)
    await doi(() => js(ov, 'typeof mode !== "undefined" && mode === "annotate" && !!(frozenImg && frozenImg.naturalWidth) && !document.getElementById("boc-goc").hidden').catch(() => false), 6000)
    await cho(120)
    T.phim(ov, 'Up')
    await doi(() => ghim().length > n0, 5000)
    await doi(() => T.cua('overlay', true).length === 0, 3000)
    await doi(() => T.cua('nut', true).length === 1 && T.cua('shelf', true).length === 0, 3000)
    const kc = T.thu.slice(i0), p = ghim()[n0]
    const tGhim = (kc.find((x) => x.loai === 'pin' && x.viec === 'show') || {}).t, tDong = (kc.find((x) => x.loai === 'overlay' && x.viec === 'close') || {}).t
    kq.nem.push({ o: o(p), cho: T.xacNhan[T.xacNhan.length - 1], dongSau: tDong - tGhim, nut: T.cua('nut', true).length, khay: T.cua('shelf', true).length, khayHien: kc.filter((x) => x.loai === 'shelf' && x.viec === 'show').length })
    await cho(780) // gian cach lenh cua cua link
  }
  kq.fileNem = files().length

  // ── B. ghim file lon (1600x900) bang link, do sac ──
  const f1 = path.join(CH, 'shotandsave-thu-lon.png'); fs.writeFileSync(f1, nen.toPNG()); const b0 = bam(fs.readFileSync(f1))
  for (const p of ghim().slice(1)) p.close()
  await cho(150)
  that.app.emit('second-instance', {}, ['x', '--ghim=' + f1], '')
  const P = await doi(() => ghim()[1], 4000); await yen()
  const tt = (p) => js(p, '({ dip, coVe, net: !netEl.hidden, nw: netEl.width, nh: netEl.height, iw: img.naturalWidth, ih: img.naturalHeight, cls: frame.className, so: soCoEl.textContent, mode })')
  kq.lon = { tt: await tt(P), o: o(P) }
  const S1 = nen.toBitmap(), cs = nen.getSize()
  const doSac = async (ten, p) => {
    const t = await tt(p), W = Math.round(t.dip.w * SF), H = Math.round(t.dip.h * SF), c = lanczos(S1, cs.width, cs.height, W, H)
    await cho(620) // het vong loe luc vua ghim + so phan tram
    const co = soSac(await p.webContents.capturePage(), SF, c, W, H)
    await js(p, 'netEl.style.display="none"'); await cho(120)
    const khong = soSac(await p.webContents.capturePage(), SF, c, W, H)
    await js(p, 'netEl.style.display=""'); await cho(80)
    ;(kq.sac = kq.sac || {})[ten] = { W, H, co, khong }
  }
  await doSac('macdinh', P)

  // ── C. lan chuot ──
  const lan = async (p, d, n) => { const b = p.getBounds(); for (let i = 0; i < (n || 1); i++) { p.webContents.sendInputEvent({ type: 'mouseWheel', x: Math.round(b.width / 2), y: Math.round(b.height / 2), deltaX: 0, deltaY: d, canScroll: true }); await cho(35) } await yen() }
  const Q = ghim()[0]
  kq.lan = [{ P: o(P), Q: o(Q) }]
  T.chuot(Q, 'mouseMove', 100, 100)
  await lan(Q, 120); kq.lan.push({ P: o(P), Q: o(Q), so: (await tt(Q)).so })
  await lan(Q, -120, 3); kq.lan.push({ P: o(P), Q: o(Q), so: (await tt(Q)).so })
  await doSac('le', P)
  await lan(P, 120, 3); await doSac('to', P); await chup('to', P)
  await lan(P, -120, 3)
  await lan(Q, -120, 30); kq.lanSan = o(Q)
  await lan(Q, 120, 40); kq.lanTran = o(Q)
  // hit 100 %
  let vao100 = false; for (let i = 0; i < 30 && !vao100; i++) { await lan(Q, -120, 1); const t = await tt(Q); if (Math.round(t.dip.w * SF) === t.iw || Math.abs(t.dip.w * SF - t.iw) < 2) vao100 = !t.net }
  kq.vao100 = vao100
  T.phim(Q, '0'); await cho(60); await yen(); kq.phim0 = o(Q)

  // ── D. nam goc keo (chuot that cua Chromium, toa do man hinh) ──
  const keoGoc = async (p, goc, dx, dy) => {
    const b = p.getBounds(), x = goc[1] === 'r' ? b.width - 9 : 9, y = goc[0] === 'b' ? b.height - 9 : 9, gx = b.x + x, gy = b.y + y
    const g = (type, lx, ly) => p.webContents.sendInputEvent({ type, x: Math.round(gx + lx - p.getBounds().x), y: Math.round(gy + ly - p.getBounds().y), globalX: Math.round(gx + lx), globalY: Math.round(gy + ly), button: 'left', clickCount: 1, modifiers: type === 'mouseMove' ? ['leftButtonDown'] : [] })
    g('mouseMove', 0, 0); g('mouseDown', 0, 0); await cho(40)
    const giua = []
    for (let i = 1; i <= 8; i++) { g('mouseMove', dx * i / 8, dy * i / 8); await cho(24); giua.push(o(p)) }
    g('mouseUp', dx, dy); await cho(40); return giua
  }
  kq.goc = { truoc: o(P), qTruoc: o(Q) }
  kq.goc.giua = await keoGoc(P, 'bl', -120, 60); await yen(); kq.goc.sau = o(P); kq.goc.tt = await tt(P)
  kq.goc.giua2 = await keoGoc(Q, 'tr', 90, 0); await yen(); kq.goc.q = o(Q); kq.goc.p = o(P)
  kq.bamFile = bam(fs.readFileSync(f1)) === b0

  // ── E. keo ra khoi hang, tha lai vao hang ──
  const keoAnh = async (p, dx, dy) => {
    const b = p.getBounds(), x = Math.round(b.width / 2), y = Math.round(b.height / 2), gx = b.x + x, gy = b.y + y
    const g = (type, lx, ly) => p.webContents.sendInputEvent({ type, x, y, globalX: gx + lx, globalY: gy + ly, button: 'left', clickCount: 1 })
    g('mouseMove', 0, 0); g('mouseDown', 0, 0); await cho(30)
    for (let i = 1; i <= 10; i++) { g('mouseMove', Math.round(dx * i / 10), Math.round(dy * i / 10)); await cho(20) }
    g('mouseUp', dx, dy); await yen()
  }
  kq.keo = { truoc: [o(Q), o(P)] }
  await keoAnh(Q, -700, 300); kq.keo.ra = [o(Q), o(P)]
  const q1 = o(Q), p1 = o(P)
  await keoAnh(Q, p1.x + p1.w - q1.w - q1.x + 20, p1.y + p1.h + 40 - q1.y); kq.keo.vao = [o(Q), o(P)]

  // ── F. ve tren tam nho ──
  const mau = async (p) => { const c = (await p.webContents.capturePage()); return c.getSize() }
  kq.ve = { truoc: o(P), khac: o(Q) }
  T.phim(P, '1'); await cho(260); kq.ve.trong = o(P); kq.ve.tt = await tt(P); kq.ve.khac2 = o(Q)
  const v = await js(P, '(() => { const r = veEl.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height } })()')
  const diem = (x, y) => [v.l + x, v.t + y]
  T.chuot(P, 'mouseDown', ...diem(200, 150)); await cho(30); T.chuot(P, 'mouseMove', ...diem(400, 260)); await cho(30); T.chuot(P, 'mouseMove', ...diem(500, 300)); await cho(30); T.chuot(P, 'mouseUp', ...diem(500, 300)); await cho(60)
  await chup('ve', P)
  T.phim(P, 'Enter'); await cho(500); await yen(); kq.ve.sau = o(P); kq.ve.ttSau = await tt(P); kq.ve.khac3 = o(Q)
  const anhVe = that.nativeImage.createFromPath(f1), bv = anhVe.toBitmap(), cv = anhVe.getSize()
  kq.ve.co = cv
  { // do day net cam tren hang ngang giua khung (doc: canh trai cua khung)
    const k = cv.width / kq.ve.tt.dip.w, y = Math.round(225 * k); let day = 0
    for (let x = Math.round(190 * k); x < Math.round(212 * k); x++) { const i = (y * cv.width + x) * 4; if (bv[i + 2] > 200 && bv[i] < 90) day++ }
    kq.ve.day = +(day / k).toFixed(1); kq.ve.k = k
  }
  await chup('ve-sau', P)
  // huy ve: tra ve dung cho
  T.phim(P, '2'); await cho(200); T.phim(P, 'Escape'); await cho(120); await yen(); kq.ve.huy = o(P)

  // ── F2. cat bo khuc giua tren tam nho; hai tam cung mot file; luu hong thi tra ve nhu cu ──
  await cho(400); that.app.emit('second-instance', {}, ['x', '--ghim=' + f1], '')
  const n2 = ghim().length, E = await doi(() => ghim().find((p) => p !== P && p !== Q), 4000)
  if (E) {
    await yen(); await cho(200); const c0 = { P: o(P), E: o(E) }
    T.phim(P, 'x'); await cho(300)
    const vc = await js(P, '(() => { const r = veEl.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()'), dc = (x, y) => [vc[0] + vc[2] * x, vc[1] + vc[3] * y]
    T.chuot(P, 'mouseDown', ...dc(.5, .2)); await cho(30); for (const y of [.3, .4, .5]) { T.chuot(P, 'mouseMove', ...dc(.5, y)); await cho(25) } T.chuot(P, 'mouseUp', ...dc(.5, .5)); await cho(250)
    const giua = o(P)
    T.phim(P, 'Enter'); await cho(700); await yen()
    const sz = that.nativeImage.createFromPath(f1).getSize()
    kq.cat = { c0, giua, P: o(P), E: o(E), sz, ttE: await tt(E), ttP: await tt(P) }
    // hai tam cung file cung bam Xong mot luc: tam sau khong duoc ghi de mat net cua tam truoc
    T.phim(P, '1'); T.phim(E, '1'); await cho(300)
    const veO = async (w, x0, y0, x1, y1) => { const r = await js(w, '(() => { const r = veEl.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()'), q = (x, y) => [r[0] + r[2] * x, r[1] + r[3] * y]; T.chuot(w, 'mouseDown', ...q(x0, y0)); await cho(25); T.chuot(w, 'mouseMove', ...q((x0 + x1) / 2, (y0 + y1) / 2)); await cho(25); T.chuot(w, 'mouseUp', ...q(x1, y1)); await cho(40) }
    await veO(P, .1, .1, .3, .4); await veO(E, .6, .5, .85, .85)
    const h2 = T.hien.length; T.phim(P, 'Enter'); T.phim(E, 'Enter'); await cho(900); await yen()
    { const a = that.nativeImage.createFromPath(f1), b = a.toBitmap(), z = a.getSize(); const cam = (x, y) => { let n = 0; for (let k = -5; k <= 5; k++) { const i = (Math.round(z.height * y) * z.width + Math.round(z.width * x) + k) * 4; if (b[i + 2] > 200 && b[i] < 90) n++ } return n }
      kq.dua = { P: cam(.1, .25), E: cam(.6, .7), bao: T.hien.length - h2, ttP: await tt(P), ttE: await tt(E), oP: o(P), oE: o(E) }; T.hien.length = h2 }
    // ma hoa CHAM (nhu WebP): tam truoc luu, tam sau bam luu roi DONG luon -> van khong duoc ghi de; mot tam luu hai lan lien thi ca hai net phai con
    { const kho = require(path.join(T.ROOT, 'src', 'kho.js')), that_ = kho.maHoaTheoDuoi; kho.maHoaTheoDuoi = async (...a) => { await cho(450); return that_(...a) }
      const dem = () => { const a = that.nativeImage.createFromPath(f1), b = a.toBitmap(), z = a.getSize(); return (x, y) => { let n = 0; for (let k = -5; k <= 5; k++) { const i = (Math.round(z.height * y) * z.width + Math.round(z.width * x) + k) * 4; if (b[i + 2] > 200 && b[i] < 90) n++ } return n } }
      fs.writeFileSync(f1, nen.toPNG()); const mo = async () => { const n = ghim().length; await cho(500); that.app.emit('second-instance', {}, ['x', '--ghim=' + f1], ''); await doi(() => ghim().length > n, 4000); await yen(); await cho(120); return ghim()[ghim().length - 1] }
      const A = await mo(), B = await mo(); T.phim(A, '1'); T.phim(B, '1'); await cho(280)
      await veO(A, .1, .1, .3, .4); await veO(B, .6, .5, .85, .85); T.phim(A, 'Enter'); await cho(60); T.phim(B, 'Enter'); await cho(150); B.close(); await cho(1300)
      const c = dem(); kq.cham = { A: c(.1, .25), B: c(.6, .7), dong: B.isDestroyed() }
      T.phim(A, '1'); await cho(280); await veO(A, .4, .1, .5, .3); T.phim(A, 'Enter'); await cho(60); T.phim(A, '1'); await cho(200); await veO(A, .7, .1, .8, .3); T.phim(A, 'Enter'); await cho(1500)
      const e = dem(); kq.cham.lien = [e(.4, .2), e(.7, .2)]; kq.cham.tt = await tt(A)
      // lop sua da nap san -> luu cham -> vao ve lai ngay: net thu ba phai con; va Ctrl+C trong luc dang ghi phai chep ban VUA ve
      await cho(400); kq.cham.coLop = await js(A, '!!lopSan')
      T.phim(A, '1'); await cho(280); await veO(A, .1, .6, .2, .8); T.phim(A, 'Enter'); await cho(120); T.phim(A, 'c', ['control']); await cho(80)
      { const a = T.bangTam.anh, z = a && a.getSize(), b = a && a.toBitmap(); let n = 0; if (a) for (let k = -5; k <= 5; k++) { const i = (Math.round(z.height * .7) * z.width + Math.round(z.width * .1) + k) * 4; if (b[i + 2] > 200 && b[i] < 90) n++ } kq.cham.chep = n }
      T.phim(A, '1'); await cho(200); await veO(A, .3, .6, .4, .8); T.phim(A, 'Enter'); await cho(1700)
      const h = dem(); kq.cham.lop = [h(.4, .2), h(.7, .2), h(.1, .7), h(.3, .7)]
      kho.maHoaTheoDuoi = that_; A.close(); await cho(80); await yen(); T.hien.length = 0
    }
    // luu hong: file chi doc
    fs.chmodSync(f1, 0o444); const b1 = bam(fs.readFileSync(f1)), h0 = T.hien.length, truoc = o(P)
    T.phim(P, '1'); await cho(260)
    T.chuot(P, 'mouseDown', ...dc(.2, .2)); await cho(30); T.chuot(P, 'mouseMove', ...dc(.4, .35)); await cho(30); T.chuot(P, 'mouseUp', ...dc(.4, .35)); await cho(60)
    T.phim(P, 'Enter'); await cho(700); await yen()
    kq.hong = { bao: T.hien.length - h0, nguyen: bam(fs.readFileSync(f1)) === b1, truoc, sau: o(P), tt: await tt(P) }
    fs.chmodSync(f1, 0o666); T.hien.length = h0
    E.close(); await cho(80); await yen()
  }

  // ── G. khay: bam anh trong khay -> bay len ghim, khay van mo ──
  const nut = T.cua('nut', true)[0]; if (nut) await js(nut, 'window.nut && window.nut.mo ? window.nut.mo() : null').catch(() => null)
  await doi(() => T.cua('shelf', true).length === 1, 4000); await cho(700)
  const kh = T.cua('shelf', true)[0]
  kq.khay = { co: !!kh, n0: ghim().length }
  if (kh) {
    kq.khay.b = kh.getBounds()
    const i0 = T.thu.length, r = await js(kh, '(() => { const m = document.querySelector("#list .item img").getBoundingClientRect(); return { x: m.left + m.width / 2, y: m.top + m.height / 2 } })()')
    T.chuot(kh, 'mouseMove', r.x, r.y); T.chuot(kh, 'mouseDown', r.x, r.y); T.chuot(kh, 'mouseUp', r.x, r.y)
    await doi(() => ghim().length > kq.khay.n0, 4000); await cho(500); await yen()
    const kc = T.thu.slice(i0); kq.khay.sanDien = kc.filter((x) => x.loai === 'dien').map((x) => x.viec); kq.khay.moSau = T.cua('shelf', true).length === 1
    kq.khay.o = ghim().map(o)
  }

  // ── H. Cai dat: khung xem truoc giong that, doi co + doi ben la hang doi theo ──
  const muc = T.menu && T.menu.items.find((m) => /Cài đặt|Settings/.test(m.label)); if (muc) muc.click()
  const cd = await doi(() => T.cua('settings', true)[0], 5000)
  if (cd) {
    await cho(700)
    const xem = () => js(cd, '(() => { const k = document.querySelector("#ghim-xem .man-kinh").getBoundingClientRect(); return { kinh: k.width / k.height, tam: [...document.querySelectorAll("#ghim-tam i")].map((e) => { const r = e.getBoundingClientRect(); return { x: (r.left - k.left) / k.width, y: (r.top - k.top) / k.height, w: r.width / k.width, h: r.height / k.height } }), so: document.getElementById("ghim-co-so").textContent } })()')
    kq.cd = { dau: await xem(), truoc: ghim().map(o) }
    await js(cd, 'document.getElementById("nhom-ghim").scrollIntoView({ block: "center" })'); await cho(100); await chup('cd', cd)
    await js(cd, 'gCo.value = 30; gCo.dispatchEvent(new Event("input", { bubbles: true }))'); await cho(400); await yen(); await cho(250)
    kq.cd.co30 = { xem: await xem(), o: ghim().map(o), tuTay: 'P da keo goc' }
    await js(cd, 'document.querySelector("#ghim-phia [data-v=trai]").click()'); await cho(350); await yen(); await cho(200)
    kq.cd.trai = { xem: await xem(), o: ghim().map(o), khay: T.cua('shelf', true)[0] ? T.cua('shelf', true)[0].getBounds() : null }
    await chup('cd2', cd)
    // doi co trong Cai dat luc dang ve tren tam nho hon co do (khong phong ra): cua so phai dung yen, thoat ve moi doi
    await cho(500); const f2 = path.join(CH, 'shotandsave-thu-nho.png'); fs.writeFileSync(f2, nen.crop({ x: 0, y: 0, width: Math.round(300 * SF), height: Math.round(140 * SF) }).toPNG())
    let n3 = ghim().length; that.app.emit('second-instance', {}, ['x', '--ghim=' + f2], ''); await doi(() => ghim().length > n3, 4000); await yen()
    const R = ghim()[ghim().length - 1], r0 = o(R); T.phim(R, '1'); await cho(200)
    await js(cd, 'gCo.value = 10; gCo.dispatchEvent(new Event("input", { bubbles: true }))'); await cho(450); await yen()
    const r1 = o(R); T.phim(R, 'Escape'); await cho(120); await yen(); kq.giuaVe = { r0, r1, r2: o(R), tt: await tt(R) }; R.close()
    await js(cd, 'gCo.value = 30; gCo.dispatchEvent(new Event("input", { bubbles: true }))'); await cho(700)
    // tam ti hon 24x24: bam nut Dong bang chuot van duoc
    const f3 = path.join(CH, 'shotandsave-thu-ti.png'); fs.writeFileSync(f3, nen.crop({ x: 40, y: 30, width: Math.round(24 * SF), height: Math.round(24 * SF) }).toPNG())
    n3 = ghim().length; that.app.emit('second-instance', {}, ['x', '--ghim=' + f3], ''); await doi(() => ghim().length > n3, 4000); await yen()
    { const U = ghim()[ghim().length - 1]; T.chuot(U, 'mouseMove', 24, 24); await cho(300); const c = await js(U, '(() => { const r = document.getElementById("close").getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [x, y, (document.elementFromPoint(x, y) || {}).id || (document.elementFromPoint(x, y) || {}).className || ""] })()')
      T.chuot(U, 'mouseDown', c[0], c[1]); T.chuot(U, 'mouseUp', c[0], c[1]); await cho(300); kq.ti = { trung: String(c[2].baseVal != null ? 'svg' : c[2]), dong: U.isDestroyed() }; if (!U.isDestroyed()) U.close() }
    await yen()
    kq.cd.luu = JSON.parse(fs.readFileSync(path.join(process.env.AIO_USERDATA, 'cau-hinh.json'), 'utf8'))
    cd.close()
  }

  // ── I. dong tam dau: cac tam duoi don len ──
  { const ds = ghim(), a = ds.map(o); ds[0].close(); await cho(80); await yen(); kq.dong = { truoc: a, sau: ghim().map(o) } }
  kq.hopThoai = T.hien
}
