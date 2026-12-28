'use strict'
/* =========================================================================
   CHUP MOI CUA SO cua app o che do AN (28/12/2026) — de NHIN giao dien truoc / sau khi sua, khong phai bai cham dat / truot.
   Chay:  node scripts/test/chup-moi-cua-so.cjs <thu muc ra> <thu muc anh .jpg> [chi=khay,ghim] [lang=vi] [sf=2]
   Nap THAT trang + preload cua app, du lieu gia lap o main. Cua so offscreen: khong hien len man, khong cuop chuot, khong dung ban dang cai
   (userData rieng). Canvas KHONG nam o day: dung `npm run thu:canvas` (AIO_GIU=<thu muc>).
   Che do DO (do=1, dung boi do-mat-phim.cjs): khong ghi anh, moi cua so chay bo do JS_DO roi in mot dong "DO=<json>". co=nho: moi cua so o co nho nhat.
   Cua so TRONG SUOT (khay, ghim, dong ho, nut tron, the lan dau) ra PNG co kenh trong suot: dat len mot nen anh khi xem.
   ========================================================================= */
const path = require('path')
const fs = require('fs')
const ROOT = path.resolve(__dirname, '..', '..')

if (!process.versions.electron) {
  const { spawnSync } = require('child_process')
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  const ts = process.argv.slice(2)
  const sf = (ts.find((x) => x.startsWith('sf=')) || 'sf=2').slice(3)
  const r = spawnSync(require('electron'), [__filename, ...ts, '--force-device-scale-factor=' + sf], { env, stdio: 'inherit', timeout: 170000 })
  process.exit(r.status == null ? 1 : r.status)
}

