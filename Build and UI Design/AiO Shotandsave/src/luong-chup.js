'use strict'
/* LUONG CHUP CHAY SAN (0.5.0, 15/09) — anh Tien: "quá chậm, anh muốn 30ms là tối đa".

   Van de: desktopCapturer.getSources co SAN ~400 ms (do 15/09: 5 lan 388-539 ms, trong
   do KHOA LUONG CHINH ~285 ms) -> bam phim toi overlay hien trung vi 581 ms (93 lan
   run-log 0.4.17). Khong native (anh chot 14/09) thi khong rut duoc.

   Cach nay: mot cua so AN giu luong getDisplayMedia cua TUNG man chay san o FPS thap
   (LUONG_FPS). Bam phim -> ve <video> len canvas = khung hinh co NGAY (do 15/09: 0,2-1,4
   ms), CPU nam nen 0,2-0,4 % ca app (10 s, 2 man 4K+2K). Khung duoc lay TRUOC khi overlay
   phu len -> video YouTube khong den (cai gia cua che do overlay-truoc cu).

   Duong du phong: luong chua san sang (2 s dau sau boot, vua doi man, vua ngu day) ->
   main.js roi ve grabDisplaysList() cu (grab-truoc). Log ghi `nguon=luong|grab`.

   ☠️ Bay da vap khi dung spike (15/09):
   - navigator.mediaDevices UNDEFINED tren data: URL -> phai loadFile (file://).
   - getDisplayMedia can USER GESTURE -> goi qua executeJavaScript(code, true).
   - Khong co setDisplayMediaRequestHandler thi getDisplayMedia TREO im lang (khong loi,
     khong resolve). Handler dat tren session cua cua so nay, chi tra loi cho chinh no.
   - Anh raw tu canvas la RGBA; nativeImage.createFromBitmap can BGRA (toBitmap) -> doi
     kenh o renderer (Uint32 xoay byte) truoc khi gui.

   ☠️ 13/11 DA DO (so loi #32, anh bao "pick mau chua dung"): KHUNG CUA LUONG LA VIDEO I420 (BT.601, dai gioi han), KHONG
   phai diem anh man hinh nguyen goc. So voi desktopCapturer.getSources (= chup GDI doc lap 99,99-100 %) chi 14,9 % diem
   giong het: mau phang lech 1-2 don vi (#21252B -> #1F252A), mep chu mau lech toi 97, mau xam dung. VideoFrame.copyTo
   ({ format: 'RGBA' }) lech y nhu vay. Co --enable-features=WebRtcAllowWgcUsingTexture (ca khi kem AllowWgcScreenCapturer):
   DA THU tren Electron 43.4.1 / Chromium 150, van I420, khong doi gi: dung thu lai khi chua doi ban Electron.
   -> Viec can DUNG MA MAU (Hut mau) lay anh nguyen goc qua src/hut-that.js + ghep src/overlay/hut-ghep.js.
   -> ANH LUU van lay tu khung nay (PNG khong nen cua mot khung da lech mau): CHUA sua, cho anh Tien chot huong. */

const { BrowserWindow, desktopCapturer, screen, ipcMain, nativeImage, powerMonitor, systemPreferences } = require('electron')
const path = require('path')
const fs = require('fs')
const nhapQuay = require('./nhap-quay') // 05/11: nguon su kien chuot + phim cho 'hien cu bam' luc quay

const LUONG_FPS = Number(process.env.AIO_LUONG_FPS) > 0 ? Number(process.env.AIO_LUONG_FPS) : 5
const TAT = process.env.AIO_LUONG === '0' // doi chung: ep di duong grab cu
/* 12/10: TREN MAC KHONG GIU LUONG O NEN. macOS hien bang "Currently Sharing" + cham tim tren thanh menu cho MOI
   app dang giu mot luong getDisplayMedia; anh Tien: "app khac khong co nhu vay". Mac: chup anh di duong grab (mot
   nhat roi buong); cua so luong chi mo luc QUAY VIDEO va dong khi quay xong. Windows khong co chi bao nen giu nguyen.
   AIO_LUONG=1 de ep chay san tren Mac (doi chung do toc do). */
