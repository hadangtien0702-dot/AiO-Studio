'use strict'

/* =========================================================================
   AiO Shot & Save — tien trinh chinh (main process)
   -------------------------------------------------------------------------
   v0.1.0 — CHI hai viec: (1) chup vung chon, (2) ghim noi sticky len man hinh.
   Luu thu muc + keo-tha ra app khac => ban sau.

   Luong chup:
     phim tat / bam tray
       -> grab anh full-res cua man hinh DANG co con tro (truoc khi hien overlay)
       -> mo overlay opaque phu kin man hinh do, ve lai anh dong bang
       -> nguoi dung keo chon vung -> tha
       -> crop anh goc -> tao cua so GHIM dung tai cho, alwaysOnTop
   ========================================================================= */

const {
  app, BrowserWindow, Tray, Menu, globalShortcut,
  ipcMain, screen, desktopCapturer, nativeImage, clipboard, shell, dialog,
  Notification, protocol, net, systemPreferences,
} = require('electron')
const path = require('path')
const fs = require('fs')
const kho = require('./kho')
const luong = require('./luong-chup') // 0.5.0: luong chup chay san
const i18n = require('./i18n')
const XepGhim = require('./xep-ghim')
const { taoKhayThu, giayHopLe } = require('./khay-thu') // 01/10: khay tu thu ve nut tron o goc
const { tinhVienQuay, giao: giaoHCN } = require('./vien-quay') // 29/09: vien quay 3 giay nam NGOAI vung
const khoDai = require('./kho-dai') // 29/09: dai Storyboard GIU LAI sau khi tat app, tach khoi khay anh thuong
const canvasKho = require('./canvas-kho') // 12/10: Canvas y tuong — khung tren bang = thu muc con cung ten
const henGio = require('./hen-gio') // 05/11: hen gio chup 3 / 5 / 10 giay tu menu khay
const moCungMay = require('./mo-cung-may') // 04/11: tu mo cung Windows, tat duoc trong Cai dat
const khoVideo = require('./kho-video') // 01/10: so ghi cac doan QUAY VIDEO (file MP4 nam trong thu muc anh)
const luatMain = require('./luat-main') // 06/11: luat nho tach ra de do duoc (duocNapLai, quyetDinhPhimChup, bo ve san dai, co GIF)
const suaVideo = require('./sua-video') // 06/11: man Sua video (cat dau cuoi · tu phong to theo con tro · nen va khung) mo tu Khay video
const conTroQuay = require('./con-tro-quay') // 06/11: vi tri con tro luc quay -> file phu cho "Tu phong to theo con tro" (man Sua video)
const thoatAnToan = require('./thoat-an-toan') // 06/11: thoat app giua luc quay video khong duoc mat doan dang quay
const { ghiHet } = require('./ghi-ben') // 28/12: ghi het tung khuc video (writeSync co the ghi thieu ma khong nem loi)
const { taoBanKhongTieng, coDuongTieng, sachTieng } = require('./mp4-bo-tieng') // 01/10: ban Khong tieng cua video da quay (khong can FFmpeg)
const xuatGif = require('./xuat-gif') // 06/10: xuat GIF tu video da quay (cua so an src/gif, khong can FFmpeg)
const chupCuonLib = require('./chup-cuon') // 06/10: chup cuon trang dai (bo ghep + vong lap mot phien)
const { pathToFileURL } = require('url')
const cheTM = require('./che-tm-main') // 05/11: che thong minh - doc chu kem toa do (cung Tesseract)
const ocr = require('./ocr') // 29/09: doc chu trong vung khoanh (phim 5) bang bo doc CO SAN cua Windows / macOS
const timAnhMod = require('./tim-anh') // 05/11: Tim lai anh cu (chi muc chu trong userData)
let timAnh = null
let taiLieu = null // 06/11: cua so xuat tai lieu tung buoc (tao luc app ready)
const webpMod = require('./webp') // 06/11: ma hoa / giai ma WebP qua cua so an (nativeImage khong doc / ghi duoc WebP)
const tuDatTenMod = require('./tu-dat-ten') // 06/11: tu dat ten file theo noi dung anh (mac dinh TAT)
const taiLieuMod = require('./tai-lieu-main') // 06/11: xuat tai lieu tung buoc tu anh trong khay
const os = require('os')
const { taoCapNhat } = require('./cap-nhat') // 05/11: bao co ban moi (xem dau src/cap-nhat.js)
const { taoTaiBanMoi } = require('./cap-nhat-tai') // 23/11: nut Cap nhat ngay tren Windows (tai + kiem + cai im lang)
const { taoKiemQuyen } = require('./quyen-man-hinh') // 04/10: macOS thieu quyen Ghi man hinh -> hop thoai ro rang
const { taoLopSua } = require('./lop-sua') // 06/11: lop sua cua anh (cac net da ve + anh sach) trong userData
const { ganHoiPhuc } = require('./khay-hoi-phuc') // 06/11: trang khay chet / treo thi tu nap lai
const { banGhimCungAnh } = require('./khay-muc')
const { taoMucKhay, anhMucKhay, apDungSuaVaoKhay, napDanhSach } = require('./khay-muc') // 04/10: khay chi giu anh nho, khong giu anh goc
const { taoBanQuyen, taoKhoFile } = require('./banquyen') // 24/09: dung thu 14 ngay + ma Polar (xem dau src/banquyen.js)
const { taoGhimXep } = require('./ghim-xep') // 29/12: anh ghim tu xep hang o goc man, phong to / thu nho (xem dau file do)
const lienKetMod = require('./lien-ket') // 06/11: dieu khien tu ngoai bang link aioshot://… (hang rao o dau file do)
const lanDauMod = require('./lan-dau') // 06/11: the lan chay dau cho nguoi moi (CHI may chua co cau hinh), xem dau src/lan-dau.js
const tuChepMod = require('./tu-chep') // 06/11: bam Xong tu chep anh vao clipboard (mac dinh BAT), 1 cho kiem cau hinh

/* ☠️ CHUP DUOC VIDEO DANG PHAT (vap 26/08 — anh Tien chup reference video/hinh).
   Video tang toc phan cung nam o lop OVERLAY ma bo chup cu (Desktop Duplication
   API) doc KHONG THAY -> vung video ra khung TRANG (giao dien tinh van chup duoc,
   nen loi tuong "thi thoang"). Ep Chromium dung WGC (Windows Graphics Capture) —
   bo chup moi nay CO doc lop overlay video. Phai goi TRUOC khi app ready.
   Windows 11 (>=22H2) khong con vien vang WGC. */
app.commandLine.appendSwitch(
  'enable-features',
  'AllowWgcScreenCapturer,AllowWgcWindowCapturer,AllowWgcZeroHz'
)

/* ☠️ 02/10 KHONG TAT co che "tinh cua so bi che" cua Chromium (CalculateNativeWinOcclusion) — da thu va SAI HUONG.
   10:44 em tat no vi run-log bao trang khay `an 1` moi khi anh dung Premiere, tuong Chromium tinh nham. Sau khi tat: log bao
   `an 0`, man trap du 24 khung (8/8 lan) NHUNG anh van thay khay "bi an o duoi" -> Chromium bao DUNG: cua so khay nam DUOI cua
   so cua Premiere that (khay-thu.js hien khay ma khong dua len tren). Tat co che do chi bit mat cai bao, khay van khuat.
   Sua goc o src/khay-thu.js `hien(khay, true)`. De co che nay BAT de so `an` trong dong `khay bung` con noi that: an 1 = khay
   dang bi cua so khac che. AIO_OCCLUSION=0 = tat (chi de doi chung). */
if (process.env.AIO_OCCLUSION === '0') app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')

/* ☠️ ANH DONG BANG DI QUA aioshot:// CHU KHONG QUA IPC (may nha anh Tien 31/08
   "van giat y chang" du may cong ty da DAT): man 5120x2160 -> PNG base64
   ~15-25MB, gui 'overlay:frozen' la renderer DANG VE KHUNG THEO CHUOT phai
   nuot chuoi do tren main thread cua no -> nghen mot nhip = giat. Log that
   6/6 luot: drag-start roi dung 20-40ms sau grab-xong (bam chuot khi grab con
   chay, frozen do xuong giua luc keo). Man cong ty nho -> chuoi nho -> "het",
   ve nha man 5K2K -> y chang. Nay main giu buffer PNG, phuc vu qua protocol;
   IPC chi mang URL vai chuc byte, nap/decode anh chay o luong rieng cua
   Chromium. corsEnabled + ACAO de canvas ghep shape/vat-man KHONG bi taint
   (da do bang harness taint 31/08). Phai goi TRUOC app ready. */
protocol.registerSchemesAsPrivileged([
  { scheme: 'aioshot', privileges: { corsEnabled: true, supportFetchAPI: true, stream: true } },
])
const frozenStore = new Map() // 'gen/displayId' -> Buffer JPEG q92 (nen ANH DONG BANG chi de NHIN)
/* 'gen/displayId' -> NativeImage GOC (khong nen). 14/09 anh Tien: video Facebook den
   ~1,6s moi thay hinh. Do: toPNG 4K = 642ms/man tren luong chinh (getSources chi 420ms),
   toJPEG(92) = 37ms. Nen nen dong bang di JPEG (nhin), con anh co shape / vat 2 man thi
   luc bam Xong renderer xin cat DUNG VUNG tu anh goc qua aioshot://raw/... (PNG, vung
   nho -> vai chuc ms) -> file luu van lossless nhu truoc. */
const rawStore = new Map()
let grabGen = 0
let luotGrab = 0        // 05/11: luot grab moi nhat; grab cu ve muon khong duoc de len luot moi
let overlayCham = false // 05/11: nguoi dung da bam / keo tren man chup chua (chua = phim chup lan nua duoc mo lai)
let overlayMoLuc = 0

const IS_DEV = process.argv.includes('--dev')
const IS_SELFTEST = process.argv.includes('--selftest')
const IS_DRAGTEST = process.argv.includes('--selftest-drag')
// --selftest-shelf [--khay=doc|ngang]: mo khay voi anh that (chi DOC tu 'Anh chup'),
// mo cong CDP 9333 de scripts/test/do-cuon-khay.mjs do muot; tu thoat sau 90s.
const IS_SHELFTEST = process.argv.includes('--selftest-shelf')
if (IS_SHELFTEST) app.commandLine.appendSwitch('remote-debugging-port', '9333')
/* [do] AIO_CDP=1: mo cong CDP 9333 ca khi --selftest (harness do-mo-dan.mjs quay overlay). */
if (process.env.AIO_CDP === '1') app.commandLine.appendSwitch('remote-debugging-port', '9333')
/* AIO_GRAB_TRE: ms cho tu luc overlay hien toi luc bat dau grab. Mac dinh 200 (0.4.9).
   ☠️ 14/09 anh Tien: "man toi di giat tu tu". Do bang screencast CDP (do-mo-dan.mjs,
   moc compositor dong dau): grab bat dau sau 40ms -> lop mo #dim (fade 150ms) chi ve
   duoc 3 khung roi DUNG 1.080ms (getSources + nen PNG 3,9MB chan) -> toi theo nac.
   Cho 200ms (fade xong + 3 khung du) -> 8 khung/102ms, muot. Doi lai: anh dong bang
   cu hon ~160ms. KHONG ha xuong duoi 170ms. */
const GRAB_TRE_MS = Number(process.env.AIO_GRAB_TRE) > 0 ? Number(process.env.AIO_GRAB_TRE) : 200

/* ☠️ Selftest phai CACH LY userData (vap 31/08 may nha): ban cai dang chay
   giu khoa single-instance (khoa theo userData) -> selftest boot xong TU THOAT
   (khong capture nao chay ma exit van 0 = XANH GIA, so #6), con ban cai thi
   nhan 'second-instance' -> BUNG overlay chup ngay tren man nguoi dung. */
if (IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST) {
  app.setPath('userData', path.join(__dirname, '..', '.selftest', 'userData'))
}
// [do] AIO_USERDATA=<thu muc>: chay ban nguon SONG SONG voi ban cai (khoa single-instance theo userData) de do CPU/GPU nam nen (0.5.0).
else if (process.env.AIO_USERDATA) app.setPath('userData', process.env.AIO_USERDATA)
// [do 29/09] --thu-ocr <anh> <ra.json>: doc chu 1 anh bang CA 2 cach roi THOAT. Khong cua so, khong tray, userData rieng
// (khoa single-instance rieng -> KHONG danh thuc ban dang chay, so loi #12). De do BAN DONG GOI (tesseract asarUnpack).
const iThuOcr = process.argv.indexOf('--thu-ocr')
const THU_OCR = iThuOcr > 0 ? { anh: process.argv[iThuOcr + 1], ra: process.argv[iThuOcr + 2] } : null
if (THU_OCR) app.setPath('userData', path.join(require('os').tmpdir(), 'aio-thu-ocr'))
// [do 12/10] --thu-canvas <thu muc anh thu> <thu muc ra>: mo cua so Canvas AN (khong hien len man), bam + keo bang su kien that cua
// trang, ghi ket-qua.json + anh chup cua so roi THOAT. userData rieng nam trong thu muc ra (khong danh thuc ban dang chay, so loi #12).
// Chay: npm run test:canvasapp
const iThuCanvas = process.argv.indexOf('--thu-canvas')
const THU_CANVAS = iThuCanvas > 0 ? { anh: process.argv[iThuCanvas + 1], ra: process.argv[iThuCanvas + 2] } : null
if (THU_CANVAS) app.setPath('userData', path.join(THU_CANVAS.ra, 'userData'))
async function thuOcr() {
  const kq = { ban: app.getVersion(), dongGoi: app.isPackaged }
  try {
    const buf = fs.readFileSync(THU_OCR.anh)
    for (const cach of ['tesseract', 'tesseract', 'he-thong', 'he-thong']) {
      const r = await ocr.docChu(buf, cach)
      kq[cach] = (kq[cach] || []).concat({ ok: r.ok, ms: r.ms, soDong: (r.dong || []).length, loi: r.loi || null, dong: r.dong })
    }
  } catch (e) { kq.loi = e.message }
  try { fs.writeFileSync(THU_OCR.ra, JSON.stringify(kq, null, 1)) } catch (e) {}
  ocr.tatHost()
  app.exit(0)
}
/* [do 01/10] --thu-quay <ra.json> [--tieng]: QUAY THU ~3 giay vung giua man chinh bang DUNG duong that cua app
   (batDauGhiHinh -> vien cam + dong ho -> bam nut Dung -> file MP4 -> so video -> Khay video) roi ghi ket qua + THOAT.
   Khong tray, khong phim tat, userData rieng (khoa single-instance rieng -> khong danh thuc ban dang chay).
   ☠️ CO hien vien cam + dong ho + Khay video len man hinh ~6 giay -> anh dang ngoi may thi HOI TRUOC (so loi #12).
   Chay qua scripts/test/do-quay-app.mjs (no dat thu muc luu rieng trong .selftest, khong dung toi anh cua nguoi dung). */
const iThuQuay = process.argv.indexOf('--thu-quay')
const THU_QUAY = iThuQuay > 0 ? { ra: process.argv[iThuQuay + 1], tieng: process.argv.includes('--tieng') } : null
if (THU_QUAY) app.setPath('userData', process.env.AIO_USERDATA || path.join(require('os').tmpdir(), 'aio-thu-quay'))
async function thuQuay() {
  const kq = { ban: app.getVersion(), dongGoi: app.isPackaged, xinTieng: THU_QUAY.tieng }
  const doi = async (dk, ms) => { const han = Date.now() + ms; while (!dk() && Date.now() < han) await cho(100); return dk() }
  const js = (w, code) => w.webContents.executeJavaScript(code).catch((e) => 'LOI: ' + e.message)
  try {
    khoVideo.khoiTao(app.getPath('userData'), ghiLog)
    lang = kho.docCauHinh().lang || 'vi'
    kq.thuMucLuu = kho.thuMucAnh()
    await luong.khoiDong({ ghiLog })
    kq.luongSanSang = await doi(() => luong.sanSang(), 15000)
    const d = screen.getPrimaryDisplay()
    const W = 640, H = 360
    const rect = { x: Math.round((d.bounds.width - W) / 2), y: Math.round((d.bounds.height - H) / 2), w: W, h: H }
    kq.man = { bounds: d.bounds, sf: d.scaleFactor }
    kq.rect = rect
    await batDauGhiHinh(d, rect, THU_QUAY.tieng)
    kq.dangQuay = !!ghiHinh
    kq.luot = ghiHinh ? { w: ghiHinh.w, h: ghiHinh.h, tieng: ghiHinh.tieng, coThuoc: ghiHinh.vien.coThuoc, tam: ghiHinh.tam } : null
    await cho(process.argv.includes('--tu-dung') ? 600 : 2600)
    // Cua so dang hien quanh vung: KHONG cai nao duoc cham vung dang quay
    const vung = { x: d.bounds.x + rect.x, y: d.bounds.y + rect.y, width: W, height: H }
    kq.cuaSo = BrowserWindow.getAllWindows().filter((w) => w.isVisible()).map((w) => {
      const b = w.getBounds()
      return { url: w.webContents.getURL().split('/src/')[1] || '?', b, chamVung: !!giaoHCN(b, vung) }
    })
    const thuoc = BrowserWindow.getAllWindows().find((w) => /dem\/quay\.html/.test(w.webContents.getURL()))
    if (process.argv.includes('--tu-dung')) kq.dongHo = 'tu-dung: khong bam, cho het tran ' + GHI_TOI_DA_MS + ' ms'
    else if (thuoc) {
      kq.dongHo = await js(thuoc, "JSON.stringify({ gio: document.getElementById('gio').textContent, chay: document.body.classList.contains('chay'), loa: getComputedStyle(document.getElementById('loa')).display, nut: document.getElementById('dung').textContent.trim(), coCau: typeof window.dem })")
      await js(thuoc, "document.getElementById('dung').click()") // dung bang DUNG nut that -> preload-dem -> 'quay:dung'
    } else { kq.dongHo = 'KHONG CO cua so dong ho'; dungGhiHinh('thu-quay') }
    kq.daDung = await doi(() => !ghiHinh, 8000)
    kq.conVien = BrowserWindow.getAllWindows().filter((w) => /dem\/(quay|vien)\.html/.test(w.webContents.getURL())).length
    kq.so = khoVideo.danhSach()
    kq.fileConTam = kq.luot ? fs.existsSync(kq.luot.tam) : null
    if (await doi(() => khayWin && !khayWin.isDestroyed() && !khayWin.webContents.isLoading(), 6000)) {
      await cho(1500)
      kq.khay = await js(khayWin, "JSON.stringify({ hang: [...document.querySelectorAll('.vd')].map(h => { const v = h.querySelector('video'); return { ten: h.querySelector('.dai-ten').textContent, meta: h.querySelector('.dai-meta').textContent, gio: h.querySelector('.vd-gio').textContent, ready: v.readyState, dur: v.duration, kich: v.videoWidth + 'x' + v.videoHeight, loi: v.error && v.error.code } }), dem: document.getElementById('dem-video').textContent, font: getComputedStyle(document.querySelector('.nut') || document.body).fontFamily.slice(0, 24) })")
      kq.iconKeo = videoIcon.size // khung dau da ve ra canvas va gui ve main (canvas khong bi "taint" voi file://)
      // 01/10 CHON TIENG trong khay: bam nut that "Khong tieng" roi "Co tieng", doc lai giao dien + so + file dang chon
      const docTieng = "JSON.stringify({ nut: [...document.querySelectorAll('.vd .chon-tieng .chon-nut')].map(b => b.textContent + (b.classList.contains('active') ? '*' : '')), muted: document.querySelector('.vd video').muted, xoa: document.querySelector('.vd .dai-dau .nut.icon').title })"
      const bamTieng = (i) => "document.querySelectorAll('.vd .chon-tieng .chon-nut')[" + i + "].click()"
      kq.tieng0 = await js(khayWin, docTieng)
      if (kq.so[0] && kq.so[0].tieng) {
        await js(khayWin, bamTieng(1)); await cho(700)
        const m1 = khoVideo.tim(kq.so[0].id)
        kq.tieng1 = { giaoDien: await js(khayWin, docTieng), boTieng: m1.boTieng, fileKhongTieng: m1.fileKhongTieng, coFile: !!banKhongTieng(m1), keoSeLay: fileDangChon(m1) }
        await js(khayWin, bamTieng(0)); await cho(400)
        const m2 = khoVideo.tim(kq.so[0].id)
        kq.tieng2 = { giaoDien: await js(khayWin, docTieng), boTieng: m2.boTieng, conFileKhongTieng: !!banKhongTieng(m2), keoSeLay: fileDangChon(m2) }
      }
      if (process.argv.includes('--xoa') && kq.so[0]) {
        // Bam nut Xoa THAT 2 lan (lan 1 = hoi lai). File thu vao Thung rac cua may. Do: Windows co nha file dang mo khong.
        const bam = "document.querySelector('.vd .dai-dau .nut.icon').click()"
        await js(khayWin, bam)
        kq.xoaLan1 = { conFile: fs.existsSync(kq.so[0].file), chuNut: await js(khayWin, "document.querySelector('.vd .dai-dau .nut.icon').textContent") }
        await js(khayWin, bam)
        await doi(() => !fs.existsSync(kq.so[0].file), 5000)
        await cho(400)
        kq.xoaLan2 = { conFile: fs.existsSync(kq.so[0].file), conFileKhongTieng: !!(kq.tieng1 && kq.tieng1.fileKhongTieng && fs.existsSync(kq.tieng1.fileKhongTieng)), conTrongThuMuc: fs.readdirSync(kq.thuMucLuu).length, conTrongSo: khoVideo.danhSach().length, hang: await js(khayWin, "document.querySelectorAll('.vd').length"), toast: await js(khayWin, "document.getElementById('toast').textContent") }
      }
    } else kq.khay = 'KHONG mo duoc khay video'
  } catch (e) { kq.loi = String((e && e.stack) || e) }
  try { fs.writeFileSync(THU_QUAY.ra, JSON.stringify(kq, null, 1)) } catch (e) {}
  dangThoat = true
  app.exit(0)
}
const DEFAULT_HOTKEY = 'CommandOrControl+Shift+S'
let currentHotkey = DEFAULT_HOTKEY // nap tu config khi app ready
let lang = 'vi' // 'vi' | 'en' — nap tu config
let theLanDau = null // 06/11: the lan chay dau (src/lan-dau.js), chi tao khi app san sang
const T = (key) => i18n.t(lang, key)

/* ── Ban quyen (24/09, anh chot 23/09 + A 24/09) ──────────────────────────
   File RIENG `ban-quyen.json` trong userData (khong chung cau-hinh.json: ghi atomic rieng,
   reset cai dat khong dung toi ban quyen). Selftest/harness bo qua kiem (khong khoa chup). */
const WEB_MUA = 'https://aio-shotsave.vercel.app/#checkout'
/* 28/12: trang khach hang cua Polar. Khach dang nhap bang email luc mua -> xem lai ma, GO MAY CU (may hong / mat thi khong con nut Huy kich hoat
   nao de bam, ma 1 ma = 1 may tu 07/11). Da mo thu 28/12: 200; ten to chuc sai thi 404. */
const TRANG_KHACH = 'https://polar.sh/aiostudio/portal'
let bq = null
function khoiTaoBanQuyen() {
  const file = path.join(app.getPath('userData'), 'ban-quyen.json')
  /* 04/10: doc/ghi qua taoKhoFile (banquyen.js). Ban cu tra null cho MOI loi doc -> bo nao tuong "lan chay dau" roi
     ghi de, khach da tra tien mat ma (do: doc hong 1 lan la mat). Nay: chua co = null, khong doc duoc = nem loi
     (khong ghi de), file hong = cat sang ban-quyen.hong-<gio>.json + dong run-log. */
  const khoBq = taoKhoFile(file, { fs, path, log: ghiLog })
  bq = taoBanQuyen({
    doc: khoBq.doc,
    ghi: khoBq.ghi,
    fetch: (url, opt) => net.fetch(url, opt), // net.fetch = mang Chromium, theo proxy he thong (may cong ty)
    tenMay: os.hostname(),
    meta: { nen_tang: process.platform, ban: app.getVersion() },
  })
  const s = bq.trangThai()
  ghiLog('ban-quyen: ' + s.loai + (s.loai === 'da-kich-hoat' ? ' ' + s.maHienThi + (s.hetQuyenCapNhat ? ' het-cap-nhat' : '') : ' con ' + s.ngayConLai + ' ngay'))
  if (BAN_CHU) ghiLog('ban-chu: may nay la may chu (ban nap tai cho --ban-chu), chup khong can ma')
}
/* ── Cap nhat phan mem (05/11, gop y #10): hoi file JSON cong khai moi 24 gio, CHI BAO + nut Tai ve ── */
let capNhat = null
function khoiTaoCapNhat() {
  const file = path.join(app.getPath('userData'), 'cap-nhat.json')
  capNhat = taoCapNhat({
    fetch: (url, opt) => net.fetch(url, opt),
    phienBan: app.getVersion(), nenTang: process.platform, ghiLog,
    doc: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { return null } },
    ghi: (st) => { fs.writeFileSync(file + '.tmp', JSON.stringify(st, null, 2)); fs.renameSync(file + '.tmp', file) },
    dangBan: () => overlayWins.length > 0 || dangQuay || !!ghiHinh || !!cuon || suaVideo.dangBan(), // chup / quay Storyboard / quay video / chup cuon / xuat video da sua
    khiDoi: () => rebuildTrayMenu(),
    tuCai: () => TU_CAI_DUOC && !!(bq && bq.maDangDung()), // 23/11: co ma tren may nay thi nut Cap nhat ngay
    baoMot: (tt) => {
      if (!Notification.isSupported()) return
      const n = new Notification({ title: 'AiO Shot & Save', body: T(tt.tuCai ? 'cn.baoMoiNgay' : 'cn.baoMoi').replace('{v}', tt.phienBan) })
      n.on('click', () => (tt.tuCai ? batDauCapNhatNgay() : moTrangTai(tt.link)))
      n.show()
    },
  })
  /* 23/11 (anh: "update now... bam vao chi can cho vai giay la ban moi tu dong update"): tai bo cai qua cong aio-mail (chi khach co ma),
     kiem sha256 hai nguon, chay bo cai im lang /S --force-run (dong app, cai de, mo lai). Xem dau src/cap-nhat-tai.js. */
  taiBanMoi = taoTaiBanMoi({
    fetch: (url, opt) => net.fetch(url, opt),
    layMa: () => (bq ? bq.maDangDung() : null),
    banMoi: () => (capNhat ? capNhat.banHieuLuc() : null),
    thuMuc: app.getPath('temp'), fs, path, crypto: require('crypto'), ghiLog,
    cong: process.env.AIO_CONG_TAI || undefined, // chi de bai do tro may chu gia
    chayBoCai: (file) => {
      if (process.env.AIO_THU_KHONG_CAI === '1') { ghiLog('cap-nhat-tai: [thu] bo qua chay bo cai ' + file); return }
      /* 28/12 (soat): spawn khong chay duoc thi bao qua su kien 'error' (khong nem). Truoc day khong ai nghe: app van bao "dang cai" roi tu thoat ma khong
         cai gi. Nay tra Promise: 'spawn' = Windows da chay bo cai that. */
      return new Promise((res, rej) => {
        const p = require('child_process').spawn(file, ['/S', '--force-run'], { detached: true, stdio: 'ignore' })
        p.once('error', (e) => rej(new Error('khong chay duoc bo cai: ' + ((e && e.code) || (e && e.message)))))
        p.once('spawn', () => { p.unref(); res() })
      })
    },
    thoat: () => { if (process.env.AIO_THU_KHONG_CAI === '1') return; setTimeout(() => forceQuit(), 400) },
    tienDo: (st) => {
      if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('capnhat:tien-do', st)
      rebuildTrayMenu()
    },
  })
  if (!IS_SELFTEST && !IS_DRAGTEST && !IS_SHELFTEST) capNhat.batDau()
}
/* Tu cai chi tren Windows ban dong goi (ban chay tu ma nguon khong co bo cai NSIS de thay). AIO_THU_CAP_NHAT=1: bai do bat cho ban nguon. */
const TU_CAI_DUOC = process.platform === 'win32' && (app.isPackaged || process.env.AIO_THU_CAP_NHAT === '1')
let taiBanMoi = null
/** Bam "Cap nhat ngay" o khay he thong / thong bao: mo Cai dat de thay tien do, roi bat dau. */
function batDauCapNhatNgay() {
  openSettings()
  if (taiBanMoi) taiBanMoi.capNhatNgay()
}
/** Chi mo link https (da loc trong cap-nhat.js). Khong co link cho he dieu hanh nay thi thoi. */
function moTrangTai(link) { if (typeof link === 'string' && /^https:/i.test(link)) shell.openExternal(link) }
const BO_QUA_BAN_QUYEN = IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST
/* 13/11 BAN CHU: ban nap tai cho bang `cai-tai-cho.mjs --ban-chu` tren may anh Tien chup khong can ma (xem dau src/ban-chu.js).
   Bo cai ban cho khach khong co truong aioBanChu nen dong nay luon false o may khach. Chi bo khoa chup, KHONG bo kiem quyen macOS. */
const BAN_CHU = app.isPackaged && require('./ban-chu').laBanChu(require('../package.json'))
async function kiemBanQuyenNen() {
  if (!bq) return
  try {
    const r = await bq.kiemTra()
    if (r.daHoi) ghiLog('ban-quyen kiem lai: ' + r.trangThai.loai + (r.trangThai.lyDoMatMa ? ' (' + r.trangThai.lyDoMatMa + ')' : ''))
    else if (r.loi) ghiLog('ban-quyen kiem lai: bo qua (' + r.loi + (r.maTraLoi ? ' ' + r.maTraLoi : '') + ')' + (r.loi === 'tra-loi-la' ? ', GIU ma' : ''))
  } catch (e) { ghiLog('ban-quyen kiem lai LOI: ' + e.message) }
  rebuildTrayMenu()
}

/* ☠️ Khi chay dev/selftest, GHI LAI moi loi khong bat duoc ra file.
   Vap 24/08: selftest thoat app ngay sau khi ghim nen hop thoai loi bi nuot —
   bao "chay sach" trong khi app that su nem TypeError luc dong cua so ghim.
   Ban that KHONG dat handler nay: de Electron hien hop thoai, con hon loi im. */
if (IS_DEV || IS_SELFTEST) {
  process.on('uncaughtException', (err) => {
    console.error('[shotandsave] LOI KHONG BAT DUOC:', err)
    try {
      const dir = path.join(__dirname, '..', '.selftest')
      fs.mkdirSync(dir, { recursive: true })
      fs.appendFileSync(path.join(dir, 'errors.txt'), String((err && err.stack) || err) + '\n')
    } catch (e) {}
  })
}

/* Nhat ky chay nhe (LUON bat) — de nguoi dung gap loi la co dau vet ngay.
   File .run-log.txt canh ma nguon, da gitignore. Tu cat khi qua 300KB. */
// Ban dong goi: __dirname nam trong app.asar (CHI DOC) — ghi log phai ra userData.
const RUN_LOG = app.isPackaged
  ? path.join(app.getPath('userData'), 'run-log.txt')
  : path.join(__dirname, '..', '.run-log.txt')
function ghiLog(msg) {
  try {
    /* ☠️ Gio DIA PHUONG, khong toISOString (UTC): log tung lech -7h so voi
       ten file anh -> doc log tuong "chup tu trua" trong khi vua chup xong
       (vap that 31/08 luc truy vet may nha). */
    const d = new Date()
    const p2 = (n, k) => String(n).padStart(k || 2, '0')
    const dong = p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' +
      p2(d.getSeconds()) + '.' + p2(d.getMilliseconds(), 3) + ' ' + msg + '\n'
    try { if (fs.statSync(RUN_LOG).size > 300 * 1024) fs.writeFileSync(RUN_LOG, '') } catch (e) {}
    fs.appendFileSync(RUN_LOG, dong)
  } catch (e) {}
}
kho.noiNhatKy(ghiLog) // 04/10: cau-hinh.json khong doc / khong ghi duoc thi phai co dong trong run-log (truoc: im lang)
/* 04/10 macOS: chua co quyen Ghi man hinh thi hien HOP THOAI noi ro + nut mo dung trang quyen (anh bam chup 35 lan chi
   thay overlay chop roi mat; Notification khong hien tren may anh). Windows: khong lam gi. Xem src/quyen-man-hinh.js. */
const kiemQuyen = taoKiemQuyen({ systemPreferences, dialog, shell, T, ghiLog, app })
const chupChac = require('./chup-chac')
/* 12/11 Hut mau dung tung diem anh: raw cua luong chay san la khung video I420 (mau lech 1-2 don vi), nen khi nguoi dung mo
   Hut mau thi chup MOT anh nguyen goc cua man do va phuc vu qua aioshot://that (xem dau src/hut-that.js). */
const hutThat = require('./hut-that').tao({ desktopCapturer, screen, ghiLog: (m) => ghiLog(m) })
/* 05/11: bao loi cho nguoi dung. Mac: Notification KHONG hien tren may anh (so loi #20) nen moi loi mat anh deu im lang -> hop thoai that. */
let dangBaoLoi = false
function baoNguoiDung(body) {
  if (process.platform !== 'darwin') {
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body }).show()
    return
  }
  if (dangBaoLoi) return
  dangBaoLoi = true
  try { app.focus({ steal: true }) } catch (e) {}
  dialog.showMessageBox({ type: 'warning', title: 'AiO Shot & Save', message: body, buttons: ['OK'], noLink: true })
    .catch((e) => ghiLog('LOI hop thoai: ' + e.message)).finally(() => { dangBaoLoi = false })
}

/** Con tro app: tray + cac cua so dang song. */
let tray = null
let overlayWins = [] // mot overlay MOI man hinh (moi man mot cua so)
const overlayShots = new Map() // wcId -> { image (full-res), sf } de cat sau
let shelfWin = null

/** Khay anh: id -> { id, filePath, image }. Anh THAT nam tren dia (kho.js). */
const shelfItems = new Map()
let shelfSeq = 0
let henManGhim = null // 29/12: man hinh doi thi cho yen roi moi xep lai hang anh ghim

/** Anh dang chup dở: { image: NativeImage full-res, display, scaleFactor }. */
let pending = null

/** Map webContents.id -> { image: NativeImage } cho tung cua so ghim (de Copy). */
const pins = new Map()
const lopSua = taoLopSua(app.getPath('userData'), (m) => ghiLog(m))
/* 06/11: luu lop sua mac dinh BAT; luuLopSua: false trong cau-hinh.json la tat han (khong luu anh sach nua). */
const luuLopSuaBat = () => kho.docCauHinh().luuLopSua !== false
/* Ghi lop sua cua MOT anh vua luu/ghi de. lop: { shapes, dpr, dipW, dipH, sach: dataURL PNG | null (giu ban sach cu) }. Loi chi ghi log (anh da luu xong). */
function ghiLopSuaCuaAnh(filePath, lop, ctx) {
  if (!filePath || !lop || !Array.isArray(lop.shapes)) return
  const r = lopSua.ghiTuLop(filePath, lop, luuLopSuaBat())
  ghiLog('lop-sua ' + (ctx || '') + ' ' + path.basename(filePath) + ': ' + (r.ok ? (r.daXoa ? 'xoa (khong con net)' : lop.shapes.length + ' net') : 'KHONG luu duoc (' + r.loi + ')'))
}

/* Chi chay mot ban. */
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  // 15/09: ghi lai de khoi doan — ban dong goi chay lan 2 (cung exe) la tu thoat o day, ban dang chay nhan 'second-instance' -> BUNG overlay.
  try { fs.appendFileSync(RUN_LOG, new Date().toLocaleTimeString('vi-VN', { hour12: false }) + ' boot: da co ban khac dang chay -> thoat (second-instance)\n') } catch (e) {}
  app.quit()
} else {
  app.on('second-instance', (_e, argv) => {
    /* 06/11: co link aioshot://… / co dong lenh (--chup, --ghim=…) thi chi chay dung lenh do qua hang rao (lien-ket.js);
       khong co thi hanh vi cu: chay exe lan 2 = chup (hoac --mo-canvas = mo Canvas). */
    const lenh = lienKetMod.tuArgv(argv)
    if (lenh.length) { lenh.forEach(xuLyLienKet); return }
    if (hanhDongLan2(argv) === 'canvas') openCanvasWindow(); else startCapture()
  })
  /* macOS: link aioshot://… den qua su kien open-url (co the TRUOC khi app san sang -> xep hang). Phai dang ky som. */
  app.on('open-url', (e, url) => { try { e.preventDefault() } catch (err) {} xuLyLienKet(url) })
}

app.setName('AiO Shot & Save')
if (process.platform === 'win32') app.setAppUserModelId('com.aiostudio.shotandsave')

/* 04/10 Mac (anh: "o thanh dock anh khong muon no hien icon, chi can hien o thanh bar"): app la tien ich song o thanh menu,
   nhu ban Windows (khong co nut tren taskbar, chi co bieu tuong khay he thong). An bieu tuong Dock NGAY luc khoi dong, truoc
   khi co cua so nao. Thoat app / mo Cai dat van o menu cua bieu tuong tren thanh menu. Cac che do do / tu kiem giu Dock.
   ☠️ Nap tai cho KHONG doi duoc Info.plist (doi la doi CDHash -> mat quyen Ghi man hinh) nen bieu tuong con nhay len Dock mot
   nhip luc mo app roi moi mat. `LSUIElement` (package.json, build.mac.extendInfo) lam het han nhay, co tac dung tu lan cai
   CA .app tiep theo. */
const AN_DOCK = process.platform === 'darwin' && !(IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST || THU_QUAY || THU_OCR)
const anDock = () => { if (AN_DOCK && app.dock) { try { app.dock.hide() } catch (e) {} } }
anDock()

/* 12/10 Mac (anh: "anh mo AIO o desktop nao thi khong xem duoc o desktop khac"): macOS gan moi cua so vao DUNG MOT desktop
   (Space) luc no hien, tru khi cua so khai "di theo moi desktop". Do truoc khi sua bang scripts/test/do-moi-desktop-mac.swift
   (hoi thang may chu cua so cua macOS): may anh 7 desktop, nut tron / khay / san dien moi cai chi nam o 1.
   Goi ham nay MOT LAN ngay sau khi tao cua so noi (khong goi trong luc chuyen dong dang chay, xem so loi "khung luc bung khay").
   - visibleOnFullScreen: noi ca tren app dang toan man hinh (can app la tien ich khong co Dock: da co nho anDock).
   - skipTransformProcessType: Electron mac dinh se doi kieu tien trinh, lam Dock + cua so chop mot nhip moi lan goi.
   CHI macOS (so loi #21: doi tuy chon cua so noi thi rao theo he dieu hanh ngay tu dau). Overlay chup KHONG ap (chua do). */
