'use strict'
/* 07/12 DO KEO NUT TRON BANG CHUOT THAT tren Windows (trang + preload that cua app, cung bo tuy chon cua so voi
   taoCuaSo trong src/khay-thu.js).
   Chay: npm run test:keonut      (chi Windows)
   CANH BAO (so loi #12): HIEN 2 o 80x80 o goc duoi-phai man chinh ~15 giay va CUOP CON TRO 5 lan (giu chuot keo / bam
   gia lap bang keo-xy.ps1 + bam-xy.ps1 roi tra con tro ve cho cu). Anh dang ngoi may thi XIN GIO truoc.
   Vi sao co bai nay: 07/12 anh bao "o may tinh cua anh khong the nao drag duoc icon shot and save o goc do". Keo nut lam
   12/10 chi bat tren macOS (so loi #21: doi cach cua so noi nhan chuot thi phai do bang chuot that tren Windows). Bai an
   `test:khaynut` goi thang IPC, khong co chuot that.
   Do gi (cua so "keo bat"):
     1. giu chuot keo -240,-160 diem anh -> cua so di dung quang do (theo DIP, sai so 2), KHONG gui `nut:mo` (khong mo khay)
     2. bam tai cho moi -> `nut:mo` dung 1 lan (keo xong van bam mo khay duoc)
     3. nhich 3 diem anh roi tha (duoi nguong 5) -> tinh la BAM: `nut:mo` them 1, cua so dung yen
   DOI CHUNG (cua so "keo tat", nhu Windows truoc 07/12): cung cu keo -> cua so KHONG nhuc nhich.
   Phan main o day chep cong thuc cua khay-thu.js (o luc bat dau + TONG do lech); logic that cua main do `test:khaynut` lo. */
const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')
const { spawn } = require('child_process')
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'))
const KEO = path.join(__dirname, 'keo-xy.ps1'), BAM = path.join(__dirname, 'bam-xy.ps1')
process.stdout.on('error', () => {})
process.on('uncaughtException', (e) => { console.log('LOI=' + (e && e.stack || e)); process.exit(1) })
process.on('unhandledRejection', (e) => { console.log('LOI=' + (e && e.stack || e)); process.exit(1) })
setTimeout(() => { console.log('LOI=qua 90 giay'); process.exit(1) }, 90000).unref()
app.setPath('userData', path.join(__dirname, 'thu-nut-ham-userData'))
app.on('window-all-closed', () => {})
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
const so = new Map() // webContents.id -> { mo, batDau, den, xong }
const neo = new Map()
const cuaSoCua = (e) => BrowserWindow.fromWebContents(e.sender)
const dem = (e, k) => { const d = so.get(e.sender.id); if (d) d[k]++ }
ipcMain.on('i18n:lang', (e) => { e.returnValue = 'vi' })
ipcMain.on('nut:mo', (e) => dem(e, 'mo'))
ipcMain.on('nut:keo-bat-dau', (e) => { dem(e, 'batDau'); const w = cuaSoCua(e); if (w) neo.set(e.sender.id, w.getBounds()) })
ipcMain.on('nut:keo-den', (e, dx, dy) => {
  dem(e, 'den')
  const w = cuaSoCua(e), b = neo.get(e.sender.id)
  if (!w || !b) return
  w.setBounds({ x: Math.round(b.x + Number(dx)), y: Math.round(b.y + Number(dy)), width: b.width, height: b.height })
})
ipcMain.on('nut:keo-xong', (e) => { dem(e, 'xong'); neo.delete(e.sender.id) })

function tao(b, keo) {
  const w = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    frame: false, transparent: true, backgroundColor: '#00000000', thickFrame: false, roundedCorners: false,
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    focusable: false, skipTaskbar: true, hasShadow: false, show: false, enableLargerThanScreen: true,
    webPreferences: { preload: path.join(APP, 'src', 'preload-nut.js'), contextIsolation: true, sandbox: false, backgroundThrottling: true },
  })
  w.setAlwaysOnTop(true, 'screen-saver')
  w.setContentProtection(true)
  w.setBounds(b)
  so.set(w.webContents.id, { mo: 0, batDau: 0, den: 0, xong: 0 })
  w.__xong = new Promise((r) => w.webContents.once('did-finish-load', () => { w.webContents.send('nut:cap-nhat', { mat: '', so: 3, keo }); r(true) }))
  w.loadFile(path.join(APP, 'src', 'nut', 'index.html'))
  return w
}
const hien = (w) => { w.showInactive(); w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop() }
const tam = (w) => { const b = w.getBounds(); return screen.dipToScreenPoint({ x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }) }
/* KHONG dung spawnSync: no chan luong chinh cua Electron suot luc chuot dang keo -> moi su kien don lai, toi trang cung mot luc
   SAU khi con tro da ve cho cu (07/12 do: down / move / up cach nhau 3 ms, toa do move = cho con tro cua anh) = thuoc sai. */