const CHAY_SAN = !TAT && (process.platform !== 'darwin' || process.env.AIO_LUONG === '1')
/* 16/09: JPEG NHANH (0.5.2) TAT mac dinh — anh: "co mot cai gi no chop len rat nhanh... rat kho chiu";
   doi mo -> net sau ~100 ms chinh la cu chop. AIO_NHANH=1 de bat lai khi can doi chung. */
const NHANH = process.env.AIO_NHANH === '1'

let win = null
let ghiLog = () => {}
let sanSangLuc = 0 // Date.now() khi renderer bao 'san-sang' (0 = chua)
let cauHinh = []   // [{displayId, srcId, w, h, sf, bounds}]
let hangChon = []  // srcId (hoac { id, tieng } cho QUAY VIDEO) cho setDisplayMediaRequestHandler, theo thu tu renderer xin
let dangKhoiDong = false
let timerLai = null
let gen = 0
let soLoiLienTiep = 0 // qua 3 lan loi lien tiep (vd mac tu choi quyen) thi NGUNG thu, cho doi man/boot sau
const cho = new Map() // gen -> { jpg: fn(list), resolve, list: Map(displayId -> item), can }

function sanSang() { return !TAT && sanSangLuc > 0 && win && !win.isDestroyed() }

async function khoiDong(opts) {
  if (TAT) return
  if (opts && opts.ghiLog) ghiLog = opts.ghiLog
  if (dangKhoiDong) return
  dangKhoiDong = true
  sanSangLuc = 0
  try {
    if (win && !win.isDestroyed()) { win.destroy() }
    win = null
    const t0 = Date.now()
    const displays = screen.getAllDisplays()
    const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 }, fetchWindowIcons: false })
    cauHinh = displays.map((d, i) => {
      const src = sources.find((s) => String(s.display_id) === String(d.id)) || sources[i] || sources[0]
      const sf = d.scaleFactor || 1
      return { displayId: d.id, srcId: src && src.id, w: Math.round(d.size.width * sf), h: Math.round(d.size.height * sf), sf, bounds: d.bounds }
    }).filter((c) => c.srcId)
    if (!cauHinh.length) { ghiLog('LUONG: khong co nguon man hinh'); dangKhoiDong = false; return }

    win = new BrowserWindow({
      width: 320, height: 200, show: false, skipTaskbar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload-luong.js'),
        contextIsolation: true, sandbox: false, backgroundThrottling: false,
      },
    })
    const w0 = win
    hangChon = cauHinh.map((c) => c.srcId)
    win.webContents.session.setDisplayMediaRequestHandler((req, cb) => {
      // Chi phuc vu cua so luong; cua so khac (khong co) thi tu choi.
      if (!win || win.isDestroyed() || req.frame !== win.webContents.mainFrame) { cb({}); return }
      const muc = hangChon.shift()
      const id = muc && typeof muc === 'object' ? muc.id : muc
      const src = sources.find((s) => s.id === id)
      if (!src) { cb({}); return }
      // 01/10 QUAY VIDEO co tieng may: 'loopback' = tieng dang phat tren may (do: AAC 48 kHz 2 kenh). Chi Windows.
      if (muc && typeof muc === 'object' && muc.tieng) cb({ video: src, audio: 'loopback' })
      else cb({ video: src })
    })
    win.on('closed', () => { if (win === w0) { win = null; sanSangLuc = 0; ketQuay('cua so luong dong') } })
    win.webContents.on('render-process-gone', (_e, d) => {
      ghiLog('LUONG: renderer chet (' + (d && d.reason) + ') -> khoi dong lai')
      ketQuay('renderer luong chet')
      lenLichLai(1500)
    })
    await win.loadFile(path.join(__dirname, 'luong', 'index.html'))
    if (win !== w0 || w0.isDestroyed()) return
    const cfg = cauHinh.map((c) => ({ displayId: String(c.displayId), w: c.w, h: c.h, fps: LUONG_FPS }))
    // ☠️ getDisplayMedia can user gesture -> executeJavaScript voi userGesture=true
    await w0.webContents.executeJavaScript('window.batDauLuong(' + JSON.stringify(cfg) + ')', true)
    ghiLog('LUONG: bat dau ' + cfg.length + ' man @' + LUONG_FPS + 'fps, chuan bi ' + (Date.now() - t0) + 'ms')
  } catch (e) {
    ghiLog('LUONG LOI khoi dong: ' + (e && e.message || e))
    lenLichLai(5000, true)
  } finally { dangKhoiDong = false }
}