function moiDesktop(w, ten) {
  if (process.platform !== 'darwin' || !w || w.isDestroyed()) return
  try {
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
    if (!w.isVisibleOnAllWorkspaces()) ghiLog('CANH BAO moi-desktop: ' + ten + ' khong nhan')
  } catch (e) { ghiLog('moi-desktop LOI ' + ten + ': ' + e.message) }
}

app.whenReady().then(() => {
  /* 28/12 (soat): ban mo lan hai da goi app.quit() o tren, nhung su kien "san sang" VAN toi truoc khi thoat han -> truoc day no chay ca doan khoi dong:
     gianh phim tat (nhat ky may anh 21/12 20:55:49: `dang-ky=FAIL`), ghi lai dong mo cung Windows, don .keo trong luc ban dang chay con dung. */
  if (!gotLock) return
  if (THU_OCR) { thuOcr(); return } // che do do: khong tray, khong phim tat, khong luong chup
  if (THU_QUAY) { thuQuay(); return } // che do do quay video: khong tray, khong phim tat
  anDock() // 04/10 Mac: goi lai sau khi app san sang, phong lan goi luc nap file chua co tac dung (chua co cua so nao)
  // 06/11: may MOI = chua co cau-hinh.json / ban-quyen.json. Doc NGAY DAY, truoc khi bat ky buoc nao ghi vao userData.
  const dauHieuMayMoi = lanDauMod.docDauHieuMayMoi(fs, app.getPath('userData'))
  setTimeout(() => { try { lopSua.donDep() } catch (e) {} }, 8000) // 06/11: don lop sua cua anh da xoa / qua han / qua tran dung luong
  /* 06/11 (soat dot 3, muc 6): xoa anh bang Explorer / Finder khi app dang chay thi ban .sach.png (CHUA CHE) khong duoc nam lai toi lan khoi dong
     sau. Cu 30 giay kiem mot lan (chi existsSync tren chi muc trong bo nho, khong doc file). */
  const tDonLop = setInterval(() => { try { lopSua.donMoCoi() } catch (e) {} }, 30000)
  if (tDonLop.unref) tDonLop.unref()
  // Phuc vu anh dong bang tu bo nho (xem chu thich aioshot o dau file).
  protocol.handle('aioshot', (req) => {
    const headers = {
      'Access-Control-Allow-Origin': '*', // canvas ghep can CORS sach (taint)
      'Cache-Control': 'max-age=60',      // background + Image cung URL dung chung cache
    }
    // aioshot://frozen/<gen>/<displayId>.jpg — anh dong bang (JPEG q92, chi de nhin)
    let m = /^aioshot:\/\/frozen\/(\d+\/[^/]+(?:\/nhanh)?)\.jpg$/.exec(req.url) // .../nhanh.jpg = ban nua do phan giai (0.5.2)
    if (m) {
      const buf = frozenStore.get(m[1])
      if (!buf) return new Response('', { status: 404 })
      return new Response(buf, { headers: Object.assign({ 'Content-Type': 'image/jpeg' }, headers) })
    }
    // aioshot://raw/<gen>/<displayId>/<x>_<y>_<w>_<h>.png — cat DUNG VUNG (px thiet bi)
    // tu anh GOC khong nen, PNG. Dung luc bam Xong co shape / ghep vat man (14/09).
    m = /^aioshot:\/\/raw\/(\d+\/[^/]+)\/(\d+)_(\d+)_(\d+)_(\d+)\.png$/.exec(req.url)
    if (m) {
      const img = rawStore.get(m[1])
      if (!img || img.isEmpty()) return new Response('', { status: 404 })
      const sz = img.getSize()
      const x = Math.min(+m[2], sz.width - 1), y = Math.min(+m[3], sz.height - 1)
      const w = Math.max(1, Math.min(+m[4], sz.width - x)), h = Math.max(1, Math.min(+m[5], sz.height - y))
      const _t = Date.now()
      const buf = img.crop({ x, y, width: w, height: h }).toPNG()
      ghiLog('raw crop ' + w + 'x' + h + ' png ' + Math.round(buf.length / 1024) + 'KB ' + (Date.now() - _t) + 'ms')
      return new Response(buf, { headers: Object.assign({ 'Content-Type': 'image/png' }, headers) })
    }
    // aioshot://that/<gen>/<displayId>/<x>_<y>_<w>_<h>.bin — 12/11 Hut mau: diem anh NGUYEN GOC cua vung (BGRA tho, 8 byte dau =
    // rong, cao). raw o tren la khung video I420 khi luot chup di duong luong chay san. Xem src/hut-that.js.
    m = /^aioshot:\/\/that\/(\d+\/([^/]+))\/(\d+)_(\d+)_(\d+)_(\d+)\.bin$/.exec(req.url)
    if (m) {
      return hutThat.phucVu(m[1], m[2], +m[3], +m[4], +m[5], +m[6], rawStore.get(m[1])).then((r) => (r.status === 200
        ? new Response(r.body, { headers: Object.assign({}, headers, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' }) })
        : new Response('', { status: r.status, headers })))
    }
    // aioshot://dai/<id>/<seq>.jpg — khung cua dai Storyboard trong kho (29/09). Qua protocol (ACAO) de canvas
    // xuat dai khong bi "taint", va khong day hang chuc MB base64 qua IPC.
    m = /^aioshot:\/\/dai\/([^/]+)\/(\d{1,2})\.jpg$/.exec(req.url)
    if (m) {
      const f = khoDai.duongKhung(m[1], m[2])
      if (!f) return new Response('', { status: 404 })
      return new Response(fs.readFileSync(f), { headers: Object.assign({ 'Content-Type': 'image/jpeg' }, headers) })
    }
    // aioshot://cv/<hex duong dan>.jpg — anh nho cho Canvas (12/10), tao lan luot (xem anhNhoCanvasLanLuot)
    m = /^aioshot:\/\/cv\/([0-9a-f]+)\.jpg/.exec(req.url)
    if (m) {
      return anhNhoCanvasLanLuot(Buffer.from(m[1], 'hex').toString('utf8')).then((buf) => (buf
        ? new Response(buf, { headers: Object.assign({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=31536000' }, headers) })
        : new Response('', { status: 404 })))
    }
    return new Response('', { status: 404 })
  })

  khoDai.khoiTao(app.getPath('userData'))
  khoVideo.khoiTao(app.getPath('userData'), ghiLog)
  canvasKho.khoiTao(app.getPath('userData'), ghiLog)
  if (THU_CANVAS) { thuCanvas(); return } // che do do: khong tray, khong phim tat, khong luong chup
  setTimeout(canvasTaoSanAnhNho, 20000)   // A6 (05/11): tao san anh nho cho thu vien, nen mo Canvas lan dau khong phai cho giai ma anh
  xuatGif.khoiTao(ghiLog)
  suaVideo.khoiTao({ ghiLog, moiDesktop, tim: (id) => khoVideo.tim(id), keoAnToan: (f) => kho.duongDanKeoAnToan(f) })
  setTimeout(khoiPhucVideoDo, 5000) // 02/10: file quay do cua lan truoc (app bi tat giua luc quay) -> dua lai vao khay
  { // 04/10 (anh chot huong A): KHONG xoa sach .keo nua — file da dua cho Premiere bi mat sau khi mo lai app.
    // Chi bo lien ket ma anh goc da bi xoa han (xem kho.js donKeoAnToan).
    const k = kho.donKeoAnToan()
    // banChep: thu muc anh o O DIA KHAC nen "lien ket" la ban chep day du (ca video) — ton dia that, in ra de do.
    if (k.giu || k.bo || k.khongRo) ghiLog('keo: giu ' + k.giu + ', bo ' + k.bo + ' (anh goc da xoa), khong ro goc ' + k.khongRo +
      (k.banChep ? ', trong so giu co ' + k.banChep + ' BAN CHEP ' + (k.byteChep / 1048576).toFixed(1) + ' MB (thu muc anh khac o dia)' : ''))
  }
  const ch = kho.docCauHinh()
  currentHotkey = ch.hotkey || DEFAULT_HOTKEY
  /* 06/11 (de dung cho nguoi moi): may MOI + chua chon ngon ngu -> theo ngon ngu he thong (khong phai tieng Viet thi tieng Anh).
     CHI may moi: may da co cau hinh (nhu may anh Tien) khong bao gio bi doi ngon ngu o day. Dang do (bat ky bien AIO_*, --dev,
     --selftest) thi giu 'vi' nhu cu de bai do khong phu thuoc ngon ngu may. */
  const dangDo = IS_DEV || IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST || Object.keys(process.env).some((k) => k.indexOf('AIO_') === 0)
  const mayMoi = lanDauMod.nenHienThe(Object.assign({}, dauHieuMayMoi, { daHien: !!ch.lanDauDaHien, dangDo }))
  lang = ch.lang || 'vi'
  if (!ch.lang && mayMoi) {
    lang = i18n.ngonNguTuMay(app.getLocale())
    kho.ghiCauHinh({ lang })
    ghiLog('may moi: ngon ngu he thong "' + app.getLocale() + '" -> ' + lang)
  }
  theLanDau = lanDauMod.taoTheLanDau({
    electron: { BrowserWindow, screen, ipcMain }, ghiLog, moiDesktop,
    phim: () => formatAccel(currentHotkey), lang: () => lang,
    doiPhim: () => openSettings(),
    ghiCo: () => kho.ghiCauHinh({ lanDauDaHien: true }), // ghi co NGAY LUC HIEN: khong hien lai du nguoi dung tat app giua chung
  })
  timAnh = timAnhMod.dangKy({ app, ipcMain, BrowserWindow, screen, shell, nativeImage, ocr, daoNeuNenToi, createPinWindow, ghimAnh, ghiLog, kho,
    thuMucDuLieu: path.join(app.getPath('userData'), 'tim-anh'), dangBan: () => overlayWins.length > 0 || dangQuay || !!ghiHinh, tieuDe: T('tray.timAnh') })
  setTimeout(() => { if (timAnh) timAnh.batDau() }, 45000) // doc chu nen bat dau sau khi app yen (45 s)
  webpMod.noiLog((m) => ghiLog(m))
  if (layDinhDangAnh().loai === 'webp') setTimeout(() => webpMod.lamNong(), 4000) // mo san cua so ma hoa de lan chup dau khong phai cho
  taiLieu = taiLieuMod.khoiTao({
    ipcMain, BrowserWindow, screen, dialog, shell, nativeImage, app, kho, ghiLog: (m) => ghiLog(m),
    icon: path.join(__dirname, '..', 'assets', 'app.ico'), moiDesktop, lang: () => lang,
    layKhay: () => [...shelfItems.values()], thuMucDuLieu: path.join(app.getPath('userData'), 'tai-lieu'),
    batDauKeo, keoDen, ketThucKeo,
  })
  khoiTaoBanQuyen()
  khoiTaoCapNhat()
  createTray()
  setTimeout(kiemBanQuyenNen, 15000)                    // hoi lai Polar sau khi boot yen (toi da 3 ngay/lan, xem banquyen.js)
  setInterval(kiemBanQuyenNen, 6 * 60 * 60 * 1000)
  const okPhim = registerHotkey()
  dangKyPhimCanvas()
  if (process.argv.includes('--mo-canvas')) setTimeout(() => openCanvasWindow(), 1500)   // A1: loi tat / lenh "AiO Shot & Save.exe --mo-canvas"
  khoiTaoLienKet()                                                                       // 06/11: link aioshot://… + co --chup, --ghim=…
  /* Nhat ky boot: sau nay ai bao "phim tat doi/khong an" la co dau vet ngay
     (truoc 31/08 log chi ghi thao tac chup — chuyen phim tat MU hoan toan). */
  ghiLog('boot v' + app.getVersion() + ' hotkey=' + currentHotkey +
    (ch.hotkey ? '(config)' : '(default)') + ' dang-ky=' + (okPhim ? 'OK' : 'FAIL') +
    ' lang=' + lang)
  /* 05/11: run-log may Windows dang-ky=FAIL 4/7 lan boot gan day (app khac giu luc may vua mo) ma khong ai thu lai: phim chet toi lan
     mo app sau. Nay thu lai moi 5 giay trong 2 phut. */
  /* 13/11: DA TIM RA ai giu phim tren may nha anh Tien: Lightshot dat CUNG phim Shift+` (registry HKCU\Software\SkillBrains\Lightshot:
     Hotkey_main_mod 4 = Shift, Hotkey_main_vk 192 = `); app nao mo truoc thi duoc phim, nen FAIL luc co luc khong. Truoc day het 2 phut
     la bo cuoc: nguoi dung thoat app kia xong van phai mo lai AiO. Nay het 2 phut thi thu THUA moi 30 giay cho toi khi duoc. Chi
     dang ky phim chinh va chi ghi log khi doi trang thai (ban cu goi registerHotkey moi 5 giay = 24 dong log phim chup-lai-vung). */
  if (!okPhim) {
    let lanPhim = 0
    const thuPhim = () => {
      if (globalShortcut.isRegistered(currentHotkey)) return true
      try { return globalShortcut.register(currentHotkey, () => startCapture()) } catch (e) { return false }
    }
    const lapPhim = () => {
      lanPhim++
      if (thuPhim()) { ghiLog('phim tat: dang ky duoc sau ' + lanPhim + ' lan thu lai'); rebuildTrayMenu(); return }
      if (lanPhim === 24) ghiLog('phim tat: thu lai 24 lan van bi giu -> thu thua moi 30 giay cho toi khi duoc')
      const h = setTimeout(lapPhim, lanPhim < 24 ? 5000 : 30000)
      if (h.unref) h.unref()
    }
    const h0 = setTimeout(lapPhim, 5000)
    if (h0.unref) h0.unref()
  }
  /* Phim bi app khac giu -> bao HAN ra man hinh, dung chet im lang: nguoi
     dung bam khong an se tuong "phim tu doi" (chi bao khi THAT BAI). */
  if (!okPhim && Notification.isSupported()) {
    new Notification({
      title: 'AiO Shot & Save',
      body: T('app.phimBiGiu').replace('{phim}', formatAccel(currentHotkey)),
    }).show()
  }
  rebuildTrayMenu() // 06/11: phim chup-lai-vung + Canvas dang ky xong moi biet de hien trong menu
  if (mayMoi) {
    ghiLog('may moi: hien the lan chay dau')
    setTimeout(() => { try { theLanDau.mo() } catch (e) { ghiLog('the lan dau LOI: ' + e.message) } }, 1500)
  }
  // 04/11: dang ky tu mo cung Windows (chi ban dong goi). Bo qua khi chay do de ban do khong dung vao registry cua anh.
  if (!(IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST || process.env.AIO_USERDATA)) {
    try { moCungMay.khoiDong(app, kho, ghiLog) } catch (e) { ghiLog('mo-cung-may LOI: ' + e.message) }
  }
  // Khong tu mo cua so nao — day la app song o khay he thong.

  // ☠️ HAM NONG duong chup (anh Tien 31/08 "chup video giat mot cai moi chup
  // duoc"): lan getSources DAU tien LANH ~454ms, lan sau AM ~390ms (do that);
  // va WGC phai khoi tao phien lan dau. Goi mot getSources 1x1 vo hai luc mo
  // app -> so khoi tao WGC/driver da tra truoc, lan chup THAT dau tien khong
  // con cong-tac lanh. Fire-and-forget, khong chan gi.
  // 12/10: bo qua tren Mac (ham nong chi de cho WGC cua Windows; tren Mac no nhoang len cham tim luc mo app)
  if (process.platform !== 'darwin') desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 }, fetchWindowIcons: false })
    .then(() => ghiLog('ham-nong xong')).catch(() => {})
  // 0.5.0: LUONG CHUP CHAY SAN (xem src/luong-chup.js) — bam phim la co khung ngay.
  luong.theoDoiMoiTruong()
  lenLichPool(1500)
  for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, () => { huyPool(); lenLichPool(1500); clearTimeout(henManGhim); henManGhim = setTimeout(() => ghimXep.doiMan(), 600) }) // 29/12: hang anh ghim xep lai theo man moi
  if (luong.CHAY_SAN) setTimeout(() => luong.khoiDong({ ghiLog }), 800) // Mac: khong giu luong o nen (cham tim)

  // ☠️ CHAN DOAN GPU (--gpucheck): kiem render con chay sau khi cat shader
  // WebGPU (dxcompiler/dxil, 0.3.14 giam dung luong). Ghi ket qua ra userData
  // roi thoat. Dung de VERIFY ban dong goi da cat DLL, khong tin build sach.
  if (process.argv.includes('--gpucheck')) { setTimeout(gpuCheck, 300); return }

  // Che do tu kiem: tu chup -> tu chon vung -> tu ghim (de verify pipeline).
  if (IS_SELFTEST) setTimeout(() => startCapture(), Number(process.env.AIO_SELFTEST_TRE) || 1200) // AIO_SELFTEST_TRE: cho luong san sang (0.5.0)

  // Do that viec KEO KHAY: kich thuoc co phinh ra khong (anh Tien bao loi 24/08).
  if (IS_DRAGTEST) setTimeout(() => doKeoKhay(), 1200)
  if (IS_SHELFTEST) setTimeout(() => moKhayDeDo(), 800)
})

/* [selftest-shelf] Nap toi da 20 anh that tu 'Anh chup' (CHI DOC) vao khay, kieu khay
   theo --khay=, roi de nguyen cho script CDP do. Khong ghi file nao. */
function moKhayDeDo() {
  const kieu = (process.argv.find((a) => a.startsWith('--khay=')) || '--khay=doc').slice(7)
  kho.ghiCauHinh({ khayKieu: kieu === 'ngang' ? 'ngang' : 'doc' })
  // AIO_TEST_ANH_DIR: thu muc BAN SAO de harness ve/ghi de khong dung anh that
  const dir = process.env.AIO_TEST_ANH_DIR || kho.thuMucAnh()
  let files = []
  daNapAnhGanNhat = true   // harness tu nap dung bo anh cua no — khong cho "anh gan nhat" (0.6.3) chen them (0.6.5)
  try { files = fs.readdirSync(dir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort().slice(0, 20) } catch (e) {}
  for (const f of files) {
    const img = nativeImage.createFromPath(path.join(dir, f))
    if (!img.isEmpty()) shelfAdd(img, path.join(dir, f))
  }
  showShelf()
  ghiLog('[selftest-shelf] kieu=' + kieuKhay() + ' anh=' + files.length + ' cdp=9333')
  setTimeout(() => forceQuit(), 90 * 1000)
}

/* Chan doan GPU/render: dung mot cua so an, VE canvas 2D roi capturePage —
   neu render chet vi thieu shader thi anh ra rong/den. Kem getGPUFeatureStatus.
   Ghi JSON ra userData\gpucheck.json va console, roi thoat. */
async function gpuCheck() {
  const kq = { boot: 'ok', ffmpeg: fs.existsSync(path.join(process.resourcesPath || '', '..', 'ffmpeg.dll')) }
  try { kq.gpuFeature = app.getGPUFeatureStatus() } catch (e) { kq.gpuFeature = 'ERR:' + e.message }
  try {
    const w = new BrowserWindow({ width: 200, height: 200, show: false,
      webPreferences: { offscreen: false } })
    await w.loadURL('data:text/html,' + encodeURIComponent(
      '<canvas id=c width=200 height=200></canvas><script>' +
      'var x=document.getElementById("c").getContext("2d");' +
      'x.fillStyle="#f86820";x.fillRect(0,0,200,200);' +
      'x.fillStyle="#fff";x.fillRect(50,50,100,100);</script>'))
    await new Promise((r) => setTimeout(r, 500))
    const img = await w.webContents.capturePage()
    const sz = img.getSize()
    const bmp = img.toBitmap() // BGRA
    // Do mau tam (100,100) phai TRANG (255,255,255) — chung minh canvas render THAT
    const i = (100 * sz.width + 100) * 4
    kq.render = { w: sz.width, h: sz.height, tamB: bmp[i], tamG: bmp[i + 1], tamR: bmp[i + 2],
      trang: bmp[i] > 240 && bmp[i + 1] > 240 && bmp[i + 2] > 240 }
    // Do goc (10,10) phai CAM (~248,104,32 R,G,B)
    const j = (10 * sz.width + 10) * 4
    kq.render.gocCam = bmp[j + 2] > 200 && bmp[j + 1] > 60 && bmp[j + 1] < 160 && bmp[j] < 90
    w.destroy()
  } catch (e) { kq.render = 'ERR:' + e.message }
  const p = path.join(app.getPath('userData'), 'gpucheck.json')
  try { fs.writeFileSync(p, JSON.stringify(kq, null, 2)) } catch (e) {}
  console.log('GPUCHECK=' + JSON.stringify(kq))
  app.exit(kq.render && kq.render.trang && kq.render.gocCam ? 0 : 1)
}

// App song o tray: dong het cua so KHONG thoat app.
app.on('window-all-closed', (e) => {
  // Khong lam gi — giu app song. Thoat chi qua menu tray.
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  try { suaVideo.huy() } catch (e) {} // dang xuat video da sua giua luc thoat: huy + xoa file .tam (khong de file do)
  ocr.tatHost() // tien trinh PowerShell doc chu (neu dang giu san)
  if (timAnh) timAnh.luuVaDung()
  webpMod.tat() // cua so an ma hoa / giai ma WebP
  khayThu.dongHet() // nut tron + san dien cua khay
})

/* ---------------------------------------------------------------------- */
/* Tray + phim tat                                                         */
/* ---------------------------------------------------------------------- */

function trayIcon() {
  const p = path.join(__dirname, '..', 'assets', 'tray.png')
  const img = nativeImage.createFromPath(p)
  if (img.isEmpty()) return undefined
  // Logo AiO la 386x351 (KHONG vuong). Ep vao o vuong 18x18 la bop meo chu A —
  // chi ghim CHIEU CAO, de chieu rong tu theo ti le.
  const resized = img.resize({ height: 16, quality: 'best' })
  if (process.platform === 'darwin') resized.setTemplateImage(true)
  return resized
}

function createTray() {
  const icon = trayIcon()
  tray = new Tray(icon || nativeImage.createEmpty())
  tray.setToolTip('AiO Shot & Save')
  rebuildTrayMenu()
  // Bam trai vao tray = chup ngay.
  tray.on('click', () => startCapture())
}

function dongBanQuyenTray() {
  if (!bq) return []
  const s = bq.trangThai()
  if (s.loai === 'da-kich-hoat' || BAN_CHU) return [] // 13/11: may chu khong hien dong nhac nhap ma
  const nhan = s.loai === 'dung-thu' ? T('bq.trayConNgay').replace('{n}', s.ngayConLai) : T('bq.trayHetHan')
  return [{ label: nhan, click: () => openSettings() }, { type: 'separator' }]
}

function dongCapNhatTray() {
  const tt = capNhat && capNhat.trangThai()
  if (!tt || !tt.coBanMoi) return []
  if (tt.tuCai) {
    const st = taiBanMoi ? taiBanMoi.trangThai() : { buoc: 'roi' }
    const dang = st.buoc === 'xin-link' || st.buoc === 'tai' || st.buoc === 'kiem' || st.buoc === 'cai'
    const nhan = dang ? T('cn.trayDang').replace('{n}', st.phanTram || 0) : T('cn.trayNgay').replace('{v}', tt.phienBan)
    return [{ label: nhan, enabled: !dang, click: () => batDauCapNhatNgay() }, { type: 'separator' }]
  }
  return [{ label: T('cn.tray').replace('{v}', tt.phienBan), click: () => (tt.link ? moTrangTai(tt.link) : openSettings()) }, { type: 'separator' }]
}

function batDauHenGio(giay) {
  if (ghiHinh || cuon || overlayWins.length) return
  henGio.batDau(giay, { BrowserWindow, screen, chup: () => startCapture(), ghiLog, onDoi: () => rebuildTrayMenu() })
}

function rebuildTrayMenu() {
  if (!tray) return
  const menu = Menu.buildFromTemplate([
    ...dongBanQuyenTray(),
    ...dongCapNhatTray(),
    // 01/10: dang quay video -> muc DAU la Dung quay (phim tat chup luc nay cung = dung, xem startCapture)
    ...(ghiHinh ? [{ label: T('tray.dungQuay'), accelerator: currentHotkey, click: () => dungGhiHinh('tray') }, { type: 'separator' }] : []),
    { label: T('tray.chup'), accelerator: ghiHinh ? undefined : currentHotkey, enabled: !ghiHinh, click: () => startCapture() },
    // 06/11: "Khay anh" ra ngoai cung (truoc nam trong muc con "Mo khay"); chup lai vung hien phim da dat
    { label: T('tray.khayAnh'), click: () => showShelf() },
    { label: T('tray.chupLai'), accelerator: ghiHinh ? undefined : (phimLaiDangKy || undefined), enabled: !ghiHinh, click: () => chupLaiVungCuoi() },
    // 05/11: hen gio chup (dem nguoc khong lot vao anh); dang dem thi muc nay thanh Huy hen gio
    henGio.dangDem()
      ? { label: T('tray.huyHen'), click: () => henGio.huy() }
      : { label: T('tray.henGio'), enabled: !ghiHinh, submenu: [3, 5, 10].map((g) => ({ label: T('tray.henGiay').replace('{n}', String(g)), click: () => batDauHenGio(g) })) },
    { type: 'separator' },
    // 12/10 (anh: "cai settings nay em lam gon lai duoc khong"): 3 khay gop vao MOT muc con -> menu tu 11 xuong 6 dong
    { label: T('tray.khayKhac'), submenu: [
      { label: T('tray.khayStory'), click: () => openStoryboardWindow() }, // 29/09: bo "(phim S)" — S chi an trong khay
      { label: T('tray.khayVideo'), click: () => openVideoWindow() },
    ] },
    { label: T('tray.timAnh'), click: () => { if (timAnh) timAnh.moCuaSo() } }, // 05/11: tim lai anh cu theo chu trong anh
    { label: T('tray.canvas') + (phimCanvasDangKy ? '    ' + formatAccel(phimCanvasDangKy) : ''), click: () => openCanvasWindow() }, // 12/10: bang y tuong kieu Miro, khung = thu muc cung ten
    { label: T('tray.moThuMuc'), click: () => shell.openPath(kho.baoDamThuMuc(kho.thuMucAnh())) },
    { type: 'separator' },
    { label: T('tray.caiDat'), click: () => openSettings() },
    /* So phien ban nam canh chu Thoat (truoc la mot dong rieng): kiem ban dang chay van nhin thay o menu khay.
       Tren menu khong con dong 'AiO Shot && Save' rieng nen khong con chuyen '&' thanh gach chan phim tat (14/09). */
    { label: T('tray.thoat') + '  ·  v' + app.getVersion(), click: () => { forceQuit() } },
  ])
  tray.setContextMenu(menu)
}

let dangThoat = false // 01/10: thoat giua luc quay video -> chot file nhung KHONG mo khay video nua
let soGhiAnh = 0 // 29/12: so luot dang ghi anh xuong dia (vua chup / vua luu net ve) -> thoat app thi doi xong, toi da 4 giay
let thoatDuocPhep = false // 06/11: da doi quay xong (hoac het gio) -> before-quit khong chan nua
/* 06/11 (Codex soat, loi 2): Thoat giua luc quay = DUNG bo ghi, DOI no chot file, roi moi huy cua so (src/thoat-an-toan.js).
   Truoc day destroy het cua so ngay -> mat khuc cuoi (hoac ca doan neu bam trong giay dau). */
async function forceQuit() {
  dangThoat = true
  try { await thoatAnToan.doiQuayXong({ dangQuay: () => !!ghiHinh, dung: () => dungGhiHinh('thoat app'), toiDaMs: 8000, ghiLog }) } catch (e) { ghiLog('thoat LOI: ' + e.message) }
  for (const t0 = Date.now(); soGhiAnh > 0 && Date.now() - t0 < 4000;) await cho(30)
  thoatDuocPhep = true
  for (const w of BrowserWindow.getAllWindows()) w.destroy()
  app.quit()
}
// Moi duong thoat khac (cap nhat, he dieu hanh, Cmd+Q) cung phai doi quay xong
app.on('before-quit', (e) => {
  if (thoatDuocPhep || (!ghiHinh && !soGhiAnh)) return
  e.preventDefault()
  forceQuit()
})

/** [selftest] Chup noi dung mot cua so ra file PNG trong .selftest/. */
async function saveCapture(win, name) {
  try {
    if (!win || win.isDestroyed()) return
    const img = await win.webContents.capturePage()
    const dir = path.join(__dirname, '..', '.selftest')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, name), img.toPNG())
    if (IS_DEV || IS_SELFTEST) console.log('[selftest] luu', name)
  } catch (err) {
    console.error('[selftest] loi chup', name, err)
  }
}

function registerHotkey() {
  let ok = false
  try { ok = globalShortcut.register(currentHotkey, () => startCapture()) }
  catch (e) { ok = false }
  if (!ok && IS_DEV) console.warn('[shotandsave] khong dang ky duoc phim tat', currentHotkey)
  registerHotkeyLai()
  return ok
}

/* 05/11: phim tat "chup lai vung lan truoc". Mac dinh Ctrl/Cmd+Shift+Alt+S (them Alt vao phim chup chinh, it dung voi app khac);
   doi bang cau-hinh.json "hotkeyLai" (chuoi rong "" = tat). Dang ky loi chi ghi log — khong lam hong phim chup chinh. */
const DEFAULT_HOTKEY_LAI = 'CommandOrControl+Shift+Alt+S'
/* 05/11 soat: 'Ctrl+Alt+Shift+C' va 'CommandOrControl+Alt+Shift+C' la MOT to hop tren Windows; so chuoi thi khong thay trung. */
function chuanPhim(a) {
  const doi = { commandorcontrol: process.platform === 'darwin' ? 'cmd' : 'ctrl', cmdorctrl: process.platform === 'darwin' ? 'cmd' : 'ctrl',
    control: 'ctrl', command: 'cmd', option: 'alt' }
  return String(a || '').toLowerCase().split('+').map((x) => doi[x.trim()] || x.trim()).sort().join('+')
}
const cungPhim = (a, b) => !!a && !!b && chuanPhim(a) === chuanPhim(b)
let phimLaiDangKy = '' // 06/11: phim chup-lai-vung DANG dang ky that (de hien trong menu khay + go khi doi phim)
function phimLaiCauHinh() { const ch = kho.docCauHinh(); return typeof ch.hotkeyLai === 'string' ? ch.hotkeyLai : DEFAULT_HOTKEY_LAI }
function registerHotkeyLai() {
  // 06/11 soat: go phim cu truoc (chua go ma xoa ten thi phim van chay, bam Tat khong an). Trung phim chup moi thi de nguyen.
  if (phimLaiDangKy && !cungPhim(phimLaiDangKy, currentHotkey)) { try { globalShortcut.unregister(phimLaiDangKy) } catch (e) {} }
  phimLaiDangKy = ''
  const accel = phimLaiCauHinh()
  if (!accel || cungPhim(accel, currentHotkey) || cungPhim(accel, phimCanvasDangKy)) return false
  let ok = false
  try { ok = globalShortcut.register(accel, () => chupLaiVungCuoi()) } catch (e) { ok = false }
  if (ok) phimLaiDangKy = accel
  ghiLog('phim chup-lai-vung ' + accel + ' dang-ky=' + (ok ? 'OK' : 'FAIL'))
  return ok
}

/* Doi phim tat: thu dang ky phim moi. That bai (app khac dang giu) thi KHOI
   PHUC phim cu va bao that bai — khong de nguoi dung mat luon phim tat. */
function setHotkey(accel) {
  const old = currentHotkey
  globalShortcut.unregisterAll()
  phimCanvasDangKy = '' // da go o dong tren; giu ten cu thi dangKyPhimCanvas se go nham phim chup vua dang ky neu trung to hop
  let ok = false
  try { ok = globalShortcut.register(accel, () => startCapture()) } catch (e) { ok = false }
  if (!ok) {
    try { globalShortcut.register(old, () => startCapture()) } catch (e) {}
    registerHotkeyLai() // unregisterAll o tren da go ca phim chup-lai-vung
    dangKyPhimCanvas()   // unregisterAll o tren da go ca phim Canvas
    ghiLog('doi phim ' + old + ' -> ' + accel + ' FAIL (bi giu), giu phim cu')
    return { ok: false, hotkey: old }
  }
  currentHotkey = accel
  registerHotkeyLai() // unregisterAll o tren da go ca phim chup-lai-vung
  dangKyPhimCanvas()
  kho.ghiCauHinh({ hotkey: accel })
  rebuildTrayMenu()
  ghiLog('doi phim ' + old + ' -> ' + accel + ' OK, da luu config')
  return { ok: true, hotkey: accel }
}

/* Dinh dang luu anh tu config (anh Tien 26/08): mac dinh JPEG chat luong CAO. */
// Anh Tien 26/08: "basic nhat cung phai ~100KB" — nang toan bo thang chat luong.
// Do that vung 1200x700 man 4K: q95~101KB, nen thap=95, cao=98, sieu=100.
const CHAT_LUONG_Q = { thap: 95, cao: 98, sieu: 100 }
/* 06/11 WebP: cung 3 muc chat luong. Do (scripts/test/do-webp.cjs + bang ben duoi): thap 0,85 · cao 0,95 · sieu 1 = LOSSLESS cua Chromium.
   Anh chup man hinh (chu, nen phang) lossless NHE HON ca JPEG q100 hang chuc lan; anh nhieu hat (phong canh) lossless ~ PNG. */
const CHAT_LUONG_WEBP = { thap: 0.85, cao: 0.95, sieu: 1 }
function layDinhDangAnh() {
  const c = kho.docCauHinh()
  const loai = c.anhLoai === 'png' ? 'png' : c.anhLoai === 'webp' ? 'webp' : 'jpeg'
  const q = CHAT_LUONG_Q[c.anhChatLuong] || CHAT_LUONG_Q.cao
  const qWebp = CHAT_LUONG_WEBP[c.anhChatLuong] || CHAT_LUONG_WEBP.cao
  return { loai, q, qWebp }
}

/* --- Cua so Cai dat --- */
let settingsWin = null
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return }
  settingsWin = new BrowserWindow({
    width: 440, height: 700, resizable: false, minimizable: false,
    maximizable: false, fullscreenable: false,
    frame: false, // header rieng co logo AiO (xem settings/index.html)
    title: 'AiO Shot & Save - Cai dat', backgroundColor: '#0c0c0d', show: false, // 07/12: nen chuan Canvas, khoi nhay mau luc mo
    icon: path.join(__dirname, '..', 'assets', 'app.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload-settings.js'),
      contextIsolation: true, sandbox: false,
    },
  })
  settingsWin.loadFile(path.join(__dirname, 'settings', 'index.html'))
  settingsWin.once('ready-to-show', () => settingsWin.show())
  // 29/12: anh ghim luon noi tren cung, keo thanh Kich thuoc len to la tam ghim che mat chinh man Cai dat -> dang dung Cai dat thi no nam tren tam ghim
  const w = settingsWin
  w.on('focus', () => { if (pins.size && !w.isDestroyed()) { w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop() } })
  w.on('blur', () => { if (!w.isDestroyed()) w.setAlwaysOnTop(false) })
  settingsWin.on('closed', () => { settingsWin = null })
}

/* --- Cua so KHAY GOP (01/10): MOT cua so, 2 the Storyboard | Video ---
   Anh Tien 01/10: "phan khay minh toi uu hoa thanh 1 khay". Truoc la 2 cua so (Storyboard 1080x700, Video 860x680)
   voi 2 trang + 2 preload rieng; nay 1 trang src/khay/index.html + preload-khay.js. `tab` = 'dai' | 'video': the mo dau.
   Mo lai khi cua so dang co = NAP LAI trang (co dai / video vua tao) va nhay dung the. Khay anh noi KHONG lien quan. */
let khayWin = null
function moKhay(tab) {
  const trang = path.join(__dirname, 'khay', 'index.html')
  ghiLog('khay mo the=' + tab + (khayWin && !khayWin.isDestroyed() ? ' (cua so dang co -> nap lai)' : ''))
  if (khayWin && !khayWin.isDestroyed()) {
    khayWin.loadFile(trang, { query: { tab } })
    khayWin.show()
    khayWin.focus()
    return
  }

  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
  const wa = d.workArea
  const w = Math.min(1180, Math.round(wa.width * 0.88)) // 28/12: 1080x700 -> 1180x760, khung chieu cua the Storyboard can cho
  const h = Math.min(760, Math.round(wa.height * 0.84))
  const x = wa.x + Math.round((wa.width - w) / 2)
  const y = wa.y + Math.round((wa.height - h) / 2)

  khayWin = new BrowserWindow({
    x, y, width: w, height: h,
    minWidth: 640, minHeight: 460,
    frame: false,
    title: 'AiO Shot & Save - Khay',
    backgroundColor: '#0c0c0d', // = nen trang (chuan-canvas.css): mo ra khong chop mot nhip xam
    show: false,
    alwaysOnTop: true,
    icon: path.join(__dirname, '..', 'assets', 'app.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload-khay.js'),
      contextIsolation: true, sandbox: false,
    },
  })

  // Trang hong (loi script / preload) thi cua so van mo nhung trong tron, khong ai biet -> ghi vao run-log.
  // Electron moi: su kien la 1 doi tuong { level, message }; ban cu: (e, level so, message) -> nhan ca hai.
  khayWin.webContents.on('console-message', (e, level, msg) => {
    const nang = typeof level === 'number' ? level >= 3 : e.level === 'error'
    if (nang) ghiLog('khay LOI trang: ' + String(msg || e.message).slice(0, 300))
  })
  moiDesktop(khayWin, 'cua so Khay')
  khayWin.webContents.on('preload-error', (_e, p, err) => ghiLog('khay LOI preload ' + path.basename(p) + ': ' + (err && err.message)))
  khayWin.loadFile(trang, { query: { tab } })
  // che do do --thu-quay: hien nhung KHONG cuop tieu diem cua nguoi dang lam viec
  khayWin.once('ready-to-show', () => (THU_QUAY ? khayWin.showInactive() : khayWin.show()))
  khayWin.on('closed', () => { khayWin = null })
}
function openStoryboardWindow() { moKhay('dai') }