const ps = (file, ds) => new Promise((r) => { const p = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, ...ds.map((v) => String(Math.round(v)))], { windowsHide: true, stdio: 'ignore' }); p.on('exit', r); p.on('error', r) })
/* keo-xy.ps1 thoat 3 = con tro bi nguoi ngoi may nhich di TRUOC khi kip nhan chuot (chua bam gi) -> cho roi thu lai, toi da 4 lan.
   Thoat 4 = bi nhich GIUA luc dang keo -> ghi ra, muc do se truot va phai chay lai bai (07/12: anh dang dung may, cu bam roi ra ngoai nut). */
let nhieu = 0
const keo = async (w, dx, dy, buoc) => {
  for (let i = 0; i < 4; i++) {
    const p = tam(w), ma = await ps(KEO, [p.x, p.y, p.x + dx, p.y + dy, buoc || 14])
    if (ma === 3) { nhieu++; await cho(900); continue }
    if (ma === 4) { nhieu++; console.log('   NHIEU: con tro bi nhich giua luc keo') }
    return ma
  }
  console.log('   NHIEU: 4 lan lien con tro bi nhich truoc khi bam')
  return 3
}
const bam = (w) => keo(w, 0, 0, 1) // bam = nhan, khong di chuyen, tha (cung chot "con tro bi nhich" voi keo)

let dat = 0, truot = 0
const kiem = (ten, ok, ct) => { ok ? dat++ : truot++; console.log((ok ? 'DAT   ' : 'TRUOT ') + ten + (ct ? ' [' + ct + ']' : '')) }