let hoanLaiSauQuay = null // 06/11: yeu cau khoi dong lai den GIUA luc quay video -> giu den khi quay xong
function lenLichLai(ms, laLoi) {
  if (TAT || !CHAY_SAN) return // Mac: luong chi mo luc quay, khong tu bat lai
  /* 06/11 (Codex soat, loi 3): luong NEN cua mot man khac ket thuc (rut man phu) khong duoc pha cua so luong dang QUAY video:
     khoi dong lai = win.destroy() = mat doan dang quay. Giu yeu cau, quay xong moi lam. */
  if (quay) { hoanLaiSauQuay = { ms, laLoi: !!laLoi }; ghiLog('LUONG: yeu cau khoi dong lai den luc dang quay video -> hoan toi khi quay xong'); return }
  if (laLoi) { soLoiLienTiep++; if (soLoiLienTiep > 3) { ghiLog('LUONG: loi 3 lan lien tiep -> ngung thu, dung duong grab cu'); sanSangLuc = 0; return } }
  sanSangLuc = 0
  if (timerLai) clearTimeout(timerLai)
  timerLai = setTimeout(() => { timerLai = null; khoiDong() }, ms)
}

ipcMain.on('luong:san-sang', (e, info) => {
  if (!win || e.sender.id !== win.webContents.id) return
  sanSangLuc = Date.now()
  soLoiLienTiep = 0
  ghiLog('LUONG: san sang ' + (info && info.man) + ' man [' + (info && info.kich || '') + ']')
})
ipcMain.on('luong:loi', (e, msg) => {
  if (!win || e.sender.id !== win.webContents.id) return
  ghiLog('LUONG LOI: ' + msg + ' -> thu lai sau 5s')
  lenLichLai(5000, true)
})
// Luong ket thuc (man rut, khoa man, ...) -> khoi dong lai
ipcMain.on('luong:ket-thuc', (e, id) => {
  if (!win || e.sender.id !== win.webContents.id) return
  ghiLog('LUONG: luong man ' + id + ' ket thuc -> khoi dong lai')
  lenLichLai(1500)
})

/* Khung ve: renderer gui 2 dot cho MOI man: 'jpg' truoc (nhe, de hien overlay), 'raw' sau
   (BGRA ~33MB/man 4K, de cat luc Xong). */
ipcMain.on('luong:khung', (e, d) => {
  if (!win || e.sender.id !== win.webContents.id) return
  const c = cho.get(d.gen)
  if (!c) return
  const cfg = cauHinh.find((x) => String(x.displayId) === String(d.displayId))
  const display = screen.getAllDisplays().find((x) => String(x.id) === String(d.displayId))
  if (!cfg || !display) return
  let item = c.list.get(d.displayId)
  if (!item) { item = { display, sf: cfg.sf, image: null, jpg: null, jpgNhanh: null }; c.list.set(d.displayId, item) }
  if (d.loai === 'nhanh') {
    item.jpgNhanh = Buffer.from(d.buf)
    c.daNhanh++
    if (c.daNhanh === c.can && c.nhanh) { c.nhanh(Array.from(c.list.values())); c.nhanh = null }
  } else if (d.loai === 'jpg') {
    item.jpg = Buffer.from(d.buf)
    item.doJpg = d.do || null   // 07/10: bam gio tung buoc cua renderer luong (cho lenh · ve · nen)
    c.daJpg++
    if (c.daJpg === c.can && c.jpg) { c.jpg(Array.from(c.list.values())); c.jpg = null }
  } else if (d.loai === 'raw') {
    const tAnh = Date.now()
    item.image = nativeImage.createFromBitmap(Buffer.from(d.buf), { width: d.w, height: d.h })
    // 07/10: doc diem · doi mau (renderer) · gui (IPC ~33 MB/man 4K) · tao anh (main)
    item.doRaw = d.do ? { doc: d.do.doc, doi: d.do.doi, gui: d.do.luc ? Math.max(0, tAnh - d.do.luc) : -1, anh: Date.now() - tAnh } : null
    c.daRaw++
    if (c.daRaw === c.can) { cho.delete(d.gen); c.resolve(Array.from(c.list.values())) }
  }
})