ipcMain.handle('settings:get', () => {
  const c = kho.docCauHinh()
  return {
    hotkey: currentHotkey, def: DEFAULT_HOTKEY, isMac: process.platform === 'darwin',
    saveFolder: kho.thuMucAnh(), lang, version: app.getVersion(),
    anhLoai: c.anhLoai === 'png' ? 'png' : c.anhLoai === 'webp' ? 'webp' : 'jpeg',
    anhChatLuong: CHAT_LUONG_Q[c.anhChatLuong] ? c.anhChatLuong : 'cao',
    ...thongTinTen(c), // 06/11: tu dat ten file theo noi dung, mac dinh TAT
    khayKieu: kieuKhay(),
    khaySoAnh: typeof c.khaySoAnh === 'number' ? c.khaySoAnh : 5,
    khayTuThu: giayHopLe(c.khayTuThu),
    ghim: ghimChoCaiDat(),
    lamMoKieu: kieuLamMo(c.lamMoKieu),
    quayMic: c.quayMic !== false, quayHienChuot: c.quayHienChuot === true, quayHienPhim: c.quayHienPhim === true,
    anNut: anNutHopLe(c.anNut),
    kinhLup: c.kinhLup !== false, bocNem: c.bocNem !== false, nemAI: nemAIHopLe(c.nemAI),
    tuChepXong: tuChepMod.tuChepKhiXong(c),
    hotkeyLai: phimLaiCauHinh(), defLai: DEFAULT_HOTKEY_LAI,       // 06/11: Cai dat doi duoc phim chup lai + phim Canvas ('' = tat)
    phimCanvas: phimCanvasCauHinh(), defCanvas: PHIM_CANVAS_MAC_DINH,
    moCung: moCungMay.trangThai(app),
  }
})

// 06/11: tu chep vao clipboard khi bam Xong (mac dinh BAT, xem src/tu-chep.js)
ipcMain.handle('settings:set-tu-chep', (_e, bat) => {
  const val = bat !== false && bat !== 0 && bat !== '0'
  kho.ghiCauHinh({ tuChepXong: val })
  ghiLog('doi tu-chep khi bam Xong: ' + (val ? 'bat' : 'tat'))
  return { tuChepXong: val }
})

/* 06/11: doi phim CHUP LAI VUNG ('lai') va phim mo CANVAS ('canvas') trong Cai dat. accel '' = tat phim.
   That bai (app khac giu / trung phim khac cua app) -> giu phim cu, tra { ok: false, lyDo }. Khong lam mat phim chup chinh. */
function setHotkeyPhu(loai, accel) {
  if (loai !== 'lai' && loai !== 'canvas') return { ok: false, lyDo: 'loai' }
  const a = typeof accel === 'string' ? accel.trim() : ''
  const cu = loai === 'lai' ? phimLaiCauHinh() : phimCanvasCauHinh()
  const khia = loai === 'lai' ? phimCanvasCauHinh() : phimLaiCauHinh()
  if (a && (cungPhim(a, currentHotkey) || cungPhim(a, khia))) { ghiLog('doi phim ' + loai + ' -> ' + a + ' TRUNG phim khac cua app'); return { ok: false, lyDo: 'trung', hotkey: cu } }
  let ok = true
  if (loai === 'lai') {
    if (phimLaiDangKy) { try { globalShortcut.unregister(phimLaiDangKy) } catch (e) {} }
    phimLaiDangKy = ''
    if (a) {
      try { ok = globalShortcut.register(a, () => chupLaiVungCuoi()) } catch (e) { ok = false }
      if (ok) phimLaiDangKy = a
      else if (cu && !cungPhim(cu, currentHotkey)) { try { if (globalShortcut.register(cu, () => chupLaiVungCuoi())) phimLaiDangKy = cu } catch (e) {} }
    }
  } else {
    ok = a ? dangKyPhimCanvas(a) : (dangKyPhimCanvas(''), true)
    if (!ok) dangKyPhimCanvas(cu) // dang ky that bai: tra lai phim cu
  }
  if (ok) kho.ghiCauHinh({ [loai === 'lai' ? 'hotkeyLai' : 'phimCanvas']: a })
  rebuildTrayMenu()
  ghiLog('doi phim ' + loai + ' ' + (cu || '(tat)') + ' -> ' + (a || '(tat)') + ' ' + (ok ? 'OK' : 'FAIL (bi giu), giu phim cu'))
  return ok ? { ok: true, hotkey: a } : { ok: false, lyDo: 'bi-giu', hotkey: cu }
}
ipcMain.handle('settings:set-hotkey-phu', (_e, loai, accel) => setHotkeyPhu(loai, accel))

/* 06/11: trang trong cua cac khay / Tim anh hien PHIM CHUP DANG DAT + nut Chup ngay. Phim lay bang invoke (khong sendSync) de cac bai do
   khong dung main that van nap duoc trang. Chup ngay: giau cua so goi (khong lot vao anh chup) roi mo man chon vung nhu bam phim. */
ipcMain.handle('hotkey:lay', () => ({ chup: formatAccel(currentHotkey) }))
ipcMain.on('chup-ngay', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w && !w.isDestroyed()) w.hide()
  setTimeout(() => startCapture(), 250)
})

/** Kieu lam mo hop le: 'mosaic' (Kham o, mac dinh) | 'blur' (Mo min) | 'kin' (To kin, 04/10). Gia tri la -> mac dinh. */
function kieuLamMo(v) { return v === 'blur' || v === 'kin' ? v : 'mosaic' }

/* 05/11: nut nguoi dung chon AN tren thanh cong cu man chup (phim tat van chay). Chi nhung nut o danh sach nay moi an duoc;
   V, mau, hoan tac / lam lai, huy, xong luon hien. Gia tri la bi bo, trung lap bi gop. */
const NUT_AN_DUOC = ['rect', 'arrow', 'text', 'blur', 'ocr', 'so', 'but', 'cuon', 'storyboard', 'quay', 'do']
function anNutHopLe(v) { return Array.isArray(v) ? NUT_AN_DUOC.filter((k) => v.includes(k)) : [] }
/* 28/12 BOC VA NEM (src/overlay/boc-nem.js): nem sang phai = hoi AI. Mo trang web cua AI da chon, hinh nam san trong clipboard: app KHONG gui hinh di dau,
   nguoi dung tu dan (Ctrl+V) vao tai khoan cua chinh ho. */
const NEM_AI = {
  claude: { ten: 'Claude', url: 'https://claude.ai/new' },
  chatgpt: { ten: 'ChatGPT', url: 'https://chatgpt.com/' },
  gemini: { ten: 'Gemini', url: 'https://gemini.google.com/app' },
}
function nemAIHopLe(v) { return typeof v === 'string' && Object.prototype.hasOwnProperty.call(NEM_AI, v) ? v : 'claude' }
/** Manh hinh da luu xong, dua toi cho nguoi dung nem. Loi o day khong lam mat anh: anh da nam trong thu muc va trong khay. */
function denNoiNem(nem, image, filePath, display) {
  const den = nem && nem.den
  ghiLog('nem -> ' + den)
  if (den === 'ghim') {
    ghimAnh(image, filePath, { man: display, moi: true, hieuUng: 'dap' }) // duong du phong: binh thuong handleConfirm da ghim TRUOC khi luu (khong ho mot nhip trong)
  } else if (den === 'canvas') {
    if (filePath) openCanvasWindow({ toi: path.basename(filePath) }) // khong luu duoc file thi Canvas khong co tam nay: da bao loi luu, khong mo ra chi nham anh cu
  } else if (den === 'ai') {
    const ai = NEM_AI[nemAIHopLe(kho.docCauHinh().nemAI)]
    clipboard.writeImage(image)
    if (process.env.AIO_THU_KHONG_MO === '1') { ghiLog('nem ai: [thu] khong mo ' + ai.url); return } // [do] bai do khong mo trinh duyet cua nguoi dung
    shell.openExternal(ai.url).then(() => {
      if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.nemAI').replace('{ai}', ai.ten).replace('{phim}', process.platform === 'darwin' ? '⌘V' : 'Ctrl+V'), silent: true }).show()
    }).catch((e) => { ghiLog('nem ai: khong mo duoc trinh duyet: ' + ((e && e.message) || e)); baoNguoiDung(T('app.nemAIHong').replace('{ai}', ai.ten)) })
  }
}

/* Cau hinh gui cho man chup moi lan mo (overlay:init) va khi doi trong Cai dat (overlay:update-config). */
function cauHinhOverlay() {
  const c = kho.docCauHinh()
  return { bocNem: c.bocNem !== false, nemAI: { id: nemAIHopLe(c.nemAI), ten: NEM_AI[nemAIHopLe(c.nemAI)].ten }, lamMoKieu: kieuLamMo(c.lamMoKieu), anNut: anNutHopLe(c.anNut), kinhLup: c.kinhLup !== false, veTay: c.veTay === true, luuLopSua: c.luuLopSua !== false }
}
function phatCauHinhOverlay(patch) {
  for (const w of overlayWins) {
    if (!w.isDestroyed()) w.webContents.send('overlay:update-config', patch)
  }
}

ipcMain.handle('settings:set-an-nut', (_e, ds) => {
  const val = anNutHopLe(ds)
  kho.ghiCauHinh({ anNut: val })
  ghiLog('doi nut an tren thanh cong cu: [' + val.join(',') + ']')
  phatCauHinhOverlay({ anNut: val })
  return { anNut: val }
})

ipcMain.handle('settings:set-boc-nem', (_e, d) => {
  const patch = {}
  if (d && typeof d.bocNem === 'boolean') patch.bocNem = d.bocNem
  if (d && typeof d.nemAI === 'string') patch.nemAI = nemAIHopLe(d.nemAI)
  if (Object.keys(patch).length) { const r = kho.ghiCauHinhChac(patch); ghiLog('doi boc va nem: ' + JSON.stringify(patch) + (r.ok ? '' : ' KHONG GHI DUOC')); const c = cauHinhOverlay(); phatCauHinhOverlay({ bocNem: c.bocNem, nemAI: c.nemAI }) }
  const c = cauHinhOverlay() // tra cai dang THAT SU dung: ghi khong duoc thi nut trong Cai dat bat ve cho cu, khong hien sai
  return { bocNem: c.bocNem, nemAI: c.nemAI.id }
})

ipcMain.handle('settings:set-kinh-lup', (_e, bat) => {
  const val = bat !== false && bat !== 0 && bat !== '0'
  kho.ghiCauHinh({ kinhLup: val })
  ghiLog('doi kinh lup: ' + (val ? 'bat' : 'tat'))
  phatCauHinhOverlay({ kinhLup: val })
  return { kinhLup: val }
})

// 04/11: cong tac Mo cung Windows trong Cai dat. Tra trang thai doc lai tu Windows, khong tra gia tri vua bam.
ipcMain.handle('settings:set-mo-cung', (_e, bat) => moCungMay.dat(app, kho, ghiLog, !!bat))

ipcMain.handle('settings:set-lam-mo', (_e, kieu) => {
  const val = kieuLamMo(kieu)
  kho.ghiCauHinh({ lamMoKieu: val })
  ghiLog('doi kieu lam mo: ' + val)
  for (const w of overlayWins) {
    if (!w.isDestroyed()) w.webContents.send('overlay:update-config', { lamMoKieu: val })
  }
  for (const [, rec] of pins) {
    if (rec.win && !rec.win.isDestroyed()) {
      rec.win.webContents.send('pin:update-config', { lamMoKieu: val })
    }
  }
  return { lamMoKieu: val }
})

// 05/11: quay video — micro (mac dinh bat) + hien cu bam chuot / phim (mac dinh tat). Chi nhan dung 3 khoa, chi gia tri true/false.
ipcMain.handle('settings:set-quay', (_e, d) => {
  const patch = {}
  for (const k of ['quayMic', 'quayHienChuot', 'quayHienPhim']) if (d && typeof d[k] === 'boolean') patch[k] = d[k]
  if (Object.keys(patch).length) { kho.ghiCauHinh(patch); ghiLog('doi cai dat quay: ' + JSON.stringify(patch)) }
  return patch
})

ipcMain.handle('settings:set-khay-so-anh', (_e, n) => {
  const so = Math.max(0, Math.min(100, Math.round(Number(n) || 0)))
  kho.ghiCauHinh({ khaySoAnh: so })
  ghiLog('doi so anh tu dong vao khay: ' + so)
  return { khaySoAnh: so }
})

// 01/10: so giay khay cho roi tu thu ve nut tron o goc (anh chot 5 / 10 / 15, mac dinh 5)
ipcMain.handle('settings:set-khay-tu-thu', (_e, n) => {
  const g = giayHopLe(n)
  kho.ghiCauHinh({ khayTuThu: g })
  ghiLog('doi so giay khay tu thu: ' + g)
  return { khayTuThu: g }
})

/* 29/12 GHIM LEN MAN HINH: co mac dinh (phan tram be ngang man) + goc trai / phai. Tam dang ghim doi theo ngay (tru tam nguoi dung tu keo co). */
function ghimChoCaiDat() {
  const c = ghimXep.cauHinh(), man = screen.getPrimaryDisplay()
  const mau = [...shelfItems.values()].slice(-3).filter((m) => m.thumb && m.w > 0 && m.h > 0).map((m) => ({ thumb: m.thumb, w: m.w / (man.scaleFactor || 1), h: m.h / (man.scaleFactor || 1) }))
  return { co: c.co, phia: c.phia, mau, man: { w: man.bounds.width, h: man.bounds.height, wa: { x: man.workArea.x - man.bounds.x, y: man.workArea.y - man.bounds.y, width: man.workArea.width, height: man.workArea.height } } }
}
ipcMain.handle('settings:set-ghim', (_e, d) => {
  const patch = {}
  if (d && typeof d.co === 'number' && Number.isFinite(d.co)) patch.ghimCo = XepGhim.coHopLe(d.co)
  if (d && typeof d.phia === 'string') patch.ghimPhia = XepGhim.phiaHopLe(d.phia)
  if (Object.keys(patch).length) { kho.ghiCauHinh(patch); ghiLog('doi ghim: ' + JSON.stringify(patch)); ghimXep.doiCauHinh(); if (pins.size && settingsWin && !settingsWin.isDestroyed()) { settingsWin.setAlwaysOnTop(true, 'screen-saver'); settingsWin.moveTop() } }
  return ghimXep.cauHinh()
})

/* Doi dinh dang / chat luong anh — ap dung ngay tu lan chup sau. */
ipcMain.handle('settings:set-anh', (_e, d) => {
  const patch = {}
  if (d && (d.anhLoai === 'png' || d.anhLoai === 'jpeg' || d.anhLoai === 'webp')) patch.anhLoai = d.anhLoai
  if (d && CHAT_LUONG_Q[d.anhChatLuong]) patch.anhChatLuong = d.anhChatLuong
  kho.ghiCauHinh(patch)
  ghiLog('doi dinh dang anh: ' + JSON.stringify(patch))
  if (layDinhDangAnh().loai === 'webp') webpMod.lamNong() // mo san cua so ma hoa de lan chup dau khong phai cho
  return layDinhDangAnh()
})

/* 06/11 Tu dat ten file theo noi dung (mac dinh TAT): { tuDatTen: bool, tenMau: '{noidung} {gio}' }. */
ipcMain.handle('settings:set-ten', (_e, d) => {
  const patch = {}
  if (d && typeof d.tuDatTen === 'boolean') patch.tuDatTen = d.tuDatTen
  if (d && typeof d.tenMau === 'string') patch.tenMau = tuDatTenMod.mauHopLe(d.tenMau) // mau rong / chi toan ky tu la -> mac dinh
  const c = kho.ghiCauHinh(patch)
  ghiLog('doi tu dat ten: ' + JSON.stringify(patch))
  return thongTinTen(c)
})
/** { tuDatTen, tenMau, tenViDu } cho man Cai dat. tenMau rong / chua dat -> mau mac dinh. */
function thongTinTen(c) {
  const mau = tuDatTenMod.mauHopLe(c.tenMau)
  const vd = tuDatTenMod.dungTen(mau, { noiDung: 'Bao gia khach ABC', app: 'Chrome', ngay: new Date(2026, 10, 6, 14, 32) })
  return { tuDatTen: c.tuDatTen === true, tenMau: mau, tenViDu: vd ? vd + '.jpg' : '' }
}

// Preload nap lang DONG BO luc khoi tao renderer.
ipcMain.on('i18n:lang', (e) => { e.returnValue = lang })

/** Dinh dang phim tat cho de doc: CommandOrControl->Ctrl/⌘, ghep " + ". */
function formatAccel(accel) {
  const isMac = process.platform === 'darwin'
  return (accel || '').split('+').map((x) => {
    if (x === 'CommandOrControl' || x === 'CmdOrCtrl') return isMac ? '⌘' : 'Ctrl'
    if (x === 'Cmd' || x === 'Command') return '⌘'
    if (x === 'Alt' || x === 'Option') return isMac ? '⌥' : 'Alt'
    if (x === 'Shift') return isMac ? '⇧' : 'Shift'
    if (x === 'Ctrl' || x === 'Control') return 'Ctrl'
    return x
  }).join(' + ')
}
ipcMain.on('hotkey:display', (e) => { e.returnValue = formatAccel(currentHotkey) })
ipcMain.on('khay:kieu', (e) => { e.returnValue = kieuKhay() })

/* Doi kieu khay: luu config, dung lai cua so khay (dung co + layout moi) va
   VE LAI cac anh dang co tu shelfItems (nguon chan ly nam o main). */
ipcMain.handle('settings:set-khay', (_e, kieu) => {
  kho.ghiCauHinh({ khayKieu: kieu === 'doc' ? 'doc' : 'ngang' })
  ghiLog('doi kieu khay: ' + kieuKhay())
  if (shelfWin && !shelfWin.isDestroyed()) {
    shelfWin.destroy()
    shelfWin = null
    if (shelfItems.size) {
      const w = ensureShelf()
      w.webContents.once('did-finish-load', () => {
        for (const it of shelfItems.values()) {
          let kb = 0
          try { kb = Math.round(fs.statSync(it.filePath).size / 1024) } catch (e) {}
          w.webContents.send('shelf:add', { id: it.id, seq: it.seq || it.id, thumb: it.thumb, filePath: it.filePath, w: it.w, h: it.h, kb })
        }
        khayThu.hienThang(w) // 01/10: cua so khay dung lai -> hien thang, cat nut tron (neu dang la nut)
      })
    }
  }
  return { khayKieu: kieuKhay() }
})

/* Cua so nao DUOC nap lai khi doi ngon ngu. ☠️ 02/10 (ECC soat, muc A4): truoc do nap lai MOI cua so, gom ca cua so
   luong AN (src/luong: bo quay video + luong chup chay san), dong ho / vien quay (src/dem) va san dien cua khay
   (src/dien) -> doi ngon ngu luc dang quay la doan quay hong, dong ho ve 0:00; luong chup chay san cung chet theo.
   Ba loai cua so do khong co chu can dich lai (nut Dung tren dong ho giu ngon ngu cu toi luot quay sau). */
const duocNapLai = luatMain.duocNapLai
/* 06/11 (Codex soat, loi 4): them `gif` va `sua-xuat` (cua so AN xuat GIF / xuat video da sua). Nap lai giua luc xuat
   GIF thi bo ma hoa chay lai tu dau ma van noi vao file .tam cu -> kiem so byte truot, mat ca GIF. Hai cua so do khong co chu. Luat: src/luat-main.js. */

// Doi ngon ngu: luu, cap nhat tray, NAP LAI cac cua so dang mo de dich lai.
ipcMain.handle('settings:set-lang', (_e, l) => {
  lang = (l === 'en') ? 'en' : 'vi'
  kho.ghiCauHinh({ lang })
  rebuildTrayMenu()
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.isDestroyed() || !duocNapLai(w.webContents.getURL())) continue
    /* 06/11 (soat dot 2, muc 3): anh ghim chi nhan anh o lan nap DAU (createPinWindow) -> nap lai la TRANG TRANG. Dang ky gui lai
       TRUOC khi reload. Nut tron thi tu nhan lai du lieu o khay-thu.js (did-finish-load cua cua so nut). */
    const rec = pins.get(w.webContents.id)
    if (rec && rec.image) {
      rec.nap = (rec.nap || 0) + 1
      ghimXep.dongVe(rec) // dang ve do (tam phong to): tra cua so ve co hien truoc khi nap lai
      ghiLog('doi ngon ngu: nap lai anh ghim va gui lai anh (' + (rec.filePath ? path.basename(rec.filePath) : 'chua luu') + ')')
      w.webContents.once('did-finish-load', () => { if (!w.isDestroyed()) w.webContents.send('pin:data', duLieuPin(rec)) })
    }
    w.webContents.reload()
  }
  return { lang }
})

ipcMain.on('settings:close', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w && !w.isDestroyed()) w.close()
})
ipcMain.handle('settings:set-hotkey', (_e, accel) => setHotkey(accel))

/* Chon thu muc luu anh. Tra { folder } (thu muc moi) hoac { folder, huy:true }. */
ipcMain.handle('settings:pick-folder', async (e) => {
  const parent = BrowserWindow.fromWebContents(e.sender)
  const res = await dialog.showOpenDialog(parent, {
    title: 'Chon thu muc luu anh',
    defaultPath: kho.thuMucAnh(),
    properties: ['openDirectory', 'createDirectory'],
  })
  if (res.canceled || !res.filePaths.length) return { folder: kho.thuMucAnh(), huy: true }
  const folder = res.filePaths[0]
  /* 06/11 (Codex soat, loi 8): ban cu bao da doi du ghi cau hinh that bai (file khoa, o day). Doc lai ket qua ghi: chi bao
     doi khi da xuong dia / vao RAM that, khong thi giu cho cu va noi that cho giao dien. */
  const kq = kho.ghiCauHinhChac({ thuMucAnh: folder })
  if (!kq.ok) {
    ghiLog('doi thu muc anh THAT BAI: khong ghi duoc cau hinh, van la ' + kho.thuMucAnh())
    return { folder: kho.thuMucAnh(), loi: 'khong-luu-duoc' }
  }
  return { folder }
})

/* Mo thu muc luu anh hien tai trong Explorer. */
ipcMain.handle('settings:open-folder', () => {
  shell.openPath(kho.baoDamThuMuc(kho.thuMucAnh()))
})
ipcMain.handle('settings:reset', () => setHotkey(DEFAULT_HOTKEY))

/* Ban quyen: trang thai / nhap ma / huy kich hoat / mo trang mua */
ipcMain.handle('bq:get', () => (bq ? bq.trangThai() : null))
ipcMain.handle('bq:kich-hoat', async (_e, ma) => {
  const r = await bq.kichHoat(ma)
  ghiLog('ban-quyen kich hoat: ' + (r.ok ? 'OK ' + r.trangThai.maHienThi + (r.canhBao ? ' (' + r.canhBao + ')' : '') : 'LOI ' + r.loi))
  rebuildTrayMenu()
  return r
})
ipcMain.handle('bq:huy', async () => {
  const r = await bq.huyKichHoat()
  ghiLog('ban-quyen huy kich hoat: ' + (r.ok ? 'OK' : 'LOI ' + r.loi))
  rebuildTrayMenu()
  return r
})
/* Cap nhat phan mem: trang thai / kiem tra tay / mo trang tai */
ipcMain.handle('capnhat:get', () => (capNhat ? capNhat.trangThai() : null))
ipcMain.handle('capnhat:kiem-ngay', async () => {
  if (!capNhat) return { ketQua: 'loi', trangThai: null }
  const r = await capNhat.kiemTra({ ep: true, imLang: true })
  return { ketQua: r.ketQua, trangThai: r.trangThai }
})
ipcMain.handle('capnhat:tai', () => { const tt = capNhat && capNhat.trangThai(); if (tt && tt.link) moTrangTai(tt.link) })
ipcMain.handle('capnhat:ngay', () => (taiBanMoi ? taiBanMoi.capNhatNgay() : { ok: false, loi: 'khong-tu-cai' }))
ipcMain.handle('capnhat:tien-do', () => (taiBanMoi ? taiBanMoi.trangThai() : null))
ipcMain.handle('bq:mua', () => shell.openExternal(WEB_MUA))
ipcMain.handle('bq:quan-ly', async () => {
  try { await shell.openExternal(TRANG_KHACH); ghiLog('ban-quyen: mo trang quan ly ma'); return { ok: true } } catch (e) { ghiLog('ban-quyen: KHONG mo duoc trang quan ly ma: ' + ((e && e.message) || e)); return { ok: false } }
})

/* ---------------------------------------------------------------------- */
/* Chup: grab man hinh duoi con tro -> overlay chon vung                   */
/* ---------------------------------------------------------------------- */

let grabPromise = null
let grabStarted = false
let nguonGrab = 'grab' // 'luong' (0.5.0) | 'grab' (getSources cu)
/* 14/09 GRAB TRUOC (AIO_GRAB_TRUOC, mac dinh 1): goi kickGrab NGAY luc bam phim,
   TRUOC khi tao overlay (kieu Lightshot). Do that (do-grab, video YouTube Shorts tren
   man LG): overlay trong suot phu len video >= ~0,5s la WGC tra VUNG VIDEO DEN (sang 0),
   <= 0,2s van co hinh (67-78). App cu: overlay hien -> cho 200ms -> getSources mo phien
   ~370ms -> khoanh khac chup roi vao ~600ms sau khi phu = DEN. Grab truoc: khoanh khac
   chup ~420ms sau phim, overlay hien ~200ms sau phim (sau khi WGC mo phien xong) ->
   phu moi ~200ms luc chup. Lop mo cung khong bi grab chan nua. */
const GRAB_TRUOC = process.env.AIO_GRAB_TRUOC !== '0'
let layersSanSang = null // layers cua the he hien tai — overlay nao nap xong SAU grab thi lay o day

async function startCapture(opts) {
  qlTat() // macOS: Quick Look dang mo giu phim Left / Right toan he thong, man chup can hai phim do de nem
  // 01/10: dang QUAY VIDEO -> phim tat chup / bam tray = DUNG quay (duong dung luon co, ke ca khi vung kin man
  // khong con cho dat nut Dung). Khong mo overlay luc dang quay: anh dong bang se lot vao video.
  const qd = luatMain.quyetDinhPhimChup({ ghiHinh: !!ghiHinh, cuon: !!cuon, dangQuay })
  if (qd === 'dung-quay') { dungGhiHinh('phim tat'); return }
  if (qd === 'dung-cuon') { cuon.dung = true; return } // 06/10: dang chup cuon -> phim tat chup = Xong (duong dung luon co)
  /* 06/11 (Codex soat, loi 5): dang QUAY 3 GIAY Storyboard thi khong mo man chon vung: overlay phu anh dong bang len
     vung dang lay mau, cac khung sau sai noi dung. Bo qua phim (vien cam + dem 3-2-1 dang hien nen nguoi dung biet dang quay). */
  if (qd === 'bo-qua-quay3s') { ghiLog('startCapture BO QUA: dang quay Storyboard 3 giay'); return }
  if (overlayWins.length) {
    // 05/11: man chup hien o cho nguoi dung khong thay (desktop khac, sau app toan man hinh) thi truoc day MOI lan bam phim sau
    // deu bi bo qua toi khi tat app. Chua ai cham vao no -> dong, mo lai. Dang chon vung that thi bo qua nhu cu.
    if (!chupChac.overlayKet({ coCuaSo: true, coTuongTac: overlayCham, moLuc: overlayMoLuc, bayGio: Date.now() })) return
    ghiLog('CANH BAO man chup ket ' + (Date.now() - overlayMoLuc) + ' ms, chua ai cham -> dong, mo lai')
    closeOverlay()
  }
  henGio.huy() // 05/11: bam phim tat luc dang hen gio = chup ngay, bo hen
  if (theLanDau) theLanDau.dong('nguoi dung chup') // 06/11: da tu thu phim chup thi the huong dan het viec, khong de len man chup
  khayThu.huy() // 01/10: khay dang bay ve nut / bung ra thi go san dien ngay (cua so trong suot phu video lau = video den)
  // 05/11: opts.vung = chup lai vung lan truoc (phys toan cuc). Chi nhan doi tuong that, tray.on('click') truyen event vao day.
  vungNapSan = (opts && opts.vung && Number.isFinite(opts.vung.w)) ? opts.vung : null
  // Het dung thu / ma bi thu hoi: KHOA chup, mo Cai dat o the Ban quyen (anh chot 23/09)
  if (bq && !BO_QUA_BAN_QUYEN && !BAN_CHU && !bq.trangThai().choPhepChup) {
    ghiLog('capture: KHOA — het dung thu, chua co ma')
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('bq.baoKhoa') }).show()
    openSettings()
    return
  }
  // 04/10 macOS: quyen Ghi man hinh bi tu choi -> hop thoai + nut mo Cai dat he thong, KHONG mo overlay (se chi chop roi mat)
  if (!BO_QUA_BAN_QUYEN && kiemQuyen.chanTruocKhiChup()) return

  const displays = screen.getAllDisplays()
  if (!displays.length) return

  // Overlay hien NGAY (trong suot, thay man hinh THAT qua no) — tuc thi nhu
  // Lightshot. Grab bat dau SAU khi overlay da hien (kickGrab, goi tu overlay
  // dau tien) vi getSources CHAN luong chinh ~0,5s: goi truoc la overlay khong
  // kip hien.
  grabStarted = false
  grabPromise = null
  layersSanSang = null
  overlayCham = false
  overlayMoLuc = Date.now()
  winGiuFocus = null
  napManCache()
  ghiLog('capture-start displays=' + displays.length + ' ' +
    manCache.map((m) => m.px + ',' + m.py + ' ' + m.pw + 'x' + m.ph + '@' + m.sf).join(' | ') +
    (GRAB_TRUOC ? ' grab-truoc' : '') + (luong.sanSang() ? ' luong' : ''))
  if (GRAB_TRUOC) kickGrab() // xem chu thich GRAB_TRUOC
  openOverlays(displays)
  if (!vungNapSan) layCuaSoNen() // 05/11: danh sach cua so de re chuot chon — chay NEN, sau khi overlay da len
}

/* Bat dau grab — goi SAU khi overlay dau tien da hien + paint. Chan luong ~0,5s
   (getSources + toJPEG) nhung overlay da hien roi nen chi "kho" mot chut, khong
   phai doi moi thay gi. Xong -> gui anh dong bang (freeze) + luu full-res. */
function kickGrab() {
  if (grabStarted) return
  grabStarted = true
  const luot = ++luotGrab
  const _tg = Date.now() // TAM do gio
  nguonGrab = luong.sanSang() ? 'luong' : 'grab'
  if (nguonGrab === 'luong') {
    /* 0.5.0: khung tu LUONG CHAY SAN — JPEG ve truoc (hien overlay), raw ve sau (cat luc Xong).
       Truoc khi tin list: rong = luong hong -> roi ve grab cu ngay trong luot nay. */
    let daPhat = false
    // 05/11 soat: huy luot A roi mo luot B, khung cua A ve muon khong duoc dien vao B (B se luu noi dung cua A).
    const cu = () => luot !== luotGrab
    grabPromise = luong.layKhung((listNhanh) => {
      if (cu()) return
      // Dot 0 (0.5.2): nen NHANH nua do phan giai -> overlay co nen ngay, khong con nhin xuyen ra video den.
      daPhat = true
      ghiLog('nhanh-xong ' + (Date.now() - _tg) + 'ms nguon=luong layers=' + listNhanh.length + ' [' +
        listNhanh.map((x) => 'jpg ' + Math.round(x.jpgNhanh.length / 1024) + 'KB').join(' | ') + ']')
      phatFrozen(listNhanh, null, 'luong', true)
    }, (listJpg) => {
      if (cu()) return
      ghiLog('grab-xong ' + (Date.now() - _tg) + 'ms nguon=luong layers=' + listJpg.length + ' [' +
        listJpg.map((x) => 'jpg ' + Math.round(x.jpg.length / 1024) + 'KB').join(' | ') + ']' +
        listJpg.map((x) => x.doJpg ? ' (cho ' + x.doJpg.cho + ' ve ' + x.doJpg.ve + ' nen ' + x.doJpg.nen + ')' : '').join(''))
      if (daPhat) capNhatFrozenDayDu(listJpg)
      else { daPhat = true; phatFrozen(listJpg) }
    }).then((list) => {
      if (cu()) { ghiLog('luong: khung cua luot cu ve sau khi luot moi da bat dau: bo qua'); return list }
      if (!list.length) {
        ghiLog('LUONG: khong ra khung -> roi ve grab cu')
        return grabDisplaysList().then((l2) => { if (!cu()) phatFrozen(l2, _tg, 'grab'); return l2 })
      }
      if (!daPhat) { phatFrozen(list, _tg, 'luong'); return list }
      // Raw da ve: dien image cho overlay + rawStore (frozen key da phat)
      for (const x of list) {
        const key = grabGen + '/' + x.display.id
        if (rawStore.has(key) || frozenStore.has(key)) rawStore.set(key, x.image)
        for (const win of overlayWins) {
          if (win.isDestroyed() || win._displayId !== x.display.id) continue
          const rec = overlayShots.get(win.webContents.id)
          if (rec) { rec.image = x.image; rec.sf = x.sf }
        }
      }
      ghiLog('raw-xong ' + (Date.now() - _tg) + 'ms nguon=luong [' +
        list.map((x) => { const sz = x.image.getSize(); return sz.width + 'x' + sz.height }).join(' | ') + ']' +
        list.map((x) => x.doRaw ? ' (doc ' + x.doRaw.doc + ' doi ' + x.doRaw.doi + ' gui ' + x.doRaw.gui + ' anh ' + x.doRaw.anh + ')' : '').join(''))
      return list
    }).catch((e) => { if (IS_DEV) console.error('[shotandsave] luong loi', e); return [] })
    return
  }
  // 05/11: Mac khong co luong chay san, moi lan chup la mot lan getSources: hong mot lan thi thu lai, khong bo luot chup.
  grabPromise = chupChac.thuLai(grabDisplaysList, {
    lan: 3, tre: 150, du: (l) => !!l && l.length >= screen.getAllDisplays().length, ghiLog, ten: 'grab',
  }).catch((e) => {
    ghiLog('LOI grab: ' + ((e && e.message) || e))
    return []
  })
  grabPromise.then((list) => {
    if (luot === luotGrab) phatFrozen(list, _tg, 'grab')
    else ghiLog('grab cu ve sau khi luot moi da bat dau: bo qua')
  })
}

/* Phat anh dong bang cho moi overlay. list = [{display, image|null, jpg, sf}]. Goi 1 lan
   cho moi luot chup (grabGen++). image co the null (luong: raw ve sau). */
/* Sau khi da phat ban NHANH: thay bang JPEG day du (cung gen, cung key/raw), overlay nap lai anh net. */
function capNhatFrozenDayDu(list) {
  if (!overlayWins.length || !layersSanSang) return
  for (const x of list) frozenStore.set(grabGen + '/' + x.display.id, x.jpg)
  doSangTest(list) // [do] AIO_TEST_SANG tren JPEG day du
  const layers = layersSanSang.map((L) => Object.assign({}, L, { url: 'aioshot://frozen/' + L.key + '.jpg' }))
  layersSanSang = layers
  for (const win of overlayWins) { if (!win.isDestroyed()) win.webContents.send('overlay:frozen', { layers }) }
}

function doSangTest(list) {
  if (!process.env.AIO_TEST_SANG) return
  try {
    const [id, vung] = process.env.AIO_TEST_SANG.split(':')
    const [x, y, w, h] = vung.split(',').map(Number)
    const it = list.find((q) => String(q.display.id) === id)
    const src = it && (it.image || (it.jpg && nativeImage.createFromBuffer(it.jpg)))
    if (!src) { ghiLog('[do] sang: khong co man ' + id); return }
    const c = src.crop({ x, y, width: w, height: h }).resize({ width: 48, height: 48 }).toBitmap()
    let sum = 0, n = 0
    for (let i = 0; i < c.length; i += 4) { sum += (c[i] + c[i + 1] + c[i + 2]) / 3; n++ }
    ghiLog('[do] sang vung ' + id + ' ' + x + ',' + y + ' ' + w + 'x' + h + ' = ' + Math.round(sum / n))
  } catch (e) { ghiLog('[do] sang LOI ' + e.message) }
}

function phatFrozen(list, _tg, nguon, nhanh) {
  // ☠️ 10/09: khong chup duoc man nao -> bao NGAY + dong overlay. Truoc day
  //    overlay van mo voi layers=0, nguoi dung khoanh vung xong Enter -> khong
  //    ra anh, khong bao gi (mat im lang, cung lop loi voi luu-anh 0.4.3).
  if (!list.length && overlayWins.length) {
    ghiLog('LOI grab: 0/' + screen.getAllDisplays().length + ' man chup duoc — dong overlay')
    closeOverlay()
    // 04/10 macOS thieu quyen: hop thoai (kiemQuyen); con lai (Windows, hoac co quyen ma van hong): thong bao nhu cu
    if (!kiemQuyen.baoKhiChupHong()) baoNguoiDung(T('app.khongChupDuoc'))
    return
  }
  // Gui anh dong bang cua MOI man (kem toa do DIP toan cuc) cho TUNG overlay —
  // de renderer GHEP duoc vung chon VAT NGANG 2 man (anh Tien 25/08: khoanh
  // ca 2 man ma luu chi co 1 man). Anh di qua aioshot:// (buffer o main),
  // IPC chi mang URL — het nghen renderer giua luc keo (may nha 31/08).
  if (!overlayWins.length) return // da Esc/dong truoc khi grab xong — khong giu buffer
  grabGen++
  /* [do] AIO_TEST_SANG=<displayId>:<x>,<y>,<w>,<h> (px thiet bi): ghi do sang trung binh
     vung do vao run-log — bat "video den" bang so, khong bang mat (14/09). */
  if (process.env.AIO_TEST_SANG && !nhanh) {
    try {
      const [id, vung] = process.env.AIO_TEST_SANG.split(':')
      const [x, y, w, h] = vung.split(',').map(Number)
      const it = list.find((q) => String(q.display.id) === id)
      const src = it && (it.image || nativeImage.createFromBuffer(it.jpg || it.jpgNhanh))
      if (src) {
        const c = src.crop({ x, y, width: w, height: h }).resize({ width: 48, height: 48 }).toBitmap()
        let sum = 0, n = 0
        for (let i = 0; i < c.length; i += 4) { sum += (c[i] + c[i + 1] + c[i + 2]) / 3; n++ }
        ghiLog('[do] sang vung ' + id + ' ' + x + ',' + y + ' ' + w + 'x' + h + ' = ' + Math.round(sum / n))
      } else ghiLog('[do] sang: khong co man ' + id)
    } catch (e) { ghiLog('[do] sang LOI ' + e.message) }
  }
  frozenStore.clear(); rawStore.clear(); hutThat.xoa() // chi giu the he hien tai
  const layers = list.map((x) => {
    const m = manCache.find((mm) => mm.id === x.display.id) || {}
    const key = grabGen + '/' + x.display.id
    if (nhanh) frozenStore.set(key + '/nhanh', x.jpgNhanh); else frozenStore.set(key, x.jpg)
    if (x.image) rawStore.set(key, x.image)
    hutThat.danhDau(key, (nguon || nguonGrab) === 'luong' ? 'luong' : 'grab') // 12/11: raw cua luong la khung video I420, Hut mau can anh nguyen goc
    return {
      x: x.display.bounds.x, y: x.display.bounds.y,
      w: x.display.bounds.width, h: x.display.bounds.height,
      sf: x.sf, key, url: 'aioshot://frozen/' + key + (nhanh ? '/nhanh' : '') + '.jpg',
      px: m.px, py: m.py, pw: m.pw, ph: m.ph, // goc + co PHYS de ghep 1:1
    }
  })
  if (_tg) ghiLog('grab-xong ' + (Date.now() - _tg) + 'ms nguon=' + nguon + ' layers=' + layers.length + ' [' +
    list.map((x) => { const sz = x.image ? x.image.getSize() : { width: '?', height: '?' }; const m = manCache.find((mm) => mm.id === x.display.id) || {}; return 'anh ' + sz.width + 'x' + sz.height + ' / native ' + m.pw + 'x' + m.ph + ' / jpg ' + Math.round(x.jpg.length / 1024) + 'KB' }).join(' | ') + ']')
  for (const win of overlayWins) {
    if (win.isDestroyed()) continue
    const item = list.find((x) => x.display.id === win._displayId)
    if (item && item.image) {
      const rec = overlayShots.get(win.webContents.id)
      if (rec) { rec.image = item.image; rec.sf = item.sf }
    }
    win.webContents.send('overlay:frozen', { layers })
  }
  layersSanSang = layers // overlay nao did-finish-load SAU thoi diem nay thi tu lay
}