process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const { app, BrowserWindow, ipcMain, protocol, nativeImage } = require('electron')
const { pathToFileURL } = require('url')
process.on('uncaughtException', (e) => { console.log('LOI ' + (e && e.stack)); app.exit(1) })
const ts = process.argv.slice(2).filter((x) => !x.startsWith('--'))
const [RA, ANH] = ts.filter((x) => !/^\w+=/.test(x)).map((x) => path.resolve(x))
const o = Object.fromEntries(ts.filter((x) => /^\w+=/.test(x)).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]))
const LANG = o.lang || 'vi', SF = Number(o.sf || 2)
const chi = o.chi ? new Set(o.chi.split(',')) : null
fs.mkdirSync(RA, { recursive: true })
app.setPath('userData', path.join(app.getPath('temp'), 'aio-chup-ui-' + process.pid))
app.commandLine.appendSwitch('force-device-scale-factor', String(SF))
app.on('window-all-closed', () => {})
protocol.registerSchemesAsPrivileged([{ scheme: 'aioshot', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
setTimeout(() => { console.log('LOI qua gio'); app.exit(3) }, 160000)
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
const JS_DO = o.do ? fs.readFileSync(path.join(__dirname, 'mat-phim-trang.js'), 'utf8') : ''
const NHO = o.co === 'nho' // co nho nhat cua tung cua so (minWidth / minHeight trong src/*.js)
const HONG = { an: '.nut[hidden][id], .chon-nut[hidden][id] { display: inline-flex !important; }', chu: '.nut, .nhan-chon, .chon-nut { letter-spacing: .5em !important; }', mau: 'body, body * { color: #3a3a3c !important; }' }[o.hong] || ''

const JPG = fs.readdirSync(ANH).filter((f) => /\.jpe?g$/i.test(f)).sort()
const chonAnh = (i) => path.join(ANH, JPG[(i * 7) % JPG.length])
const img = (i) => nativeImage.createFromPath(chonAnh(i))
const url = (i, w) => 'data:image/jpeg;base64,' + (w ? img(i).resize({ width: w }) : img(i)).toJPEG(86).toString('base64')
const MP4 = fs.readdirSync(ANH).find((f) => /\.mp4$/i.test(f))

/* ── Du lieu gia lap ── */
ipcMain.on('i18n:lang', (e) => { e.returnValue = LANG })
ipcMain.on('hotkey:display', (e) => { e.returnValue = 'Shift + `' })
let khayKieu = 'ngang'
ipcMain.on('khay:kieu', (e) => { e.returnValue = khayKieu })
ipcMain.handle('hotkey:lay', () => ({ chup: 'Shift + `' }))
ipcMain.handle('settings:get', () => ({ hotkey: 'Shift+`', def: 'CommandOrControl+Shift+S', isMac: false, saveFolder: 'C:\\Users\\hadan\\AppData\\Local\\shotandsave', lang: LANG, version: require(path.join(ROOT, 'package.json')).version,
  anhLoai: 'jpeg', anhChatLuong: 'cao', tuDatTen: false, tenMau: '', tenViDu: 'shotandsave-2026-12-28', khayKieu: 'ngang', khaySoAnh: 10, khayTuThu: 5, lamMoKieu: 'mosaic', quayMic: true, quayHienChuot: true, quayHienPhim: false,
  anNut: [], kinhLup: true, tuChepXong: true, hotkeyLai: 'Shift+Alt+S', defLai: 'Shift+Alt+S', phimCanvas: '', defCanvas: '', moCung: { hoTro: true, bat: true, biChan: false } }))
ipcMain.handle('bq:get', () => ({ loai: 'da-kich-hoat', maHienThi: 'AIOSS-****-7F3A', choPhepChup: true }))
ipcMain.handle('capnhat:get', () => ({ coBanMoi: false, hienTai: '0.12.0' }))
ipcMain.handle('capnhat:tien-do', () => null)
ipcMain.handle('lamdep:get-data', () => ({ png: img(2).toPNG(), ten: 'shotandsave-2026-12-28-095156.jpg' }))
const moTa = LANG === 'vi' ? ['Mở phần mềm và chọn dự án', 'Bấm nút Xuất ở góc phải', 'Chọn chất lượng rồi lưu'] : ['Open the app and pick a project', 'Press Export in the top right corner', 'Pick a quality and save']
ipcMain.handle('tl:lay', () => ({ tieuDe: LANG === 'vi' ? 'Cách xuất video' : 'How to export a video', anhMat: 0,
  khay: Array.from({ length: 7 }, (_, i) => ({ khoa: 'k' + i, ten: 'k' + i + '.jpg', thumb: url(i, 260), w: 1920, h: 1080 })),
  buoc: moTa.map((m, i) => ({ khoa: 'k' + i, ten: 'k' + i + '.jpg', thumb: url(i, 260), moTa: m })) }))
ipcMain.handle('tl:luu-nhap', () => true)
ipcMain.handle('sua:get-data', () => (MP4 ? { id: 'v', ten: 'shotandsave-video-2026-12-28.mp4', url: pathToFileURL(path.join(ANH, MP4)).href, ms: 6000, w: 1280, h: 720, coTieng: true, daBoTieng: false,
  conTro: { mau: Array.from({ length: 60 }, (_, i) => [i * 100, 300 + i * 8, 200 + i * 3, i % 20 === 0 ? 1 : 0]), tre: 0, w: 1280, h: 720 }, dangXuat: false } : null))
const TT = { tong: 409, daDoc: 409, choDoc: 0, tamDung: false }
ipcMain.handle('tim-anh:tim', () => ({ tong: 409, ms: 4, daCat: false, trangThai: TT, ds: Array.from({ length: 12 }, (_, i) => ({ duong: 'a' + i, loai: i === 3 ? 'video' : i === 6 ? 'dai' : 'anh', mt: Date.now() - i * 5400000, daDoc: true,
  doan: i % 3 === 0 ? ['Đã gửi ', 'hoá đơn', ' cho khách sáng nay'] : null })) }))
ipcMain.handle('tim-anh:thumb', (_e, d) => new Uint8Array(img(Number(String(d).slice(1)) || 0).resize({ width: 520 }).toJPEG(84)))
ipcMain.handle('tim-anh:trang-thai', () => TT)
ipcMain.handle('tim-anh:chu-ban-dau', () => '')
ipcMain.handle('storyboard:get-data', () => ({ dais: [] })); ipcMain.handle('video:get-data', () => ({ ds: [], gifToiDaMs: 60000 }))
for (const k of ['lop-doc', 'lop-xoa', 'ocr-tu']) ipcMain.handle('pin:' + k, () => null)
ipcMain.handle('overlay:ocr', async () => ({ ok: true, boDoc: 'tesseract', dong: LANG === 'vi' ? ['Chào anh, em gửi lại bản dựng mới', 'Hạn nộp: thứ Sáu, 17 giờ', 'Tổng thời lượng 1 phút 42 giây', 'Nhạc: Winter Light'] : ['Hi, here is the new cut', 'Due Friday, 5 pm', 'Total length 1 min 42 s', 'Music: Winter Light'] }))
ipcMain.handle('overlay:ocr-tu', () => ({ ok: true, dong: [], w: 0, h: 0 }))

/* ── Mo cua so ── */
async function mo(trang, preload, w, h, q, trong) {
  const c = new BrowserWindow({ x: 0, y: 0, width: w, height: h, show: false, frame: false, transparent: !!trong, backgroundColor: trong ? '#00000000' : '#0c0c0d',
    webPreferences: { offscreen: { deviceScaleFactor: SF }, preload: preload ? path.join(ROOT, 'src', preload) : undefined, contextIsolation: true, sandbox: false } })
  c.webContents.setFrameRate(30)
  c.webContents.on('console-message', (e, l, m) => { const s = m || e.message; if (s && !/Content Security Policy|Autofill/.test(s)) console.log('  [' + trang + '] ' + s) })
  await c.loadFile(path.join(ROOT, 'src', ...trang.split('/')), q ? { query: q } : undefined)
  if (HONG) await c.webContents.insertCSS(HONG) // doi chung: lam hong co y, bo do phai bat duoc
  await cho(350)
  c.js = (s) => c.webContents.executeJavaScript(s, true)
  return c
}
const chup = async (c, ten) => {
  if (o.do) { console.log('DO=' + JSON.stringify({ ten, kq: await c.js(JS_DO) })); return }
  fs.writeFileSync(path.join(RA, ten + '.png'), (await c.webContents.capturePage()).toPNG()); console.log('ok ' + ten)
}
const re = async (c, sel) => { // re chuot THAT (con tro ao cua cua so offscreen)
  const p = await c.js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`)
  c.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(p[0]) - 3, y: Math.round(p[1]) }); c.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(p[0]), y: Math.round(p[1]) }); await cho(420)
}

const VIEC = {
  async chup_() { // man chup: thanh cong cu, menu xo, bang mau, bang chu
    const c = await mo('overlay/index.html', 'preload-overlay.js', 1280, 720, null, true)
    protocolAnh.set('aioshot://shot/1.jpg', img(4).resize({ width: 1280 * SF, height: 720 * SF }).toJPEG(90))
    c.webContents.send('overlay:init', { origin: { x: 0, y: 0 } })
    c.webContents.send('overlay:frozen', { layers: [{ x: 0, y: 0, w: 1280, h: 720, sf: SF, url: 'aioshot://shot/1.jpg', key: '1' }] })
    await cho(500)
    c.webContents.send('overlay:annotate', { x: 210, y: 90, w: 860, h: 470 }); await cho(1100)
    await chup(c, '01-chup')
    await re(c, '#but-chinh'); await chup(c, '02-chup-menu')
    c.webContents.sendInputEvent({ type: 'mouseMove', x: 600, y: 300 }); await cho(400)
    await c.js("document.getElementById('mau-hien').click()"); await cho(300); await chup(c, '03-chup-mau')
    await c.js("document.getElementById('mau-hien').click(); chonCongCu('select'); document.querySelector('[data-tool=ocr]').click()"); await cho(700); await chup(c, '04-chup-doc-chu')
    c.destroy()
  },
  async ghim() {
    const c = await mo('pin/index.html', 'preload-pin.js', 824, 474, null, true)
    c.webContents.send('pin:data', { dataUrl: url(5), pad: 12, w: 800, h: 450, lamMoKieu: 'mosaic' }); await cho(400)
    await re(c, '#img'); await chup(c, '05-ghim')
    await c.js("document.querySelector('.cong-cu[data-tool=rect]').click()"); await cho(400); await chup(c, '06-ghim-ve')
    c.destroy()
  },
  async khay() {
    const them = async (c, n) => { for (let i = 0; i < n; i++) c.webContents.send('shelf:add', { id: i + 1, seq: i + 1, thumb: url(i, 300), filePath: 'a' + i + '.jpg', w: 1920, h: 1080, kb: 300 }); await cho(500) }
    let c = await mo('shelf/index.html', 'preload-shelf.js', 700, 200, null, true); await them(c, 9)
    await re(c, '#folder'); await chup(c, '07-khay-ngang'); c.destroy()
    khayKieu = 'doc'; c = await mo('shelf/index.html', 'preload-shelf.js', 252, 420, null, true); await them(c, 5); await chup(c, '08-khay-doc'); c.destroy()
    khayKieu = 'ngang'; c = await mo('shelf/index.html', 'preload-shelf.js', 380, 128, null, true); await chup(c, '09-khay-trong'); c.destroy()
  },
  async caidat() {
    const c = await mo('settings/index.html', 'preload-settings.js', 440, 700); await cho(700) // cho cong tac chay xong chuyen dong
    await chup(c, '10-cai-dat-1'); await c.js("document.querySelector('main').scrollTop = 560"); await cho(200); await chup(c, '11-cai-dat-2')
    await c.js("document.querySelector('main').scrollTop = 1180"); await cho(200); await chup(c, '12-cai-dat-3'); c.destroy()
  },
  async lamdep() { const c = await mo('lamdep/index.html', 'preload-lamdep.js', NHO ? 760 : 980, NHO ? 540 : 660); await cho(700); await chup(c, '13-lam-dep'); c.destroy() },
  async suavideo() {
    if (!MP4) return
    const c = await mo('sua-video/index.html', 'preload-sua-video.js', NHO ? 720 : 980, NHO ? 560 : 760); await cho(1500)
    await c.js("document.querySelector('#nhom-nen .chon-nut[data-v=chuyen]').click()"); await cho(500); await chup(c, '14-sua-video'); c.destroy()
  },
  async timanh() { const c = await mo('tim-anh/index.html', 'preload-tim-anh.js', NHO ? 640 : 1000, NHO ? 460 : 680); await cho(1000); await re(c, '.the:nth-child(2)'); await chup(c, '15-tim-anh'); c.destroy() },
  async tailieu() { const c = await mo('tai-lieu/index.html', 'preload-tai-lieu.js', NHO ? 760 : 1000, NHO ? 520 : 660); await cho(500); await chup(c, '16-tung-buoc'); c.destroy() },
  async nho() {
    let c = await mo('lan-dau/index.html', 'preload-lan-dau.js', 388, 400, { phim: 'Shift + `' }, true); await chup(c, '17-lan-dau'); c.destroy()
    c = await mo('dem/index.html', null, 200, 40, { lang: LANG }, true); await c.js('window.datKhung(3)'); await chup(c, '18-dem-storyboard'); c.destroy()
    c = await mo('dem/quay.html', null, 240, 40, { dung: LANG === 'vi' ? 'Dừng' : 'Stop' }, true); await c.js('window.batDau({ tieng: true })'); await chup(c, '19-dong-ho-quay'); c.destroy()
    c = await mo('hen-gio/index.html', null, 160, 160, { n: '3' }, true); await cho(900); await chup(c, '20-hen-gio'); c.destroy()
    c = await mo('nut/index.html', 'preload-nut.js', 80, 80, null, true); c.webContents.send('nut:cap-nhat', { mat: url(3, 120), so: 12, keo: true }); await cho(300); await chup(c, '21-nut-tron'); c.destroy()
  },
}
const protocolAnh = new Map()
app.whenReady().then(async () => {
  protocol.handle('aioshot', (r) => { const b = protocolAnh.get(r.url); return b ? new Response(b, { headers: { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*' } }) : new Response('', { status: 404 }) })
  for (const [ten, f] of Object.entries(VIEC)) {
    if (chi && !chi.has(ten.replace('_', ''))) continue
    try { await f() } catch (e) { console.log('LOI ' + ten + ': ' + (e && e.message)) }
  }
  app.exit(0)
})