/** Lay khung hien tai cua MOI man. onNhanh(list) goi khi JPEG NHANH (nua do phan giai) cua moi man
    da ve (item.jpgNhanh); onJpg(list) goi som khi JPEG cua moi man da ve
    (item.image con null); promise resolve khi ca raw da ve (list day du, cung shape
    voi grabDisplaysList: {display, image, jpg, sf}). */
function layKhung(onNhanh, onJpg) {
  if (!sanSang()) return Promise.resolve([])
  gen++
  const g = gen
  return new Promise((resolve) => {
    const c = { nhanh: NHANH ? onNhanh : null, jpg: onJpg, resolve, list: new Map(), can: cauHinh.length, daNhanh: 0, daJpg: 0, daRaw: 0 }
    cho.set(g, c)
    win.webContents.send('luong:lay', { gen: g, nhanh: NHANH, gui: Date.now() })
    // Khong ve du trong 3s -> tra cai da co (co the rong) + khoi dong lai luong
    setTimeout(() => {
      if (!cho.has(g)) return
      cho.delete(g)
      ghiLog('LUONG: het gio cho khung gen ' + g + ' (jpg ' + c.daJpg + '/' + c.can + ', raw ' + c.daRaw + '/' + c.can + ')')
      resolve(Array.from(c.list.values()).filter((x) => x.image))
      lenLichLai(500)
    }, 3000)
  })
}

/* 28/09 QUAY 3 GIAY: cat DUNG vung khoanh tu video dang chay (renderer luong.js onCat) -> Buffer JPEG.
   Tra null neu luong chua san sang / loi / qua 1,5 s (nguoi goi tu roi ve duong grab). */
let soCat = 0
const choCat = new Map() // id -> resolve
ipcMain.on('luong:cat-xong', (e, d) => {
  if (!win || e.sender.id !== win.webContents.id) return
  const r = choCat.get(d.id)
  if (!r) return
  choCat.delete(d.id)
  if (d.loi || !d.buf) { ghiLog('LUONG cat loi: ' + d.loi); r(null); return }
  r({ buf: Buffer.from(d.buf), w: d.w, h: d.h })
})
function catVung(display, rect) {
  if (!sanSang()) return Promise.resolve(null)
  const id = ++soCat
  return new Promise((resolve) => {
    choCat.set(id, resolve)
    win.webContents.send('luong:cat', {
      id, displayId: String(display.id), rect,
      dipW: display.bounds.width, dipH: display.bounds.height,
    })
    setTimeout(() => { if (choCat.has(id)) { choCat.delete(id); ghiLog('LUONG cat het gio id ' + id); resolve(null) } }, 1500)
  })
}

/* ── 01/10 QUAY VIDEO vung man hinh (anh chot: bam Dung, nut bat tieng may, MP4) ─────────────────────────
   Renderer luong (cua so AN nay) mo THEM mot luong getDisplayMedia 30 fps cua dung man do (luong 5 fps chay san
   giu nguyen), cat vung -> canvas -> MediaRecorder MP4 H.264 (+AAC). Do 01/10 tren Electron 43.4.1, cua so an:
   vung 1280x720 tu man 4K = 119-120 khung / 4 s; ca man 3840x2160 = 118 khung / 3,93 s; vung le 37x23 -> 36x22.
   File la MP4 PHAN MANH (moof/mdat), cu ~1 s renderer gui 1 khuc -> main ghi noi vao dia (khong giu ca doan trong
   RAM: 5 phut x 8 Mbit/s = 300 MB). Trinh phat Chromium doc dung thoi luong + tua duoc (do).
   Moi luc chi MOT luot quay. onKhuc(Buffer) goi theo dung thu tu; onXong({ loi, ms, khung }) goi DUNG 1 lan. */