/* Khoa mot-nguoi-keo: overlay nao mousedown TRUOC thi giu quyen; cac overlay khac
   bo qua chuot (het canh 2 man cung chon -> 2 anh). Reset moi lan capture (cua so
   moi). Renderer cung gui log su kien qua day. */
ipcMain.on('overlay:lock', (e) => {
  overlayCham = true
  for (const w of overlayWins) {
    if (!w.isDestroyed() && w.webContents.id !== e.sender.id) {
      w.webContents.send('overlay:locked')
    }
  }
})
ipcMain.on('overlay:log', (_e, msg) => ghiLog('[overlay] ' + msg))

/* ---------------------------------------------------------------------- */
/* KEO CHON do MAIN theo doi — screen.getCursorScreenPoint() tra DIP toan  */
/* cuc DUNG theo scale TUNG man (anh Tien 26/08: moi user mot cau hinh     */
/* man/scale khac nhau; clientX cua renderer chi dung khi 2 man CUNG scale)*/
/* ---------------------------------------------------------------------- */
let dragOwnerId = null
let dragAnchor = null
let dragTimer = null
let manCache = [] // {id, dip(bounds), sf, px, py, pw, ph} — phys tinh 1 lan/capture

/** DIP -> pixel VAT LY (Windows). May khac Windows: xap xi qua sf man chua diem. */
function raPhys(p) {
  try { return screen.dipToScreenPoint(p) } catch (e) {
    const d = screen.getDisplayNearestPoint(p)
    const sf = d.scaleFactor || 1
    return { x: Math.round(d.bounds.x * sf + (p.x - d.bounds.x) * sf),
             y: Math.round(d.bounds.y * sf + (p.y - d.bounds.y) * sf) }
  }
}

function napManCache() {
  manCache = screen.getAllDisplays().map((d) => {
    const goc = raPhys({ x: d.bounds.x, y: d.bounds.y })
    const sf = d.scaleFactor || 1
    return { id: d.id, dip: d.bounds, sf, px: goc.x, py: goc.y,
             pw: Math.round(d.bounds.width * sf), ph: Math.round(d.bounds.height * sf) }
  })
}

/* rect PHYS -> rect CUC BO (DIP) cua tung man de renderer ve.
   conTro (phys, tuy chon): con tro DANG NAM TRONG man chu thi BO QUA man chu —
   local thay chuot va tu ve (nguon duy nhat, het canh 2 nguon nhap nhay
   "15xx/1405" khi giu yen tay — may nha 31/08). Con tro RA NGOAI man chu
   (vat man) thi main van ve cho man chu (local mu, 0.3.17). */
function phatSelRect(rect, conTro) {
  for (const w of overlayWins) {
    if (w.isDestroyed()) continue
    if (rect === null) { w.webContents.send('overlay:sel-rect', null); continue }
    const m = manCache.find((x) => x.id === w._displayId)
    if (!m) continue
    const laChu = w.webContents.id === dragOwnerId
    if (laChu && conTro &&
        conTro.x >= m.px && conTro.x < m.px + m.pw &&
        conTro.y >= m.py && conTro.y < m.py + m.ph) continue
    w.webContents.send('overlay:sel-rect', {
      x: (rect.x - m.px) / m.sf, y: (rect.y - m.py) / m.sf,
      w: rect.w / m.sf, h: rect.h / m.sf,
      physW: rect.w, physH: rect.h,
      laChu,
    })
  }
}

function rectTuNeo(c) {
  const x = Math.min(dragAnchor.x, c.x), y = Math.min(dragAnchor.y, c.y)
  return { x, y, w: Math.abs(c.x - dragAnchor.x), h: Math.abs(c.y - dragAnchor.y) }
}

function rectHienTai() {
  return rectTuNeo(raPhys(screen.getCursorScreenPoint()))
}

ipcMain.on('overlay:drag-start', (e, diemNeo) => {
  overlayCham = true
  dragOwnerId = e.sender.id
  const lucNhan = raPhys(screen.getCursorScreenPoint())
  /* ☠️ NEO = DIEM MOUSEDOWN renderer gui kem (global DIP -> phys), KHONG hoi
     con tro luc main nhan tin (may nha 31/08 "keo va giu no giat 15xx/1405"):
     bam chuot khi grab con chay -> main nghen ~880ms moi nhan drag-start,
     luc do tay da keo di 100-150px -> neo main LECH neo local tung ay ->
     giu yen tay la 2 nguon ve nhap nhay 2 kich thuoc khac nhau, va vung
     ANH LUU (chot bang neo main) cung lech theo. Log ca hai de doi chieu. */
  dragAnchor = (diemNeo && typeof diemNeo.x === 'number')
    ? raPhys({ x: diemNeo.x, y: diemNeo.y }) : lucNhan
  const lech = Math.round(Math.hypot(dragAnchor.x - lucNhan.x, dragAnchor.y - lucNhan.y))
  ghiLog('drag-start anchor=' + JSON.stringify(dragAnchor) +
    (lech > 2 ? ' (con tro luc main nhan da troi ' + lech + 'px)' : ''))
  if (dragTimer) clearInterval(dragTimer)
  dragTimer = setInterval(() => {
    const c = raPhys(screen.getCursorScreenPoint())
    phatSelRect(rectTuNeo(c), c)
  }, 16)
})

ipcMain.on('overlay:drag-end', (e) => {
  if (dragTimer) { clearInterval(dragTimer); dragTimer = null }
  if (!dragAnchor) return
  const rect = rectHienTai()
  dragAnchor = null
  ghiLog('drag-end rect=' + JSON.stringify(rect))
  if (rect.w < 8 || rect.h < 8) { ghiLog('huy (vung qua nho)'); closeOverlay(); return }
  chotVung(rect, dragOwnerId)
})

/* CHOT mot vung (phys toan cuc) da biet: nam tron mot man -> vao che do ve tren man do; vat ngang nhieu man -> ghep.
   Tach tu drag-end (05/11) de DUNG CHUNG cho 3 duong: keo chon · bam chon cua so · chup lai vung lan truoc.
   Phan than ham GIU NGUYEN tung dong nhu truoc khi tach. */
function chotVung(rect, chuId) {
  nhoVungCuoi(rect)
  // Nam TRON mot man? (so bang PIXEL VAT LY — dung moi scale/do phan giai)
  const chua = manCache.find((m) =>
    rect.x >= m.px && rect.y >= m.py &&
    rect.x + rect.w <= m.px + m.pw && rect.y + rect.h <= m.py + m.ph)
  phatSelRect(rect) // dong bang khung hien tai tren moi man
  if (chua) {
    const win = overlayWins.find((w) => !w.isDestroyed() && w._displayId === chua.id)
    if (win) {
      ghiLog('vao annotate tren display=' + chua.id)
      // rect CUC BO theo DIP man do (renderer lam viec bang CSS px)
      win.webContents.send('overlay:annotate', {
        x: (rect.x - chua.px) / chua.sf, y: (rect.y - chua.py) / chua.sf,
        w: rect.w / chua.sf, h: rect.h / chua.sf,
      })
      win.focus() // phim Enter/Ctrl+C phai roi vao dung man nay
      return
    }
  }
  // Vat ngang nhieu man -> chu ghep theo PIXEL VAT LY (1:1 tung man, khong meo)
  const owner = overlayWins.find((w) => !w.isDestroyed() && w.webContents.id === chuId)
  ghiLog('composite (vat ngang, phys)')
  // manGiao: so man vung nay cat qua. Renderer chi biet cac man DA co anh, nen tu no khong thay man nao bi thieu (05/11 soat).
  const manGiao = manCache.filter((m) => rect.x < m.px + m.pw && rect.x + rect.w > m.px && rect.y < m.py + m.ph && rect.y + rect.h > m.py).length
  if (owner) owner.webContents.send('overlay:composite', Object.assign({}, rect, { manGiao }))
  else closeOverlay()
}

/* ---------------------------------------------------------------------- */
/* CHON CUA SO (re chuot + bam) va CHUP LAI VUNG LAN TRUOC — 05/11/2026    */
/* ---------------------------------------------------------------------- */
const chonCuaSo = require('./overlay/chon-cua-so.js')
const layCuaSo = require('./lay-cua-so.js')
const CHON_CUA_SO_BAT = process.env.AIO_CUA_SO !== '0' // doi chung / cong tat khan cap
let cuaSoGen = 0              // the he lay danh sach (moi luot chup +1; ket qua cu bi bo)
let danhSachCuaSo = null      // [{x,y,w,h}] PHYS toan cuc, tren cung truoc; null = chua ve / khong co
let vungNapSan = null         // {x,y,w,h} phys — chup lai vung lan truoc: ap vao overlay ngay khi no hien
let winGiuFocus = null        // man dang chua vung nap san: overlay man khac hien sau khong duoc cuop phim

/** Lay danh sach cua so NEN (khong chan viec hien overlay). Xong thi gui cho moi overlay. */
function layCuaSoNen() {
  danhSachCuaSo = null
  if (!CHON_CUA_SO_BAT) return
  const gen = ++cuaSoGen
  layCuaSo.layDanhSach({ pid: process.pid }).then((r) => {
    if (gen !== cuaSoGen) return // luot chup khac / da dong
    let ds = chonCuaSo.docDanhSach(r.text)
    if (process.platform === 'darwin') {
      // Mac tra DIP: doi sang phys cung he voi raPhys (tren Mac = nhan sf man chua diem).
      // 05/11 soat: hai goc o hai man khac ti le thi rong ra so am -> quy doi ca cua so theo MOT man (man chua tam).
      ds = ds.map((c) => {
        const d = screen.getDisplayNearestPoint({ x: Math.round(c.x + c.w / 2), y: Math.round(c.y + c.h / 2) })
        const sf = d.scaleFactor || 1
        return { x: Math.round(c.x * sf), y: Math.round(c.y * sf), w: Math.round(c.w * sf), h: Math.round(c.h * sf) }
      })
    }
    ghiLog('cua-so: ' + (r.ok ? ds.length + ' cua so' : 'LOI lay danh sach') + ' trong ' + r.ms + 'ms')
    if (!r.ok || !ds.length) return
    danhSachCuaSo = ds
    for (const w of overlayWins) guiCuaSoChoOverlay(w)
  }).catch(() => {})
}

function guiCuaSoChoOverlay(win) {
  if (!danhSachCuaSo || win.isDestroyed() || !win._daKichHoat) return
  const m = manCache.find((x) => x.id === win._displayId)
  if (!m) return
  win.webContents.send('overlay:cua-so', { ds: danhSachCuaSo, man: { px: m.px, py: m.py, pw: m.pw, ph: m.ph, sf: m.sf } })
}

/** Renderer bao: nguoi dung BAM (khong keo) len mot cua so — rect phys cua cua so do. Thay cho drag-end. */
ipcMain.on('overlay:chon-cua-so', (e, rect) => {
  if (!rect || ![rect.x, rect.y, rect.w, rect.h].every(Number.isFinite)) return
  if (dragTimer) { clearInterval(dragTimer); dragTimer = null }
  dragAnchor = null
  const kep = chonCuaSo.kepVaoMan(rect, manCache)
  ghiLog('chon-cua-so rect=' + JSON.stringify(rect) + (kep ? ' kep=' + JSON.stringify(kep) : ' -> huy (ngoai man / qua nho)'))
  if (!kep) { closeOverlay(); return }
  chotVung(kep, e.sender.id)
})

/* Nho vung cuoi: luc CHOT (keo / bam cua so) va luc XONG (sau khi anh chinh khung bang tay nam) — lan XONG ghi de. */
function nhoVungCuoi(rect) {
  if (!rect || ![rect.x, rect.y, rect.w, rect.h].every(Number.isFinite)) return
  kho.ghiCauHinh({ vungCuoi: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h) } })
}
ipcMain.on('overlay:nho-vung', (e, r) => {
  // r = rect CUC BO (DIP) cua man gui; doi ve phys toan cuc bang man cua chinh nguoi gui
  if (!r || ![r.x, r.y, r.w, r.h].every(Number.isFinite)) return
  const shot = overlayShots.get(e.sender.id)
  const m = shot && manCache.find((x) => x.id === shot.display.id)
  if (!m) return
  nhoVungCuoi({ x: m.px + r.x * m.sf, y: m.py + r.y * m.sf, w: r.w * m.sf, h: r.h * m.sf })
})

/** Ap vung nap san vao overlay khi cua so can thiet da san sang (goi cuoi moi kichHoatOverlay). */
function thuApDungVungNapSan() {
  if (!vungNapSan || !overlayWins.length) return
  const r = vungNapSan
  const chua = manCache.find((m) => r.x >= m.px && r.y >= m.py && r.x + r.w <= m.px + m.pw && r.y + r.h <= m.py + m.ph)
  const win = chua ? overlayWins.find((w) => !w.isDestroyed() && w._displayId === chua.id) : overlayWins.find((w) => !w.isDestroyed())
  if (!win || !win._daKichHoat) return // chua toi luot cua so do — kichHoatOverlay sau se goi lai
  vungNapSan = null
  winGiuFocus = win
  ghiLog('chup-lai-vung ' + JSON.stringify(r))
  chotVung(r, win.webContents.id)
}

/** Chup lai vung lan truoc (menu khay / phim tat rieng). Khong co vung hop le thi bao + chup thuong. */
function chupLaiVungCuoi() {
  if (overlayWins.length || ghiHinh || cuon) return // dang chon vung / quay video / chup cuon: bo qua
  napManCache()
  const v = kho.docCauHinh().vungCuoi
  if (!chonCuaSo.vungConHopLe(v, manCache)) {
    // 06/11: chua co vung cu thi man chon vung MO LUON ngay duoi day, khong bao them (cau bao hien sau man chon la thua)
    ghiLog('chup-lai-vung: khong co vung hop le ' + JSON.stringify(v || null) + ' -> mo man chon vung')
    startCapture()
    return
  }
  startCapture({ vung: { x: v.x, y: v.y, w: v.w, h: v.h } })
}


/**
 * Chup TUNG man hinh -> mang { display, dataUrl, sf }. Moi man se co MOT overlay
 * rieng phu dung man do -> khoanh vung o man nao cung duoc (tu nhien nhu
 * Lightshot, anh Tien 25/08). Lam RIENG moi man (khong mot cua so khong lo vat
 * ngang) vi cua so vat qua nhieu man 4K DPI khac nhau khong phu het -> vap
 * 25/08 tren may 4K + man phu cua anh Tien.
 */
async function grabDisplaysList() {
  const displays = screen.getAllDisplays()
  // ☠️ MOI man goi getSources RIENG voi thumbnailSize = NATIVE cua man do.
  // Mot size chung thi man nho bi UPSCALE (do that 26/08: 2560x1441 tra ve
  // 3840x2160 — mo + sai co luu). Grab chay NEN (overlay da hien) nen cham hon
  // mot chut khong sao. Promise.all cho chay song song.
  // ☠️ 10/09: allSettled thay Promise.all — mot man getSources NEM loi thi
  //    truoc day CA hai man ve rong (Promise.all roi -> catch -> []). Nay man
  //    loi bi loai rieng + ghi run-log, man lanh van chup duoc.
  //    Test: AIO_TEST_GRAB_LOI=<displayId|all> ep nem loi (chi khi --dev/--selftest).
  const ketQua = await Promise.allSettled(displays.map(async (d) => {
    const sf = d.scaleFactor || 1
    const w = Math.round(d.size.width * sf), h = Math.round(d.size.height * sf)
    if ((IS_DEV || IS_SELFTEST) && process.env.AIO_TEST_GRAB_LOI &&
        (process.env.AIO_TEST_GRAB_LOI === 'all' || process.env.AIO_TEST_GRAB_LOI === String(d.id))) {
      throw new Error('AIO_TEST_GRAB_LOI ep loi man ' + d.id)
    }
    const sources = await desktopCapturer.getSources({
      types: ['screen'], thumbnailSize: { width: w, height: h }, fetchWindowIcons: false,
    })
    let src = sources.find((x) => String(x.display_id) === String(d.id))
    if (!src) { const idx = displays.findIndex((x) => x.id === d.id); src = sources[idx] || sources[0] }
    if (!src || !src.thumbnail || src.thumbnail.isEmpty()) return null
    const img = src.thumbnail
    // 14/09: nen dong bang JPEG q92 (37ms) thay PNG (642ms 4K — do that, khong phai
    // ~250ms nhu ghi 26/08; toPNG chay TREN LUONG CHINH nen "grab chay nen" la sai:
    // no chan ca fade lop mo). Anh co shape / vat man: renderer xin cat vung tu
    // `image` GOC qua aioshot://raw (PNG) luc bam Xong -> file luu van lossless.
    return { display: d, image: img, jpg: img.toJPEG(92), sf }
  }))
  const boSung = []
  ketQua.forEach((r, i) => {
    if (r.status === 'fulfilled') { if (r.value) boSung.push(r.value); return }
    ghiLog('LOI grab man ' + displays[i].id + ' (' + displays[i].bounds.width + 'x' + displays[i].bounds.height + '): ' + (r.reason && r.reason.message || r.reason))
  })
  return boSung
}


/* 0.5.0 OVERLAY TAO SAN (pool): tao + nap trang overlay cua MOI man luc app ranh (sau boot,
   sau moi luot chup, sau khi doi man). Bam phim -> chi show() -> overlay hien ~30 ms thay vi
   ~80-100 ms tao moi (do 15/09; truoc 0.5.0 con phai doi grab 400 ms). Pool lech cau hinh
   man (id/bounds/sf) hoac chua nap xong -> roi ve tao moi nhu cu. */
let poolWins = []
let poolKey = ''
let poolTimer = null
function khoaMan(displays) {
  return displays.map((d) => d.id + ':' + d.bounds.x + ',' + d.bounds.y + ',' + d.bounds.width + 'x' + d.bounds.height + '@' + (d.scaleFactor || 1)).join('|')
}
function huyPool() {
  for (const w of poolWins) { if (!w.isDestroyed()) w.destroy() }
  poolWins = []; poolKey = ''
}
function lenLichPool(ms) {
  if (poolTimer) clearTimeout(poolTimer)
  poolTimer = setTimeout(() => { poolTimer = null; taoPool() }, ms)
}
function taoPool() {
  if (process.env.AIO_POOL === '0') return // [do] doi chung: khong tao san
  if (overlayWins.length) { lenLichPool(500); return } // dang chup — de sau
  if (poolWins.length) return
  const displays = screen.getAllDisplays()
  if (!displays.length) return
  poolKey = khoaMan(displays)
  displays.forEach((disp) => {
    const win = taoCuaSoOverlay(disp)
    win._poolReady = false
    win.webContents.once('did-finish-load', () => {
      win._poolReady = true
      // origin gui som de renderer co goc; luc kich hoat gui lai init day du.
      if (!win.isDestroyed()) win.webContents.send('overlay:init', { origin: { x: disp.bounds.x, y: disp.bounds.y }, ...cauHinhOverlay() })
    })
    win.on('closed', () => { poolWins = poolWins.filter((w) => w !== win) })
    poolWins.push(win)
  })
}

/* Tao cua so overlay cho 1 man (chua show, chua init). Dung cho ca pool lan tao moi. */
function taoCuaSoOverlay(disp) {
  const b = disp.bounds
  const win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    frame: false, transparent: true, backgroundColor: '#00000000',
    alwaysOnTop: true, skipTaskbar: true, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, enableLargerThanScreen: true, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload-overlay.js'),
      contextIsolation: true, sandbox: false, backgroundThrottling: false,
    },
  })
  win._displayId = disp.id
  win._disp = disp
  /* ☠️ Windows KEP cua so non-resizable vao workArea (tru taskbar) NGAY tu
     luc tao: xin 2560x1440 chi duoc 2560x1392 (do that 31/08 tren may 2
     man). Overlay hut 48px day -> anh dong bang (co taskbar) bi nen doc
     ~3% -> taskbar trong anh noi ngay TREN taskbar that = "DOUBLE TASKBAR"
     (anh Tien 31/08 — chinh la bay 25/08 ngay truoc). setBounds lai mot
     lan la thoat kep: man chinh khop tuyet doi, man phu co the DU 1-2px
     do lam tron DPI (du = tran ra ngoai mep, vo hai; HUT moi nen anh). */
  win.setBounds(b)
  win.setAlwaysOnTop(true, 'screen-saver')
  moiDesktop(win, 'man chup') // 05/11: thieu dong nay thi man chup co the hien o desktop khac / sau app toan man hinh (so loi #22)
  // ☠️ LOAI overlay khoi anh chup (WDA_EXCLUDEFROMCAPTURE): grab chay SAU khi
  // overlay da hien -> khong co dong nay thi LOP MO 42% bi nuong vao anh ->
  // "ket qua hinh bi toi" (anh Tien 26/08). Co dong nay grab ra man hinh SACH.
  win.setContentProtection(true)
  win.loadFile(path.join(__dirname, 'overlay', 'index.html'))
  return win
}

/* Dua cua so overlay (da nap xong) vao luot chup: init + show + kiem hut + selftest. */
function kichHoatOverlay(win, disp, idx, sanSang) {
  if (win.isDestroyed()) return
  const b = disp.bounds
  const wcId = win.webContents.id
  const laSelftest = IS_SELFTEST && idx === 0
  // origin = goc DIP toan cuc cua man nay — renderer quy doi toa do toan cuc.
  win.webContents.send('overlay:init', {
    selftest: laSelftest, origin: { x: b.x, y: b.y },
    // [do] 14/09: selftest co SHAPE (duong cat anh goc aioshot://raw) / VAT 2 MAN (composite raw)
    testShape: laSelftest && process.env.AIO_TEST_SHAPE === '1',
    testComposite: laSelftest && process.env.AIO_TEST_COMPOSITE === '1',
    vungLam: { x: disp.workArea.x - disp.bounds.x, y: disp.workArea.y - disp.bounds.y, w: disp.workArea.width, h: disp.workArea.height },
    ghim: ghimXep.choOverlay(disp), // 29/12: co + cho trong hang -> hinh nem len bay toi DUNG cho cua so ghim se hien
    // vungLam: nem len: dap duoi thanh menu Mac / thanh tac vu dat tren
    ...cauHinhOverlay(), // lamMoKieu + anNut (nut an tren thanh cong cu) + kinhLup
  })
  // HIEN NGAY — cua so trong suot, thay man hinh that, lop mo fade vao (CSS).
  if (!win.isVisible()) { win.show(); (winGiuFocus && !winGiuFocus.isDestroyed() ? winGiuFocus : win).focus() }
  ghiLog('overlay hien ' + disp.id + (sanSang ? ' (san)' : ''))
  win._daKichHoat = true
  guiCuaSoChoOverlay(win)  // 05/11: danh sach cua so da ve truoc overlay nay -> gui ngay
  thuApDungVungNapSan()    // 05/11: chup lai vung lan truoc
  // Grab da xong truoc khi overlay nay nap (GRAB_TRUOC) -> gui lai frozen cho no.
  if (layersSanSang) {
    const item = layersSanSang.find((L) => L.x === b.x && L.y === b.y)
    const rec = overlayShots.get(wcId)
    if (item && rec && !rec.image) { const raw = rawStore.get(item.key); if (raw) { rec.image = raw; rec.sf = item.sf } }
    win.webContents.send('overlay:frozen', { layers: layersSanSang })
  }
  // Che do cu (AIO_GRAB_TRUOC=0): grab SAU khi overlay hien + lop mo toi xong.
  if (!GRAB_TRUOC) setTimeout(kickGrab, GRAB_TRE_MS)
  /* CHOT CHAN (31/08, sau khi bay 25/08 TAI DIEN thanh "double taskbar"):
     cua so HUT so voi man = anh dong bang bi nen = taskbar doi. Do that
     MOI lan mo — hut la ghi CANH BAO vao run-log, khoi doan mo lan sau. */
  setTimeout(() => {
    if (win.isDestroyed()) return
    const wb = win.getBounds()
    if (wb.width < b.width || wb.height < b.height) {
      ghiLog('CANH BAO overlay HUT man ' + disp.id + ': xin ' +
        b.width + 'x' + b.height + ' duoc ' + wb.width + 'x' + wb.height)
    }
  }, 200)
  if (laSelftest) setTimeout(() => saveCapture(win, 'selftest-overlay.png'), 900)
}

function openOverlays(displays) {
  const key = khoaMan(displays)
  const dungPool = poolWins.length === displays.length && poolKey === key &&
    poolWins.every((w) => !w.isDestroyed() && w._poolReady)
  if (!dungPool && poolWins.length) { ghiLog('pool overlay lech (' + (poolKey === key ? 'chua nap' : 'doi man') + ') -> tao moi'); huyPool() }
  displays.forEach((disp, idx) => {
    const win = dungPool ? poolWins.find((w) => w._displayId === disp.id) : taoCuaSoOverlay(disp)
    overlayWins.push(win)
    // ☠️ Nho wcId NGAY BAY GIO — 'closed' thi webContents da huy (vap 24-25/08).
    const wcId = win.webContents.id
    // image = null luc dau; grab xong (song song) moi dien vao de cat.
    overlayShots.set(wcId, { display: disp, sf: disp.scaleFactor || 1, image: null })
    win.on('closed', () => {
      overlayShots.delete(wcId)
      overlayWins = overlayWins.filter((w) => w !== win)
    })
    if (dungPool) kichHoatOverlay(win, disp, idx, true)
    else win.webContents.once('did-finish-load', () => kichHoatOverlay(win, disp, idx, false))
  })
  if (dungPool) { poolWins = []; poolKey = '' }
}

function closeOverlay() {
  // 04/10 (ECC soat): dong man chup GIUA luc dang keo (Esc khi con giu chuot) thi khong co 'overlay:drag-end' nao toi
  // -> hen gio 16 ms chay mai, va luot chup SAU nhan khung chon tinh tu diem neo CU truoc khi nguoi dung bam chuot.
  if (dragTimer) { clearInterval(dragTimer); dragTimer = null }
  dragAnchor = null
  dragOwnerId = null
  for (const w of overlayWins) { if (!w.isDestroyed()) w.close() }
  overlayWins = []
  pending = null
  cuaSoGen++; vungNapSan = null; danhSachCuaSo = null // 05/11: bo ket qua lay danh sach cua so cua luot chup nay
  frozenStore.clear(); rawStore.clear(); hutThat.xoa() // JPEG ~1MB + NativeImage goc ~32MB/man 4K — khong giu sau khi chup
  lenLichPool(400) // 0.5.0: tao san overlay cho luot sau
}

/* ---------------------------------------------------------------------- */
/* Overlay -> xac nhan vung chon -> tao cua so GHIM                        */
/* ---------------------------------------------------------------------- */

// Renderer gui { rect } (khong ve shape -> main cat full-res, net) HOAC
// { dataUrl } (co ve shape -> renderer da ghep san bang canvas).
/* 29/09 DOC CHU (phim 5 tren man khoanh vung): cat DUNG VUNG tu anh GOC (rawStore; raw chua ve thi cho toi 1,5 s roi
   dung JPEG dong bang), PHONG x2 khi man < 200% (do 29/09: anh thu 50% doc 51 dong, phong x2 doc 77 dong, "Offers and
   announcements" tu cut -> du), roi src/ocr.js. Ben goi (overlay) PHAI kiem ok. */
function daoNeuNenToi(img) {
  const s = img.getSize(), b = img.toBitmap() // BGRA
  let tong = 0, dem = 0
  for (let i = 0; i < b.length; i += 4 * 7) { tong += 0.114 * b[i] + 0.587 * b[i + 1] + 0.299 * b[i + 2]; dem++ }
  if (!dem || tong / dem >= 128) return { img, dao: false }
  for (let i = 0; i < b.length; i += 4) {
    const y = 255 - Math.round(0.114 * b[i] + 0.587 * b[i + 1] + 0.299 * b[i + 2])
    b[i] = b[i + 1] = b[i + 2] = y
  }
  return { img: nativeImage.createFromBitmap(b, { width: s.width, height: s.height }), dao: true }
}
ipcMain.handle('overlay:ocr', async (_e, q) => {
  const t0 = Date.now()
  try {
    let img = rawStore.get(q.key)
    for (let i = 0; (!img || img.isEmpty()) && i < 15; i++) { await new Promise((r) => setTimeout(r, 100)); img = rawStore.get(q.key) }
    if ((!img || img.isEmpty()) && frozenStore.get(q.key)) img = nativeImage.createFromBuffer(frozenStore.get(q.key))
    if (!img || img.isEmpty()) return { ok: false, loi: 'chua co anh goc' }
    const sz = img.getSize()
    const x = Math.max(0, Math.min(Math.round(q.x), sz.width - 1)), y = Math.max(0, Math.min(Math.round(q.y), sz.height - 1))
    const w = Math.max(1, Math.min(Math.round(q.w), sz.width - x)), h = Math.max(1, Math.min(Math.round(q.h), sz.height - y))
    let vung = img.crop({ x, y, width: w, height: h })
    // Bo doc (anh chot lai 29/09 16:1x "luon Tesseract"): Windows -> LUON Tesseract. Ban dau chon theo ngon ngu app,
    // nhung anh de app tieng Anh ma doc noi dung tieng Viet -> 2 lan bam 5 deu ra bo doc Windows, mat dau. Do tren doan
    // chuan 1.226 ky tu (nen toi kieu khung chat): Windows sai ~20%, Tesseract sai 0,2-0,7%. Mac: Apple Vision.
    // q.cach = nguoi dung bam nut doi bo doc tren bang.
    const cach = q.cach === 'tesseract' || q.cach === 'he-thong' ? q.cach
      : (process.platform === 'win32' ? 'tesseract' : 'he-thong')
    // Phong: bo doc he thong x2 khi man < 200%. Tesseract x1,5 chi khi man ~100% (thoi gian tang theo so diem anh:
    // vung 1447x666 = 0,9 s), tran 4,5 trieu diem anh.
    let k = cach === 'tesseract' ? ((q.sf || 1) < 1.2 ? 1.5 : 1) : ((q.sf || 1) >= 2 ? 1 : 2)
    k = Math.max(1, Math.min(k, 9000 / Math.max(w, h), Math.sqrt(4.5e6 / (w * h))))
    if (k > 1.05) vung = vung.resize({ width: Math.round(w * k), height: Math.round(h * k), quality: 'best' })
    // Nen TOI (chu sang) + Tesseract -> dao thanh chu toi nen sang, thang xam. Do 29/09: cung do dung (sai 0,2-0,7%)
    // ma nhanh gap doi (2,2-3,0 s -> 1,2-1,5 s) vi Tesseract khong phai tu thu dao mau.
    let dao = false
    if (cach === 'tesseract') { const d = daoNeuNenToi(vung); vung = d.img; dao = d.dao }
    const kq = await ocr.docChu(vung.toPNG(), cach)
    kq.daoMau = dao
    kq.coTheDoi = process.platform === 'win32' // Mac: Apple Vision doc duoc tieng Viet, khong can doi
    ghiLog('ocr ' + w + 'x' + h + ' x' + k.toFixed(2) + ' ' + cach + (dao ? ' dao-mau' : '') + ': ' + (kq.ok ? kq.dong.length + ' dong' : 'LOI ' + kq.loi) +
      ' bo doc=' + (kq.boDoc || '?') + ' doc ' + kq.ms + ' ms, tong ' + (Date.now() - t0) + ' ms')
    return kq
  } catch (err) {
    ghiLog('ocr LOI: ' + err.message)
    return { ok: false, loi: err.message }
  }
})
/* 05/11 CHE THONG MINH: cung nguon anh goc (rawStore) nhu phim 5, nhung tra TOA DO tung tu / dong (src/che-tm-main.js, Tesseract). */
ipcMain.handle('overlay:ocr-tu', async (_e, q) => {
  try {
    let img = rawStore.get(q.key)
    for (let i = 0; (!img || img.isEmpty()) && i < 15; i++) { await new Promise((r) => setTimeout(r, 100)); img = rawStore.get(q.key) }
    if ((!img || img.isEmpty()) && frozenStore.get(q.key)) img = nativeImage.createFromBuffer(frozenStore.get(q.key))
    if (!img || img.isEmpty()) return { ok: false, loi: 'chua co anh goc' }
    const kq = await cheTM.docVungTu(nativeImage, ocr, img, q)
    ghiLog('che-tm doc ' + Math.round(q.w) + 'x' + Math.round(q.h) + ': ' + (kq.ok ? kq.dong.length + ' dong' : 'LOI ' + kq.loi) + ' ' + kq.ms + ' ms')
    return kq
  } catch (err) {
    ghiLog('che-tm LOI: ' + err.message)
    return { ok: false, loi: err.message }
  }
})
ipcMain.on('overlay:copy-text', (_e, s) => { if (typeof s === 'string') clipboard.writeText(s) })

ipcMain.on('overlay:confirm', (e, payload) => {
  const shot = overlayShots.get(e.sender.id)
  ghiLog('confirm tu display=' + (shot && shot.display ? shot.display.id : '?') +
    ' kieu=' + (payload && payload.dataUrl ? 'dataUrl(' + payload.dataUrl.length + ')' : 'rect') +
    (payload && payload.rect ? ' rect=' + JSON.stringify(payload.rect) : ''))
  // 05/11: ham async goi khong await: loi nem ben trong truoc day bien mat, anh mat im lang
  handleConfirm(e.sender.id, payload).catch((err) => {
    ghiLog('LOI confirm: ' + ((err && err.stack) || err))
    baoNguoiDung(T('app.khongChupDuoc'))
  })
})

/* 04/10 (ECC soat): handleConfirm tung co 5 loi thoat IM LANG sau khi da dong man chup — nguoi dung bam Xong, man
   chup dong lai, khong co anh, khong log, khong thong bao. Nay moi loi thoat deu ghi log; 4 loi chac chan mat anh thi
   bao them "khong chup duoc". `chiGhiLog`: loi "khong con ban ghi cua man chup" KHONG bao — overlay.js khong chan gui
   Xong hai lan (Enter dup), lenh thu hai den sau khi luot dau da luu anh ma bao thi la BAO NHAM. */
function boLuotChup(lyDo, chiGhiLog) {
  ghiLog('LOI confirm: ' + lyDo + ' — bo luot chup')
  if (!chiGhiLog) baoNguoiDung(T('app.khongChupDuoc'))
}

/* 29/12 NEM LEN = GHIM: giu man chup (hinh vua bay dang nam dung cho ghim) cho toi khi cua so ghim that da hien roi moi dong, khong thi
   trong mot nhip. Moi loi thoat khac deu dong ngay; qua 1,2 giay thi dong bat ke. */
