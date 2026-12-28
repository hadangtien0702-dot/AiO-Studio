'use strict'
/* Do 0.13.1 (28/12/2026): (1) khoi Ban quyen trong Cai dat co duong cho khach MAT MA / MAY CU HONG; (2) Canvas "Vua man hinh" chua cho thanh ben trai,
   ban do nho tu giau khi da thay het bang.
   Chay: npm run test:doimay      (cua so AN, khong cuop chuot, KHONG mo trinh duyet, KHONG goi Polar)
   Phan (1) nap THAT trang + preload Cai dat, main gia: bq:* tra loi nhu src/banquyen.js. Bam bang chuot cua Chromium (sendInputEvent).
   Phan (2) chay `electron . --thu-canvas` voi 14 anh tu sinh, kich ban ngay trong file nay.
   DOI CHUNG: AIO_GOC=<thu muc co src/ cua ma cu> -> cac muc cua 0.13.1 phai TRUOT.
   KHONG do: trinh duyet that mo trang Polar, khach that go may (can don hang that). */
const fs = require('fs'), os = require('os'), path = require('path')
const ROOT = process.env.AIO_GOC ? path.resolve(process.env.AIO_GOC) : path.resolve(__dirname, '..', '..')

/* ── Kich ban Canvas: main.js cua app goi khi AIO_THU_KICHBAN tro vao file nay ── */
if (process.env.AIO_THU_KICHBAN && process.versions.electron) {
  module.exports = async ({ w, js, cho, kq, ra }) => {
    const doc = () => js(`(() => { const X = window.__cv.X, hop = (s) => { const e = document.querySelector(s); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } }
      const o = [...document.querySelectorAll('.o')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } })
      return { W: innerWidth, H: innerHeight, s: X.V.s, o, thanh: hop('.cong'), giua: hop('.thanh'), nut: hop('.ntr'), banDo: hop('#banDoHop') } })()`)
    // cua so AN hau nhu khong chay requestAnimationFrame: chup vai tam de ep ve, khong thi doc ban do nho cham mot nhip
    const veDi = async () => { for (let i = 0; i < 4; i++) { await w.webContents.capturePage(); await cho(120) } }
    kq.co = []
    for (const [W, H] of [[1500, 860], [1200, 760], [1000, 700], [920, 640]]) {
      w.setSize(W, H); await cho(500)
      await js('window.__cv.X.boChon(); window.__cv.X.vua()'); await cho(700); await veDi()
      const vua = await doc()
      if (W === 1500) fs.writeFileSync(path.join(ra, 'vua.png'), (await w.webContents.capturePage()).toPNG())
      await js('window.__cv.X.phong(4, innerWidth / 2, innerHeight / 2)'); await veDi()
      kq.co.push({ W, H, vua, phong: await doc() })
    }
  }
  return
}

if (!process.versions.electron) {
  const { spawnSync } = require('child_process')
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  const r = spawnSync(require('electron'), [__filename, '--force-device-scale-factor=1'], { env, stdio: 'inherit', timeout: 170000 })
  process.exit(r.status == null ? 1 : r.status)
}

process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const { app, BrowserWindow, ipcMain, nativeImage } = require('electron')
process.on('uncaughtException', (e) => { console.log('LOI ' + (e && e.stack)); app.exit(1) })
app.setPath('userData', path.join(app.getPath('temp'), 'aio-doimay-' + process.pid))
app.on('window-all-closed', () => {})
setTimeout(() => { console.log('LOI qua gio'); app.exit(3) }, 160000)
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
let dat = 0, truot = 0
const kiem = (ten, ok, ct) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + ten + (ct ? ' (' + ct + ')' : '')) }

let LANG = 'vi', BQ = null, TRA = null, goi = [], moDuoc = true
ipcMain.on('i18n:lang', (e) => { e.returnValue = LANG })
ipcMain.on('hotkey:display', (e) => { e.returnValue = 'Shift + `' })
ipcMain.handle('settings:get', () => ({ hotkey: 'Shift+`', def: 'CommandOrControl+Shift+S', isMac: false, saveFolder: 'C:/anh', lang: LANG, version: '0', anhLoai: 'jpeg', anhChatLuong: 'cao', tuDatTen: false, tenMau: '', tenViDu: 'a',
  khayKieu: 'ngang', khaySoAnh: 10, khayTuThu: 5, lamMoKieu: 'mosaic', quayMic: true, quayHienChuot: true, quayHienPhim: false, anNut: [], kinhLup: true, tuChepXong: true, hotkeyLai: '', defLai: '', phimCanvas: '', defCanvas: '',
  moCung: { hoTro: true, bat: true, biChan: false } }))
ipcMain.handle('capnhat:get', () => ({ coBanMoi: false, hienTai: '0' })); ipcMain.handle('capnhat:tien-do', () => null)
ipcMain.handle('bq:get', () => BQ)
ipcMain.handle('bq:kich-hoat', (_e, ma) => { goi.push('kich-hoat:' + ma); return TRA })
ipcMain.handle('bq:huy', () => { goi.push('huy'); return { ok: true, trangThai: BQ } })
ipcMain.handle('bq:mua', () => { goi.push('mua') })
ipcMain.handle('bq:quan-ly', () => { goi.push('quan-ly'); return { ok: moDuoc } })