let quay = null // { id, onKhuc, onXong }
let soQuay = 0

function ketQuay(loi, info) {
  const q = quay
  if (!q) return
  quay = null
  try { q.onXong(Object.assign({ loi: loi || null }, info || {})) } catch (e) { ghiLog('LUONG quay onXong loi: ' + e.message) }
  nhapQuay.dung() // 05/11: ngung nghe chuot / phim
  if (!CHAY_SAN) dongLuong() // Mac: quay xong thi buong luong, cham tim tat theo
  else if (hoanLaiSauQuay) { const h = hoanLaiSauQuay; hoanLaiSauQuay = null; lenLichLai(h.ms, h.laLoi) }
}
function dongLuong() {
  const w = win
  win = null; sanSangLuc = 0; cauHinh = []
  if (w && !w.isDestroyed()) { try { w.destroy() } catch (e) {} ; ghiLog('LUONG: dong cua so luong (khong chay san)') }
}

ipcMain.on('luong:quay-khuc', (e, d) => {
  if (!win || e.sender.id !== win.webContents.id || !quay || d.id !== quay.id || !d.buf) return
  try { quay.onKhuc(Buffer.from(d.buf)) } catch (err) { ghiLog('LUONG quay onKhuc loi: ' + err.message) }
})
ipcMain.on('luong:quay-xong', (e, d) => {
  if (!win || e.sender.id !== win.webContents.id || !quay || d.id !== quay.id) return
  ketQuay(d.loi, { ms: d.ms, khung: d.khung, tre: d.tre || null, treTieng: d.treTieng || 0 })
})

/* 28/12 (soat): getDisplayMedia / getUserMedia co the TREO (khong tra loi, khong loi). Truoc day khong co han: luot quay ket o "dang mo", moi lan bam
   phim chup sau do deu bien thanh "dung quay", khong chup duoc nua toi khi tat app. Qua han thi bao that bai + bao trang bo luot do. */
const MO_QUAY_TOI_DA_MS = 15000

/* Bat dau quay vung `rect` (DIP cuc bo cua man `display`). opts: { tieng, onKhuc, onXong }.
   Tra ve { ok, w, h, mime, duoi, tieng, msMo } hoac { ok: false, loi }. */