async function handleConfirm(wcId, payload) {
  const shot = overlayShots.get(wcId)
  let daDong = false
  const dongMan = () => { if (daDong) return; daDong = true; if (overlayWins.some((w) => !w.isDestroyed() && w.webContents.id === wcId)) closeOverlay() } // chi dong DUNG luot nay (Esc roi bam chup lai thi man moi khong bi dong oan)
  if (shot && shot.daXong) { ghiLog('confirm: lenh thu hai trong luc cho ghim hien -> bo qua'); return }
  const giu = !!(shot && payload && payload.nem && payload.nem.den === 'ghim' && (payload.dataUrl || payload.rect))
  soGhiAnh++
  if (!giu) { closeOverlay(); try { return await handleConfirmTrong(shot, wcId, payload, null) } finally { soGhiAnh-- } }
  shot.daXong = true
  const hen = setTimeout(dongMan, 1200)
  try { await handleConfirmTrong(shot, wcId, payload, dongMan) } finally { soGhiAnh--; clearTimeout(hen); dongMan() }
}
async function handleConfirmTrong(shot, wcId, payload, dongMan) {
  const display = shot && shot.display
  const sf = shot ? shot.sf : 1
  if (!display) { boLuotChup('khong con ban ghi cua man chup ' + wcId + ' (lenh Xong thu hai sau khi man chup da dong?)', true); return }
  if (!payload) { boLuotChup('khong co du lieu vung chon'); return }
  if (payload.khongCoNen) { boLuotChup('co net ve ma khong co anh nen'); return }
  if (payload.thieuMan) baoNguoiDung(T('app.thieuMan')) // vung vat nhieu man ma mot man khong co anh: chi con phan man nay

  // 28/09: dang bat Multi-Shot Storyboard (nut/phim S tren khung chon) -> QUAY 3 GIAY vung nay thay vi chup 1 tam.
  if (payload.storyboard && payload.rect) { quay3Giay(display, sf, payload.rect); return }
  // 01/10: nut Quay / phim R tren khung chon -> QUAY VIDEO vung nay toi khi bam Dung (MP4, khay video rieng).
  // ☠️ Ham async goi khong await: loi nem ben trong KHONG len uncaughtException (quy tac 1 trong CLAUDE.md app) ->
  //    phai .catch, khong thi `ghiHinh` ket mai va phim tat chup chet toi khi mo lai app.
  //    01/10 10:4x anh chot: quay LUON co tieng may (tham so thu 3 = true); chon co / khong tieng nam trong Khay video.
  if (payload.quay && payload.rect) { batDauGhiHinh(display, payload.rect, true).catch(huyGhiHinhLoi); return }
  // 06/10: nut Chup cuon / phim 9 -> chup lien tuc vung nay trong luc nguoi dung tu lan chuot, ghep thanh MOT anh dai.
  // 06/10 ECC soat: loi o day truoc chi ghi log -> nguoi dung khoanh vung, cuon xong ma khong thay gi. Nay bao ra.
  if (payload.cuon && payload.rect) { chupCuon(display, sf, payload.rect).catch((e) => {
    ghiLog('chup-cuon LOI: ' + ((e && e.stack) || e)); if (cuon && cuon.vien) { try { cuon.vien.dong() } catch (err) {} } cuon = null
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongChupDuoc') }).show()
  }); return }

  let cropped

  // Truong hop CO VE SHAPE: renderer da ghep (crop + shape) roi gui dataURL.
  if (payload.dataUrl) {
    try { cropped = nativeImage.createFromDataURL(payload.dataUrl) } catch (e) { cropped = null }
    if (!cropped || cropped.isEmpty()) { boLuotChup('anh da ve gui len bi rong (' + payload.dataUrl.length + ' ky tu)'); return }
  } else {
    // Khong ve shape: cat tu anh GOC full-res (net khong mat).
    const rect = payload.rect
    if (!rect) { boLuotChup('khong co vung chon lan anh da ve'); return }
    // Anh dong bang co the CHUA grab xong (chon nhanh hon ~0,5s). Cho.
    let image = shot.image
    if (!image) {
      if (!grabPromise) kickGrab()
      const list = grabPromise ? await grabPromise : []
      const item = list.find((x) => x.display.id === display.id)
      image = item && item.image
    }
    if (!image) {
      // ☠️ 10/09: man nay khong co anh (grab man do loi) -> bao, dung return trang.
      ghiLog('LOI confirm: man ' + display.id + ' khong co anh grab — bo luot chup')
      baoNguoiDung(T('app.khongChupDuoc'))
      return
    }
    // ☠️ Quy doi theo kich thuoc anh THAT (desktopCapturer co the tra anh khong
    // dung co native) — k = anh-that / (DIP man * sf).
    const isz = image.getSize()
    const kx = isz.width / (display.bounds.width * sf)
    const ky = isz.height / (display.bounds.height * sf)
    const cx = Math.max(0, Math.round(rect.x * sf * kx))
    const cy = Math.max(0, Math.round(rect.y * sf * ky))
    const cw = Math.max(1, Math.round(rect.w * sf * kx))
    const ch = Math.max(1, Math.round(rect.h * sf * ky))
    try {
      cropped = image.crop({ x: cx, y: cy, width: cw, height: ch })
    } catch (err) {
      boLuotChup('cat vung ' + cw + 'x' + ch + ' tai ' + cx + ',' + cy + ' loi: ' + (err && err.message || err))
      return
    }
    if (!cropped || cropped.isEmpty()) { boLuotChup('vung cat ' + cw + 'x' + ch + ' tai ' + cx + ',' + cy + ' ra anh rong'); return }
  }

  // 29/12 nem len: ghim NGAY tu anh trong RAM, luu file sau (luu + ma hoa mat 0,1-0,4 giay). File xong thi gan vao tam ghim.
  let recGhim = null, choHienGhim = null, xongFile = null
  if (payload.nem && payload.nem.den === 'ghim') {
    try {
      recGhim = ghimAnh(cropped, null, { man: display, moi: true, hieuUng: 'dap', choFile: new Promise((r) => { xongFile = r }) })
      ghiLog('nem -> ghim ' + recGhim.dipW + 'x' + recGhim.dipH)
      choHienGhim = recGhim.daHien.then(() => { if (dongMan) dongMan() })
    } catch (err) { recGhim = null; ghiLog('LOI nem ghim: ' + ((err && err.stack) || err)) }
  }

  // 0) Ctrl+C: copy vao clipboard luon (them, ngoai Enter/nut check) — anh Tien
  //    25/08. Van vao khay binh thuong o duoi.
  // 06/11: bam Xong cung chep (mac dinh BAT, tat trong Cai dat): MOT cho kiem cau hinh = tuChepMod.nenChep
  if (tuChepMod.nenChep(payload, kho.docCauHinh())) { try { clipboard.writeImage(cropped) } catch (e) {} }

  // 29/12: ma hoa JPEG / PNG chay ngay tren luong chinh, chen vao giua luc cua so ghim dang nap thi hinh hien tre -> doi no hien da
  if (recGhim) await Promise.race([choHienGhim, cho(700)])
  // 1) Luu file THAT tren dia truoc — tat app khong mat anh. Dinh dang theo
  //    cai dat nguoi dung (JPEG/PNG + chat luong).
  const filePath = await kho.luuAnhDoi(cropped, layDinhDangAnh()) // 06/11: co the la WebP (ma hoa bat dong bo); that bai thi tu luu JPEG
  const _sz = cropped.getSize()
  if (recGhim && filePath) recGhim.filePath = filePath
  if (filePath && payload.lop) ghiLopSuaCuaAnh(filePath, payload.lop, 'chup') // 06/11: luu kem cac net de mo lai sua tiep (anh da luu xong, loi o day khong mat anh)
  if (xongFile) xongFile() // lop sua cung da ghi xong: tam ghim gio moi hoi lop sua
  if (!filePath) {
    // ☠️ 10/09: luuAnh tra null (o day / mat quyen / thu muc hong). Truoc day
    //    path.basename(null) nem TypeError trong ham async khong await ->
    //    unhandled rejection: main KHONG vang (do that Electron 43) nhung anh
    //    MAT IM LANG: khong vao khay, khong log, khong bao. Nay: bao han +
    //    giu anh trong clipboard + van vao khay (khay giu anh trong RAM, keo
    //    ra ngoai tu khoa vi khong co filePath).
    ghiLog('LOI luu anh: khong ghi duoc vao ' + kho.thuMucAnh() + ' ' + _sz.width + 'x' + _sz.height)
    // da ghim va nguoi dung da tu chep tu tam ghim (co the vua che) thi KHONG de anh chua che len clipboard
    if (!recGhim || !recGhim.daChep) try { clipboard.writeImage(recGhim ? recGhim.image : cropped) } catch (e) {}
    baoNguoiDung(T('app.khongLuuDuoc').replace('{thuMuc}', kho.thuMucAnh()))
  } else {
    ghiLog('luu ' + path.basename(filePath) + ' ' + _sz.width + 'x' + _sz.height + (kho.lanCuoi().lui ? ' (' + kho.lanCuoi().lui + ')' : ''))
  }
  // 2) Vao khay (cho gom moi tam da chup). Khay tu hien len.
  //    ☠️ Anh Tien chot 25/08: chup xong CHI vao khay, KHONG bung anh ghim noi.
  //    Muon ghim len man hinh thi bam thumbnail trong khay (shelf:pin van con).
  const gap = !!recGhim // 29/12 anh: ghim thang tu man chup thi khay khong bung ra, tu gap ve nut tron
  if (recGhim) cropped = recGhim.image // cung MOT doi tuong anh voi tam ghim: anh chua luu duoc thi khay va ghim nhan ra nhau, che o ghim la khay doi theo
  try { shelfAdd(cropped, filePath, gap) } catch (err) {
    // 05/11: file da luu ma khay hong (vd tao anh nho loi) -> thu lai bang anh doc tu file; van hong thi BAO, khong im lang
    ghiLog('LOI khay: them anh loi: ' + ((err && err.stack) || err))
    try { shelfAdd(filePath ? nativeImage.createFromPath(filePath) : cropped, filePath, gap) } catch (e2) {
      ghiLog('LOI khay: thu lai van loi: ' + ((e2 && e2.message) || e2))
      baoNguoiDung(T('khay.khongThemDuoc'))
    }
  }

  // 06/11: tu dat ten theo noi dung (mac dinh TAT). Xep hang doc chu NEN; tam chup (DIP toan cuc) de tra ten ung dung nguon neu mau co {app}.
  if (filePath) {
    let tam = null
    try { if (payload.rect && display && display.bounds) tam = { x: display.bounds.x + payload.rect.x + payload.rect.w / 2, y: display.bounds.y + payload.rect.y + payload.rect.h / 2 } } catch (e) {}
    tuDatTen.xepHang(filePath, { tam })
  }

  // 28/12: manh hinh duoc nem -> anh da luu + vao khay xong moi dua toi noi
  if (recGhim) { await Promise.race([choHienGhim, cho(3000)]); khayThu.veNut('ghim thang') } else if (payload.nem && payload.nem.den) { try { denNoiNem(payload.nem, cropped, filePath, display) } catch (err) { ghiLog('LOI nem: ' + ((err && err.stack) || err)); baoNguoiDung(T('app.nemHong')) } }

  // [selftest] Van chay duong GHIM de kiem (that: bam thumbnail se goi ham nay).
  // Khoi selftest o day cung lo chup selftest-pin/shelf.png + thoat app.
  if (IS_SELFTEST) {
    const sz = cropped.getSize()
    createPinWindow(cropped, 100, 100, sz.width, sz.height, filePath)
  }
}

ipcMain.on('overlay:cancel', () => { ghiLog('cancel'); closeOverlay() })

/* ---------------------------------------------------------------------- */
/* KEO CUA SO — dung chung cho khay va cua so ghim                         */
/* ---------------------------------------------------------------------- */

/* ☠️ VAP 24/08 — anh Tien: *"drag cai khay la cang keo no tu scale to ra"*.
   Do that (`--selftest-drag`): 380x128 -> 384x252, moi buoc keo CAO THEM 1px.

   Goc: man hinh chinh chay DPI 1.25. Cach cu moi buoc lai `getPosition()` roi
   `setPosition()` — moi vong la mot lan doi DIP <-> pixel that, va SAI SO LAM
   TRON CONG DON vao kich thuoc.

   Chua: NEO bounds MOT LAN luc bat dau keo. Moi buoc tinh vi tri TUYET DOI tu
   neo do va `setBounds` co khai bao width/height — sai so khong con cho de
   tich luy. Tuyet doi KHONG doc lai `getPosition()` giua chung. */

/** webContents.id -> bounds luc bat dau keo. */
const dragAnchors = new Map()

function batDauKeo(win, wcId) {
  if (!win || win.isDestroyed()) return
  dragAnchors.set(wcId, win.getBounds())
}

function keoDen(win, wcId, tongDx, tongDy) {
  if (!win || win.isDestroyed()) return
  const neo = dragAnchors.get(wcId)
  if (!neo) return
  win.setBounds({
    x: neo.x + Math.round(tongDx),
    y: neo.y + Math.round(tongDy),
    width: neo.width,   // khoa cung — khong cho phinh
    height: neo.height,
  })
}

function ketThucKeo(wcId) {
  dragAnchors.delete(wcId)
}

/* ---------------------------------------------------------------------- */
/* Cua so GHIM (sticky)                                                    */
/* ---------------------------------------------------------------------- */

const PIN_PAD = 12 // le trong suot quanh anh de co bong + goc bo tron

/* 29/12 ANH GHIM XEP HANG + TO NHO (anh dat hang 29/12): moi luat o src/ghim-xep.js va src/xep-ghim.js. */
const ghimXep = taoGhimXep({
  screen, pins, PAD: PIN_PAD, ghiLog,
  docCauHinh: () => kho.docCauHinh(),
  vatCan: vatCanGhim,
  lenTren: (w) => { try { w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop() } catch (e) {} },
})
ghimXep.dangKy(ipcMain)
/** Cho anh ghim khong duoc de len: nut tron (luon chua san cho no) + khay anh dang mo. moi = khay sap gap lai nen khong tinh khay. */
function vatCanGhim(man, moi) {
  const kh = shelfWin && !shelfWin.isDestroyed() ? shelfWin.getBounds() : null
  if ((kh ? screen.getDisplayMatching(kh) : screen.getPrimaryDisplay()).id !== man.id) return []
  const ra = [khayThu.oNut(man.workArea)]
  if (!moi && kh && shelfWin.isVisible() && khayThu.trangThai() === 'mo') ra.push({ x: kh.x, y: kh.y, w: kh.width, h: kh.height })
  return ra
}
/** Ghim mot anh vao cuoi hang o goc man. them = { man, moi, hieuUng, tu: o anh trong khay (DIP toan cuc) de bay ra, choFile }. */
function ghimAnh(image, filePath, them) {
  them = them || {}
  const man = them.man || screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
  if (them.moi) { const s = image.getSize(); image = nativeImage.createFromBitmap(image.toBitmap(), s) } // manh cat tu man chup giu ca khung ~32 MB (so loi #19): tach ra ban rieng
  const o = ghimXep.choMoi(image, man, !!them.moi)
  let toi = null
  const bay = them.tu && khayThu.trangThai() === 'mo' ? new Promise((r) => { toi = r }) : null
  const rec = createPinWindow(image, o.x, o.y, o.w, o.h, filePath, { man, hieuUng: bay ? 'dap' : (them.hieuUng || 'no'), bay, choFile: them.choFile })
  if (bay) {
    const rong = Math.max(1, Math.min(image.getSize().width, Math.round(o.w * (man.scaleFactor || 1))))
    khayThu.bay({ anh: image.resize({ width: rong, quality: 'good' }).toDataURL(), tu: them.tu, den: o, wa: man.workArea,
      toi: () => { toi(); return Promise.race([rec.daHien, cho(700)]) } }).catch((e) => ghiLog('ghim bay LOI: ' + ((e && e.message) || e))).then(() => toi())
  }
  return rec
}
ipcMain.on('pin:san-sang', (e) => { const rec = pins.get(e.sender.id); if (rec && rec.trangXong) rec.trangXong() })

function createPinWindow(image, screenX, screenY, dipW, dipH, filePath, them) {
  /* 06/10 anh: "bấm vào xem ảnh nó không có nút tắt" + "1 tấm dài thòng ở desktop". Anh chup cuon 785x2735 DIP: Windows kep
     cua so con 812x1394 (run-log 12:42) trong khi noi dung cao 2735 -> thanh co nut tat nam NGOAI man, khong dong duoc.
     Anh lon hon vung lam viec cua man thi HIEN THU NHO cho vua man (anh that khong doi: pin.js xuat theo ti le anh that /
     kich thuoc hien, da co san) va dat cua so nam tron trong man. */
  try {
    const wa = screen.getDisplayNearestPoint({ x: Math.round(screenX), y: Math.round(screenY) }).workArea
    const maxW = wa.width - PIN_PAD * 2 - 16, maxH = wa.height - PIN_PAD * 2 - 16
    const k = Math.min(1, maxW / dipW, maxH / dipH)
    if (k < 1) {
      const w0 = dipW, h0 = dipH
      dipW = Math.max(40, Math.round(dipW * k)); dipH = Math.max(40, Math.round(dipH * k))
      screenX = Math.min(Math.max(screenX, wa.x + PIN_PAD + 8), wa.x + wa.width - dipW - PIN_PAD - 8)
      screenY = Math.min(Math.max(screenY, wa.y + PIN_PAD + 8), wa.y + wa.height - dipH - PIN_PAD - 8)
      ghiLog('pin thu nho cho vua man: ' + w0 + 'x' + h0 + ' -> ' + dipW + 'x' + dipH + ' (vung lam viec ' + wa.width + 'x' + wa.height + ')')
    }
  } catch (e) { ghiLog('pin tinh co vua man LOI: ' + e.message) }
  const win = new BrowserWindow({
    x: screenX - PIN_PAD,
    y: screenY - PIN_PAD,
    width: dipW + PIN_PAD * 2,
    height: dipH + PIN_PAD * 2,
    frame: false, transparent: true, backgroundColor: '#00000000',
    alwaysOnTop: true, skipTaskbar: true, resizable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload-pin.js'),
      contextIsolation: true, sandbox: false,
    },
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setBounds({ x: screenX - PIN_PAD, y: screenY - PIN_PAD, width: dipW + PIN_PAD * 2, height: dipH + PIN_PAD * 2 }) // luc TAO, man ti le le tra cua so du 4 DIP (do 29/12 o 150 %), dat lai thi dung
  moiDesktop(win, 'anh ghim')

  const dataUrl = image.toDataURL()

  // ☠️ Nho `id` NGAY BAY GIO. Trong handler 'closed', `win.webContents` da bi
  // huy — doc `.id` tu no nem "Object has been destroyed" (vap 24/08).
  const wcId = win.webContents.id
  const rec = { image, filePath, win, dipW, dipH, wcId, choFile: (them && them.choFile) || null } // dipW/dipH: co HIEN tren man
  ghimXep.nhoMuc(rec)
  pins.set(wcId, rec)
  if (them && them.man) ghimXep.vaoHang(rec, them.man, { x: screenX, y: screenY, w: dipW, h: dipH })
  let baoHien = null
  rec.daHien = new Promise((r) => { baoHien = r }) // cua so da hien tren man (hoac da dong)
  const trangXong = new Promise((r) => { rec.trangXong = r }) // trang bao da giai ma + ve net xong: hien ra la co hinh ngay

  win.loadFile(path.join(__dirname, 'pin', 'index.html'))
  win.webContents.once('did-finish-load', () => {
    win.webContents.send('pin:data', { dataUrl: rec.image === image ? dataUrl : rec.image.toDataURL(), pad: PIN_PAD, w: rec.dipW, h: rec.dipH, ...(them ? ghimXep.tinCo(rec) : {}), ban: banCua(rec), hieuUng: (them && them.hieuUng) || '', lamMoKieu: kho.docCauHinh().lamMoKieu || 'mosaic', veTay: kho.docCauHinh().veTay === true, luuLopSua: kho.docCauHinh().luuLopSua !== false })
    const hien = () => { if (win.isDestroyed()) return; win.show(); win.webContents.send('pin:hien'); setTimeout(baoHien, 50) }
    if (!them) hien()
    else Promise.all([Promise.race([trangXong, cho(500)]), Promise.race([them.bay || Promise.resolve(), cho(2500)])]).then(hien)

    // Tu kiem: chup ghim + KHAY -> dong ghim (duong da lam sap app) -> thoat.
    if (IS_SELFTEST) {
      setTimeout(() => saveCapture(win, 'selftest-pin.png'), 1000)
      setTimeout(() => saveCapture(shelfWin, 'selftest-shelf.png'), 1300)
      setTimeout(() => { if (!win.isDestroyed()) win.close() }, 1700)
      setTimeout(() => forceQuit(), 2400)
    }
  })
  win.on('closed', () => { pins.delete(wcId); baoHien(); ghimXep.dong(rec) })
  return rec
}

ipcMain.on('pin:close', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w) w.close()
})

ipcMain.on('pin:copy', (e) => {
  const rec = pins.get(e.sender.id)
  if (rec && rec.image) { clipboard.writeImage(rec.anhCho || rec.image); rec.daChep = true } // anhCho: ban vua ve / vua che, dang ghi xuong dia
})

/* KEO-THA ra app khac: keo anh ghim -> tha file .png that vao Premiere / Zalo /
   Messenger... `startDrag` PHAI goi trong nhip dragstart that cua nguoi dung
   (renderer chan default roi goi sang day), va icon BAT BUOC khong rong. */
ipcMain.on('pin:start-drag', (e) => {
  const rec = pins.get(e.sender.id)
  if (!rec || !rec.filePath) return
  if (rec.anhCho) { ghiLog('ghim keo: file dang duoc ghi de, bo qua cu keo nay'); return } // file tren dia con la ban CHUA che
  try {
    const duong = kho.duongDanKeoAnToan(rec.filePath)
    if (duong !== rec.filePath) ghiLog('keo qua lien ket an toan: ' + duong)
    e.sender.startDrag({ file: duong, icon: rec.image.resize({ height: 96 }) })
  } catch (err) { if (IS_DEV) console.error('[shotandsave] pin startDrag loi', err) }
})

/* VE khung/mui ten len anh ghim (anh Tien 26/08): renderer ghep xong gui dataURL
   do phan giai THAT -> ghi de file (dung dinh dang cua chinh file do) + cap nhat
   anh trong bo nho (copy/keo-tha dung ban moi) + lam moi thumbnail khay. */
/* 04/10 (ECC soat): ban cu doi anh trong bo nho + thumbnail khay TRUOC roi moi ghi file, ghi hong chi co 1 dong log ->
   anh ghim + khay hien ban DA lam mo / da ve trong khi file keo di van la ban CU (chua mo), khong ai biet. Ghi thang
   vao file that nen hong giua chung la file cut. Nay: GHI FILE TRUOC, atomic (kho.ghiDeAnh); thanh cong roi moi doi
   anh trong bo nho + khay + lam moi lien ket .keo. Hong: tra anh ghim ve ban dang co trong file + HOP THOAI noi ro
   -> hinh tren man luon giong file se gui di. */
/* 29/12 SO BAN ANH THEO FILE: hai tam ghim cung mot file, tam luu sau ma ve tren ban CU thi ghi de mat net (ke ca o Che) cua tam truoc.
   Moi lan ghi xong duoc mot so moi, nho tam nao ghi; trang nhan so ban kem anh va gui lai luc luu. So nam theo FILE, khong theo tam ghim: tam da dong van bi chan. */
const banFile = new Map(); let soBan = 0 // khoa duong dan -> Map(id tam ghim -> so ban cua lan ghi cuoi)
const banCua = (rec) => { const m = rec.filePath && banFile.get(khoaDuongDan(rec.filePath)); return m ? Math.max(...m.values()) : 0 }
function duLieuPin(rec) {
  return { dataUrl: rec.image.toDataURL(), pad: PIN_PAD, w: rec.dipW, h: rec.dipH, ...ghimXep.tinCo(rec), ban: banCua(rec), lamMoKieu: kho.docCauHinh().lamMoKieu || 'mosaic' }
}
function hoanTacSuaPin(rec, lyDo) {
  ghiLog('pin ve-xong LOI (' + lyDo + ') -> tra anh ghim ve ban dang co trong file')
  const win = rec.win
  if (!win || win.isDestroyed()) { baoNguoiDung(T('pin.khongLuuSua') + (rec.filePath ? ': ' + path.basename(rec.filePath) : '')); return } // tam da dong ma luot luu cua no hong: van phai noi
  try {
    ghimXep.traVe(rec) // 06/11: da cat bot anh thi tra ca kich thuoc cua so
    win.webContents.send('pin:data', {
      dataUrl: rec.image.toDataURL(), pad: PIN_PAD, w: rec.dipW, h: rec.dipH, ...ghimXep.tinCo(rec), ban: banCua(rec),
      lamMoKieu: kho.docCauHinh().lamMoKieu || 'mosaic', veTay: kho.docCauHinh().veTay === true,
    })
  } catch (err) { ghiLog('pin hoan tac LOI: ' + err.message) }
  dialog.showMessageBox(win, {
    type: 'warning', title: 'AiO Shot & Save',
    message: T('pin.khongLuuSua'), detail: T('pin.khongLuuSuaCt'),
    buttons: [T('pin.daHieu')], defaultId: 0, noLink: true,
  }).catch((err) => ghiLog('pin hop thoai LOI: ' + err.message))
}

/* 05/11 CHE THONG MINH tren anh ghim: doc chu CA ANH hien tai (rec.image) kem toa do pixel anh that. */
ipcMain.handle('pin:ocr-tu', async (e, nenDataUrl) => {
  const rec = pins.get(e.sender.id)
  try {
    if (!rec || !rec.image || rec.image.isEmpty()) return { ok: false, loi: 'khong co anh' }
    /* 06/11 (soat dot 3, muc 7): dang cat bo / mo lai lop sua thi renderer gui nen DANG HIEN; gui ma khong doc duoc thi tu choi (khong roi ve anh cu). */
    let anhDoc = rec.image
    if (nenDataUrl != null) {
      const png = luatMain.pngTuDataUrl(nenDataUrl)
      const nen = png ? nativeImage.createFromBuffer(png) : null
      if (!nen || nen.isEmpty()) { ghiLog('che-tm ghim: nen renderer gui khong doc duoc'); return { ok: false, loi: 'khong doc duoc nen dang hien' } }
      anhDoc = nen
    }
    const sz = anhDoc.getSize()
    const kq = await cheTM.docAnhGhim(nativeImage, ocr, anhDoc, rec.dangVe ? rec.dangVe.w : rec.dipW) // toa do tra ve theo co DANG VE
    ghiLog('che-tm ghim ' + sz.width + 'x' + sz.height + ': ' + (kq.ok ? kq.dong.length + ' dong' : 'LOI ' + kq.loi) + ' ' + kq.ms + ' ms')
    return kq
  } catch (err) {
    ghiLog('che-tm ghim LOI: ' + err.message)
    return { ok: false, loi: err.message }
  }
})
/* 06/11 CAT BO KHUC GIUA ANH: renderer doi kich thuoc anh ghim (DIP). Cua so doi theo, giu goc tren-trai. */
function doiCoPin(rec, w, h) {
  const win = rec && rec.win
  if (!win || win.isDestroyed()) return
  const b = win.getBounds()
  win.setBounds({ x: b.x, y: b.y, width: Math.round(w) + PIN_PAD * 2, height: Math.round(h) + PIN_PAD * 2 })
}
ipcMain.on('pin:doi-co', (e, w, h) => {
  const rec = pins.get(e.sender.id)
  w = Math.round(Number(w)); h = Math.round(Number(h))
  if (!rec || !(w >= 8 && h >= 8 && w <= 20000 && h <= 20000)) return
  if (rec.dangVe) { ghimXep.doiCoVe(rec, w, h); return } // dang ve tren ban phong to: co hien giu nguyen toi khi thoat ve
  rec.dipW = w; rec.dipH = h
  doiCoPin(rec, w, h)
})
/* 06/11 LOP SUA: renderer anh ghim hoi (luc vao ve) xem anh nay co lop sua khong. Tra { shapes, dpr, dipW, dipH, sach: dataURL } hoac null. */
ipcMain.handle('pin:lop-doc', async (e) => {
  const rec = pins.get(e.sender.id)
  if (rec && rec.choFile) await rec.choFile // 29/12: tam vua nem len ghim TRUOC khi file luu xong
  if (!rec || !rec.filePath) return null
  await hangLuuPin.get(khoaDuongDan(rec.filePath)) // dang luu do: doi, khong thi tra lop CU va lan ve sau ghi de mat net vua luu
  const d = lopSua.doc(rec.filePath)
  if (!d) return null
  return { shapes: d.bang.shapes, dpr: d.bang.dpr, dipW: d.bang.dipW, dipH: d.bang.dipH, sach: 'data:image/png;base64,' + d.sach.toString('base64') }
})
/* Nguoi dung bam xoa ban sach: go ca lop sua cua anh nay (anh trong thu muc anh giu nguyen). */
ipcMain.handle('pin:lop-xoa', (e) => {
  const rec = pins.get(e.sender.id)
  if (!rec || !rec.filePath) return false
  const n = lopSua.xoa(rec.filePath)
  ghiLog('lop-sua: nguoi dung xoa ban sach cua ' + path.basename(rec.filePath) + ' (' + n + ' file)')
  return n > 0
})
/* Cong tac kieu ve tay: nho vao cau hinh, phat cho cac cua so dang mo. */
ipcMain.on('ve:dat-tay', (e, bat) => {
  const val = bat === true
  kho.ghiCauHinh({ veTay: val })
  phatCauHinhOverlay({ veTay: val })
  for (const [, rec] of pins) { if (rec.win && !rec.win.isDestroyed()) rec.win.webContents.send('pin:update-config', { veTay: val }) }
})
ipcMain.on('pin:save-edit', async (e, dataUrl, chep, lop, ban) => {
  const rec = pins.get(e.sender.id)
  if (!rec || !dataUrl) return
  let daVe = null
  try { daVe = nativeImage.createFromDataURL(dataUrl) } catch (err) { daVe = null }
  if (!daVe || daVe.isEmpty()) { hoanTacSuaPin(rec, 'anh ve rong'); return }
  if (chep) { clipboard.writeImage(daVe); rec.daChep = true } // Ctrl+C luc dang ve: chep ban da ve ngay, ghi file ben duoi co loi thi clipboard van la ban da che
  rec.dangLuu = (rec.dangLuu || 0) + 1 // tu day toi khi ghi xong: muc phong de tra ve khi hong (rec.muc) khong doi
  rec.anhCho = daVe // chep / lam dep trong luc nay phai dung ban vua ve
  const nap = rec.nap || 0 // lay TRUOC moi cho doi: doi ngon ngu xen vao giua thi luu xong gui lai anh
  /* 29/12 (ChatGPT soat): hai tam ghim cung mot file, luu sat nhau (WebP ma hoa lau): tam ghi sau dung anh dung tu ban CU, ghi de mat o Che cua
     tam ghi truoc. Nay luu cua cung file xep hang; den luot ma anh da bi tam KHAC doi thi KHONG ghi, tra ve ban moi va bao. */
  if (rec.choFile) await rec.choFile // vua nem len, file goc con dang luu: doi co duong dan roi moi ghi de, khong thi net ve chi nam tren man
  // `ban` = ban anh ma trang da dung de ve (gui kem pin:data): tam kia co the luu xong TRUOC khi lenh nay toi noi
  const la = Number.isInteger(ban) ? ban : banCua(rec), khoa = rec.filePath ? khoaDuongDan(rec.filePath) : 'ghim-' + e.sender.id
  const viec = (hangLuuPin.get(khoa) || Promise.resolve()).then(async () => {
    if ([...(banFile.get(khoa) || [])].some(([id, so]) => id !== rec.wcId && so > la)) { hoanTacSuaPin(rec, 'anh vua duoc sua o tam ghim khac'); return }
    await luuSuaPin(rec, daVe, lop)
    if ((rec.nap || 0) !== nap && rec.win && !rec.win.isDestroyed()) rec.win.webContents.send('pin:data', duLieuPin(rec)) // trang bi nap lai (doi ngon ngu) giua luc luu: gui ban MOI
  })
  const duoi = viec.catch(() => {}); hangLuuPin.set(khoa, duoi)
  duoi.then(() => { if (hangLuuPin.get(khoa) === duoi) hangLuuPin.delete(khoa) })
  soGhiAnh++ // thoat app giua chung thi doi ghi xong
  try { await viec } finally { soGhiAnh--; if (rec.anhCho === daVe) rec.anhCho = null; rec.dangLuu--; if (!rec.dangVe) ghimXep.nhoMuc(rec) }
})
const hangLuuPin = new Map() // duong dan file -> luot luu dang chay cuoi cung
async function luuSuaPin(rec, daVe, lop) {

  // Ghi de DUNG file cu, giu dinh dang theo duoi file (.png / .jpg). GHI TRUOC — thanh cong moi doi trang thai.
  if (rec.filePath) {
    let buf = null
    try {
      /* 06/11: ma hoa theo DUOI file (.png / .jpg / .webp); file .webp phai ghi lai dung WebP, khong bao gio ghi JPEG vao .webp.
         Ma hoa that bai -> buf null -> hoanTacSuaPin. */
      buf = await kho.maHoaTheoDuoi(rec.filePath, daVe, layDinhDangAnh())
    } catch (err) { buf = null }
    try { canvasKho.truocGhiDe(kho.thuMucAnh(), rec.filePath) } catch (err) {} // 06/11 Canvas: ghi nho ban noi trong khung TRUOC khi file goc doi ma (loi 2)
    const r = buf && buf.length ? kho.ghiDeAnh(rec.filePath, buf) : { ok: false, loi: 'khong ma hoa duoc anh' }
    if (!r.ok) {
      hoanTacSuaPin(rec, 'ghi file ' + path.basename(rec.filePath) + ': ' + r.loi + (r.giuTam ? ' (GIU ban sua o ' + path.basename(r.giuTam) + ')' : '') + (r.giuDuPhong ? ' (anh goc o ' + path.basename(r.giuDuPhong) + ')' : ''))
      return
    }
    { const k = khoaDuongDan(rec.filePath); if (!banFile.has(k)) banFile.set(k, new Map()); banFile.get(k).set(rec.wcId, ++soBan) }
    const n = kho.lamMoiKeo(rec.filePath) // file moi doi ten vao cho cu -> lien ket .keo (neu co) phai noi lai
    try { canvasKho.sauGhiDe(kho.thuMucAnh(), rec.filePath) } catch (err) {} // 06/11 Canvas: ban noi trong thu muc khung van giu anh CU CHUA CHE -> noi lai vao anh moi
    ghiLog('pin ve-xong ghi de ' + path.basename(rec.filePath) +
      (r.cach === 'ghi-thang' ? ' (GHI THANG vi khong doi ten duoc: ' + r.loiDoiTen + ')' : '') +
      (n ? ' (lam moi ' + n + ' lien ket keo)' : ''))
    if (lop && Array.isArray(lop.shapes)) ghiLopSuaCuaAnh(rec.filePath, lop, 'pin') // 06/11: sau khi file da ghi xong (dung luong moi)
    else lopSua.xoa(rec.filePath) // luu khong kem lop sua (ban cu): lop sua cu khong con khop anh nay
  }
  /* 29/12: co HIEN tren man do ghim-xep giu (trang bao qua pin:doi-co / pin:dong-ve); lop.dipW la co luc VE, co the to hon co hien. */

  // Doi anh trong bo nho cua anh ghim + cap nhat DUNG muc khay cua no (thumbnail + dung luong). 04/10: anh chua luu
  // duoc (filePath null) khop theo doi tuong anh; truoc day "null === null" khop moi muc chua luu (src/khay-muc.js).
  /* 06/11 (soat dot 2, muc 1): hai anh ghim cua CUNG MOT file. Cai kia giu anh cu -> luu cai kia se ghi de mat net Che vua luu.
     Doi anh trong bo nho cua cac ban ghim anh em va gui lai cho trang cua chung (net dang ve do dang van o tren). */
  const anhEm = banGhimCungAnh(pins.values(), rec, rec.image, (a, b) => !!a && !!b && khoaDuongDan(a) === khoaDuongDan(b))
  for (const em of anhEm) {
    const coCu = em.image.getSize()
    em.image = daVe
    ghimXep.doiAnh(em, coCu, daVe.getSize()) // 06/11: ghim kia da cat bot -> anh moi co kich thuoc moi; 29/12: moi tam giu ti le phong rieng
    if (!em.dangVe) ghimXep.nhoMuc(em)
    try { if (em.win && !em.win.isDestroyed()) em.win.webContents.send('pin:data', duLieuPin(em)) } catch (err) { ghiLog('pin dong bo anh em LOI: ' + err.message) }
  }
  if (anhEm.length) ghiLog('pin ve-xong: dong bo ' + anhEm.length + ' anh ghim cung file')
  for (const it of apDungSuaVaoKhay(shelfItems.values(), rec, daVe, thumbKhay)) {
    let kb = 0
    try { kb = Math.round(fs.statSync(it.filePath).size / 1024) } catch (err) {}
    if (shelfWin && !shelfWin.isDestroyed()) {
      shelfWin.webContents.send('shelf:update', { id: it.id, thumb: it.thumb, w: it.w, h: it.h, kb })
    }
  }
  ghimXep.baoCo(rec) // 29/12: anh vua cat bot -> co luc ve lan sau tinh theo anh MOI (rec.image da doi trong apDungSuaVaoKhay)
  khayThu.capNhatNut() // 06/11 (muc 5): khay dang la nut tron thi mat nut cung doi theo anh da che
}

/* 05/11: LAM DEP ANH — cua so rieng (src/lamdep/), luu FILE MOI canh anh goc, khong ghi de. */
const lamDep = require('./lamdep-main').khoiTao({
  ipcMain, BrowserWindow, nativeImage, clipboard, screen,
  thuMucAnh: () => kho.baoDamThuMuc(kho.thuMucAnh()),
  ghiLog: (m) => ghiLog(m),
  icon: path.join(__dirname, '..', 'assets', 'app.ico'),
})
ipcMain.on('pin:lam-dep', (e) => {
  const rec = pins.get(e.sender.id)
  if (rec && rec.image) lamDep.mo({ image: rec.anhCho || rec.image, filePath: rec.filePath })
})

ipcMain.on('pin:opacity', (e, value) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w) w.setOpacity(Math.max(0.2, Math.min(1, value)))
})

ipcMain.on('pin:drag-start', (e) => {
  const rec = pins.get(e.sender.id); if (rec) ghimXep.keoBat(rec)
  batDauKeo(BrowserWindow.fromWebContents(e.sender), e.sender.id)
})
ipcMain.on('pin:drag-to', (e, tongDx, tongDy) => {
  keoDen(BrowserWindow.fromWebContents(e.sender), e.sender.id, tongDx, tongDy)
  const rec = pins.get(e.sender.id); if (rec) ghimXep.keoDang(rec)
})
ipcMain.on('pin:drag-end', (e) => { ketThucKeo(e.sender.id); const rec = pins.get(e.sender.id); if (rec) ghimXep.keoXong(rec) })
/* 14/09: chan doan "khong ve duoc tren anh ghim" — renderer pin gui tung buoc
   (phim / vao che do ve / chuot bam roi vao dau) de doc run-log thay vi doan. */
ipcMain.on('pin:log', (e, m) => ghiLog('[pin ' + e.sender.id + '] ' + m))

/* ---------------------------------------------------------------------- */
/* KHAY ANH — cho gom moi tam da chup                                      */
/* ---------------------------------------------------------------------- */

const SHELF_W = 380
/* Thumbnail gui sang khay (14/09): o anh CO DINH (khay to = them hang/cot), JPEG q88
   320px cao (~30-60KB/anh). Truoc 128px PNG: mo khi o dọc rong. Anh nho hon thi giu nguyen. */
const THUMB_H = 320 /* o co dinh: ngang 64 DIP (96px thiet bi), doc cot toi da ~324 DIP -> 320 cao du net */
function thumbKhay(img) {
  const sz = img.getSize()
  // Anh DOC hien cao toi 340 DIP trong khay doc (15/09) -> thumb cao hon cho net (x1.5 DPR = 510px).
  const tran = sz.height > sz.width ? THUMB_H * 2 : THUMB_H
  const h = Math.min(tran, sz.height || tran)
  return 'data:image/jpeg;base64,' + img.resize({ height: h, quality: 'best' }).toJPEG(88).toString('base64')
}
/* 06/11: o giu cho cua anh WebP dang giai ma (1x1 xam, nhan theo o khay). */
const THUMB_CHO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const SHELF_H = 128
// Khay DOC (anh Tien 26/08): anh to hon (chiem ca be ngang), nhieu anh cuon DOC.
const SHELF_DOC_W = 252
const SHELF_DOC_H = 448

function kieuKhay() { return kho.docCauHinh().khayKieu === 'doc' ? 'doc' : 'ngang' }
/* Co NHO NHAT (san) cua khay = co mac dinh cu — anh Tien 14/09: "mac dinh nho
   hien tai on roi, khoa lai". */
function coKhayMin() {
  return kieuKhay() === 'doc' ? { w: SHELF_DOC_W, h: SHELF_DOC_H } : { w: SHELF_W, h: SHELF_H }
}
/* Co LON NHAT (tran) = 60% workArea cua MAN DANG CHUA KHAY (khong phai man chinh:
   may anh Tien man phu 2048x1152 logical nho hon man chinh 2560x1440, lay theo man
   chinh la khay tran khoi man phu — harness do-co-khay bat duoc 14/09). */
function coKhayMax() {
  const d = (shelfWin && !shelfWin.isDestroyed())
    ? screen.getDisplayMatching(shelfWin.getBounds())
    : screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
  const wa = d.workArea
  return { w: Math.round(wa.width * 0.6), h: Math.round(wa.height * 0.6) }
}
/* Co khay dang dung: lay tu config `khayCo[kieu]` (nguoi dung da keo to), kep
   trong [san, tran]; chua co thi = san. Luu RIENG tung kieu doc/ngang. */