const THU = { loai: 'dung-thu', choPhepChup: true, ngayConLai: 9, biThuHoi: false, lyDoMatMa: null }
const HET = { loai: 'het-han-thu', choPhepChup: false, ngayConLai: 0, biThuHoi: false, lyDoMatMa: null }
const CO = { loai: 'da-kich-hoat', choPhepChup: true, maHienThi: 'AIOSS-****-7F3A', hetHan: null, hetQuyenCapNhat: false, khongGiuMay: false, sangLap: false }
const SANG_LAP = Object.assign({}, CO, { maHienThi: 'Founder', sangLap: true })

async function mo(lang, bq) {
  LANG = lang; BQ = bq; goi = []; moDuoc = true
  const c = new BrowserWindow({ width: 440, height: 700, show: false, frame: false, webPreferences: { offscreen: true, preload: path.join(ROOT, 'src', 'preload-settings.js'), contextIsolation: true, sandbox: false } })
  await c.loadFile(path.join(ROOT, 'src', 'settings', 'index.html')); await cho(350)
  c.js = (s) => c.webContents.executeJavaScript(s, true)
  c.hop = (sel) => c.js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null
    const cha = document.getElementById('the-bq').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, chu: e.textContent, trong: r.left >= cha.left && r.right <= cha.right && r.top >= cha.top && r.bottom <= cha.bottom, lop: e.className } })()`)
  c.bam = async (sel) => { const r = await c.hop(sel); if (!r) return false; for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) { c.webContents.sendInputEvent({ type, x: Math.round(r.x), y: Math.round(r.y), button: 'left', clickCount: 1 }); await cho(40) } await cho(200); return true }
  c.chup = async (ten) => { if (!process.env.AIO_GIU) return; fs.mkdirSync(process.env.AIO_GIU, { recursive: true }); await cho(500); fs.writeFileSync(path.join(process.env.AIO_GIU, ten + '-' + LANG + '.png'), (await c.webContents.capturePage()).toPNG()) }
  c.msg = () => c.js("document.getElementById('bq-msg').textContent")
  return c
}

async function caiDat() {
  for (const lang of ['vi', 'en']) {
    console.log('\n[Cai dat ' + lang + ']')
    let c = await mo(lang, THU)
    let r = await c.hop('#bq-mat-ma'); await c.chup('1-dung-thu')
    kiem('Dung thu: co dong chu dan toi trang quan ly ma, nam gon trong the', !!r && r.trong && /lien-ket/.test(r.lop), r ? r.chu : 'khong co')
    kiem('Dung thu: khong hien nut "Quan ly ma" (nut do cua may da kich hoat)', !(await c.hop('#bq-quan-ly')))
    await c.bam('#bq-mat-ma')
    kiem('Bam dong chu -> xin mo trang DUNG 1 lan, khong kich hoat / huy gi', goi.join() === 'quan-ly', goi.join())
    kiem('Mo xong co cau chi buoc tiep theo', (await c.msg()).length > 20, await c.msg())
    // ma dang nam o may khac
    goi = []; TRA = { ok: false, loi: 'het-may', trangThai: THU }
    await c.js("document.getElementById('bq-ma').value = 'AIOSS-THU-0001'"); await c.bam('#bq-kich-hoat')
    r = await c.hop('#bq-mat-ma')
    kiem('Ma dang o may khac: dong chu thanh NUT "Go may cu"', !!r && r.trong && /\bnut\b/.test(r.lop) && r.h >= 32, r ? r.chu + ', cao ' + r.h : 'khong co')
    kiem('Ma vua dan van con trong o (go xong bam lai duoc)', (await c.js("document.getElementById('bq-ma').value")) === 'AIOSS-THU-0001')
    await c.chup('2-may-khac'); await c.bam('#bq-mat-ma'); await c.chup('3-da-mo-trang')
    kiem('Bam "Go may cu" -> xin mo trang 1 lan', goi.filter((x) => x === 'quan-ly').length === 1, goi.join())
    kiem('Khong chu nao tran khoi the', await c.js("(() => { const t = document.getElementById('the-bq'); return t.scrollWidth <= t.clientWidth + 1 })()"))
    // loi khac -> nut tro ve dong chu
    TRA = { ok: false, loi: 'ma-sai', trangThai: THU }; await c.bam('#bq-kich-hoat')
    r = await c.hop('#bq-mat-ma'); kiem('Go sai ma: nut tro lai thanh dong chu', !!r && /lien-ket/.test(r.lop))
    // go may cu xong, kich hoat lai duoc
    TRA = { ok: true, trangThai: CO }; await c.bam('#bq-kich-hoat')
    kiem('Kich hoat duoc: dong chu an, hien "Quan ly ma" + "Huy" trong the', !(await c.hop('#bq-mat-ma')) && ((await c.hop('#bq-quan-ly')) || {}).trong === true && ((await c.hop('#bq-huy')) || {}).trong === true)
    await c.chup('4-da-kich-hoat'); goi = []; await c.bam('#bq-quan-ly'); kiem('Bam "Quan ly ma" -> xin mo trang, KHONG huy kich hoat', goi.join() === 'quan-ly', goi.join())
    moDuoc = false; await c.bam('#bq-quan-ly'); kiem('Khong mo duoc trinh duyet: noi dia chi de khach tu go', /polar\.sh\/aiostudio\/portal/.test(await c.msg()), await c.msg())
    c.destroy()
    c = await mo(lang, HET); kiem('Het dung thu: van co dong chu', !!(await c.hop('#bq-mat-ma'))); c.destroy()
    c = await mo(lang, SANG_LAP); kiem('Ma nha sang lap: khong hien "Quan ly ma" (ma nay khong nam tren Polar)', !(await c.hop('#bq-quan-ly')) && !!(await c.hop('#bq-huy'))); c.destroy()
  }
  const main = fs.readFileSync(path.join(ROOT, 'src', 'main.js'), 'utf8')
  kiem('[chi doc chu] main.js noi bq:quan-ly voi dung dia chi trang khach', /TRANG_KHACH = 'https:\/\/polar\.sh\/aiostudio\/portal'/.test(main) && /bq:quan-ly'[\s\S]{0,80}openExternal\(TRANG_KHACH\)/.test(main))
}

async function canvas() {
  console.log('\n[Canvas]')
  const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-doimay-cv-')), anh = path.join(TAM, 'anh'), ra = path.join(TAM, 'ra')
  fs.mkdirSync(anh); fs.mkdirSync(ra)
  for (let i = 0; i < 14; i++) {
    const b = Buffer.alloc(320 * 180 * 4); for (let k = 0; k < b.length; k += 4) { b[k] = 40 + i * 14; b[k + 1] = 90; b[k + 2] = 220 - i * 12; b[k + 3] = 255 }
    const f = path.join(anh, 'shotandsave-2026-12-28-10' + String(i).padStart(2, '0') + '00.png')
    fs.writeFileSync(f, nativeImage.createFromBitmap(b, { width: 320, height: 180 }).toPNG()); const t = new Date(Date.now() - (14 - i) * 60000); fs.utimesSync(f, t, t)
  }
  const env = Object.assign({}, process.env, { AIO_THU_KICHBAN: __filename, AIO_THU_HAN: '60000', AIO_THU_CHO: '1500', AIO_THU_PHIM_CANVAS: 'CommandOrControl+Alt+Shift+F10' }); delete env.ELECTRON_RUN_AS_NODE
  await new Promise((xong) => { const p = require('child_process').spawn(process.execPath, [ROOT, '--thu-canvas', anh, ra], { env, stdio: 'ignore' }); const h = setTimeout(() => p.kill(), 90000); p.on('exit', () => { clearTimeout(h); xong() }) })
  let kq = null; try { kq = JSON.parse(fs.readFileSync(path.join(ra, 'ket-qua.json'), 'utf8')) } catch (e) {}
  const co = (kq && kq.co) || []
  kiem('Kich ban Canvas chay het 4 co cua so', co.length === 4, kq ? JSON.stringify(kq.loi || '') : 'khong co ket qua')
  const de = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b
  for (const { W, vua, phong } of co) {
    const dem = (t) => vua.o.filter((r) => de(r, t)).length
    kiem(W + ' px, Vua man hinh: khong tam nao nam duoi thanh ben trai / thanh giua / nut tron', vua.o.length === 14 && !!vua.thanh && dem(vua.thanh) + dem(vua.giua) + dem(vua.nut) === 0, vua.o.length + ' tam, de: trai ' + dem(vua.thanh) + ', giua ' + dem(vua.giua) + ', nut ' + dem(vua.nut) + ', phong ' + vua.s.toFixed(2))
    kiem(W + ' px, Vua man hinh: du ca 14 tam trong man, ban do nho giau', vua.o.every((r) => r.l >= 0 && r.t >= 0 && r.r <= vua.W && r.b <= vua.H) && !vua.banDo,
      'mep ' + [Math.min(...vua.o.map((r) => r.l)), Math.min(...vua.o.map((r) => r.t)), Math.max(...vua.o.map((r) => r.r)), Math.max(...vua.o.map((r) => r.b))].map(Math.round).join(' ') + ' trong ' + vua.W + 'x' + vua.H + (vua.banDo ? ', ban do CON hien' : ''))
    if (phong.W > 900) kiem(W + ' px, phong to 4 lan (co tam ra ngoai man): ban do nho hien lai', !!phong.banDo)
  }
  if (process.env.AIO_GIU) { fs.mkdirSync(process.env.AIO_GIU, { recursive: true }); try { fs.copyFileSync(path.join(ra, 'vua.png'), path.join(process.env.AIO_GIU, 'canvas-vua.png')) } catch (e) {} }
  fs.rmSync(TAM, { recursive: true, force: true })
}

app.whenReady().then(async () => {
  await Promise.all([caiDat(), canvas()])
  console.log('\n' + dat + ' dat, ' + truot + ' truot')
  app.exit(truot ? 1 : 0)
})