app.whenReady().then(async () => {
  if (process.platform !== 'win32') { console.log('Bo qua: bai nay chi chay tren Windows'); app.exit(0); return }
  const man = screen.getPrimaryDisplay(), wa = man.workArea, sf = man.scaleFactor
  // dat GIUA man hinh, khong dat o goc duoi-phai: do la cho nut that nam nen con tro cua nguoi ngoi may hay o day (07/12)
  const y = wa.y + Math.round(wa.height * 0.55)
  const A = tao({ x: wa.x + Math.round(wa.width * 0.5), y, width: 80, height: 80 }, true)
  const B = tao({ x: wa.x + Math.round(wa.width * 0.5) + 110, y, width: 80, height: 80 }, false) // doi chung: keo tat
  await A.__xong; await B.__xong
  // dau do: dem su kien con tro toi trang (giai doan capture) + 60 moc dau "loai gio:screenX,screenY>id dich"
  const DO = `window.__dd={down:0,move:0,up:0,click:0,cancel:0,lost:0,t:[]};
    for (const k of ["pointerdown","pointermove","pointerup","click","pointercancel","lostpointercapture"]) document.addEventListener(k, (e) => {
      const n = {pointerdown:"down",pointermove:"move",pointerup:"up",click:"click",pointercancel:"cancel",lostpointercapture:"lost"}[k];
      __dd[n]++; if (__dd.t.length < 60) __dd.t.push(n[0] + Math.round(performance.now()) + ":" + e.screenX + "," + e.screenY + ">" + (e.target && e.target.id));
    }, true); 1`
  await A.webContents.executeJavaScript(DO); await B.webContents.executeJavaScript(DO)
  const doc = async (w, ten) => console.log('   su kien ' + ten + ': ' + await w.webContents.executeJavaScript('JSON.stringify(__dd)').catch((e) => 'loi ' + e.message))
  console.log('man chinh ' + man.size.width + 'x' + man.size.height + ' ti le ' + sf + ' · keo -240,-160 diem anh = ' + Math.round(-240 / sf) + ',' + Math.round(-160 / sf) + ' DIP')
  const DX = -240, DY = -160

  // ---- cua so keo BAT
  hien(A); await cho(800)
  const a0 = A.getBounds(), sA = so.get(A.webContents.id)
  await keo(A, DX, DY); await cho(450)
  const a1 = A.getBounds(); await doc(A, 'sau keo')
  const lx = (a1.x - a0.x) - DX / sf, ly = (a1.y - a0.y) - DY / sf
  kiem('KEO THAT: giu chuot keo -> cua so nut di theo dung quang do', Math.abs(lx) <= 2 && Math.abs(ly) <= 2,
    'di ' + (a1.x - a0.x) + ',' + (a1.y - a0.y) + ' DIP, lech ' + lx.toFixed(1) + ',' + ly.toFixed(1) + ' · batDau ' + sA.batDau + ' den ' + sA.den + ' xong ' + sA.xong)
  kiem('KEO THAT: tha ra KHONG mo khay (0 lan nut:mo), co dung 1 lan keo-xong', sA.mo === 0 && sA.xong === 1, 'mo ' + sA.mo + ' xong ' + sA.xong)
  /* Hai muc duoi KHONG muon con tro that: gui su kien chuot cua Chromium thang vao trang (sendInputEvent). Ly do 07/12: anh dang
     dung may, con tro bi nhich 9 lan trong mot luot nen cu bam gia lap roi ra ngoai nut. Duong chuot THAT toi cua so nay da do o 2 muc tren. */
  const gui = (kieu, x, y, them) => A.webContents.sendInputEvent(Object.assign({ type: kieu, x, y, globalX: a1.x + x, globalY: a1.y + y, button: 'left', clickCount: 1 }, them || {}))
  gui('mouseMove', 40, 40); await cho(60); gui('mouseDown', 40, 40); await cho(60); gui('mouseUp', 40, 40); await cho(350)
  await doc(A, 'sau bam'); kiem('Sau khi keo: BAM tai cho moi van mo khay (nut:mo = 1) [su kien Chromium]', sA.mo === 1, 'mo ' + sA.mo)
  const a2 = A.getBounds(), xong2 = sA.xong, bd2 = sA.batDau
  gui('mouseDown', 40, 40); await cho(60); gui('mouseMove', 43, 40); await cho(60); gui('mouseUp', 43, 40); await cho(350)
  const a3 = A.getBounds()
  kiem('Nhich 3 diem anh roi tha = BAM: nut:mo them 1, cua so dung yen, khong tinh la keo [su kien Chromium]', sA.mo === 2 && a3.x === a2.x && a3.y === a2.y && sA.xong === xong2 && sA.batDau === bd2,
    'mo ' + sA.mo + ' · di ' + (a3.x - a2.x) + ',' + (a3.y - a2.y) + ' · batDau ' + sA.batDau + ' xong ' + sA.xong)
  const a4 = A.getBounds()
  gui('mouseDown', 40, 40); await cho(60); gui('mouseMove', 52, 40); await cho(60); gui('mouseUp', 52, 40); await cho(350)
  const a5 = A.getBounds()
  kiem('DOI CHUNG cua thuoc Chromium: nhich 12 diem anh (qua nguong 5) = KEO: cua so di 12, nut:mo KHONG them', a5.x - a4.x === 12 && sA.mo === 2 && sA.batDau === bd2 + 1,
    'di ' + (a5.x - a4.x) + ' · mo ' + sA.mo + ' · batDau ' + sA.batDau)
  A.hide()

  // ---- DOI CHUNG: keo TAT (hanh vi Windows truoc 07/12)
  hien(B); await cho(800)
  const b0 = B.getBounds(), sB = so.get(B.webContents.id)
  await keo(B, DX, DY); await cho(450)
  const b1 = B.getBounds()
  kiem('DOI CHUNG keo tat: cung cu keo -> cua so KHONG nhuc nhich, khong co keo-bat-dau', b1.x === b0.x && b1.y === b0.y && sB.batDau === 0,
    'di ' + (b1.x - b0.x) + ',' + (b1.y - b0.y) + ' · batDau ' + sB.batDau + ' · mo ' + sB.mo)
  B.hide()

  A.destroy(); B.destroy()
  console.log('Ket qua: ' + (truot === 0 ? 'DAT' : 'TRUOT') + ' ' + dat + '/' + (dat + truot) + (nhieu ? ' · ' + nhieu + ' lan con tro bi nguoi ngoi may nhich (co muc truot thi chay lai luc may ranh)' : ''))
  app.exit(truot === 0 ? 0 : 1)
})