function coKhay() {
  const min = coKhayMin(), max = coKhayMax()
  const luu = (kho.docCauHinh().khayCo || {})[kieuKhay()]
  const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)))
  if (luu && Number.isFinite(luu.w) && Number.isFinite(luu.h)) {
    return { w: kep(luu.w, min.w, max.w), h: kep(luu.h, min.h, max.h) }
  }
  return { w: min.w, h: min.h }
}
const SHELF_MARGIN = 16 // cach mep man hinh khi lan dau

/** Vi tri mo khay: lay tu cau hinh, khong co thi goc phai duoi man hinh chinh. */
function viTriKhay() {
  const luu = kho.docCauHinh().viTriKhay
  if (luu && Number.isFinite(luu.x) && Number.isFinite(luu.y) && trongManHinh(luu)) {
    return luu
  }
  const wa = screen.getPrimaryDisplay().workArea
  return {
    x: wa.x + wa.width - coKhay().w - SHELF_MARGIN,
    y: wa.y + wa.height - coKhay().h - SHELF_MARGIN,
  }
}

/** Vi tri da luu co con nam tren mot man hinh nao khong (thao man hinh phu). */
function trongManHinh(p) {
  return screen.getAllDisplays().some((d) => {
    const b = d.workArea
    return p.x < b.x + b.width && p.x + coKhay().w > b.x &&
           p.y < b.y + b.height && p.y + coKhay().h > b.y
  })
}

let daNapAnhGanNhat = false

function layDanhSachAnhGanNhat(soLuong) {
  if (!soLuong || soLuong <= 0) return []
  try {
    const dir = kho.thuMucAnh()
    if (!fs.existsSync(dir)) return []
    const files = fs.readdirSync(dir)
      // 29/09 anh chot "tach han": file dai Storyboard KHONG vao khay anh thuong (dai nam o khay Storyboard)
      .filter((f) => kho.laFileAnh(f) && !f.startsWith('.') && !f.startsWith('shotandsave-storyboard-')) // 06/11: co ca .webp
      .map((f) => {
        const full = path.join(dir, f)
        let mtime = 0
        try { mtime = fs.statSync(full).mtimeMs } catch (e) {}
        return { name: f, path: full, mtime }
      })
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, soLuong)
    return files
  } catch (err) {
    ghiLog('layDanhSachAnhGanNhat loi: ' + err.message)
    return []
  }
}

/* ☠️ 27/09 (0.6.5, Claude ra soat ban Gemini): lan chup DAU sau khi mo app, shelfAdd() goi
   ensureShelf() -> ham nay quet thu muc SAU khi anh moi da luu -> nap luon anh do, roi shelfAdd
   them no lan nua = anh vua chup hien 2 lan trong khay. Nay shelfAdd goi truoc voi `boQua` =
   file vua luu; so khop theo duong dan chuan hoa (Windows khong phan biet hoa thuong). */
const khoaDuongDan = (p) => {
  const r = path.resolve(String(p || ''))
  return process.platform === 'win32' ? r.toLowerCase() : r
}
function napAnhGanNhatVaoKhay(boQua) {
  if (daNapAnhGanNhat) return
  daNapAnhGanNhat = true
  const c = kho.docCauHinh()
  const soLuong = typeof c.khaySoAnh === 'number' ? c.khaySoAnh : 5
  if (soLuong <= 0) return

  const khoaBoQua = boQua ? khoaDuongDan(boQua) : ''
  const files = layDanhSachAnhGanNhat(soLuong + (khoaBoQua ? 1 : 0))
    .filter((f) => !khoaBoQua || khoaDuongDan(f.path) !== khoaBoQua)
    .slice(0, soLuong)
  if (!files.length) return

  // Xep theo thu tu thoi gian cu truoc -> moi sau de gan so thu tu #1, #2...
  const filesChrono = files.reverse()
  /* 04/10: chi giu anh nho, anh goc doc lai tu file khi ghim. 06/11: WebP (nativeImage khong doc duoc) giu cho truoc, giai ma sau
     qua cua so an roi thay thumbnail bang 'shelf:update' (xem napDanhSach trong src/khay-muc.js). */
  napDanhSach(filesChrono, {
    nativeImage, taoAnhNho: thumbKhay, thumbCho: THUMB_CHO,
    layId: () => ++shelfSeq,
    themMuc: (m) => shelfItems.set(m.id, m),
    kichThuocWebp: (p) => kho.kichThuocWebp(p),
    docAnhFile: (p) => kho.docAnhFile(p),
    khiXong: (m) => {
      if (!shelfItems.has(m.id)) return
      let kb = 0
      try { kb = Math.round(fs.statSync(m.filePath).size / 1024) } catch (e) {}
      if (shelfWin && !shelfWin.isDestroyed()) shelfWin.webContents.send('shelf:update', { id: m.id, thumb: m.thumb, w: m.w, h: m.h, kb })
    },
    khiLoi: (m) => {
      ghiLog('khay: khong giai ma duoc ' + path.basename(m.filePath || '?') + ' -> bo khoi khay')
      shelfItems.delete(m.id)
      if (shelfWin && !shelfWin.isDestroyed()) shelfWin.webContents.send('shelf:removed', m.id)
    },
  }).catch(() => {})
  ghiLog('tu dong nap ' + shelfItems.size + ' anh gan nhat vao khay')
}

let khayHoiPhuc = null
function ensureShelf() {
  napAnhGanNhatVaoKhay()
  if (shelfWin && !shelfWin.isDestroyed()) {
    // 06/11 (muc 2): cua so con nhung tien trinh ve da chet -> nap lai, khong dung tiep trang hong
    if (shelfWin.webContents.isCrashed()) { ghiLog('khay: ensureShelf thay trang khay da chet'); khayHoiPhuc && khayHoiPhuc.napLai('ensureShelf: trang chet') }
    return shelfWin
  }

  const pos = viTriKhay()
  const co = coKhay()
  shelfWin = new BrowserWindow({
    x: pos.x, y: pos.y, width: co.w, height: co.h,
    frame: false, transparent: true, backgroundColor: '#00000000',
    alwaysOnTop: true, skipTaskbar: true, resizable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    hasShadow: false, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload-shelf.js'),
      contextIsolation: true, sandbox: false,
      /* 04/10 Mac (anh: "animation o goc khi bam mo ra bi giat, khong muot nhu ban Windows"): cua so khay vua duoc HIEN lai
         sau khi an thi trang bi ham ve — do bang khay-bung-that.cjs: hien roi bung ngay = 3 / 6 / 13 khung trong ~0,5 giay;
         cua so van hien = 25 / 25 / 24; tat ham = 24 / 23 / 24 / 24. Trang khay khong co vong ve nao chay lien tuc nen
         tat ham khong ton CPU luc khay an.
         ☠️ 08/10 CHI macOS. Tren Windows, cua so trong suot hien bang showInactive() ma tat ham ve thi KHONG NHAN CU BAM NAO
         (do bang 2 cua so that canh nhau, cung bo tuy chon, bam chuot gia lap dung tam: tat ham 0/2 cu bam, de mac dinh 2/2;
         anh bao "khay thu ve goc, bam khong mo ra"). Windows giu mac dinh nhu ban anh dung tu 01/10. Xem them src/khay-thu.js. */
      backgroundThrottling: process.platform !== 'darwin',
    },
  })
  shelfWin.setAlwaysOnTop(true, 'screen-saver')
  moiDesktop(shelfWin, 'khay anh')
  shelfWin.loadFile(path.join(__dirname, 'shelf', 'index.html'))
  // on, khong once: doi ngon ngu nap lai trang khay, danh sach phai gui lai (05/11 soat: truoc day khay trang tron)
  // 06/11: gan bo hoi phuc (render-process-gone / unresponsive) + gui lai DU danh sach moi lan trang nap xong
  khayHoiPhuc = ganHoiPhuc(shelfWin, {
    ghiLog, soMuc: () => shelfItems.size,
    guiLai: (w) => {
      if (!shelfItems.size) return
      for (const it of shelfItems.values()) {
        let kb = 0
        try { kb = Math.round(fs.statSync(it.filePath).size / 1024) } catch (e) {}
        w.webContents.send('shelf:add', {
          id: it.id, seq: it.seq || it.id, thumb: it.thumb, filePath: it.filePath,
          w: it.w, h: it.h, kb,
        })
      }
      ghiLog('khay: trang khay nap xong, gui lai ' + shelfItems.size + ' anh')
    },
  })
  shelfWin.on('closed', () => { shelfWin = null; khayHoiPhuc = null })
  return shelfWin
}

/**
 * Hien khay MA KHONG cuop focus — nguoi dung dang dung Premiere, keo focus
 * sang khay la lam gian doan viec cua ho.
 */
function showShelf() {
  const w = ensureShelf()
  // 01/10: khay dang la NUT TRON o goc -> bung ra kieu "ong kinh" (src/khay-thu.js); khong thi hien thang nhu cu
  if (khayThu.trangThai() === 'thu') { khayThu.bung('hien khay'); return }
  if (!w.isVisible()) khayThu.hienThang(w)
  khayThu.chamVao()
}

/* 05/11: gui anh sang trang khay co XAC NHAN: trang chua bao da ve thi gui lai (src/chup-chac.js). Trang dang nap thi bo qua lan
   nay: did-finish-load trong ensureShelf gui lai ca danh sach. Muc nguoi dung da xoa thi thoi. */
const khayGui = chupChac.taoGuiChac({
  ghiLog,
  heLan: (id) => { if (khayHoiPhuc) khayHoiPhuc.napLai('khong xac nhan anh #' + id) }, // 06/11: tu cuu, khong chi ghi log
  gui: (m) => {
    if (!shelfItems.has(m.id)) { khayGui.bo(m.id); return }
    const k = ensureShelf()
    if (!k.webContents.isLoading()) k.webContents.send('shelf:add', m)
  },
})
ipcMain.on('shelf:da-them', (_e, id) => khayGui.daNhan(id))

/** Them mot anh vao khay (goi sau khi da luu file). */
function shelfAdd(image, filePath, gap) { // gap = true: vao khay nhung khong bung khay ra (nem len ghim thang)
  napAnhGanNhatVaoKhay(filePath)   // truoc ensureShelf: nap anh cu, TRU anh vua chup (0.6.5)
  ensureShelf()
  const id = ++shelfSeq
  /* 04/10 (ECC soat, DA DO): khay KHONG giu anh goc nua. `image` la manh cat cua khung man hinh; giu no la ghim ca
     khung ~32 MB (20 anh trong khay = 705 MB RAM). Muc chi giu anh nho + kich thuoc; bam ghim thi doc lai tu file.
     Luu hong (filePath null) thi muc van giu anh trong RAM. Xem src/khay-muc.js. */
  const muc = taoMucKhay(id, image, filePath, thumbKhay)
  shelfItems.set(id, muc)

  // Thumbnail nho de gui qua IPC cho nhe.
  const thumb = muc.thumb
  // Kem kich thuoc + dung luong de khay hien cho nguoi dung (anh Tien 26/08).
  const sz = { width: muc.w, height: muc.h }
  let kb = 0
  try { kb = Math.round(fs.statSync(filePath).size / 1024) } catch (e) {}

  ghiLog('khay them #' + id + ' ' + (filePath ? path.basename(filePath) : '(chua luu)') + ', khay co ' + shelfItems.size)
  khayGui.gui({ id, seq: id, thumb, filePath, w: sz.width, h: sz.height, kb })
  if (!gap) showShelf()
  canvasLamMoi() // 12/10: Canvas dang mo thi tam vua chup bay vao bang
}

/* ── 06/11 TU DAT TEN FILE THEO NOI DUNG (mac dinh TAT; luat an toan o dau src/tu-dat-ten.js) ───────────────────────────── */
/** Doc chu cua mot file anh tren dia (co WebP) -> { ok, dong }. Cung cach voi Tim anh: thu nho <= 3,5 trieu diem, nen toi thi dao. */
async function docChuChoTen(file) {
  let img = await kho.docAnhFile(file)
  if (!img) return { ok: false, loi: 'khong mo duoc anh' }
  const s = img.getSize()
  const k = Math.min(1, Math.sqrt(3.5e6 / Math.max(1, s.width * s.height)))
  if (k < 1) img = img.resize({ width: Math.max(1, Math.round(s.width * k)), height: Math.max(1, Math.round(s.height * k)), quality: 'good' })
  const cach = process.platform === 'win32' ? 'tesseract' : 'he-thong'
  if (cach === 'tesseract') img = daoNeuNenToi(img).img
  const kq = await ocr.docChu(img.toPNG(), cach)
  return kq.ok ? { ok: true, dong: kq.dong || [] } : { ok: false, loi: kq.loi || 'doc chu loi' }
}
/** Ten ung dung dang nam duoi tam vung chup (chi goi khi mau ten co {app}). */
async function layTenUngDung(_file, info) {
  if (!info || !info.tam) return ''
  let p = info.tam
  if (process.platform === 'win32') { try { p = screen.dipToScreenPoint({ x: Math.round(p.x), y: Math.round(p.y) }) } catch (e) {} }
  return require('./ten-ung-dung').lay(p.x, p.y, { pid: process.pid })
}
/** File vua doi ten: cap nhat MOI cho dang giu duong dan cu (khay, anh ghim, chi muc Tim anh, Canvas). */
function apDungDoiTen(cu, moi, chu) {
  const kc = khoaDuongDan(cu)
  for (const it of shelfItems.values()) {
    if (!it.filePath || khoaDuongDan(it.filePath) !== kc) continue
    it.filePath = moi
    let kb = 0
    try { kb = Math.round(fs.statSync(moi).size / 1024) } catch (e) {}
    if (shelfWin && !shelfWin.isDestroyed()) shelfWin.webContents.send('shelf:update', { id: it.id, thumb: it.thumb, w: it.w, h: it.h, kb })
  }
  for (const rec of pins.values()) if (rec.filePath && khoaDuongDan(rec.filePath) === kc) rec.filePath = moi
  if (banFile.has(kc)) { banFile.set(khoaDuongDan(moi), banFile.get(kc)); banFile.delete(kc) }
  if (timAnh) timAnh.chiMuc.doiTen(cu, moi, chu)
  /* 06/11 (Codex soat dot 3): lop sua (net ve + anh sach) va ban nhap tai lieu cung dang giu ten cu: chuyen sang ten moi,
     khong thi anh moi khong mo sua tiep duoc va tai lieu rot buoc + mat mo ta. */
  try { const kq = lopSua.doiTen(cu, moi); if (kq && !kq.ok) ghiLog('doi ten: lop sua KHONG chuyen duoc (' + kq.loi + ')') } catch (e) { ghiLog('doi ten: lop sua LOI ' + e.message) }
  try { if (taiLieu) taiLieu.doiTen(cu, moi) } catch (e) { ghiLog('doi ten: tai lieu LOI ' + e.message) }
  if (canvasToi && canvasToi === path.basename(cu)) canvasToi = path.basename(moi)
  canvasLamMoi()
}
const tuDatTen = tuDatTenMod.taoTuDatTen({
  bat: () => kho.docCauHinh().tuDatTen === true,
  mau: () => kho.docCauHinh().tenMau,
  docChu: docChuChoTen,
  dangBan: () => overlayWins.length > 0 || dangQuay || !!ghiHinh,
  daGiao: (f) => kho.daGiao(f),
  coThamChieu: (f) => canvasKho.coThamChieuTen(path.basename(f)),
  doiTen: (f, moi) => (hangLuuPin.has(khoaDuongDan(f)) ? { ok: false, loi: 'dang luu net ve' } : kho.doiTenKhongDe(f, moi)), // dang ghi de net che ma doi ten thi luot ghi tao lai ten cu, file moi con ban chua che
  apDung: apDungDoiTen,
  layApp: layTenUngDung,
  ghiLog: (m) => ghiLog(m),
})

ipcMain.on('shelf:pin', async (e, id, o) => {
  const it = shelfItems.get(id)
  if (!it) return
  let anh = anhMucKhay(it, nativeImage) // 04/10: khay chi giu anh nho -> doc lai anh goc tu file
  if (!anh && it.filePath && /\.webp$/i.test(it.filePath)) anh = await kho.docAnhFile(it.filePath) // 06/11: nativeImage khong doc duoc WebP
  if (!shelfItems.has(id)) return // bi go khoi khay luc dang giai ma
  if (!anh) {
    // File da bi xoa / doi cho ngoai app -> khong ghim duoc. Bo muc khoi khay + BAO, khong im lang.
    ghiLog('khay: KHONG doc duoc anh de ghim ' + path.basename(it.filePath || '(khong co file)') + ' -> bo khoi khay')
    shelfItems.delete(id)
    if (shelfItems.size === 0) shelfSeq = 0
    try { e.sender.send('shelf:removed', id) } catch (err) {}
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('khay.anhKhongCon') }).show()
    return
  }
  // 29/12: bay tu o anh trong khay len cuoi hang ghim o goc man (truoc: hien giua man, xep chong)
  const kb = shelfWin && !shelfWin.isDestroyed() ? shelfWin.getBounds() : null
  const co = kb && o && [o.x, o.y, o.w, o.h].every(Number.isFinite) && o.w > 4 && o.h > 4
  ghimAnh(anh, it.filePath, { man: kb ? screen.getDisplayMatching(kb) : null, tu: co ? { x: kb.x + o.x, y: kb.y + o.y, w: o.w, h: o.h } : null })
})

/* KEO-THA tu KHAY ra app khac. Cung `startDrag` nhu pin, nguon la item khay. */
ipcMain.on('shelf:start-drag', (e, id) => {
  const it = shelfItems.get(id)
  if (!it || !it.filePath) return
  if (hangLuuPin.has(khoaDuongDan(it.filePath))) { ghiLog('khay keo: file dang duoc ghi de, bo qua cu keo nay'); return }
  try {
    const duong = kho.duongDanKeoAnToan(it.filePath)
    if (duong !== it.filePath) ghiLog('keo qua lien ket an toan: ' + duong)
    // 04/10: bieu tuong keo lay tu anh nho cua khay (khay khong con giu anh goc); anh nho hong thi doc lai tu file
    let icon = null
    try { icon = nativeImage.createFromDataURL(it.thumb) } catch (err) { icon = null }
    if (!icon || icon.isEmpty()) icon = anhMucKhay(it, nativeImage)
    if (!icon || icon.isEmpty()) { ghiLog('khay keo LOI: khong tao duoc bieu tuong cho ' + path.basename(it.filePath)); return }
    e.sender.startDrag({ file: duong, icon: icon.resize({ height: 96 }) })
  } catch (err) { ghiLog('khay keo LOI: ' + err.message) }
})

ipcMain.on('shelf:remove', (e, id) => {
  // CHI bo khoi khay — file tren dia GIU NGUYEN (xoa file cua nguoi dung phai
  // do chinh ho quyet dinh, khong phai mot cu bam nham trong khay).
  shelfItems.delete(id)
  if (shelfItems.size === 0) shelfSeq = 0
  e.sender.send('shelf:removed', id)
})

ipcMain.on('shelf:clear', (e) => {
  shelfItems.clear()
  shelfSeq = 0
  e.sender.send('shelf:cleared')
})

ipcMain.on('shelf:open-tai-lieu', () => { if (taiLieu) taiLieu.mo() }) // 06/11: xuat tai lieu tung buoc tu anh trong khay

ipcMain.on('shelf:open-folder', () => {
  try {
    shell.openPath(kho.baoDamThuMuc(kho.thuMucAnh()))
  } catch (err) {
    console.error('[shotandsave] khong mo duoc thu muc:', err)
  }
})

/* 01/10 KHAY TU THU VE NUT TRON O GOC (anh chot: xuat hien kieu ong kinh, thu ve kieu xap anh, tu thu sau 5 / 10 / 15 giay,
   bam nut de mo). Toan bo dieu phoi o src/khay-thu.js; o day chi dua cho no thu no can. Che do tu kiem thi KHONG tu thu
   (cac bai do khay mo khay ca phut). */
const khayThu = taoKhayThu({
  electron: { BrowserWindow, screen, ipcMain },
  layKhay: () => (shelfWin && !shelfWin.isDestroyed() ? shelfWin : null),
  damBaoKhay: () => ensureShelf(),
  anhMoiNhat: () => { const it = [...shelfItems.values()].pop(); return (it && it.thumb) || '' }, // 04/10: anh nho da tao san
  soAnh: () => shelfItems.size,
  docGiay: () => giayHopLe(kho.docCauHinh().khayTuThu),
  // 12/10: nguoi dung keo nut tron toi cho khac -> nho vi tri (ti le trong vung lam viec) qua cac lan mo app
  docViTriNut: () => kho.docCauHinh().viTriNut,
  luuViTriNut: (vt) => { kho.ghiCauHinh({ viTriNut: vt }) },
  khiDoi: () => ghimXep.xepHet(220), // 29/12: khay mo ra / gap lai / nut doi cho -> hang anh ghim tranh ra hoac ve cho cu
  // dang keo / doi co khay, dang chon vung, dang quay video, dang quay Storyboard 3 giay: KHONG thu (san dien la cua so
  // trong suot phu ca man ~1 giay; phu len video luc dang quay la khung video den — so loi 0.4.15)
  banKhac: () => dragAnchors.size > 0 || resizeAnchors.size > 0 || overlayWins.length > 0 || !!ghiHinh || dangQuay,
  tuDong: () => !(IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST || THU_QUAY || THU_OCR),
  ghiLog,
})
// Nut "–" tren khay: truoc 01/10 la an han khay; nay la thu ve nut tron (an han = nut x tren nut tron)
ipcMain.on('shelf:hide', () => { khayThu.thu('nut tru') })

ipcMain.on('shelf:drag-start', (e) => {
  batDauKeo(BrowserWindow.fromWebContents(e.sender), e.sender.id)
})
ipcMain.on('shelf:drag-to', (e, tongDx, tongDy) => {
  keoDen(BrowserWindow.fromWebContents(e.sender), e.sender.id, tongDx, tongDy)
})
ipcMain.on('shelf:drag-end', (e) => { ketThucKeo(e.sender.id); ghimXep.xepHet(220) })
// Cai dat: keo qua IPC (16/09 — app-region drag native bi nhay tren Windows, anh bao)
ipcMain.on('settings:drag-start', (e) => batDauKeo(BrowserWindow.fromWebContents(e.sender), e.sender.id))
ipcMain.on('settings:drag-to', (e, tongDx, tongDy) => keoDen(BrowserWindow.fromWebContents(e.sender), e.sender.id, tongDx, tongDy))
ipcMain.on('settings:drag-end', (e) => ketThucKeo(e.sender.id))

/* ── QUAY 3 GIAY -> dai phan canh (28/09) ─────────────────────────────
   Anh Tien: "khi chon Multi-Shot Storyboard Strip minh khoanh vung thi app se tu dong luu lai hinh anh voi 3s
   va chuyen thanh dai hinh anh". Chot trong bang hoi 28/09: khoanh 1 lan -> quay 3 giay -> 6 khung (0,5 s/khung)
   -> 1 dai; trong luc quay: vien cam + dem 3-2-1; bo dai ngay gio.
   - Khung lay tu LUONG CHUP CHAY SAN (luong.catVung: renderer cat DUNG vung, JPEG) — 5 fps nen 0,5 s luon la
     khung moi. Luong chua san sang -> grabDisplaysList (~0,4 s/lan, van kip 0,5 s).
   - ☠️ KHONG cua so trong suot nao phu len vung: vien = 4 thanh DAC nam ngoai vung, dong ho nam tren/duoi vung.
     (So loi: cua so trong suot phu len video tang toc phan cung -> video DEN trong anh chup.)
   - 6 khung KHONG vao khay (tranh ngap khay); cua so Storyboard mo voi 6 khung va TU LUU dai (dai vao khay). */
const QUAY_SO_KHUNG = 6
const QUAY_BUOC_MS = 500
const QUAY_CHO_MS = 350 // overlay (anh dong bang) vua dong -> doi luong 5 fps ve lai man that
let dangQuay = false
let daiQuay = null // { items: [{ id, seq, image }], tuLuu } -> storyboard:get-data doc thay khay

const cho = (ms) => new Promise((r) => setTimeout(r, ms))

/* 29/09 VIEN MOI (kieu 1 anh chon): vien cam 2 px + 4 goc chu L, thuoc toi "● 3 giay | 6 o khung".
   ☠️ 0.7.4 xin thanh 3 px nhung Windows ep >= ~30 px -> thanh 31 px lan vao vung, dinh vao 3/6 khung (do anh 08:09).
   Nay hinh hoc o src/vien-quay.js: 4 cua so >= 40 px nam HOAN TOAN NGOAI vung + setShape() chi giu net manh.
   Them 2 lop chot: setContentProtection (vien khong bao gio vao anh chup) + do getBounds sau khi hien, cua so nao
   cham vung (Windows kep vao workArea — so loi #1) thi HUY ngay va ghi run-log. */
function moVienQuay(display, rect, kieu) {
  const laCuon = kieu === 'cuon' // 06/10: chup cuon dung CHUNG dong ho + nut bam cua quay video, chi doi chu tren nut thanh "Xong"
  const laVideo = kieu === 'video' || laCuon // 01/10: quay video -> thuoc la DONG HO dem len + nut Dung (bam duoc)
  const b = display.bounds
  const v = tinhVienQuay({ x: b.x + rect.x, y: b.y + rect.y, w: rect.w, h: rect.h })
  const wins = []
  for (const c of v.canh) {
    if (!c.shapes.length) continue
    // ☠️ 0.7.8 (29/09 anh: "vua vien cam mong vua vien trang"): cua so DAC + setShape -> Windows van ve phan ngoai hinh
    //    mau TRANG (do tren nen #202020: dai 40 px trang f3f3f3, chi net 2 px cam; kieu co khung con lan trang 3 px vao
    //    vung). Nay: cua so TRONG SUOT, khong khung, net ve bang src/dem/vien.html — do cung cach: chi con net cam.
    const w = new BrowserWindow({
      x: c.bounds.x, y: c.bounds.y, width: c.bounds.width, height: c.bounds.height,
      frame: false, transparent: true, backgroundColor: '#00000000', thickFrame: false, roundedCorners: false,
      resizable: false, movable: false, focusable: false, skipTaskbar: true,
      hasShadow: false, show: false, enableLargerThanScreen: true,
      webPreferences: { sandbox: true, contextIsolation: true },
    })
    w.setBounds(c.bounds) // thoat kep workArea luc tao (so loi #1)
    w.setContentProtection(true)
    w.setAlwaysOnTop(true, 'screen-saver')
    moiDesktop(w, 'vien quay') // dang quay ma doi desktop: vien + nut Dung phai di theo (bo quay man hinh, khong quay desktop)
    w.setIgnoreMouseEvents(true)
    w.loadFile(path.join(__dirname, 'dem', 'vien.html'), { query: { s: JSON.stringify(c.shapes.map((s) => [s.x, s.y, s.width, s.height])) } })
    w.once('ready-to-show', () => { if (!w.isDestroyed()) w.showInactive() })
    const that = w.getBounds()
    if (giaoHCN(that, v.vung)) {
      ghiLog('quay3s CANH BAO vien ' + c.ten + ' cham vung (xin ' + JSON.stringify(c.bounds) + ' duoc ' + JSON.stringify(that) + ') -> huy')
      w.destroy(); continue
    }
    wins.push(w)
  }
  // Thuoc dem nguoc: sat TREN khung vien neu con cho trong man, khong thi sat DUOI; het cho -> khong hien.
  const TH_W = laVideo ? (laCuon ? 460 : 240) : 200, TH_H = 40 // 06/11: chup cuon them dong "Lan chuot xuong, bam Xong khi xong" nen rong hon // cua so trong suot; vien thuoc 28 px nam trong, chua 6 px cho bong
  const n = v.vungNgoai
  let thY = null
  if (n.y - TH_H >= b.y) thY = n.y - TH_H
  else if (n.y + n.height + TH_H <= b.y + b.height) thY = n.y + n.height
  let thuoc = null
  if (thY != null) {
    // Thuoc khong tran khoi man (vung sat mep phai): kep x trong man
    const thX = Math.max(b.x, Math.min(n.x - 6, b.x + b.width - TH_W))
    thuoc = new BrowserWindow({
      x: thX, y: thY, width: TH_W, height: TH_H,
      frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, movable: false,
      focusable: false, skipTaskbar: true, hasShadow: false, show: false,
      webPreferences: laVideo
        ? { preload: path.join(__dirname, 'preload-dem.js'), contextIsolation: true, sandbox: false }
        : { sandbox: true, contextIsolation: true },
    })
    thuoc.setContentProtection(true)
    thuoc.setAlwaysOnTop(true, 'screen-saver')
    moiDesktop(thuoc, 'thuoc dem / nut Dung')
    if (!laVideo) thuoc.setIgnoreMouseEvents(true) // quay video: nut Dung phai bam duoc (cua so nam NGOAI vung)
    thuoc.loadFile(path.join(__dirname, 'dem', laVideo ? 'quay.html' : 'index.html'), {
      query: laVideo ? { lang, dung: T(laCuon ? 'cuon.xong' : 'quay.dung'), dungTitle: T(laCuon ? 'cuon.xongTitle' : 'quay.dungTitle'), goiY: laCuon ? T('cuon.goiY') : '' } : { lang, vi: thY < n.y ? 'tren' : 'duoi' },
    })
    thuoc.once('ready-to-show', () => { if (!thuoc.isDestroyed()) thuoc.showInactive() })
    wins.push(thuoc)
  } else ghiLog((laVideo ? 'quay-video' : 'quay3s') + ': khong co cho dat thuoc dem (vung sat ca mep tren lan duoi)')
  const goi = (js) => {
    if (!thuoc || thuoc.isDestroyed()) return
    const chay = () => { if (!thuoc.isDestroyed()) thuoc.webContents.executeJavaScript(js).catch(() => {}) }
    // Trang chua nap xong ma goi thi lenh roi mat (dong ho quay video se dung o 0:00) -> doi nap xong
    if (thuoc.webContents.isLoading()) thuoc.webContents.once('did-finish-load', chay); else chay()
  }
  return {
    coThuoc: !!thuoc,
    datSo: (s) => goi('window.datSo && window.datSo(' + s + ')'),
    datKhung: (k) => goi('window.datKhung && window.datKhung(' + k + ')'),
    batDau: (o) => goi('window.batDau && window.batDau(' + JSON.stringify(o || {}) + ')'),
    datChu: (s) => goi('window.datChu && window.datChu(' + JSON.stringify(String(s)) + ')'), // 06/10 chup cuon: hien chieu cao da ghep
    dong: () => { for (const w of wins) if (!w.isDestroyed()) w.destroy() },
  }
}

async function layKhungVung(display, sf, rect) {
  const r = await luong.catVung(display, rect)
  if (r) return { image: nativeImage.createFromBuffer(r.buf), nguon: 'luong' }
  const list = await grabDisplaysList()
  const item = list.find((x) => x.display.id === display.id)
  if (!item || !item.image) return null
  const isz = item.image.getSize()
  const kx = isz.width / (display.bounds.width * sf), ky = isz.height / (display.bounds.height * sf)
  try {
    return { image: item.image.crop({
      x: Math.max(0, Math.round(rect.x * sf * kx)), y: Math.max(0, Math.round(rect.y * sf * ky)),
      width: Math.max(1, Math.round(rect.w * sf * kx)), height: Math.max(1, Math.round(rect.h * sf * ky)),
    }), nguon: 'grab' }
  } catch (e) { return null }
}

/* ── CHUP CUON TRANG DAI (06/10, tinh nang 3/3 cua luot anh chot) ───────────────────────────────────────
   Khoanh vung -> nut Chup cuon / phim 9 -> vien cam + dong ho + nut "Xong" nam NGOAI vung -> nguoi dung TU LAN CHUOT
   cuon trang xuong (cua so chup da dong, vien bam xuyen qua nen banh xe chuot toi thang app ben duoi) -> app lay khung
   cua vung tu luong chup chay san (5 khung / giay) va dua vao bo ghep (src/chup-cuon.js) -> bam Xong (hoac bam lai phim
   tat chup) -> MOT anh dai vao khay nhu anh chup thuong. Tran: 3 phut, 16.000 diem anh chieu cao.
   ☠️ Nhu quay video: KHONG cua so nao de len vung (vien + nut deu nam ngoai, deu setContentProtection). */
const CUON_TOI_DA_MS = 3 * 60 * 1000
const CUON_TOI_DA_CAO = 16000
let cuon = null // { dung, vien } khi dang chup cuon
async function chupCuon(display, sf, rect) {
  if (cuon || ghiHinh || dangQuay) { ghiLog('chup-cuon BO QUA: dang ' + (cuon ? 'chup cuon' : ghiHinh ? 'quay video' : 'quay Storyboard')); return }
  const c = { dung: false, vien: null }
  cuon = c
  c.vien = moVienQuay(display, rect, 'cuon')
  await cho(QUAY_CHO_MS) // cua so chup (anh dong bang) vua dong -> doi man that hien lai
  c.vien.batDau({})
  const kq = await chupCuonLib.chayPhien({
    layKhung: async () => {
      const k = await layKhungVung(display, sf, rect)
      if (!k || !k.image || k.image.isEmpty()) return null
      const s = k.image.getSize()
      return { buf: k.image.toBitmap(), w: s.width, h: s.height } // BGRA, diem anh that
    },
    coDung: () => c.dung, nghiMs: 90, toiDaMs: CUON_TOI_DA_MS, toiDaCao: CUON_TOI_DA_CAO,
    // Thuoc hien CHIEU CAO da ghep (px man hinh), so tang moi lan noi them hang -> nguoi dung biet app dang ghep
    baoTrangThai: (r) => { if (r.loai === 'dau' || r.loai === 'them' || r.loai === 'day') c.vien.datChu(Math.round(r.cao / (sf || 1)).toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN') + ' px') },
  })
  c.vien.dong()
  cuon = null
  const d = kq.dem || {}
  ghiLog('chup-cuon ' + kq.lyDo + ' sau ' + kq.ms + ' ms: ' + (kq.anh ? kq.anh.w + 'x' + kq.anh.h : 'khong co anh') + ' khung=' + d.khung + ' them=' + d.them + ' dung=' + d.dung + ' lui=' + d.lui + ' lac=' + d.lac + ' ben=' + d.ben + ' chuoi=' + d.chuoi)
  if (!kq.anh) {
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongChupDuoc') }).show()
    return
  }
  const image = nativeImage.createFromBitmap(kq.anh.buf, { width: kq.anh.w, height: kq.anh.h })
  if (image.isEmpty()) { ghiLog('chup-cuon LOI: khong dung duoc anh tu ' + kq.anh.w + 'x' + kq.anh.h); return }
  const filePath = await kho.luuAnhDoi(image, layDinhDangAnh()) // 06/11: anh cuon cao > 16383 px khong ma hoa WebP duoc -> tu luu JPEG
  if (!filePath) {
    ghiLog('LOI luu anh cuon: khong ghi duoc vao ' + kho.thuMucAnh())
    try { clipboard.writeImage(image) } catch (e) {}
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongLuuDuoc').replace('{thuMuc}', kho.thuMucAnh()) }).show()
  } else ghiLog('luu ' + path.basename(filePath) + ' ' + kq.anh.w + 'x' + kq.anh.h + ' (chup cuon)')
  shelfAdd(image, filePath)
  if (filePath) tuDatTen.xepHang(filePath, null) // 06/11: tu dat ten theo noi dung (mac dinh TAT)
  // Chi bao khi co van de: mat nguon hinh giua chung, khong noi duoc hang nao (trang khong cuon / cuon qua nhanh), hoac cham tran
  const thieu = !(d.them > 0)
  if ((thieu || kq.lyDo === 'day' || kq.lyDo === 'het-gio' || kq.lyDo === 'mat-nguon') && Notification.isSupported()) {
    new Notification({ title: 'AiO Shot & Save', body: T(kq.lyDo === 'mat-nguon' ? 'cuon.matNguon' : thieu ? 'cuon.khongGhep' : 'cuon.chamTran') }).show()
  }
}

async function quay3Giay(display, sf, rect) {
  if (dangQuay) return
  dangQuay = true
  let vien = null
  const khung = []
  const nhatKy = []
  try {
    // 04/10 (ECC soat): mo vien TRONG try. Truoc day nam ngoai: nem loi la `dangQuay` ket o true toi khi tat app
    // (Storyboard khong quay nua, khay khong tu thu) ma khong co dong log nao (ham async goi khong await).
    vien = moVienQuay(display, rect)
    await cho(QUAY_CHO_MS)
    const batDau = Date.now()
    for (let i = 0; i < QUAY_SO_KHUNG; i++) {
      const tre = batDau + i * QUAY_BUOC_MS - Date.now()
      if (tre > 0) await cho(tre)
      vien.datSo(Math.max(1, 3 - Math.floor((Date.now() - batDau) / 1000)))
      const t = Date.now() - batDau
      const k = await layKhungVung(display, sf, rect)
      if (k && k.image && !k.image.isEmpty()) {
        khung.push({ id: i + 1, seq: i + 1, image: k.image })
        vien.datKhung(khung.length) // thuoc: to cam them 1 o (6 o = 6 khung)
        nhatKy.push(t + 'ms/' + k.nguon + '/' + (Date.now() - batDau - t) + 'ms')
      } else nhatKy.push(t + 'ms/LOI')
    }
    const conLai = batDau + QUAY_SO_KHUNG * QUAY_BUOC_MS - Date.now()
    if (conLai > 0) await cho(conLai)
  } catch (e) {
    ghiLog('quay3s LOI: ' + (e && e.message || e))
  } finally {
    try { if (vien) vien.dong() } catch (e) { ghiLog('quay3s LOI dong vien: ' + (e && e.message || e)) }
    dangQuay = false
  }
  ghiLog('quay3s ' + khung.length + '/' + QUAY_SO_KHUNG + ' khung [' + nhatKy.join(' ') + ']')
  if (!khung.length) {
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongChupDuoc') }).show()
    return
  }
  // 29/09: luu dai vao kho (giu lai sau khi tat app); khay Storyboard mo ra voi dai moi o tren cung + tu luu PNG 1 lan
  const idDai = khoDai.luuDai(khung)
  if (!idDai) {
    ghiLog('quay3s LOI luu dai vao kho')
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongChupDuoc') }).show()
    return
  }
  ghiLog('quay3s luu dai ' + idDai + ' (' + khung.length + ' khung)')
  daiQuay = { moiId: idDai, tuLuu: true }
  openStoryboardWindow()
}

/* ── QUAY VIDEO vung man hinh (01/10) ─────────────────────────────────────────────────────────────────
   Anh chot 01/10 (bang hoi): quay toi khi BAM DUNG (tran 5 phut) · co nut bat TIENG MAY (mac dinh tat) · video nam
   o KHAY RIENG · MP4 truoc, GIF lam sau.
   Nguoi dung: khoanh vung -> bam nut Quay (hoac phim R) -> vien cam + dong ho dem len + nut Dung nam NGOAI vung
   -> bam Dung (hoac bam lai phim tat chup / bam tray) -> file MP4 vao thu muc anh, Khay video mo ra.
   - Bo quay nam trong cua so luong AN (src/luong-chup.js batDauQuay): khuc MP4 ve toi dau ghi NOI vao dia toi do
     (file `.tam`), xong moi doi ten -> khong giu ca doan trong RAM, tat app giua chung van con file phat duoc.
   - ☠️ Nhu quay 3 giay: KHONG cua so nao de len vung dang quay (vien + dong ho deu nam ngoai). Vung kin ca chieu cao
     man -> khong co cho dat dong ho: bao bang thong bao he thong, dung bang phim tat chup / tray.
   - Vung vat 2 man: khong co nut Quay (duong ghep 2 man luu thang, khong qua thanh cong cu). */
const GHI_TOI_DA_MS = Number(process.env.AIO_QUAY_TOI_DA_MS) > 0 ? Number(process.env.AIO_QUAY_TOI_DA_MS) : 5 * 60 * 1000 // [do] AIO_QUAY_TOI_DA_MS: ha tran de do duong tu dung
let ghiHinh = null // luot dang quay: { fd, tam, duong, bytes, khuc, batDau, vien, hetGio, w, h, tieng, dangDung, loiGhi }
let videoMoi = null // id video vua quay xong -> khay video danh dau + phat ngay

function baoKhongQuayDuoc(ly) {
  ghiLog('quay-video LOI: ' + ly)
  if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('app.khongQuayDuoc') }).show()
}

