'use strict'
/* Phan chay trong Electron cua do-ghim.cjs (29/12/2026): chay CHINH src/main.js that nhung moi thu dung toi man hinh cua nguoi dung deu
   duoc thay: BrowserWindow = cua so offscreen khong bao gio hien (show / isVisible / moveTop chi ghi so), anh man hinh = mot trang chu do
   bai nay ve, khong tray, khong phim tat, khong thong bao, khong hop thoai. userData + thu muc anh rieng (AIO_USERDATA).
   argv: <main.js> <thu muc ra.json> [kich ban] ; kich ban la file .cjs xuat ham async (T) => {}. */
const Module = require('module'), path = require('path'), fs = require('fs')
process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const that = require('electron')
const [MAIN, RA, KICH] = process.argv.slice(process.argv.indexOf('--') + 1)
const kq = { loi: [], trang: [] }
const xong = (ma) => { try { fs.writeFileSync(RA, JSON.stringify(kq)) } catch (e) {} that.app.exit(ma || 0) }
process.on('uncaughtException', (e) => { kq.loi.push('uncaught ' + (e && e.stack)); xong(1) })
process.on('unhandledRejection', (e) => { kq.loi.push('unhandled ' + ((e && e.stack) || e)) })
setTimeout(() => { kq.loi.push('qua gio'); xong(3) }, Number(process.env.AIO_HAN || 110000))
that.app.on('window-all-closed', () => {})

