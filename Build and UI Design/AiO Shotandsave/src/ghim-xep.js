'use strict'
/* 29/12 ANH GHIM TU XEP HANG + PHONG TO / THU NHO TREN MAN (anh Tien dat hang 29/12).
   Nguoi xai: ghim mot tam = no ve goc tren ben phai (hoac trai, chon trong Cai dat), tam sau xep ngay duoi tam truoc. Lan chuot
   tren tam ghim hoac nam goc keo = to / nho, luon dung ti le, khong cat. Dong mot tam thi cac tam duoi don len. Keo mot tam ra
   cho khac = no roi hang; tha gan hang = vao lai hang.
   Vi du doi thuong: may to giay ghi chu dan mot cot o mep man hinh; go mot to thi cac to duoi xich len.
   Builder: cho nam + co do src/xep-ghim.js tinh (chung voi man chup va khung xem truoc). File nay chi giu trang thai va dich
   chuyen cua so. Anh goc (rec.image) KHONG BAO GIO bi doi co: chep, keo file, luu net ve deu dung anh goc; chi hinh hien tren
   man duoc ve lai (src/pin/pin.js, Lanczos).
   Cho de hong: (1) moi lan dat o cua so phai dat du x, y, rong, cao (man ti le le: chi dat vi tri la co phinh dan, so loi khay
   24/08); (2) dang ve thi cua so tam phong ra (rec.dangVe), hang KHONG duoc dich no; (3) rec.muc = muc phong (DIP tren mot diem anh): luu net
   ve hong thi co hien = muc x co anh dang co, nen luu may luot noi nhau hong o luot nao cung khong meo; khong doi luc dang luu. */
const X = require('./xep-ghim')

const TAN = 18        // keo qua ngan nay thi tam ghim roi hang
const HUT = 110       // tha cach cho trong hang ngan nay tro lai thi vao hang
const EM = (t) => 1 - Math.pow(1 - t, 3)