async function batDauGhiHinh(display, rect, tieng) {
  if (ghiHinh || dangQuay) return
  const duong = kho.duongVideoMoi('mp4')
  if (!duong) { baoKhongQuayDuoc('khong tao duoc thu muc ' + kho.thuMucAnh()); return }
  const tam = duong + '.tam'
  let fd
  try { fd = fs.openSync(tam, 'w') } catch (e) { baoKhongQuayDuoc('khong mo duoc ' + tam + ': ' + e.message); return }
  const g = { fd, tam, duong, bytes: 0, khuc: 0, batDau: 0, vien: null, hetGio: null, w: 0, h: 0, tieng: false, dangDung: false, loiGhi: null }
  ghiHinh = g // dat SOM: chan bam lan 2, va phim tat chup tu luc nay = dung
  rebuildTrayMenu()
  g.vien = moVienQuay(display, rect, 'video')
  await cho(QUAY_CHO_MS) // overlay (anh dong bang) vua dong -> doi man that hien lai
  // 05/11: micro + hien cu bam chuot / phim lay tu Cai dat (micro mac dinh BAT = thu du, cu bam mac dinh TAT)
  const cauQuay = kho.docCauHinh()
  const r = await luong.batDauQuay(display, rect, {
    tieng,
    mic: cauQuay.quayMic !== false,
    hienNhap: { chuot: cauQuay.quayHienChuot === true, phim: cauQuay.quayHienPhim === true },
    onKhuc: (buf) => {
      if (g.loiGhi) return // da loi mot khuc: khong noi them khuc sau vao cho thieu
      try { ghiHet(g.fd, buf); g.bytes += buf.length; g.khuc++ } catch (e) {
        // O day day / mat quyen giua chung: dung ngay, giu phan da ghi (28/12: cat ve cuoi khuc DU gan nhat, khong de mot khuc cut o duoi file)
        g.loiGhi = e.message
        try { fs.ftruncateSync(g.fd, g.bytes) } catch (e2) {}
        ghiLog('quay-video LOI ghi dia: ' + e.message)
        dungGhiHinh('loi ghi dia')
      }
    },
    onXong: (info) => ketThucGhiHinh(g, info),
  })
  if (!r.ok) {
    g.vien.dong()
    try { fs.closeSync(fd) } catch (e) {}
    try { fs.unlinkSync(tam) } catch (e) {} // file .tam do chinh luot nay tao, dung ten
    ghiHinh = null
    rebuildTrayMenu()
    baoKhongQuayDuoc(r.loi)
    return
  }
  g.batDau = Date.now(); g.w = r.w; g.h = r.h; g.tieng = !!r.tieng
  // 06/11: ghi vi tri con tro (~30 lan / giay) vao RAM, ghi file phu luc quay xong (khong hook native)
  try { g.contro = conTroQuay.bat({ bounds: display.bounds, rect, t0: r.t0Epoch || Date.now(), tre: r.treHinh || 0, w: r.w, h: r.h }) } catch (e) { ghiLog('contro bat LOI: ' + e.message) }
  if (cauQuay.quayMic !== false && !r.mic) { // thieu quyen / khong co micro: van quay, bao mot dong
    ghiLog('quay-video: khong thu micro (' + (r.micLoi || 'khong ro') + ')')
    if (Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T(r.micLoi === 'quyen' || r.micLoi === 'NotAllowedError' ? 'quay.micQuyen' : 'quay.micKhong') }).show()
  }
  if (r.nhap && !r.nhap.ok && Notification.isSupported()) new Notification({ title: 'AiO Shot & Save', body: T('quay.nhapKhong') }).show()
  if (r.duoi && r.duoi !== 'mp4') g.duong = g.duong.replace(/\.mp4$/, '.' + r.duoi) // may khong co H.264 -> webm
  ghiLog('quay-video bat dau ' + r.w + 'x' + r.h + ' ' + r.mime + (g.tieng ? ' +tieng' : '') + ' (mo luong ' + r.msMo + ' ms) rect=' + JSON.stringify(rect))
  g.vien.batDau({ tieng: g.tieng })
  if (tray) tray.setToolTip('AiO Shot & Save · ' + T('tray.dungQuay'))
  if (!g.vien.coThuoc && Notification.isSupported()) {
    new Notification({ title: 'AiO Shot & Save', body: T('quay.dungBangPhim').replace('{phim}', formatAccel(currentHotkey)) }).show()
  }
  g.hetGio = setTimeout(() => dungGhiHinh('het tran ' + Math.round(GHI_TOI_DA_MS / 1000) + ' s'), GHI_TOI_DA_MS)
  if (g.dangDung) luong.dungQuay() // nguoi dung da bam dung trong luc luong dang mo
}

/* batDauGhiHinh nem loi giua chung (tao cua so vien hong, ...): tra app ve trang thai KHONG quay, bao nguoi dung.
   Khong co ham nay thi `ghiHinh` ket -> moi lan bam phim tat chup deu thanh "dung quay" va khong chup duoc nua. */
function huyGhiHinhLoi(e) {
  const g = ghiHinh
  ghiHinh = null
  if (g) {
    clearTimeout(g.hetGio)
    try { if (g.contro) g.contro.dung() } catch (err) {}
    try { if (g.vien) g.vien.dong() } catch (err) {}
    if (g.batDau) luong.dungQuay()
    try { fs.closeSync(g.fd) } catch (err) {}
    if (!g.bytes) { try { fs.unlinkSync(g.tam) } catch (err) {} } // file .tam RONG do chinh luot nay tao
  }
  if (tray) tray.setToolTip('AiO Shot & Save')
  rebuildTrayMenu()
  baoKhongQuayDuoc('nem loi: ' + ((e && e.stack) || e))
}

function dungGhiHinh(lyDo) {
  const g = ghiHinh
  if (!g || g.dangDung) return
  g.dangDung = true
  ghiLog('quay-video dung (' + lyDo + ')')
  if (g.batDau) luong.dungQuay() // chua bat dau xong -> batDauGhiHinh tu goi dungQuay khi luong mo xong
}

function ketThucGhiHinh(g, info) {
  if (ghiHinh !== g) return
  ghiHinh = null
  clearTimeout(g.hetGio)
  g.vien.dong()
  let duConTro = null
  try { if (g.contro) duConTro = g.contro.dung() } catch (e) { ghiLog('contro dung LOI: ' + e.message) }
  try { fs.closeSync(g.fd) } catch (e) {}
  if (tray) tray.setToolTip('AiO Shot & Save')
  rebuildTrayMenu()
  const ms = (info && info.ms) || (g.batDau ? Date.now() - g.batDau : 0)
  ghiLog('quay-video xong ' + Math.round(ms / 100) / 10 + ' s, ' + g.khuc + ' khuc, ' + Math.round(g.bytes / 1024) + ' KB, ' +
    ((info && info.khung) || 0) + ' khung' + (info && info.loi ? ' LOI=' + info.loi : '') + (g.loiGhi ? ' LOI-GHI=' + g.loiGhi : ''))
  if (!g.bytes) {
    try { fs.unlinkSync(g.tam) } catch (e) {} // 0 byte: bo file .tam cua chinh luot nay
    baoKhongQuayDuoc((info && info.loi) || 'khong co du lieu')
    return
  }
  /* 02/10 (ECC soat, muc A3 / A5): that bai KHONG duoc im lang.
     - Khong doi ten duoc `.tam`: KHONG ghi file `.tam` vao so (khay hien o den, keo ra la file `.tam`). De nguyen file,
       bao nguoi dung; lan mo app sau khoiPhucVideoDo() doi ten + dua vao khay.
     - Ghi so that bai: file van tren dia -> bao + mo dung thu muc khi nguoi dung bam thong bao; lan mo khay sau
       khoVideo.doiChieu() tu dua lai vao so.
     - Luot quay ket thuc vi LOI giua chung (dia day, luong man hinh chet, het 4 giay cho dung): van luu, nhung ghi
       `loi` vao so (khay danh dau "Bi ngat") + thong bao. Truoc do loi chi nam trong log, video thieu trong nhu du. */
  const loiQuay = (info && info.loi) || g.loiGhi || null
  const c = khoVideo.chotQuay({ tam: g.tam, file: g.duong, ms, w: g.w, h: g.h, tieng: g.tieng, bytes: g.bytes, loi: !!loiQuay })
  if (duConTro && /\.(mp4|webm)$/i.test(c.file || '')) { // file phu canh video (chi khi video da co ten that)
    const okCt = conTroQuay.luu(c.file, duConTro)
    ghiLog('contro: ' + (okCt ? 'ghi ' + duConTro.mau.length + ' mau' : 'KHONG ghi duoc / qua it mau') + ' -> ' + conTroQuay.duongPhu(c.file))
  }
  if (c.hong) { baoVideo('quay.ngoaiKhay', c.file); return } // chotQuay da ghi log ly do
  videoMoi = c.m.id
  if (loiQuay) baoVideo('quay.biNgat', null)
  if (!dangThoat) openVideoWindow()
}

/* Thong bao he thong ve mot video. file != null: bam thong bao = mo thu muc co file do; file == null: mo Khay video.
   Giu tham chieu toi thong bao (khong giu thi bi don rac, bam vao khong con ai nghe). */
const thongBaoVideo = new Set()
function baoVideo(khoaChu, file, thamSo) {
  if (dangThoat || !Notification.isSupported()) return
  let body = T(khoaChu)
  for (const [k, v] of Object.entries(thamSo || {})) body = body.split('{' + k + '}').join(String(v))
  const n = new Notification({ title: 'AiO Shot & Save', body })
  thongBaoVideo.add(n)
  if (thongBaoVideo.size > 8) thongBaoVideo.delete(thongBaoVideo.values().next().value)
  n.on('click', () => { if (file) shell.showItemInFolder(file); else openVideoWindow() })
  n.on('close', () => thongBaoVideo.delete(n))
  n.show()
}

/* 02/10 (ECC soat, muc A2): app bi tat dot ngot giua luc quay (mat dien, treo may, bo cai tat app) -> doan dang quay
   nam lai thanh `shotandsave-video-*.mp4.tam`, khong vao so, khong ai don. Luc mo app: doi ten thanh video + dua vao
   khay, danh dau "Bi ngat". File quay la MP4 phan manh nen cut o dau cung van phat duoc toi khuc cuoi da ghi.
   ☠️ Cho 4 giay roi moi dung vao: file con dang lon len = co ban app KHAC (AIO_USERDATA, cung thu muc anh) dang quay
   vao no (bo quay ghi 1 khuc moi giay). Ham nay TU bat loi: goi tu setTimeout, loi nem ra se khong ai thay. */
async function khoiPhucVideoDo() {
  try {
    const thuMuc = kho.thuMucAnh()
    let doi = []
    const ung = khoVideo.timTam(thuMuc)
    if (ung.length) {
      await cho(4000)
      const kq = khoVideo.khoiPhucTam(ung, ghiHinh ? ghiHinh.tam : null)
      doi = kq.doi
      ghiLog('video khoi phuc file quay do: doi ten ' + kq.doi.length + ', bo file rong ' + kq.bo.length +
        (kq.loi.length ? ', KHONG dung vao ' + kq.loi.length + ' (' + kq.loi.join('; ') + ')' : ''))
    }
    const r = khoVideo.doiChieu(thuMuc, { coTieng: coDuongTieng, biNgat: doi })
    if (r.them || r.loi) ghiLog('video doi chieu so voi dia: them ' + r.them + ' muc' + (r.loi ? ', LOI ' + r.loi : ''))
    /* 06/10 ECC soat: app bi tat giua luc tao GIF -> `<video>.gif.tam` nam lai mai (mau file quay do chi nhan `.mp4.tam`).
       File nay la ban GIF ghi do, khong dung duoc, tao lai duoc -> go. Chi dung vao DUNG mau ten cua app, cu hon 1 phut,
       va khong phai luc dang co viec GIF chay. */
    if (!xuatGif.dangBan()) {
      let go = 0
      for (const ten of fs.readdirSync(thuMuc)) {
        if (!/^shotandsave-video-\d{4}-\d{2}-\d{2}-\d{6}-\d{3}\.gif\.tam$/i.test(ten)) continue
        const f = path.join(thuMuc, ten)
        try { if (Date.now() - fs.statSync(f).mtimeMs > 60000) { fs.unlinkSync(f); go++ } } catch (err) { ghiLog('video gif: KHONG go duoc file do ' + ten + ': ' + err.message) }
      }
      if (go) ghiLog('video gif: go ' + go + ' file GIF ghi do (.gif.tam) cua lan chay truoc')
    }
    /* 06/11: file xuat do cua man Sua video (`<video>-da-sua.mp4.tam`) — tat app giua luc xuat. Khong dung khi dang co viec xuat. */
    if (!suaVideo.dangBan()) {
      const sd = khoVideo.donTamSua(thuMuc)
      // file chua du 60 giay (app chet roi mo lai ngay) bi bo qua o lan tren: thu lai mot lan nua
      setTimeout(() => { try { if (!suaVideo.dangBan()) khoVideo.donTamSua(thuMuc) } catch (e) {} }, 70000)
      if (sd.go.length || sd.loi.length) ghiLog('sua-video: go ' + sd.go.length + ' file xuat do (.tam) cua lan chay truoc' + (sd.loi.length ? ', KHONG go duoc ' + sd.loi.join('; ') : ''))
    }
    if (doi.length) baoVideo('quay.daKhoiPhuc', null, { n: doi.length })
  } catch (e) { ghiLog('video khoi phuc LOI: ' + ((e && e.stack) || e)) }
}

ipcMain.on('quay:dung', () => { if (cuon) { cuon.dung = true; return } dungGhiHinh('nut Dung') }) // 06/10: nut nay cung la "Xong" cua chup cuon

/* --- KHAY VIDEO (01/10) = the "Video" cua cua so khay gop (moKhay o tren). Moi doan quay 1 hang. --- */
function openVideoWindow() { moKhay('video') }

/* ── CANVAS Y TUONG (12/10) ─────────────────────────────────────────────────────────────────────────────────────────
   Anh: "canvas giong Miro - mot canvas tong hop y tuong", "group o canvas, folder se group theo va dat ten y chang", "tat ca hinh
   anh chup - video - story se duoc mo trong canvas", dong bo hai chieu. Mot bang tu do bay moi thu da thu thap; KHUNG tren bang
   = THU MUC CON cung ten trong thu muc anh. Toan bo phan thu muc + so bo cuc + luat an toan (khong dung anh goc, khong xoa file
   khong phai cua minh) nam o src/canvas-kho.js; o day chi co cua so, kenh noi va anh nho. Trang: src/canvas. */
let canvasWin = null
/* A1 (05/11): mo Canvas khong can menu khay. (1) Phim tat toan he thong, mac dinh Ctrl/Cmd+Alt+Shift+C (doi: cau-hinh.json "phimCanvas";
   chuoi rong = tat). (2) Chay lai ban cai voi "--mo-canvas" (loi tat tren Desktop / thanh tac vu / Dock) -> ban dang chay mo Canvas.
   setHotkey() goi unregisterAll() nen PHAI dang ky lai phim nay sau moi lan doi phim chup. */
const PHIM_CANVAS_MAC_DINH = 'CommandOrControl+Alt+Shift+C'
let phimCanvasDangKy = ''
function phimCanvasCauHinh() { const c = kho.docCauHinh(); return typeof c.phimCanvas === 'string' ? c.phimCanvas : PHIM_CANVAS_MAC_DINH }
function dangKyPhimCanvas(accel) {
  if (phimCanvasDangKy) { try { globalShortcut.unregister(phimCanvasDangKy) } catch (e) {} }
  phimCanvasDangKy = ''
  const p = accel === undefined ? phimCanvasCauHinh() : accel
  if (!p || cungPhim(p, currentHotkey)) return false
  let ok = false
  try { ok = globalShortcut.register(p, () => openCanvasWindow()) } catch (e) { ok = false }
  if (ok) phimCanvasDangKy = p; else ghiLog('canvas: khong dang ky duoc phim ' + p + ' (app khac dang giu), mo bang menu khay')
  return ok
}
/* ── DIEU KHIEN TU NGOAI BANG LINK (06/11) ──────────────────────────────────────
   Nguoi xai + hang rao an toan: doc dau src/lien-ket.js. Dang ky giao thuc voi he dieu hanh CHI o ban dong goi
   (ban nguon / selftest / bai do khong dung vao registry hay Launch Services cua may anh).
   ☠️ macOS CHI nhan link neu giao thuc co trong Info.plist luc DONG GOI (package.json build.protocols) — dang ky luc chay
   khong du. Chua them (de bai khong cho sua package.json): xem bao cao. */
let lienKet = null
const hangChoLienKet = []
function xuLyLienKet(chuoi) {
  if (!lienKet) { if (hangChoLienKet.length < 8) hangChoLienKet.push(chuoi); return }
  lienKet.xuLy(chuoi)
}
async function ghimFileTuLink(duong) {
  const img = await kho.docAnhFile(duong) // 06/11 (soat dot 3, muc 8): nativeImage khong doc duoc WebP, docAnhFile giai ma qua cua so an
  if (!img || img.isEmpty()) { ghiLog('lien-ket: ghim BO, khong doc duoc anh ' + path.basename(duong)); return }
  ghimAnh(img, duong)
}
function khoiTaoLienKet() {
  if (IS_SELFTEST || IS_DRAGTEST || IS_SHELFTEST || THU_QUAY || THU_OCR) return
  lienKet = lienKetMod.taoLienKet({
    thuMucAnh: () => kho.thuMucAnh(),
    ghiLog,
    lamViec: {
      chup: () => startCapture(),
      chupLaiVung: () => chupLaiVungCuoi(),
      canvas: () => openCanvasWindow(),
      khay: () => showShelf(),
      tim: (chu) => { if (timAnh) timAnh.moCuaSo({ chu }) },
      ghim: (duong) => ghimFileTuLink(duong),
    },
  })
  if (app.isPackaged && !process.env.AIO_USERDATA) {
    try { ghiLog('lien-ket: dang ky aioshot:// voi he dieu hanh = ' + app.setAsDefaultProtocolClient(lienKetMod.GIAO_THUC)) } catch (e) { ghiLog('lien-ket: dang ky giao thuc LOI ' + e.message) }
  }
  const dau = hangChoLienKet.splice(0).concat(lienKetMod.tuArgv(process.argv))
  // Chay sau khi khay / phim tat da san sang; cac lenh dau tien cach nhau theo gioi han tan suat chung.
  dau.slice(0, 1).forEach((c) => setTimeout(() => lienKet.xuLy(c), 1500))
  if (dau.length > 1) ghiLog('lien-ket: luc mo app co ' + dau.length + ' lenh, chi chay lenh dau')
}
const hanhDongLan2 = (argv) => (Array.isArray(argv) && argv.includes('--mo-canvas') ? 'canvas' : 'chup')
const laCanvas = (e) => !!canvasWin && !canvasWin.isDestroyed() && e.sender === canvasWin.webContents
function canvasLamMoi() {
  setTimeout(canvasTaoSanAnhNho, 1500)   // A6: vua chup xong -> tao anh nho san (Canvas dong cung tao)
  if (canvasWin && !canvasWin.isDestroyed()) { try { canvasWin.webContents.send('canvas:lam-moi') } catch (e) {} }
}
/* 28/12: ten file vua nem vao Canvas. Trang TU HOI (canvas:lay-toi) sau khi da co danh sach moi, hoi xong la xoa: trang dang nap do van khong lo, nap lai trang
   (doi ngon ngu) khong nhay ve lan nua, file vua duoc tu dat ten thi apDungDoiTen doi theo. */
let canvasToi = null
ipcMain.handle('canvas:lay-toi', (e) => { if (!laCanvas(e)) return null; const t = canvasToi; canvasToi = null; return t })
/** tuy.toi = ten file vua nem vao: mo / dua Canvas len roi nhay toi dung tam do. */
function openCanvasWindow(tuy) {
  const toi = tuy && tuy.toi
  if (toi) canvasToi = toi
  if (canvasWin && !canvasWin.isDestroyed()) {
    if (canvasWin.isMinimized()) canvasWin.restore()
    if (toi && process.platform === 'darwin') { qlTat(); try { canvasWin.closePreviewFile() } catch (e) {} } // Quick Look con mo thi che mat tam moi
    canvasWin.show(); canvasWin.focus()
    if (toi) canvasWin.webContents.send('canvas:toi-tam'); else canvasLamMoi()
    return
  }
  const wa = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
  const w = Math.min(1500, Math.round(wa.width * 0.88)), h = Math.min(980, Math.round(wa.height * 0.88))
  canvasWin = new BrowserWindow({
    x: wa.x + Math.round((wa.width - w) / 2), y: wa.y + Math.round((wa.height - h) / 2), width: w, height: h,
    minWidth: 720, minHeight: 480, title: 'AiO Shot & Save · Canvas', backgroundColor: '#0c0c0d', show: false,
    icon: path.join(__dirname, '..', 'assets', 'app.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload-canvas.js'), contextIsolation: true, sandbox: false },
  })
  canvasWin.setMenuBarVisibility(false)
  canvasWin.webContents.on('console-message', (e, level, msg) => {
    const nang = typeof level === 'number' ? level >= 3 : e.level === 'error'
    if (nang) ghiLog('canvas LOI trang: ' + String(msg || e.message).slice(0, 300))
  })
  canvasWin.webContents.on('preload-error', (_e, p, err) => ghiLog('canvas LOI preload ' + path.basename(p) + ': ' + (err && err.message)))
  canvasWin.loadFile(path.join(__dirname, 'canvas', 'index.html'))
  // [do] AIO_THU_HIEN=1: che do do van HIEN cua so (co tieu diem that: su kien focus / blur nhu nguoi dung) nhung dat ra ngoai rim man hinh
  canvasWin.once('ready-to-show', () => {
    if (!canvasWin || canvasWin.isDestroyed()) return
    if (!THU_CANVAS) { canvasWin.show(); return }
    if (process.env.AIO_THU_HIEN) { try { canvasWin.setPosition(-3000, 40) } catch (e) {} canvasWin.show(); canvasWin.focus() }
  })
  canvasWin.on('focus', () => { qlTat() })   // Quick Look dong -> Canvas lay lai tieu diem: nha phim mui ten
  canvasWin.on('closed', () => { qlTat(); canvasWin = null })
  ghiLog('canvas mo')
}
/** Trang thai cho trang ve: khop so voi dia (canvas-kho.nap) roi gan duong dan anh nho / video / khung dai. */
function canvasNap() {
  const goc = kho.thuMucAnh()
  let dais = []
  try { dais = khoDai.danhSach().map((m) => ({ id: m.id, mtime: Date.parse(m.taoLuc) || 0, khung: (m.khung || []).map((k) => k.seq) })) } catch (e) { ghiLog('canvas: doc dai LOI ' + e.message) }
  const t0 = Date.now()
  const r = canvasKho.nap(goc, dais)
  for (const m of r.tt.muc) {
    if (m.kieu === 'dai') { m.anh = m.seq.slice(0, 6).map((s) => 'aioshot://dai/' + m.dai + '/' + s + '.jpg'); continue }
    const p = path.join(goc, ...m.tep)
    m.ten = m.tep[m.tep.length - 1]
    if (m.kieu === 'anh') { m.anh = 'aioshot://cv/' + Buffer.from(p, 'utf8').toString('hex') + '.jpg?m=' + Math.round(m.mtime); m.goc = require('url').pathToFileURL(p).href }
    else m.video = require('url').pathToFileURL(p).href
    delete m.tep
  }
  const ms = Date.now() - t0
  if (ms > 400) ghiLog('canvas nap ' + r.tt.muc.length + ' tam, ' + r.tt.khung.length + ' khung: ' + ms + ' ms')
  if (!hangNhoNen.length) setTimeout(canvasTaoSanAnhNho, 50)   // A6: tam moi (chup / chep vao) thi tao anh nho nen
  return { tt: r.tt, loiSo: r.loiSo, loiGhi: !!r.loiGhi }
}
/* Anh nho cho Canvas (rong 400 px, JPEG): tao khi trang xin lan dau, cat vao <userData>/canvas/anh-nho, lan sau doc lai.
   CHI phuc vu file anh nam TRONG thu muc anh (duong dan do trang gui len -> khong tin). Tao lan luot tung tam, nhuong luong chinh
   giua cac tam va dung han khi dang chup (createFromPath chay o luong chinh, moi tam vai chuc ms; 800 anh ma lam lien la treo phim tat). */
const anhNhoCanvas = new Map()
let hangAnhNho = Promise.resolve()
/** Duong dan do TRANG gui len co phai file anh nam trong thu muc anh? (28/12: dung chung cho ca nhanh WebP, truoc day nhanh do doc file truoc khi kiem) */
function trongThuMucAnh(p) {
  const f = path.resolve(String(p || ''))
  return f.startsWith(path.resolve(kho.thuMucAnh()) + path.sep) && kho.laFileAnh(f)
}
function taoAnhNhoCanvas(p, anhDaGiai) {
  try {
    const f = path.resolve(p)
    if (!trongThuMucAnh(f)) return null
    const st = fs.statSync(f), khoa = (st.ino ? st.dev + ':' + st.ino : f) + '|' + st.mtimeMs + '|' + st.size   // 05/11: theo MA FILE -> ban noi trong khung dung chung anh nho voi anh goc
    let buf = anhNhoCanvas.get(khoa)
    if (buf) return buf
    const dir = path.join(app.getPath('userData'), 'canvas', 'anh-nho')
    const tep = path.join(dir, require('crypto').createHash('sha1').update(khoa).digest('hex') + '.jpg')
    try { buf = fs.readFileSync(tep) } catch (e) {
      const img = anhDaGiai || nativeImage.createFromPath(f) // 06/11: WebP thi ben goi giai ma truoc (bat dong bo) roi dua vao
      if (!img || img.isEmpty()) return null
      const sz = img.getSize(), k = Math.min(1, 400 / Math.max(1, sz.width))
      buf = img.resize({ width: Math.max(1, Math.round(sz.width * k)), height: Math.max(1, Math.round(sz.height * k)), quality: 'good' }).toJPEG(80)
      try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(tep, buf) } catch (e2) { ghiLog('canvas: ghi anh nho LOI ' + e2.code) }
    }
    if (anhNhoCanvas.size >= 500) anhNhoCanvas.delete(anhNhoCanvas.keys().next().value)
    anhNhoCanvas.set(khoa, buf)
    return buf
  } catch (e) { return null }
}
/* 05/11 (ROADMAP 0g A6): hai hang. GAP = anh trang dang xin (nguoi dung dang nhin), NEN = tao san cho ca thu vien (moi tam moi nhat truoc).
   Luon lam hang GAP truoc; tung tam mot, nhuong luong chinh giua cac tam; dung han khi dang chup / quay (createFromPath chay o luong chinh). */
const hangNhoGap = [], hangNhoNen = []
let nhoDangChay = false
function chayHangNho() {
  if (nhoDangChay) return
  nhoDangChay = true
  const buoc = () => {
    if (overlayWins.length > 0 || ghiHinh) { setTimeout(buoc, 250); return }
    const v = hangNhoGap.shift() || hangNhoNen.shift()
    if (!v) { nhoDangChay = false; return }
    setImmediate(async () => {
      let kq = null
      try {
        kq = taoAnhNhoCanvas(v.p)
        if (!kq && /\.webp$/i.test(v.p) && trongThuMucAnh(v.p)) { // 06/11: WebP -> nativeImage khong doc duoc, giai ma qua cua so an roi moi thu nho
          const im = await kho.docAnhFile(v.p)
          if (im) kq = taoAnhNhoCanvas(v.p, im)
        }
      } catch (e) {}
      if (v.res) v.res(kq)
      setTimeout(buoc, v.res ? 0 : 12)
    })
  }
  buoc()
}
function anhNhoCanvasLanLuot(p) { return new Promise((res) => { hangNhoGap.push({ p, res }); chayHangNho() }) }
/** Tao san anh nho cho CA thu vien (moi nhat truoc), chay nen. Goi: luc app khoi dong, luc Canvas nap, sau moi lan chup. */
function canvasTaoSanAnhNho() {
  if (process.env.AIO_NHO_SAN === '0') return   // doi chung cua bai test:canvashangngay: tat tao san
  try {
    const goc = kho.thuMucAnh(), q = canvasKho.quet(goc), ds = []
    for (const f of q.file) if (f.kieu === 'anh') ds.push({ p: path.join(goc, f.ten), t: f.mtime })
    for (const c of q.con) for (const f of c.file) if (f.kieu === 'anh') ds.push({ p: path.join(goc, c.ten, f.ten), t: f.mtime })
    ds.sort((a, b) => b.t - a.t)
    hangNhoNen.length = 0
    for (const d of ds) hangNhoNen.push({ p: d.p })
    if (hangNhoNen.length) chayHangNho()
  } catch (e) { ghiLog('canvas: tao san anh nho LOI ' + (e && e.message)) }
}
ipcMain.handle('canvas:nap', (e) => (laCanvas(e) ? canvasNap() : null))
ipcMain.handle('canvas:luu', (e, p) => { if (!laCanvas(e)) return null; canvasKho.luuViTri(p); return { loiGhi: canvasKho.khongGhiDuoc() } }) // 06/11 loi 4: tra ket qua ghi de trang bao nguoi dung
ipcMain.handle('canvas:tao-khung', (e, x, y) => {
  if (!laCanvas(e)) return null
  const kq = canvasKho.taoKhung(kho.baoDamThuMuc(kho.thuMucAnh()), T('cv.tenMoi'), Number(x), Number(y))
  ghiLog('canvas: tao khung ' + (kq.ok ? 'xong' : 'LOI ' + kq.loi + ' ' + (kq.ct || '')))
  return Object.assign({ kq: kq.ok ? { ok: true, id: kq.khung.id } : kq }, canvasNap())
})
ipcMain.handle('canvas:doi-ten', (e, id, ten) => {
  if (!laCanvas(e)) return null
  const kq = canvasKho.doiTenKhung(kho.thuMucAnh(), String(id), String(ten == null ? '' : ten))
  if (!kq.ok) ghiLog('canvas: doi ten khung khong duoc (' + kq.loi + (kq.ct ? ' ' + kq.ct : '') + ')')
  return Object.assign({ kq }, canvasNap())
})
ipcMain.handle('canvas:xep', (e, ds) => {
  if (!laCanvas(e)) return null
  const goc = kho.thuMucAnh(), kq = []
  for (const g of (Array.isArray(ds) ? ds : []).slice(0, 2000)) {
    const r = canvasKho.datThanhVien(goc, g && g.khoa, (g && g.khung) || null)
    if (!r.ok && r.loi === 'he-thong') ghiLog('canvas: xep vao thu muc LOI ' + (r.ct || ''))
    kq.push(Object.assign({ khoa: g && g.khoa }, r))
  }
  return Object.assign({ kq }, canvasNap())
})
/** Khoa mot tam anh / video tren bang -> duong dan file that (hoac null). Khoa 'dai:' khong co file. */
function canvasFile(khoa) {
  khoa = String(khoa || '')
  const goc = kho.thuMucAnh()
  let p = null
  if (khoa.startsWith('k:')) {
    const i = khoa.indexOf('/'), k = canvasKho.boCucHienTai().khung.find((x) => x.id === khoa.slice(2, i)), ten = khoa.slice(i + 1)
    if (k && ten === path.basename(ten)) p = path.join(goc, k.ten, ten)
  } else if (khoa && khoa === path.basename(khoa) && !khoa.startsWith('.') && !khoa.startsWith('dai:')) p = path.join(goc, khoa)
  return p && fs.existsSync(p) ? p : null
}
ipcMain.on('canvas:mo', (e, khoa) => {
  if (!laCanvas(e)) return
  khoa = String(khoa || '')
  if (khoa.startsWith('dai:')) { openStoryboardWindow(); return }
  const p = canvasFile(khoa)
  if (p) shell.openPath(p)
})
/* ---- 12/10 (anh: "mirro - figjam co gi lam tuong tu di em"): vat tren bang (ghi chu, chu, hinh, link, mui ten, net ve), xoa khung,
   dan / tha anh tu ngoai vao, nhan doi, keo ra app khac, xuat khung ra PNG / PDF. Luat an toan nam o src/canvas-kho.js. ---- */