/* ── electron gia: moi thu giu nguyen, tru cua so / man hinh / he thong ── */
const T = { con: { x: 900, y: 500 }, hien: [], thu: [], man: null, anhMan: null, chanHien: 0, xacNhan: [], menu: null }
const CuaSo = class BrowserWindow extends that.BrowserWindow { // giu dung ten lop: getAllWindows() cua Electron loc theo ten
  constructor(o) {
    o = Object.assign({}, o, { show: false }); o.webPreferences = Object.assign({}, o.webPreferences, { offscreen: { deviceScaleFactor: that.screen.getPrimaryDisplay().scaleFactor }, backgroundThrottling: false })
    super(o)
    this.__hien = false; this.__tren = 0
    this.webContents.setFrameRate(60)
    this.webContents.on('console-message', (e, l, m) => { const s = String(m || e.message), n = typeof l === 'number' ? l >= 2 : /error|warn/.test(String(e.level)); if (n && !/Content Security Policy|Autofill|GPU stall|swiftshader|GL Driver/i.test(s)) kq.trang.push(path.basename(path.dirname(this.webContents.getURL())) + ': ' + s.slice(0, 260)) })
    this.webContents.on('preload-error', (_e, p, err) => kq.trang.push('preload ' + p + ': ' + (err && err.message)))
  }
  loai() { const m = /src\/([^/]+)\//.exec(this.webContents.getURL()); return m ? m[1] : '' }
  __moc(v) { T.thu.push({ t: Date.now(), loai: this.loai(), id: this.id, viec: v, b: this.getBounds() }) }
  show() { this.__hien = true; this.__tren = ++T.chanHien; this.__moc('show') }
  showInactive() { this.__hien = true; this.__tren = ++T.chanHien; this.__moc('show') }
  hide() { this.__hien = false; this.__moc('hide') }
  isVisible() { return this.__hien }
  moveTop() { this.__tren = ++T.chanHien }
  focus() {} setAlwaysOnTop() {} setContentProtection() {} setIgnoreMouseEvents() {}
  isFocused() { return false }
  close() { if (this.__hien) this.__moc('close'); super.close() }
}


class Khay { setToolTip() {} setContextMenu(m) { T.menu = m } on() {} setImage() {} popUpContextMenu() {} destroy() {} setTitle() {} displayBalloon() {} getBounds() { return { x: 0, y: 0, width: 16, height: 16 } } }
class ThongBao { static isSupported() { return false } show() {} on() {} }
/* Ep ti le man bang co dong lenh thi Electron bao `bounds` sai (chia hai lan), `workArea` dung -> tinh lai bounds tu kich thuoc that. */
const manGia = () => T.man || that.screen.getAllDisplays().map((d) => { const wa = d.workArea; return d.bounds.width >= wa.width ? d : Object.assign({}, d, { bounds: { x: 0, y: 0, width: wa.width, height: Math.round(wa.height + 48 / d.scaleFactor) }, size: { width: wa.width, height: Math.round(wa.height + 48 / d.scaleFactor) } }) })
const giao = (a, b) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
const mh = new Proxy({}, { get(_o, k) {
  if (k === 'getCursorScreenPoint') return () => ({ ...T.con })
  if (k === 'getAllDisplays') return manGia
  if (k === 'getPrimaryDisplay') return () => manGia()[0]
  if (k === 'getDisplayMatching') return (r) => manGia().slice().sort((a, b) => giao(b.bounds, r) - giao(a.bounds, r))[0]
  if (k === 'getDisplayNearestPoint') return (p) => manGia().find((d) => p.x >= d.bounds.x && p.y >= d.bounds.y && p.x < d.bounds.x + d.bounds.width && p.y < d.bounds.y + d.bounds.height) || manGia()[0]
  const v = that.screen[k]; return typeof v === 'function' ? v.bind(that.screen) : v
} })
const gia = {}
for (const k of Object.keys(that)) Object.defineProperty(gia, k, { enumerable: true, configurable: true, get: () => that[k] })
const thay = (k, v) => Object.defineProperty(gia, k, { enumerable: true, value: v })
thay('BrowserWindow', CuaSo); thay('Tray', Khay); thay('Notification', ThongBao); thay('screen', mh)
thay('globalShortcut', { register: () => true, unregister() {}, unregisterAll() {}, isRegistered: () => true })
const bangTam = { anh: null, chu: '' } // KHONG dung toi clipboard that cua nguoi dung
thay('clipboard', { writeImage: (a) => { bangTam.anh = a }, readImage: () => bangTam.anh || that.nativeImage.createEmpty(), writeText: (s) => { bangTam.chu = s }, readText: () => bangTam.chu, clear: () => { bangTam.anh = null } })
thay('dialog', { showMessageBox: async (...a) => { const o = a[a.length - 1]; T.hien.push(o && o.message); return { response: 0 } }, showErrorBox: (a, b) => T.hien.push(a + ' ' + b), showOpenDialog: async () => ({ canceled: true, filePaths: [] }) })
thay('desktopCapturer', { getSources: async (o) => manGia().map((d) => ({ id: 'screen:' + d.id, display_id: String(d.id), name: 'man', thumbnail: T.anhMan ? T.anhMan(d, o.thumbnailSize) : that.nativeImage.createEmpty() })) })
const goc = Module._load
Module._load = function (ten, ...a) { return ten === 'electron' ? gia : goc.call(this, ten, ...a) }

that.ipcMain.on('overlay:confirm', (_e, p) => { T.xacNhan.push(p && p.nem ? { den: p.nem.den, cho: p.nem.cho } : null) })

/* ── do cho kich ban ── */
Object.assign(T, {
  bangTam,
  that, kq, xong, fs, path, ROOT: path.resolve(path.dirname(MAIN), '..'),
  manChinh: () => manGia()[0],
  cho: (ms) => new Promise((r) => setTimeout(r, ms)),
  async doi(f, ms) { const han = Date.now() + (ms || 6000); for (;;) { const v = await f(); if (v) return v; if (Date.now() > han) return null; await T.cho(20) } },
  cua: (loai, hien) => that.BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed() && w.loai && w.loai() === loai && (hien == null || w.__hien === hien)),
  ghim: () => T.cua('pin').filter((w) => w.__hien).sort((a, b) => a.id - b.id),
  o: (w) => { const b = w.getBounds(); return { x: b.x + 12, y: b.y + 12, w: b.width - 24, h: b.height - 24 } },
  js: (w, s) => w.webContents.executeJavaScript(s, true),
  chuot: (w, type, x, y, them) => w.webContents.sendInputEvent(Object.assign({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 }, them || {})),
  phim: (w, keyCode, mod) => { for (const type of ['keyDown', 'char', 'keyUp']) if (type !== 'char' || keyCode.length === 1) w.webContents.sendInputEvent({ type, keyCode, modifiers: mod || [] }) },
  nhatKy: () => { try { return fs.readFileSync(path.join(T.ROOT, '.run-log.txt'), 'utf8') } catch (e) { return '' } },
  async yen(ms) { let truoc = '', n = 0; const han = Date.now() + (ms || 4000); while (Date.now() < han) { const s = JSON.stringify(T.ghim().map((w) => w.getBounds())); if (s === truoc) { if (++n >= 6) return true } else { n = 0; truoc = s } await T.cho(25) } return false },
})
process.argv = [process.argv[0], MAIN, '--dev']
that.app.whenReady().then(async () => {
  await T.cho(900)
  try { await require(path.resolve(KICH))(T) } catch (e) { kq.loi.push('kich ban ' + (e && e.stack)) }
  xong(0)
})
require(MAIN)