function taoGhimXep(d) {
  const { screen, pins, PAD } = d
  const log = d.ghiLog || (() => {})
  const chay = new Map() // rec -> { tu, den, t0, ms, doiCo, hien }
  let hen = null, stt = 0

  const song = (rec) => !!rec && !!rec.win && !rec.win.isDestroyed()
  const gui = (rec, kenh, dl) => { if (song(rec)) try { rec.win.webContents.send(kenh, dl) } catch (e) {} }
  const cauHinh = () => { const c = d.docCauHinh() || {}; return { co: X.coHopLe(c.ghimCo), phia: X.phiaHopLe(c.ghimPhia) } }
  const oCuaSo = (rec) => { const b = rec.win.getBounds(); return { x: b.x + PAD, y: b.y + PAD, w: b.width - PAD * 2, h: b.height - PAD * 2 } }
  const manId = (id) => screen.getAllDisplays().find((m) => m.id === id) || null
  const manO = (o) => screen.getDisplayMatching({ x: Math.round(o.x), y: Math.round(o.y), width: Math.max(1, Math.round(o.w)), height: Math.max(1, Math.round(o.h)) })
  const manCua = (rec) => (rec.hang && manId(rec.man)) || manO(rec.o || oCuaSo(rec))
  /** Co that cua hinh (DIP) tren man no dang nam: 1 diem anh = 1 diem man. */
  function that(rec, man) { const s = rec.image.getSize(), sf = (man || manCua(rec)).scaleFactor || 1; return { w: Math.max(1, s.width / sf), h: Math.max(1, s.height / sf) } }

  /** Co khi VE: hinh nho tren man ma ve thi chu / net ra anh that se to gap may lan -> tam phong ra dung co that (vua man). */
  function coVe(rec) {
    const man = manCua(rec), t = that(rec, man), wa = man.workArea
    const k = Math.min(1, wa.width * .92 / t.w, wa.height * .92 / t.h)
    const w = Math.round(t.w * k), h = Math.round(t.h * k)
    return w > rec.dipW * 1.1 && h > rec.dipH * 1.1 ? { w, h } : null
  }
  const tinCo = (rec) => ({ w: rec.dipW, h: rec.dipH, ve: coVe(rec), pt: Math.round(rec.dipW / that(rec).w * 100) })

  function nhoMuc(rec) { if (!rec.dangLuu) rec.muc = rec.dipW / rec.image.getSize().width }
  function dat(rec, o) {
    rec.win.setBounds({ x: Math.round(o.x) - PAD, y: Math.round(o.y) - PAD, width: Math.round(o.w) + PAD * 2, height: Math.round(o.h) + PAD * 2 })
  }
  function xongDich(rec, c) {
    chay.delete(rec)
    if (!song(rec)) return
    dat(rec, c.den)
    if (c.doiCo) gui(rec, 'pin:co', tinCo(rec))
  }
  function nhip() {
    hen = null
    const bay = Date.now()
    for (const [rec, c] of [...chay]) {
      if (!song(rec)) { chay.delete(rec); continue }
      const k = Math.min(1, (bay - c.t0) / c.ms)
      if (k >= 1) { xongDich(rec, c); continue }
      const f = EM(k), a = c.tu, b = c.den
      c.hien = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, w: a.w + (b.w - a.w) * f, h: a.h + (b.h - a.h) * f }
      dat(rec, c.hien)
    }
    if (chay.size) hen = setTimeout(nhip, 10)
  }
  /** Dua tam ghim toi o `den` (o cua HINH, khong tinh le). epBao = trang dang doi 'pin:co' du co khong doi. */
  function dich(rec, den, ms, epBao) {
    if (!song(rec)) return
    den = { x: Math.round(den.x), y: Math.round(den.y), w: Math.round(den.w), h: Math.round(den.h) }
    const cu = chay.get(rec), tu = cu ? cu.hien : oCuaSo(rec)
    const doiCo = !!epBao || !!(cu && cu.doiCo) || Math.abs(tu.w - den.w) > .5 || Math.abs(tu.h - den.h) > .5
    rec.o = den; rec.dipW = den.w; rec.dipH = den.h
    nhoMuc(rec)
    if (doiCo) gui(rec, 'pin:dang-co', tinCo(rec))
    const c = { tu, den, t0: Date.now(), ms: ms || 0, doiCo, hien: tu }
    if (!ms || (Math.abs(tu.x - den.x) < 1 && Math.abs(tu.y - den.y) < 1 && Math.abs(tu.w - den.w) < 1 && Math.abs(tu.h - den.h) < 1)) { xongDich(rec, c); return }
    chay.set(rec, c)
    if (!hen) hen = setTimeout(nhip, 0)
  }
  const dungDich = (rec) => { const c = chay.get(rec); if (c) xongDich(rec, c) }

  /* ── HANG ─────────────────────────────────────────────────────────────── */
  const trongHang = (id) => [...pins.values()].filter((r) => r.hang && r.man === id && song(r)).sort((a, b) => a.tt - b.tt)
  const tranh = (man, moi) => (d.vatCan ? d.vatCan(man, moi) : []) || []
  /** Xep lai ca hang cua mot man. tru = tam dang nam trong tay nguoi dung: van giu cho cho no nhung khong dich. */
  function xep(id, ms, tru) {
    const man = manId(id); if (!man) return
    const ds = trongHang(id); if (!ds.length) return
    const cho = X.xepCot(ds.map((r) => ({ w: r.dipW, h: r.dipH })), man.workArea, cauHinh().phia, tranh(man))
    ds.forEach((r, i) => {
      if (r === tru || r.dangVe) return
      if (r.keoCo || r.keoTu) { r.lech = true; return } // dang nam trong tay: tha ra se tu vao cho
      const o = { x: cho[i].x, y: cho[i].y, w: r.dipW, h: r.dipH }, c = r.o
      if (c && c.x === o.x && c.y === o.y && c.w === o.w && c.h === o.h && !r.lech) return
      r.lech = false
      dich(r, o, ms)
    })
  }
  /** Tam moi se nam dau, to bao nhieu (chua tao cua so). moi = ghim thang tu man chup: khay sap thu ve nut nen khong tinh khay. */
  function choMoi(image, man, moi) {
    const s = image.getSize(), sf = man.scaleFactor || 1, c = cauHinh()
    const co = X.coGhim(s.width / sf, s.height / sf, man.workArea, c.co)
    const ds = trongHang(man.id).map((r) => ({ w: r.dipW, h: r.dipH }))
    const cho = X.xepCot([...ds, co], man.workArea, c.phia, tranh(man, moi)).pop()
    return { x: cho.x, y: cho.y, w: co.w, h: co.h }
  }
  /** Ghi nhan cua so vua tao la tam cuoi hang. */
  function vaoHang(rec, man, o) { nhoMuc(rec); rec.hang = true; rec.man = man.id; rec.tt = ++stt; rec.o = { x: o.x, y: o.y, w: o.w, h: o.h } }
  /** Cho man chup: tinh san cho hinh se bay toi (toa do trong man do). */
  function choOverlay(man) {
    const c = cauHinh(), b = man.bounds
    return { co: c.co, phia: c.phia, ds: trongHang(man.id).map((r) => ({ w: r.dipW, h: r.dipH })), tranh: tranh(man, true).map((t) => ({ x: t.x - b.x, y: t.y - b.y, w: t.w, h: t.h })) }
  }
  function dong(rec) { chay.delete(rec); if (rec.hang) xep(rec.man, 180) }

  /* ── TO / NHO ─────────────────────────────────────────────────────────── */
  function datCo(rec, c, fx, fy, ms) {
    rec.tuTay = true
    if (rec.hang) { rec.dipW = c.w; rec.dipH = c.h; rec.lech = true; xep(rec.man, ms); return }
    const o = rec.o || oCuaSo(rec), wa = manCua(rec).workArea
    let x = o.x + fx * (o.w - c.w), y = o.y + fy * (o.h - c.h)
    x = Math.max(wa.x + 8, Math.min(x, wa.x + wa.width - c.w - 8)); y = Math.max(wa.y + 8, Math.min(y, wa.y + wa.height - c.h - 8))
    dich(rec, { x, y, w: c.w, h: c.h }, ms)
  }
  /** Lan chuot / phim + -: nhan he so. fx, fy = diem dung yen trong hinh (0..1), chi dung khi tam ghim dung ngoai hang. */
  function coLan(rec, heSo, fx, fy) {
    if (!song(rec) || rec.dangVe || rec.keoCo || !(heSo > .2 && heSo < 5)) return
    const man = manCua(rec), t = that(rec, man)
    const c = X.coTuTay(t.w, t.h, man.workArea, rec.dipW / t.w * heSo, Math.abs(heSo - 1) > .06)
    if (c.w === rec.dipW && c.h === rec.dipH) { gui(rec, 'pin:nhac-co', tinCo(rec)); return } // da cham san / tran
    datCo(rec, c, Number.isFinite(fx) ? Math.max(0, Math.min(1, fx)) : .5, Number.isFinite(fy) ? Math.max(0, Math.min(1, fy)) : .5, 110)
  }
  /** Phim 0: ve co mac dinh trong Cai dat. */
  function coMacDinh(rec) {
    if (!song(rec) || rec.dangVe) return
    const man = manCua(rec), t = that(rec, man), c = X.coGhim(t.w, t.h, man.workArea, cauHinh().co)
    datCo(rec, c, .5, .5, 160); rec.tuTay = false
  }
  /** Nam goc keo. goc = 'tl' | 'tr' | 'bl' | 'br'; goc doi dien dung yen. */
  function coBat(rec, goc) {
    if (!song(rec) || rec.dangVe || !/^[tb][lr]$/.test(goc)) return
    dungDich(rec)
    const o = oCuaSo(rec), man = manCua(rec), t = that(rec, man)
    rec.keoCo = { o, goc, man, t, k0: rec.dipW / t.w }
    gui(rec, 'pin:dang-co', tinCo(rec))
  }
  function coKeo(rec, dx, dy) {
    const g = rec.keoCo; if (!g || !song(rec) || !Number.isFinite(dx) || !Number.isFinite(dy)) return
    const sx = g.goc[1] === 'r' ? 1 : -1, sy = g.goc[0] === 'b' ? 1 : -1, o = g.o
    const s = 1 + (dx * sx * o.w + dy * sy * o.h) / (o.w * o.w + o.h * o.h) // chieu len duong cheo: keo ngang hay doc deu ra to nho deu tay
    const c = X.coTuTay(g.t.w, g.t.h, g.man.workArea, g.k0 * Math.max(.01, s), false)
    const r = { x: sx > 0 ? o.x : o.x + o.w - c.w, y: sy > 0 ? o.y : o.y + o.h - c.h, w: c.w, h: c.h }
    rec.o = r; rec.dipW = c.w; rec.dipH = c.h
    nhoMuc(rec)
    dat(rec, r)
    gui(rec, 'pin:dang-co', tinCo(rec))
    if (rec.hang) xep(rec.man, 120, rec)
  }
  function coXong(rec) {
    if (!rec.keoCo) return
    rec.keoCo = null; rec.tuTay = true
    if (!song(rec)) return
    gui(rec, 'pin:co', tinCo(rec))
    if (rec.hang) { rec.lech = true; xep(rec.man, 160) }
  }

  /* ── VE tren tam ghim nho: tam phong ra co that, xong thu ve cho cu ───── */
  function moVe(rec, w, h) {
    if (!song(rec) || !(w >= 8 && h >= 8 && w <= 20000 && h <= 20000)) return
    dungDich(rec)
    rec.keoCo = null
    const o = rec.o = oCuaSo(rec), wa = manCua(rec).workArea
    rec.dangVe = { w: Math.round(w), h: Math.round(h) }
    if (Math.abs(rec.dangVe.w - rec.dipW) < 2 && Math.abs(rec.dangVe.h - rec.dipH) < 2) return // tam dang hien du co: chi ghi nhan la dang ve (hang / Cai dat khong duoc dung toi)
    const phai = o.x + o.w / 2 > wa.x + wa.width / 2, duoi = o.y + o.h / 2 > wa.y + wa.height / 2
    const x = Math.max(wa.x + 8, Math.min(phai ? o.x + o.w - w : o.x, wa.x + wa.width - w - 8)), y = Math.max(wa.y + 8, Math.min(duoi ? o.y + o.h - h : o.y, wa.y + wa.height - h - 8))
    dat(rec, { x, y, w, h })
    if (d.lenTren) d.lenTren(rec.win)
  }
  /** Dang ve ma cat bot khuc giua anh: doi co cua so ve, giu goc tren-trai. */
  function doiCoVe(rec, w, h) { rec.dangVe = { w, h }; const o = oCuaSo(rec); dat(rec, { x: o.x, y: o.y, w, h }) }
  /** w, h = co hien moi (da cat thi ti le khac truoc); khong co = giu co cu. */
  function dongVe(rec, w, h) {
    if (!rec.dangVe) return
    rec.dangVe = null
    if (!song(rec)) return
    if (w >= 8 && h >= 8 && w <= 20000 && h <= 20000) { rec.dipW = Math.round(w); rec.dipH = Math.round(h) }
    if (rec.coSau) { rec.coSau = false; const man = manCua(rec), t = that(rec, man), c = X.coGhim(t.w, t.w * rec.dipH / rec.dipW, man.workArea, cauHinh().co); rec.dipW = c.w; rec.dipH = c.h }
    if (rec.hang) {
      const man = manId(rec.man), ds = trongHang(rec.man), i = ds.indexOf(rec)
      if (man && i >= 0) { const c = X.xepCot(ds.map((r) => ({ w: r.dipW, h: r.dipH })), man.workArea, cauHinh().phia, tranh(man))[i]; dich(rec, { x: c.x, y: c.y, w: rec.dipW, h: rec.dipH }, 180, true); xep(rec.man, 180); return }
    }
    dich(rec, trongMan({ ...(rec.o || oCuaSo(rec)), w: rec.dipW, h: rec.dipH }), 180, true)
  }
  /** O cua mot tam NGOAI hang, keo vao cho nhin thay: man no dang nam co the vua bi rut trong luc ve. */
  function trongMan(o) {
    const wa = manO(o).workArea, ho = 60 // con thay it nhat 60 DIP thi de yen (nguoi dung co the co y de tho ra mep)
    const k = Math.min(1, (wa.width - 16) / o.w, (wa.height - 16) / o.h)
    if (k < 1) o = { x: o.x, y: o.y, w: Math.round(o.w * k), h: Math.round(o.h * k) }
    if (o.x + o.w >= wa.x + ho && o.x <= wa.x + wa.width - ho && o.y + o.h >= wa.y + ho && o.y <= wa.y + wa.height - ho) return o
    return { ...o, x: Math.max(wa.x + 8, Math.min(o.x, wa.x + wa.width - o.w - 8)), y: Math.max(wa.y + 8, Math.min(o.y, wa.y + wa.height - o.h - 8)) }
  }
  /** Luu net ve hong: ve dung co + dung cho truoc khi ve (tam ngoai hang: cho luc mo ve, khong phai cho cua so dang phong to). */
  function traVe(rec) {
    rec.dangVe = null
    if (!song(rec)) return
    const s = rec.image.getSize(), man = manCua(rec)
    const c = rec.hang && !rec.tuTay ? X.coGhim(s.width / (man.scaleFactor || 1), s.height / (man.scaleFactor || 1), man.workArea, cauHinh().co) : { w: Math.max(8, Math.round(s.width * rec.muc)), h: Math.max(8, Math.round(s.height * rec.muc)) }
    rec.coSau = false; rec.dipW = c.w; rec.dipH = c.h
    if (rec.hang) { rec.lech = true; xep(rec.man, 0) } else dich(rec, trongMan({ ...(rec.o || oCuaSo(rec)), w: rec.dipW, h: rec.dipH }), 0, true)
  }
  /** Anh trong bo nho vua doi (luu net ve / cat): giu nguyen ti le phong, tinh lai co hien. */
  function doiAnh(rec, truoc, sau) {
    const k = rec.dipW / truoc.width, w = Math.max(8, Math.round(sau.width * k)), h = Math.max(8, Math.round(sau.height * k))
    if (w === rec.dipW && h === rec.dipH) return
    rec.dipW = w; rec.dipH = h
    if (rec.dangVe) return
    if (rec.hang) { rec.lech = true; xep(rec.man, 120) } else { const o = oCuaSo(rec); dich(rec, { x: o.x, y: o.y, w, h }, 0) }
  }

  /* ── KEO tam ghim di cho khac ─────────────────────────────────────────── */
  function keoBat(rec) { if (!song(rec)) return; dungDich(rec); const o = oCuaSo(rec); rec.keoTu = { x: o.x, y: o.y } }
  function keoDang(rec) {
    if (!rec.keoTu || !song(rec)) return
    const o = oCuaSo(rec)
    rec.o = { x: o.x, y: o.y, w: rec.dipW, h: rec.dipH }
    if (rec.hang && Math.hypot(o.x - rec.keoTu.x, o.y - rec.keoTu.y) > TAN) { rec.hang = false; xep(rec.man, 180) }
  }
  function keoXong(rec) {
    if (!rec.keoTu || !song(rec)) return
    rec.keoTu = null
    if (rec.hang) { rec.lech = true; xep(rec.man, 120); return }
    const o = rec.o || oCuaSo(rec), man = manO(o), ds = trongHang(man.id), phia = cauHinh().phia, vc = tranh(man)
    let gan = null
    for (let i = 0; i <= ds.length; i++) {
      const thu = ds.map((r) => ({ w: r.dipW, h: r.dipH })); thu.splice(i, 0, { w: rec.dipW, h: rec.dipH })
      const c = X.xepCot(thu, man.workArea, phia, vc)[i], xa = Math.hypot(c.x - o.x, c.y - o.y)
      if (!gan || xa < gan.xa) gan = { i, xa }
    }
    if (gan && gan.xa <= HUT) {
      ds.splice(gan.i, 0, rec); ds.forEach((r) => { r.tt = ++stt })
      rec.hang = true; rec.man = man.id; rec.lech = true
      xep(man.id, 160)
    }
    gui(rec, 'pin:co', tinCo(rec)) // sang man khac ti le: co that + co khi ve doi theo
  }

  /** Doi co / phia trong Cai dat: ca hang doi theo, tru tam nguoi dung da tu keo to nho. */
  function doiCauHinh() {
    const c = cauHinh(), ids = new Set()
    for (const rec of pins.values()) {
      if (!rec.hang || !song(rec)) continue
      ids.add(rec.man)
      if (rec.dangVe) { if (!rec.tuTay) rec.coSau = true; continue } // dang ve: de yen, thoat ve moi theo co moi
      if (rec.tuTay) continue
      const man = manCua(rec), t = that(rec, man), k = X.coGhim(t.w, t.h, man.workArea, c.co)
      if (k.w !== rec.dipW || k.h !== rec.dipH) { rec.dipW = k.w; rec.dipH = k.h; rec.lech = true }
    }
    for (const id of ids) xep(id, 200)
  }
  /** Man hinh doi (thao man phu, doi do phan giai): tam nao mat man thi ve man gan nhat, xep lai het. */
  function doiMan() {
    const ids = new Set()
    for (const rec of pins.values()) {
      if (!song(rec) || !rec.o) continue
      if (!rec.hang) { if (!rec.dangVe) { const o = oCuaSo(rec), t = trongMan(o); if (t !== o) dich(rec, t, 0) } continue }
      if (!manId(rec.man)) rec.man = manO(rec.o).id
      const wa = manId(rec.man).workArea
      if (!rec.dangVe && (rec.dipW > wa.width - X.LE * 2 || rec.dipH > wa.height - X.LE * 2)) { const k = Math.min((wa.width - X.LE * 2) / rec.dipW, (wa.height - X.LE * 2) / rec.dipH); rec.dipW = Math.round(rec.dipW * k); rec.dipH = Math.round(rec.dipH * k) }
      rec.lech = true; ids.add(rec.man)
    }
    if (ids.size) log('ghim: man hinh doi, xep lai ' + ids.size + ' hang')
    for (const id of ids) xep(id, 0)
  }
  const xepHet = (ms) => { for (const id of new Set([...pins.values()].filter((r) => r.hang).map((r) => r.man))) xep(id, ms) }

  function dangKy(ipcMain) {
    const cua = (ten, f) => ipcMain.on(ten, (e, ...a) => { const rec = pins.get(e.sender.id); if (rec) f(rec, ...a) })
    cua('pin:co-lan', (r, k, fx, fy) => coLan(r, Number(k), Number(fx), Number(fy)))
    cua('pin:co-mac-dinh', (r) => coMacDinh(r))
    cua('pin:co-bat', (r, goc) => coBat(r, String(goc)))
    cua('pin:co-keo', (r, dx, dy) => coKeo(r, Number(dx), Number(dy)))
    cua('pin:co-xong', (r) => coXong(r))
    cua('pin:mo-ve', (r, w, h) => moVe(r, Number(w), Number(h)))
    cua('pin:dong-ve', (r, w, h) => dongVe(r, Number(w), Number(h)))
  }

  const baoCo = (rec) => { if (!rec.dangVe && !chay.has(rec)) gui(rec, 'pin:co', tinCo(rec)) }
  return { traVe, baoCo, nhoMuc, cauHinh, choMoi, vaoHang, choOverlay, dong, xep, xepHet, coLan, coMacDinh, coBat, coKeo, coXong, moVe, doiCoVe, dongVe, doiAnh, keoBat, keoDang, keoXong, doiCauHinh, doiMan, tinCo, coVe, dangKy, trongHang, dangDich: () => chay.size }
}

module.exports = { taoGhimXep }