ipcMain.handle('canvas:luu-vat', (e, p) => { if (!laCanvas(e)) return null; canvasKho.luuVat(p); return { loiGhi: canvasKho.khongGhiDuoc() } })
ipcMain.handle('canvas:xoa-khung', (e, id) => {
  if (!laCanvas(e)) return null
  const kq = canvasKho.xoaKhung(kho.thuMucAnh(), String(id))
  ghiLog('canvas: xoa khung ' + (kq.ok ? 'xong' : 'KHONG DUOC ' + kq.loi + (kq.giu ? ' (con ' + kq.giu + ' file khac)' : '')))
  return Object.assign({ kq }, canvasNap())
})
/** nguon: [duong dan file] (tha tu Finder) — chep vao thu muc anh. buf: [{ ten, bytes }] (anh keo tu trinh duyet, khong co duong dan). */
ipcMain.handle('canvas:nhap', (e, nguon, buf) => {
  if (!laCanvas(e)) return null
  const goc = kho.baoDamThuMuc(kho.thuMucAnh())
  const kq = canvasKho.nhapFile(goc, Array.isArray(nguon) ? nguon : [])
  for (const b of (Array.isArray(buf) ? buf : []).slice(0, 20)) {
    if (!b || !b.bytes || b.bytes.byteLength > 40 * 1048576) continue
    const r = canvasKho.nhapBuf(goc, b.ten, Buffer.from(b.bytes))
    kq.push(Object.assign({ nguon: b.ten }, r))
  }
  ghiLog('canvas: nhap ' + kq.filter((x) => x.ok).length + '/' + kq.length + ' file tu ngoai')
  return Object.assign({ kq }, canvasNap())
})
ipcMain.handle('canvas:nhan-doi', (e, khoas) => {
  if (!laCanvas(e)) return null
  const goc = kho.thuMucAnh(), kq = []
  for (const kh of (Array.isArray(khoas) ? khoas : []).slice(0, 100)) kq.push(Object.assign({ tu: kh }, canvasKho.nhanDoiAnh(goc, kh)))
  return Object.assign({ kq }, canvasNap())
})
/** Cmd+V: anh trong clipboard -> luu thanh file moi; con lai tra chu de trang xu ly (thu cua Canvas / link / chu thuong). */
ipcMain.handle('canvas:dan', (e) => {
  if (!laCanvas(e)) return null
  const img = clipboard.readImage()
  if (img && !img.isEmpty()) {
    const d = new Date(), p2 = (n) => String(n).padStart(2, '0')
    const r = canvasKho.nhapBuf(kho.baoDamThuMuc(kho.thuMucAnh()), 'dan-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()), img.toPNG())
    return Object.assign({ kieu: 'anh', kq: [r] }, canvasNap())
  }
  return { kieu: 'text', text: String(clipboard.readText() || '').slice(0, 60000) }
})
ipcMain.on('canvas:chep', (e, p) => {
  if (!laCanvas(e) || !p) return
  try {
    if (typeof p.text === 'string' && p.text) clipboard.writeText(p.text.slice(0, 200000))
    else if (p.anh) { const f = canvasFile(p.anh); if (f && canvasKho.kieuCua(f) === 'anh') { const im = nativeImage.createFromPath(f); if (!im.isEmpty()) clipboard.writeImage(im); else if (/\.webp$/i.test(f)) kho.docAnhFile(f).then((i2) => { if (i2) clipboard.writeImage(i2) }).catch(() => {}) } }
  } catch (err) { ghiLog('canvas: chep LOI ' + err.message) }
})
/* XEM NHANH (anh 12/10: "bam dau cach anh se duoc phong to len giong native cua mac os"): macOS -> Quick Look that cua he dieu hanh
   (BrowserWindow.previewFile); noi khac / dai Storyboard / che do do -> tra native:false de trang tu hien lop phong to. */
const canvasXemThu = []
/* MUI TEN TRAI / PHAI trong Quick Look that: Quick Look la cua so cua HE DIEU HANH, trang Canvas khong nhan duoc phim. Nen trong luc no mo,
   dang ky phim tat TOAN HE THONG Left / Right va chuyen cho trang ("canvas:xem-tiep"). GO NGAY khi: Canvas lay lai tieu diem (Quick Look da dong),
   app mat tieu diem (anh sang app khac), cua so dong, hoac sau 2 phut. Chi macOS. */
let qlBat = false, qlHen = null
function qlTat() {
  if (!qlBat) return
  qlBat = false; clearTimeout(qlHen)
  try { globalShortcut.unregister('Left'); globalShortcut.unregister('Right') } catch (e) {}
}
function qlBatDau() {
  qlTat()
  const dk = (phim, h) => {
    try {
      globalShortcut.register(phim, () => {
        if (!canvasWin || canvasWin.isDestroyed() || canvasWin.isFocused()) { qlTat(); return }   // Quick Look khong con mo: nha phim lai
        clearTimeout(qlHen); qlHen = setTimeout(qlTat, 120000)
        canvasWin.webContents.send('canvas:xem-tiep', h)
      })
    } catch (e) { ghiLog('canvas xem-nhanh: dang ky phim ' + phim + ' LOI ' + e.message) }
  }
  dk('Left', -1); dk('Right', 1)
  qlBat = globalShortcut.isRegistered('Left') && globalShortcut.isRegistered('Right')
  if (!qlBat) { try { globalShortcut.unregister('Left'); globalShortcut.unregister('Right') } catch (e) {} ghiLog('canvas xem-nhanh: khong dang ky duoc phim mui ten (Quick Look van xem duoc, khong luot) ') ; return }
  qlHen = setTimeout(qlTat, 120000)
}
app.on('did-resign-active', qlTat)
ipcMain.handle('canvas:xem-nhanh', (e, khoa) => {
  if (!laCanvas(e)) return { ok: false }
  const f = canvasFile(khoa)
  if (!f) return { ok: false }
  if (THU_CANVAS) { canvasXemThu.push(f); return { ok: true, native: false } }
  if (process.platform === 'darwin') {
    try {
      try { canvasWin.closePreviewFile() } catch (err) {}
      canvasWin.previewFile(f, path.basename(f))
      qlBatDau()
      return { ok: true, native: true }
    } catch (err) { ghiLog('canvas xem-nhanh LOI: ' + err.message) }
  }
  return { ok: true, native: false }
})
ipcMain.on('canvas:mo-link', (e, url) => {
  if (!laCanvas(e)) return
  let u = null
  try { u = new URL(String(url || '').trim()) } catch (err) { u = null }
  if (u && (u.protocol === 'http:' || u.protocol === 'https:')) shell.openExternal(u.href)
})
/* KEO RA app khac tu Canvas (A2): trang goi trong nhip dragstart that cua nguoi dung (giu Alt + keo tam, hoac keo nut o goc tam).
   Giong shelf:start-drag: file di qua duongDanKeoAnToan (duong dan la / ky tu la -> lien ket an toan). Dai Storyboard khong co file. */
const canvasKeoRaThu = []
ipcMain.on('canvas:keo-ra', (e, khoas) => {
  if (!laCanvas(e)) return
  const files = []
  for (const kh of (Array.isArray(khoas) ? khoas : []).slice(0, 50)) { const f = canvasFile(kh); if (f) files.push(kho.duongDanKeoAnToan(f)) }
  if (!files.length) return
  let icon = null
  try {
    const buf = kho.laFileAnh(files[0]) ? taoAnhNhoCanvas(files[0]) : null // WebP chua co anh nho trong bo nho thi dung bieu tuong mac dinh
    icon = buf ? nativeImage.createFromBuffer(buf) : null
    if (!icon || icon.isEmpty()) icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'tray.png'))
    icon = icon.resize({ height: 96 })
  } catch (err) { icon = null }
  if (!icon || icon.isEmpty()) { ghiLog('canvas keo-ra LOI: khong tao duoc bieu tuong'); return }
  if (THU_CANVAS) { canvasKeoRaThu.push(files); return }   // do: KHONG bat chuot that
  try { e.sender.startDrag(files.length > 1 ? { file: files[0], files, icon } : { file: files[0], icon }) } catch (err) { ghiLog('canvas keo-ra LOI: ' + err.message) }
})
ipcMain.handle('canvas:xuat', async (e, loai, bytes, ten, w, h) => {
  if (!laCanvas(e) || !bytes) return null
  const buf = Buffer.from(bytes)
  if (buf.length < 100 || buf.length > 120 * 1048576) return { ok: false, loi: 'kich-thuoc' }
  const ext = loai === 'pdf' ? 'pdf' : 'png', base = (canvasKho.tenHopLe(ten) || 'canvas') + ' canvas'
  let dich
  if (THU_CANVAS) dich = path.join(THU_CANVAS.ra, base + '.' + ext)
  else {
    const r = await dialog.showSaveDialog(canvasWin, { defaultPath: path.join(kho.baoDamThuMuc(kho.thuMucAnh()), base + '.' + ext), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] })
    if (r.canceled || !r.filePath) return { ok: false, huy: true }
    dich = r.filePath
  }
  try {
    fs.writeFileSync(dich, ext === 'pdf' ? require('./pdf-anh').taoPdf(buf, Number(w), Number(h)) : buf)
    ghiLog('canvas: xuat ' + ext + ' ' + Math.round(buf.length / 1024) + ' KB')
    if (!THU_CANVAS) shell.showItemInFolder(dich)
    return { ok: true, ten: path.basename(dich) }
  } catch (err) { ghiLog('canvas: xuat LOI ' + (err && err.code)); return { ok: false, loi: 'he-thong', ct: err && err.code } }
})
ipcMain.on('canvas:mo-thu-muc', (e, id) => {
  if (!laCanvas(e)) return
  const goc = kho.baoDamThuMuc(kho.thuMucAnh()), k = id ? canvasKho.boCucHienTai().khung.find((x) => x.id === id) : null
  shell.openPath(k ? path.join(goc, k.ten) : goc)
})
ipcMain.on('canvas:chup', (e) => { if (laCanvas(e) && !THU_CANVAS) startCapture() })
/* [do] --thu-canvas: chay TRANG that + MAIN that tren mot thu muc anh thu, cua so khong hien. Keo / bam bang su kien con tro cua
   chinh trang (cung duong voi tay nguoi dung, tru cai chuot that). Ben chay bai (scripts/test/do-canvas-app.cjs) doi chieu voi dia. */
/** [do] A1: phim tat Canvas + lenh --mo-canvas, KHONG bat Canvas len man (chi dang ky roi go ngay). */
async function thuPhimCanvas() {
  const PHIM = process.env.AIO_THU_PHIM_CANVAS || PHIM_CANVAS_MAC_DINH // ban cai dang chay giu phim mac dinh toan he thong: bai do dung phim rieng
  const kq = { accel: PHIM }
  const qua = (f) => { try { return f() } catch (e) { return 'LOI ' + e.message } }
  kq.macDinhDangKy = dangKyPhimCanvas(PHIM) && globalShortcut.isRegistered(PHIM)
  globalShortcut.unregisterAll()                                  // giong setHotkey()
  kq.saoUnregister = globalShortcut.isRegistered(PHIM)
  kq.sauDoiPhimChup = dangKyPhimCanvas(PHIM) && globalShortcut.isRegistered(PHIM)
  kq.nhanMenu = T('tray.canvas') + (phimCanvasDangKy ? '    ' + formatAccel(phimCanvasDangKy) : '')
  kq.nhanMenuCoPhim = phimCanvasDangKy !== '' && kq.nhanMenu.length > T('tray.canvas').length
  kq.tat = dangKyPhimCanvas('') === false && phimCanvasDangKy === '' && !globalShortcut.isRegistered(PHIM) ? false : 'van dang ky'
  kq.lenhCanvas = qua(() => hanhDongLan2(['app.exe', '--mo-canvas']))
  kq.lenhThuong = qua(() => hanhDongLan2(['app.exe']))
  globalShortcut.unregisterAll()
  return kq
}
async function thuCanvas() {
  const kq = { ban: app.getVersion(), loiTrang: [], buoc: {} }
  const cho = (ms) => new Promise((r) => setTimeout(r, ms))
  setTimeout(() => app.exit(2), Number(process.env.AIO_THU_HAN) || 60000)
  try {
    kho.ghiCauHinh({ thuMucAnh: THU_CANVAS.anh })
    openCanvasWindow()
    const w = canvasWin
    w.webContents.on('console-message', (e, level, msg) => { if (typeof level === 'number' ? level >= 3 : e.level === 'error') kq.loiTrang.push(String(msg || e.message).slice(0, 200)) })
    await new Promise((r) => w.webContents.once('did-finish-load', r))
    const tTai = Date.now()
    await cho(process.env.AIO_THU_CHO ? Number(process.env.AIO_THU_CHO) : 1800)   // bai do mo bang tinh gio tu did-finish-load: dat AIO_THU_CHO nho de do duoc < 1,8 s
    const js = (s) => w.webContents.executeJavaScript(s, true)
    await js(`window.__thu = {
      tt() { const t = window.__cv.trangThai(), q = (s) => [...document.querySelectorAll(s)], b = document.getElementById('bao')
        return { khung: t.khung.map((k) => ({ id: k.id, ten: k.ten, n: Number(document.querySelector('.khung[data-k="' + k.id + '"] b').textContent), o: document.querySelector('.khung[data-k="' + k.id + '"] input').value })),
          muc: t.mucs.map((m) => [m.khoa, m.khung || '']), o: q('.o').length, dem: document.getElementById('dem').textContent, tieu: document.getElementById('tieu').textContent,
          anhXong: q('img.anh').filter((i) => i.complete && i.naturalWidth > 0).length, anhTong: q('img.anh').length, conBay: q('.bay').length, bao: b.classList.contains('hien') ? b.textContent : '', ti: document.getElementById('ti').textContent } },
      keo(sel, selDich, dx, dy) { const a = document.querySelector(sel), b = selDich ? document.querySelector(selDich) : null, bang = document.getElementById('bang'), ra = a.getBoundingClientRect()
        const x0 = ra.left + ra.width / 2, y0 = ra.top + ra.height / 2; let x1 = x0 + (dx || 0), y1 = y0 + (dy || 0)
        if (b) { const rb = b.getBoundingClientRect(); x1 = rb.left + rb.width / 2 + (dx || 0); y1 = rb.top + rb.height / 2 + (dy || 0) }
        const pe = (el, t, x, y) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true }))
        pe(a, 'pointerdown', x0, y0); for (let i = 1; i <= 6; i++) pe(bang, 'pointermove', x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6); pe(bang, 'pointerup', x1, y1) },
      doiTen(id, ten) { const i = document.querySelector('.khung[data-k="' + id + '"] input'); i.value = ten; i.dispatchEvent(new Event('change', { bubbles: true })) },
    }; true`)
    const tt = () => js('window.__thu.tt()')
    // 12/10 bai THU DUNG (scripts/test/thu-dung-canvas.cjs): kich ban rieng thay kich ban co san, van cua so an + userData rieng
    if (process.env.AIO_THU_KICHBAN) {
      await require(process.env.AIO_THU_KICHBAN)({ w, js, cho, kq, tt, tTai, ra: THU_CANVAS.ra, anh: THU_CANVAS.anh, keoRa: canvasKeoRaThu, phim: thuPhimCanvas })
      kq.keoRa = canvasKeoRaThu; kq.xemNhanh = canvasXemThu
      fs.writeFileSync(path.join(THU_CANVAS.ra, 'ket-qua.json'), JSON.stringify(kq, null, 1)); app.exit(0); return
    }
    kq.buoc.dau = await tt()
    await js(`document.getElementById('them').click(); true`); await cho(700)
    await js(`document.activeElement && document.activeElement.blur(); true`)
    kq.buoc.sauTao = await tt()
    const moi = kq.buoc.sauTao.khung.find((k) => !kq.buoc.dau.khung.some((c) => c.id === k.id))
    kq.idMoi = moi ? moi.id : null
    if (moi) {
      await js(`window.__thu.keo('.o[data-khoa="a.png"]', '.khung[data-k="${moi.id}"]'); true`); await cho(900)
      kq.buoc.sauKeoVao = await tt()
      await js(`window.__thu.doiTen('${moi.id}', 'Ý tưởng Tết'); true`); await cho(800)
      kq.buoc.sauDoiTen = await tt()
      await js(`window.__thu.doiTen('${moi.id}', '///'); true`); await cho(700)
      kq.buoc.sauTenSai = await tt()
      await js(`window.__thu.keo('.khung[data-k="${moi.id}"] .goc', null, -60, -40); true`); await cho(800)   // thu nho khung: tam a.png van phai nam trong
      kq.buoc.sauDoiCo = await tt()
      await js(`window.__thu.keo('.o[data-khoa="a.png"]', '#tieu', 0, 60); true`); await cho(900)
      kq.buoc.sauKeoRa = await tt()
    }
    await js(`window.__cv.vua(); true`); await cho(300)
    try { fs.writeFileSync(path.join(THU_CANVAS.ra, 'canvas.png'), (await w.webContents.capturePage()).toPNG()) } catch (e) { kq.loiChup = e.message }
  } catch (e) { kq.loi = e.message }
  kq.keoRa = canvasKeoRaThu
  try { fs.writeFileSync(path.join(THU_CANVAS.ra, 'ket-qua.json'), JSON.stringify(kq, null, 1)) } catch (e) {}
  app.exit(0)
}
ipcMain.on('shelf:open-video', () => openVideoWindow())

/* 01/10 10:4x anh chot: quay LUON co tieng; vao khay moi chon "Co tieng / Khong tieng" cho tung video.
   Ban KHONG TIENG = file rieng nam canh ban goc, ten them "-khong-tieng" (src/mp4-bo-tieng.js: chep + doi ten hop
   tieng thanh 'free', khong nen lai hinh, 90 MB = 27 ms). Tao 1 lan khi nguoi dung chon, GIU tren dia (Premiere noi
   file theo duong dan — xoa di la mat lien ket). Lua chon ghi vao so (boTieng) nen mo lai khay van nho. */
/* banKhongTiengCo: file ban Khong tieng CON TREN DIA (de xoa / tinh dung luong / ghi de). banKhongTieng: chi tra file khi no THAT SU
   khong con tieng (06/11: ban tao truoc lan sua chi doi ten hop, du lieu tieng van nam trong file -> khong dung lai, tao lai). */
function banKhongTiengCo(m) { return m && m.fileKhongTieng && fs.existsSync(m.fileKhongTieng) ? m.fileKhongTieng : null }
function banKhongTieng(m) { const f = banKhongTiengCo(m); return f && sachTieng(f) ? f : null }
/* 06/10 ban GIF: file `.gif` cung ten nam canh video, tao 1 lan khi nguoi dung chon GIF (src/xuat-gif.js), GIU tren dia. */
function banGif(m) { return m && m.fileGif && fs.existsSync(m.fileGif) ? m.fileGif : null }
function bytesGif(m) { const g = banGif(m); if (!g) return 0; try { return fs.statSync(g).size } catch (e) { return 0 } }
/* File nguoi dung DANG CHON cua 1 video: dung khi keo tha ra ngoai va khi bam Mo thu muc. */
function fileDangChon(m) { return (m.chonGif && banGif(m)) || (m.boTieng && banKhongTieng(m)) || m.file }
function bytesSeXoa(m) { const k = banKhongTiengCo(m); let b = m.bytes; if (k) { try { b += fs.statSync(k).size } catch (e) {} } return b + bytesGif(m) }
/* Trang thai lua chon tra ve khay sau moi lan doi ban (Co tieng / Khong tieng / GIF) */
function trangThaiBan(m) { return { ok: true, boTieng: !!(m.boTieng && banKhongTieng(m)), chonGif: !!(m.chonGif && banGif(m)), bytesGif: bytesGif(m), bytesXoa: bytesSeXoa(m) } }

ipcMain.handle('video:get-data', () => {
  const moiId = videoMoi
  videoMoi = null // chi danh dau "moi" dung 1 lan (mo lai / reload khong tu phat nua)
  // 02/10: video do app quay nam tren dia ma khong co trong so (so hong, ghi so that bai) -> dua lai truoc khi hien
  try {
    const r = khoVideo.doiChieu(kho.thuMucAnh(), { coTieng: coDuongTieng })
    if (r.them || r.loi) ghiLog('video doi chieu so voi dia: them ' + r.them + ' muc' + (r.loi ? ', LOI ' + r.loi : ''))
  } catch (e) { ghiLog('video doi chieu LOI: ' + e.message) }
  const ds = khoVideo.danhSach().map((m) => ({
    id: m.id, ten: path.basename(m.file), url: pathToFileURL(m.file).href,
    ms: m.ms, w: m.w, h: m.h, bytes: m.bytes, taoLuc: m.taoLuc, loi: !!m.loi,
    coNutTieng: !!m.tieng && /\.mp4$/i.test(m.file), // video quay khong tieng (mac) / webm: khong co gi de chon
    boTieng: !!(m.boTieng && banKhongTieng(m)),
    bytesXoa: bytesSeXoa(m),
    // 06/10 GIF: chi tao duoc tu MP4 (bo tach hop cua src/gif doc H.264 trong MP4 phan manh; webm thi khong)
    gifDuoc: /\.mp4$/i.test(m.file), chonGif: !!(m.chonGif && banGif(m)), bytesGif: bytesGif(m),
  }))
  return { ds, moiId, lang, dangQuay: !!ghiHinh, gifToiDaMs: xuatGif.MAC_DINH.toiDaMs }
})

/* 06/10 chon / bo chon ban GIF cua 1 video. Lan dau chon: tao file `.gif` canh video (bao tien do ve khay qua
   'video:gif-tien-do'); cac lan sau dung lai file da co. Tra trangThaiBan() hoac { ok: false, loi }. */
/* 06/10 ECC soat, 2 cuoc dua trong luc GIF dang duoc tao (mat vai giay):
   - video bi XOA giua chung -> truoc day GIF van duoc ghi ra, so khong con muc -> file .gif mo coi nam lai trong thu muc anh;
   - nguoi dung chon lai "Co tieng / Khong tieng" (dong mo khay, doi ngon ngu roi bam) -> GIF xong lai de `chonGif: true`. */
const gifCo = luatMain.taoCoGif() // co "dang tao GIF" + "da chon ban khac" cua tung video (src/luat-main.js)
ipcMain.handle('video:chon-gif', async (e, id, chon) => {
  const m = khoVideo.tim(id)
  if (!m || !fs.existsSync(m.file)) return { ok: false, loi: 'khong co video' }
  if (!chon) {
    gifCo.chonBanKhac(id)
    const m2 = khoVideo.sua(id, { chonGif: false })
    return m2 ? trangThaiBan(m2) : { ok: false, loi: 'khong ghi duoc so' }
  }
  let f = banGif(m)
  let cat = false
  let boChon = false
  if (!f) {
    if (!/\.mp4$/i.test(m.file)) return { ok: false, loi: 'khong-ho-tro' }
    f = xuatGif.duongDich(m.file) // 28/12: ten CON TRONG; truoc day luon la <ten video>.gif va de len file GIF nguoi dung da sua cung ten
    if (!f) return { ok: false, loi: 'khong dat duoc ten file' }
    /* 06/11 (Codex soat, loi 7): video nay DANG tao GIF (dong mo khay roi bam lai) -> tu choi NGAY, truoc khi dong vao co. Truoc
       day yeu cau thu hai xoa co "da chon ban khac" cua yeu cau dau, GIF xong tu chon lai GIF du nguoi dung vua chon Khong tieng. */
    if (!gifCo.batDau(id)) return { ok: false, loi: 'dang-ban' }
    let r
    try {
      r = await xuatGif.xuat(m.file, f, null, (p) => { try { if (!e.sender.isDestroyed()) e.sender.send('video:gif-tien-do', id, p) } catch (err) {} })
    } finally { boChon = gifCo.ketThuc(id) }
    if (!r.ok) return { ok: false, loi: r.loi }
    cat = r.cat
    const con = khoVideo.tim(id)
    if (!con || !fs.existsSync(m.file)) { // video da bi xoa trong luc tao: GIF vua ghi la file dan xuat, khong de lai
      try { fs.unlinkSync(f) } catch (err) { ghiLog('video gif ' + id + ': video da bi xoa, KHONG go duoc ' + f + ': ' + err.message) }
      ghiLog('video gif ' + id + ': video bi xoa trong luc tao GIF -> bo file GIF vua tao')
      return { ok: false, loi: 'khong co video' }
    }
  }
  const m2 = khoVideo.sua(id, boChon ? { fileGif: f } : { chonGif: true, fileGif: f })
  return m2 ? Object.assign(trangThaiBan(m2), { cat }) : { ok: false, loi: 'khong ghi duoc so' }
})

ipcMain.handle('video:chon-tieng', (_e, id, coTieng) => {
  const m = khoVideo.tim(id)
  if (!m || !m.tieng || !fs.existsSync(m.file)) return { ok: false, loi: 'khong co video / video khong co tieng' }
  gifCo.chonBanKhac(id) // dang tao GIF ma nguoi dung chon ban khac: GIF xong khong duoc gianh lai lua chon
  if (coTieng) {
    const m2 = khoVideo.sua(id, { boTieng: false, chonGif: false })
    return m2 ? trangThaiBan(m2) : { ok: false, loi: 'khong ghi duoc so' }
  }
  let f = banKhongTieng(m)
  if (!f) {
    f = banKhongTiengCo(m) || m.file.replace(/\.mp4$/i, '') + '-khong-tieng.mp4' // ban cu con tieng: ghi de len chinh no
    const t0 = Date.now()
    const r = taoBanKhongTieng(m.file, f)
    ghiLog('video bo tieng ' + id + ': ' + (r.ok ? 'xong ' + (Date.now() - t0) + ' ms, ' + r.soTraf + ' doan -> ' + f : 'LOI ' + r.loi))
    if (!r.ok) return { ok: false, loi: r.loi }
  }
  const m2 = khoVideo.sua(id, { boTieng: true, fileKhongTieng: f, chonGif: false })
  return m2 ? trangThaiBan(m2) : { ok: false, loi: 'khong ghi duoc so' }
})

/* Anh nho lam ICON luc keo (renderer ve khung dau cua video ra canvas). Giu toi da 40. */
const videoIcon = new Map() // id -> NativeImage
ipcMain.on('video:icon', (_e, id, dataUrl) => {
  if (!khoVideo.MAU_ID.test(String(id)) || typeof dataUrl !== 'string') return
  try {
    const img = nativeImage.createFromDataURL(dataUrl)
    if (img.isEmpty()) return
    videoIcon.delete(id); videoIcon.set(id, img)
    while (videoIcon.size > 40) videoIcon.delete(videoIcon.keys().next().value)
  } catch (e) {}
})
ipcMain.on('video:keo', (e, id) => {
  const m = khoVideo.tim(id)
  if (!m || !fs.existsSync(m.file)) { ghiLog('video keo ' + id + ': khong con file'); return }
  try {
    const duong = kho.duongDanKeoAnToan(fileDangChon(m)) // ban Co tieng / Khong tieng theo nut dang chon tren khay
    let icon = videoIcon.get(id)
    if (!icon || icon.isEmpty()) icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'tray.png')).resize({ height: 64, quality: 'best' })
    const t0 = Date.now()
    e.sender.startDrag({ file: duong, icon }) // ☠️ Windows: chan toi khi THA chuot -> so duoi la thoi gian tay keo
    ghiLog('video keo ' + id + ': tay keo ' + (Date.now() - t0) + ' ms -> ' + duong)
  } catch (err) { ghiLog('video keo LOI: ' + err.message) }
})
ipcMain.on('video:mo-thu-muc', (_e, id) => {
  const m = khoVideo.tim(id)
  if (m && fs.existsSync(m.file)) shell.showItemInFolder(fileDangChon(m))
  else shell.openPath(kho.baoDamThuMuc(kho.thuMucAnh()))
})
/* 28/12 (soat): lenh XOA (video, dai, khung) chi nhan tu chinh cua so Khay. Hoi "bam lan nua de xoa" nam o giao dien nen tien trinh chinh phai tu kiem ai goi. */
const tuCuaSoKhay = (e) => !!khayWin && !khayWin.isDestroyed() && !!e && e.sender === khayWin.webContents
/* Xoa = dua file vao THUNG RAC (lay lai duoc) roi go khoi so. Nut tren khay noi ro dung luong + bam 2 lan. */
ipcMain.handle('video:xoa', async (e, id) => {
  if (!tuCuaSoKhay(e)) { ghiLog('video xoa ' + id + ': TU CHOI, lenh khong den tu cua so Khay'); return { ok: false } }
  const m = khoVideo.tim(id)
  if (!m) return { ok: false }
  /* 06/10 ECC soat: truoc day xoa ban GOC truoc, ban dan xuat sau -> ban goc da vao Thung rac ma GIF bi khoa thi tra loi,
     so con muc nhung hang bien khoi khay (file goc mat), GIF mo coi. Nay: ban DAN XUAT di truoc (hong thi ghi log, di tiep:
     chung tao lai duoc), ban GOC di sau cung; goc khong xoa duoc thi tra loi va so + file goc con nguyen de bam lai. */
  for (const f of [banKhongTiengCo(m), banGif(m)]) { // ban khong tieng + ban GIF (neu da tao): nut Xoa ghi tong dung luong ca ba
    if (!f) continue
    try { await shell.trashItem(f) } catch (err) { ghiLog('video xoa ' + id + ': KHONG dua duoc ban dan xuat vao thung rac (' + f + '): ' + err.message) }
  }
  try {
    if (fs.existsSync(m.file)) await shell.trashItem(m.file)
  } catch (err) {
    ghiLog('video xoa ' + id + ' LOI dua vao thung rac: ' + err.message)
    return { ok: false, loi: err.message }
  }
  try { const fp = conTroQuay.duongPhu(m.file); if (fs.existsSync(fp)) await shell.trashItem(fp) } catch (err) { ghiLog('video xoa ' + id + ': khong dua duoc file con tro vao thung rac: ' + err.message) }
  khoVideo.bo(id)
  videoIcon.delete(id)
  ghiLog('video xoa ' + id + ' -> thung rac: ' + m.file)
  return { ok: true }
})

/* ── Storyboard Strip IPC ────────────────────────────────────────────── */
ipcMain.on('shelf:open-storyboard', () => { daiQuay = null; openStoryboardWindow() })

/* 29/09 KHAY STORYBOARD = danh sach DAI trong kho (moi dai 1 hang), KHONG lay anh chup thuong cua khay nua
   (anh chot "2 khay cho 2 tac vu rieng"). Khung di qua aioshot://dai/<id>/<seq>.jpg. Mo tu QUAY 3 GIAY: dai moi
   (moiId) tu luu PNG dung MOT lan (mo lai / reload khong luu nua). */
ipcMain.handle('storyboard:get-data', () => {
  let moiId = null, tuLuu = false
  if (daiQuay) { moiId = daiQuay.moiId; tuLuu = !!daiQuay.tuLuu; daiQuay.tuLuu = false }
  const dais = khoDai.danhSach().map((m) => ({
    id: m.id, taoLuc: m.taoLuc,
    khung: m.khung.map((k) => ({ seq: k.seq, w: k.w, h: k.h, url: 'aioshot://dai/' + m.id + '/' + k.seq + '.jpg' })),
  }))
  return { dais, moiId, tuLuu, lang }
})
ipcMain.handle('storyboard:bo-khung', (e, id, seq) => {
  if (!tuCuaSoKhay(e)) return { ok: false }
  try {
    const m = khoDai.boKhung(id, seq)
    ghiLog('storyboard bo khung ' + seq + ' cua ' + id + (m ? ' (con ' + m.khung.length + ')' : ' (het khung -> xoa dai)'))
    return { ok: true, conLai: m ? m.khung.length : 0 }
  } catch (err) { ghiLog('storyboard bo khung ' + seq + ' cua ' + id + ' LOI: ' + err.message); return { ok: false } } // khong ghi duoc so dai: khung con nguyen
})
ipcMain.handle('storyboard:xoa-dai', (e, id) => {
  if (!tuCuaSoKhay(e)) return { ok: false }
  let ok = false
  try { ok = khoDai.xoaDai(id) } catch (err) { ghiLog('storyboard xoa dai ' + id + ' LOI: ' + err.message) }
  ghiLog('storyboard xoa dai ' + id + ': ' + (ok ? 'OK' : 'khong co'))
  return { ok }
})

/* [ra 28/09 Claude] Renderer gui THANG byte PNG (Uint8Array), khong qua base64 dataURL (+33%) va main
   KHONG giai ma roi nen PNG lai lan nua (ban dau: createFromDataURL -> toPNG). Do ban dau (anh nhieu chu):
   3 anh 10,2 MB / 5 anh 15,1 MB / 20 anh 25,8 MB chuoi base64 qua IPC.
   Dai KEO ra ngoai = FILE THAT trong thu muc anh, ten duy nhat. Ban dau ghi .keo/storyboard-strip.png:
   (1) kho.thuMucKeo KHONG duoc export -> TypeError -> keo khong bao gio chay; (2) .keo bi xoa moi lan mo
   app -> Premiere mat media; (3) cung mot ten -> lan keo sau ghi de dai Premiere da nhan. */
let sbDemTen = 0
function luuFileStoryboard(buf) {
  const dir = kho.baoDamThuMuc(kho.thuMucAnh())
  const d = new Date()
  const p = (v, k) => String(v).padStart(k || 2, '0')
  const tenFile = 'shotandsave-storyboard-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '-' + p(d.getMilliseconds(), 3) + '-' + (++sbDemTen) + '.png'
  const filePath = path.join(dir, tenFile)
  fs.writeFileSync(filePath, buf)
  return filePath
}
const layBuf = (u8) => (u8 && u8.byteLength ? Buffer.from(u8.buffer ? u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) : u8) : null)

ipcMain.handle('storyboard:copy', (_e, u8) => {
  const buf = layBuf(u8)
  if (!buf) return { ok: false }
  try {
    const img = nativeImage.createFromBuffer(buf)
    if (img.isEmpty()) throw new Error('anh rong')
    clipboard.writeImage(img)
    ghiLog('storyboard chep vao clipboard: OK ' + Math.round(buf.length / 1024) + ' KB')
    return { ok: true }
  } catch (err) {
    ghiLog('storyboard copy LOI: ' + err.message)
    return { ok: false, error: err.message }
  }
})

ipcMain.handle('storyboard:save', (_e, u8) => {
  const buf = layBuf(u8)
  if (!buf) return { ok: false }
  try {
    const filePath = luuFileStoryboard(buf)
    ghiLog('storyboard luu file: ' + filePath)
    // 29/09 anh chot "tach han": dai KHONG vao khay anh thuong nua (truoc: shelfAdd)
    return { ok: true, filePath }
  } catch (err) {
    ghiLog('storyboard save LOI: ' + err.message)
    return { ok: false, error: err.message }
  }
})

/* 29/09 KEO CA DAI (anh: "click and drag ca mot cuon tha vao phan mem"). Truoc day renderer ve canvas + toBlob
   SAU dragstart roi moi gui byte sang day -> startDrag tre so voi tay (anh: "khong da"). Nay renderer VE SAN khi re
   chuot vao hang, byte PNG giu o day (toi da 6 dai, bo dai cu nhat); dragstart chi gui id -> ghi file (neu chua co)
   + startDrag ngay. File: thu muc anh, ten theo id + danh sach khung (ver) -> keo lai cung dai KHONG ghi them file
   moi, bo 1 khung la ten moi (khong ghi de file Premiere da nhan — ly do o chu thich luuFileStoryboard). */
const sbVeSan = luatMain.taoBoVeSan(6) // id -> { ver, buf, icon, file }; toi da 6, them() tra id bi loai
const MAU_VER = /^[0-9-]{1,40}$/
ipcMain.handle('storyboard:chuan-bi-keo', (_e, id, ver, u8, iconDataUrl, msVe) => {
  const buf = layBuf(u8)
  if (!khoDai.MAU_ID.test(String(id)) || !MAU_VER.test(String(ver)) || !buf) return { ok: false }
  let icon = iconDataUrl ? nativeImage.createFromDataURL(iconDataUrl) : null
  if (!icon || icon.isEmpty()) icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png')).resize({ height: 64 })
  const boDi = sbVeSan.them(id, { ver, buf, icon, file: null })
  /* 06/11 (Codex soat, loi 6): dai bi loai khoi 6 muc nay ma giao dien van nho "da ve san" -> re qua 7 dai la dai dau het keo
     duoc (keo-dai bo qua im lang). Nay bao ve ID da loai trong cau tra loi de giao dien quen no va ve lai o lan re chuot sau. */
  ghiLog('storyboard ve san ' + id + ' v' + ver + ': ' + (msVe | 0) + ' ms, ' + Math.round(buf.length / 1024) + ' KB' + (boDi.length ? ' (loai ' + boDi.join(',') + ')' : ''))
  return { ok: true, boDi }
})
ipcMain.on('storyboard:keo-dai', (e, id, ver) => {
  const t0 = Date.now()
  const rec = sbVeSan.lay(id)
  if (!rec || rec.ver !== ver) { ghiLog('storyboard keo ' + id + ': CHUA ve san (bo qua)'); return }
  try {
    if (!rec.file || !fs.existsSync(rec.file)) {
      const dir = kho.baoDamThuMuc(kho.thuMucAnh())
      const ten = 'shotandsave-' + String(id).replace('dai-', 'storyboard-') + '-shot' + ver + '.png'
      rec.file = luatMain.datPng(dir, ten, rec.buf) // 28/12: chac chan la file DU, khong de len file nguoi dung da sua (xem luat-main.js)
    }
    const duong = kho.duongDanKeoAnToan(rec.file)
    const msChuanBi = Date.now() - t0
    // ☠️ startDrag tren Windows CHAN toi khi THA chuot -> do quanh no la do thoi gian tay keo, KHONG phai do tre
    // (29/09 ban dau ghi "startDrag sau 2520 ms" — do la anh dang keo). Tach 2 so.
    e.sender.startDrag({ file: duong, icon: rec.icon })
    ghiLog('storyboard keo ' + id + ': chuan bi ' + msChuanBi + ' ms (tre truoc khi keo), tay keo ' + (Date.now() - t0 - msChuanBi) + ' ms -> ' + duong)
  } catch (err) {
    ghiLog('storyboard keo LOI: ' + err.message)
    baoNguoiDung(T('app.khongKeoDuoc').replace('{thuMuc}', kho.thuMucAnh())) // 28/12: truoc day chi ghi nhat ky, tay keo khong thay gi xay ra
  }
})

ipcMain.on('storyboard:close', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w && !w.isDestroyed()) w.close()
})

/* ── DOI CO khay bang tay nam goc TREN-TRAI (anh Tien 14/09 "keo cai khay to ra") ──
   Cung luat voi keo di chuyen: neo bounds mot lan, renderer gui delta TUYET DOI,
   main tinh co moi = neo - delta (keo len/trai = to ra), kep [san, tran], GIU
   NGUYEN goc DUOI-PHAI (khay thuong dat goc phai duoi man hinh -> to ra phia
   trong man). Tha chuot -> luu `khayCo[kieu]` + vi tri. */
const resizeAnchors = new Map()
ipcMain.on('shelf:resize-start', (e, goc) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (w && !w.isDestroyed()) resizeAnchors.set(e.sender.id, Object.assign(w.getBounds(), { goc: goc || 'tl' }))
})
ipcMain.on('shelf:resize-to', (e, tongDx, tongDy) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  const neo = resizeAnchors.get(e.sender.id)
  if (!w || w.isDestroyed() || !neo) return
  const min = coKhayMin(), max = coKhayMax()
  const kep = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)))
  /* 15/09 anh xin keo CA 4 GOC: goc dang keo di theo chuot, goc DOI DIEN dung yen.
     trai (tl/bl): keo trai = to ra, x doi; phai (tr/br): keo phai = to ra, x giu.
     tren (tl/tr): keo len = to ra, y doi; duoi (bl/br): keo xuong = to ra, y giu. */
  const goc = neo.goc || 'tl'
  const trai = goc === 'tl' || goc === 'bl', tren = goc === 'tl' || goc === 'tr'
  const nw = kep(neo.width + (trai ? -tongDx : tongDx), min.w, max.w)
  const nh = kep(neo.height + (tren ? -tongDy : tongDy), min.h, max.h)
  w.setBounds({ x: trai ? neo.x + neo.width - nw : neo.x, y: tren ? neo.y + neo.height - nh : neo.y, width: nw, height: nh })
})
ipcMain.on('shelf:resize-end', (e) => {
  resizeAnchors.delete(e.sender.id)
  const w = BrowserWindow.fromWebContents(e.sender)
  if (!w || w.isDestroyed()) return
  const b = w.getBounds()
  const khayCo = Object.assign({}, kho.docCauHinh().khayCo || {}, { [kieuKhay()]: { w: b.width, h: b.height } })
  kho.ghiCauHinh({ khayCo, viTriKhay: { x: b.x, y: b.y } })
  ghiLog('khay doi co ' + kieuKhay() + ' ' + b.width + 'x' + b.height)
  ghimXep.xepHet(220)
})

/* ── [do that] Keo khay co lam no phinh ra khong? ────────────────────────
   Anh Tien 24/08: *"drag cai khay la cang nay no tu scale to ra"*. Khong doan
   nguyen nhan — mo phong dung duong ma renderer goi (`shelf:move` tung buoc
   nho), ghi lai kich thuoc sau moi buoc, keo QUA CA man hinh thu hai vi may
   anh Tien co 2 man khac DPI. */
function doKeoKhay() {
  const dong = []
  const w = ensureShelf()
  w.showInactive()

  const ghi = (nhan) => {
    const b = w.getBounds()
    dong.push(`${nhan}\tx=${b.x}\ty=${b.y}\tw=${b.width}\th=${b.height}`)
  }

  dong.push('=== MAN HINH ===')
  for (const d of screen.getAllDisplays()) {
    dong.push(`display ${d.id}\tscale=${d.scaleFactor}\tbounds=${JSON.stringify(d.bounds)}`)
  }
  dong.push(`=== KHAY: kich thuoc khai bao ${SHELF_W}x${SHELF_H} ===`)

  /* ☠️ Moc so sanh la bounds NGAY TRUOC KHI KEO, khong phai hang SHELF_W/H.
     Cua so tao ra o DPI 1.25 bao ve 382x130 du xin 380x128 — do la quy doi
     DIP, khong phai phinh. So voi hang so thi phep do bao dong gia. */
  const truoc = w.getBounds()
  ghi('truoc-khi-keo')

  // Keo 120 buoc x 12px sang trai -> di qua man hinh khac (neu co).
  // Di dung duong THAT ma renderer goi: neo mot lan, roi gui delta TUYET DOI.
  const wcId = w.webContents.id
  batDauKeo(w, wcId)
  let buoc = 0
  const timer = setInterval(() => {
    buoc++
    keoDen(w, wcId, -12 * buoc, 0)
    if (buoc % 20 === 0) ghi(`sau-${buoc}-buoc`)
    if (buoc >= 120) {
      clearInterval(timer)
      ketThucKeo(wcId)
      ghi('ket-thuc')
      const b = w.getBounds()
      const phinh = b.width !== truoc.width || b.height !== truoc.height
      dong.push(phinh
        ? `KET LUAN: KHAY DA PHINH khi keo — ${truoc.width}x${truoc.height} -> ${b.width}x${b.height}`
        : `KET LUAN: OK — giu nguyen ${b.width}x${b.height} sau 120 buoc keo`)
      try {
        const dir = path.join(__dirname, '..', '.selftest')
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'drag.txt'), dong.join('\n') + '\n')
      } catch (err) { console.error(err) }
      console.log(dong.join('\n'))
      setTimeout(() => forceQuit(), 400)
    }
  }, 16)
}

ipcMain.on('shelf:save-pos', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (!w || w.isDestroyed()) return
  const [x, y] = w.getPosition()
  kho.ghiCauHinh({ viTriKhay: { x, y } })
})