async function batDauQuay(display, rect, opts) {
  if (!sanSang() && !CHAY_SAN && !TAT) {
    // Mac: luong chua mo -> mo luc nay (mat ~1-2 s), doi toi da 8 s
    await khoiDong()
    const han = Date.now() + 8000
    while (!sanSang() && Date.now() < han) await new Promise((r) => setTimeout(r, 100))
  }
  if (quay) return { ok: false, loi: 'dang quay' }
  // 06/11 (Codex soat, ra-g muc 4): Mac mo luong chi de quay -> that bai o BAT KY buoc nao thi phai dong lai, khong thi bang "Currently Sharing" o lai mai
  const thatBai = (loi) => { if (!CHAY_SAN) dongLuong(); return { ok: false, loi } }
  if (!sanSang()) return thatBai('luong chua san sang')
  const cfg = cauHinh.find((c) => String(c.displayId) === String(display.id))
  if (!cfg) return thatBai('khong co nguon cho man ' + display.id)
  const id = ++soQuay
  const tieng = !!(opts && opts.tieng) && process.platform === 'win32'
  /* 05/11 MICRO: xin quyen TRUOC (Mac hien hop thoai he thong lan dau; Windows bao 'denied' khi tat trong Privacy).
     Thieu quyen / khong co micro thi VAN QUAY (chi khong co tieng micro) va tra micLoi de main bao mot dong. */
  let mic = !!(opts && opts.mic), micLoi = null
  if (mic && !(opts && opts.micGia) && !coKhaiBaoMic()) { mic = false; micLoi = 'quyen' }
  if (mic && !(opts && opts.micGia)) { // micGia chi bai do dat: nguon am tao trong trang, khong dung thiet bi that
    try {
      const tt = systemPreferences.getMediaAccessStatus('microphone')
      if (tt === 'not-determined' && process.platform === 'darwin') { if (!(await systemPreferences.askForMediaAccess('microphone'))) { mic = false; micLoi = 'quyen' } }
      else if (tt === 'denied' || tt === 'restricted') { mic = false; micLoi = 'quyen' }
    } catch (e) { /* khong hoi duoc thi cu thu, renderer se bao neu loi */ }
  }
  quay = { id, onKhuc: opts.onKhuc, onXong: opts.onXong }
  const muc = { id: cfg.srcId, tieng }
  hangChon.push(muc)
  const goMuc = () => { const i = hangChon.indexOf(muc); if (i >= 0) hangChon.splice(i, 1) } // renderer chua xin thi bo, khong de lai cho luot sau lay nham
  const q = {
    id, tieng, rect, w: cfg.w, h: cfg.h,
    dipW: display.bounds.width, dipH: display.bounds.height,
    // opts.fps / opts.nhip chi de bai do so cac cach (scripts/test/do-nhip-quay.mjs); app goi khong truyen -> mac dinh
    fps: (opts && opts.fps) || QUAY_FPS, nhip: (opts && opts.nhip) || QUAY_NHIP,
    treTieng: (opts && typeof opts.treTieng === 'number') ? opts.treTieng : undefined, // ms, chi bai do truyen
    displayId: String(display.id), nang: !(opts && opts.nang === false), // nang = nang luong chay san len q.fps khi quay
    toiDaW: QUAY_TOI_DA.w, toiDaH: QUAY_TOI_DA.h,
    hamNong: !(opts && opts.hamNong === false), // false chi bai do truyen (doi chung lan quay dau bi dung hinh)
    mic, micGia: (opts && opts.micGia) || null, micXuLy: !(opts && opts.micXuLy === false), // micXuLy=false chi bai do (tat khu on / tu chinh am luong de so tin hieu)
    hienNhap: { chuot: !!(opts && opts.hienNhap && opts.hienNhap.chuot), phim: !!(opts && opts.hienNhap && opts.hienNhap.phim) },
  }
  let henMo = null
  try {
    // ☠️ getDisplayMedia can user gesture -> executeJavaScript voi userGesture=true (nhu batDauLuong)
    const goi = win.webContents.executeJavaScript('window.batDauQuay(' + JSON.stringify(q) + ')', true)
    goi.catch(() => {}) // tra loi / loi den SAU khi da qua han: khong con ai nghe
    const quaHan = new Promise((res) => { henMo = setTimeout(() => res({ ok: false, loi: 'mo nguon quay qua lau', quaHan: true }), (opts && opts.moToiDaMs) || MO_QUAY_TOI_DA_MS) })
    const r = await Promise.race([goi, quaHan])
    clearTimeout(henMo)
    if (r && r.quaHan && win && !win.isDestroyed()) win.webContents.send('luong:quay-dung', { id }) // nguon mo xong muon thi trang tu dong nguon, khong ghi
    if (!r || !r.ok) { quay = null; goMuc(); nhapQuay.dung(); return thatBai((r && r.loi) || 'renderer khong tra loi') }
    if (micLoi && !r.micLoi) r.micLoi = micLoi
    if (q.hienNhap.chuot || q.hienNhap.phim) r.nhap = batNghe(display, rect, q.hienNhap, id)
    return r
  } catch (e) {
    clearTimeout(henMo)
    quay = null; goMuc(); nhapQuay.dung()
    return thatBai((e && e.message) || String(e))
  }
}

/* 05/11 Nghe chuot / phim toan cuc, doi ra toa do 0..1 trong vung quay roi gui cho renderer luong VE VAO KHUNG HINH.
   Khong co cua so nao phu len vung quay (so loi: cua so trong suot phu video tang toc -> den). Tra { ok, nguon | loi }. */
function batNghe(display, rect, hien, id) {
  const r = nhapQuay.bat((sk) => {
    if (!win || win.isDestroyed() || !quay || quay.id !== id) return
    if (sk.loai === 'chuot') {
      if (!hien.chuot) return
      const fx = (sk.x - display.bounds.x - rect.x) / rect.w, fy = (sk.y - display.bounds.y - rect.y) / rect.h
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return // bam ngoai vung quay: khong co gi de ve
      win.webContents.send('luong:nhap', { loai: 'chuot', fx, fy, t: sk.t })
    } else if (sk.loai === 'phim' && hien.phim) {
      win.webContents.send('luong:nhap', { loai: 'phim', nhan: sk.nhan, t: sk.t })
    }
  })
  if (!r.ok) ghiLog('QUAY: khong nghe duoc chuot / phim (' + r.loi + ') -> quay binh thuong, khong hien cu bam')
  return r
}

/* Bao renderer dung. Ket qua ve qua onXong; qua 4 s khong thay thi tu ket (file da ghi toi khuc cuoi van phat duoc). */
function dungQuay() {
  if (!quay) return
  const id = quay.id
  if (win && !win.isDestroyed()) win.webContents.send('luong:quay-dung', { id })
  setTimeout(() => { if (quay && quay.id === id) { ghiLog('LUONG quay: het gio cho renderer dung'); ketQuay('het gio dung') } }, 4000)
}

const QUAY_FPS = 30
const QUAY_NHIP = 'xuly' // 'xuly' (mac dinh) | 'khung' (du phong) | 'dongho' (cach cu, doi chung) — xem src/luong/luong.js
/* Tran co video ra: vung to hon thi THU NHO cho vua (giu ti le). Anh: "khong can nang de dep, can nhe de nhanh".
   2560x1440 = man 2K nguyen co; ca man 4K ra 2560x1440. */
const QUAY_TOI_DA = { w: 2560, h: 1440 }

/* Man hinh doi / may ngu day -> nguon doi -> khoi dong lai (debounce). */
function theoDoiMoiTruong() {
  if (TAT) return
  const lai = (ly) => {
    if (!CHAY_SAN) return // Mac: khong co luong nen de khoi dong lai
    // Dang quay video thi KHONG pha cua so luong (doan quay se dut): doi quay xong roi moi khoi dong lai.
    if (quay) { ghiLog('LUONG: ' + ly + ' nhung dang quay video -> hoan khoi dong lai'); setTimeout(() => lai(ly), 3000); return }
    soLoiLienTiep = 0; ghiLog('LUONG: ' + ly + ' -> khoi dong lai'); lenLichLai(1200)
  }
  screen.on('display-added', () => lai('them man'))
  screen.on('display-removed', () => lai('rut man'))
  screen.on('display-metrics-changed', () => lai('doi man'))
  try {
    powerMonitor.on('resume', () => lai('may day'))
    powerMonitor.on('unlock-screen', () => lai('mo khoa'))
  } catch (e) {}
}

/* macOS ket thuc app neu xin micro ma Info.plist khong khai NSMicrophoneUsageDescription. Nap tai cho chi doi app.asar, khong doi
   Info.plist, nen ban .app cu co the chua co dong nay (05/11 soat). Khong doc duoc file thi coi nhu co. */
function coKhaiBaoMic() {
  if (process.platform !== 'darwin') return true
  try { return fs.readFileSync(path.join(process.resourcesPath, '..', 'Info.plist'), 'latin1').includes('NSMicrophoneUsageDescription') } catch (e) { return true }
}

module.exports = { nhapQuay, khoiDong, sanSang, layKhung, catVung, batDauQuay, dungQuay, theoDoiMoiTruong, LUONG_FPS, TAT, NHANH, CHAY_SAN }
