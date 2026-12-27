'use strict'
/* =========================================================================
   Do THE STORYBOARD "PHONG CHIEU" (28/12/2026) — chay bang: npm run test:storyboardui   (chay AN: cua so offscreen, khong hien gi len man)
   Nap THAT src/khay/index.html + src/preload-khay.js; tien trinh chinh la gia (dai mau ve bang canvas, khong dung kho that).
   Chuot / phim la su kien that cua Chromium (sendInputEvent). Anh chup ra .selftest/storyboard-ui/ de mo ra nhin.
   ========================================================================= */
const path = require('path')
const fs = require('fs')
const ROOT = path.resolve(__dirname, '..', '..')
const RA = path.join(ROOT, '.selftest', 'storyboard-ui')

if (!process.versions.electron) {
  const { spawnSync } = require('child_process')
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  fs.mkdirSync(RA, { recursive: true })
  const r = spawnSync(require('electron'), [__filename], { env, encoding: 'utf8', timeout: 110000 })
  const d = (r.stdout || '').split(/\r?\n/).find((l) => l.startsWith('KQ='))
  if (!d) { console.log('  TRUOT Electron khong chay het bai\n' + ((r.stdout || '') + (r.stderr || '')).slice(-900)); process.exit(1) }
  const kq = JSON.parse(d.slice(3))
  for (const c of kq) console.log((c.ok ? '  DAT   ' : '  TRUOT ') + c.ten + (c.ct ? ' (' + c.ct + ')' : ''))
  const dat = kq.filter((c) => c.ok).length
  console.log('\nTONG: ' + dat + '/' + kq.length + ' DAT')
  process.exit(dat === kq.length ? 0 : 1)
}

const { app, BrowserWindow, ipcMain, protocol, nativeImage } = require('electron')
app.setPath('userData', path.join(RA, 'userData'))
app.commandLine.appendSwitch('force-device-scale-factor', '1')
protocol.registerSchemesAsPrivileged([{ scheme: 'aioshot', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
app.on('window-all-closed', () => {})
process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const kq = []
const kiem = (ten, ok, ct = '') => kq.push({ ten, ok: !!ok, ct: String(ct == null ? '' : ct).slice(0, 220) })
const xong = () => { console.log('KQ=' + JSON.stringify(kq)); app.exit(0) }
process.on('uncaughtException', (e) => { kiem('Khong loi giua chung', false, e.stack); xong() })
process.on('unhandledRejection', (e) => { kiem('Khong loi giua chung', false, (e && e.stack) || e); xong() })
setTimeout(() => { kiem('Chay het bai trong 100 giay', false); xong() }, 100000)
const cho = (ms) => new Promise((r) => setTimeout(r, ms))

/* Dai mau: 6 khung co mot vat chay ngang + so khung to, nen moi khung doc ra duoc la khung may. */
const VE = `((w, h, kieu) => { const ra = []; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')
  if (kieu === 'trang') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h) } else {
    const g = x.createLinearGradient(0, 0, w, h), m = { bien: ['#0b2a4a', '#2f7f9e', '#f1c27d'], dem: ['#1a1030', '#6a2f7a', '#ff8a4c'], rung: ['#10261a', '#3f7a4a', '#e8d58a'] }[kieu]; m.forEach((k, j) => g.addColorStop(j / 2, k)); x.fillStyle = g; x.fillRect(0, 0, w, h)
    x.fillStyle = 'rgba(255,240,210,.95)'; x.beginPath(); x.arc(w * (.14 + i * .145), h * .42, Math.min(w, h) * .13, 0, 7); x.fill() }
  x.fillStyle = kieu === 'trang' ? '#dddddd' : 'rgba(255,255,255,.85)'; x.font = '700 ' + Math.round(Math.min(w, h) * .2) + 'px sans-serif'; x.fillText(String(i + 1), w * .06, h * .93)
  /* o ma: 3 o den trang goc tren-trai = so khung nhi phan */ for (let b = 0; b < 3; b++) { x.fillStyle = ((i + 1) >> (2 - b)) & 1 ? '#fff' : '#000'; x.fillRect(b * w / 20, 0, w / 20, h / 14) }
  ra.push(c.toDataURL('image/jpeg', .92)) } return ra })`

const goi = [] // moi lenh trang gui sang main
let duLieu = { dais: [], moiId: null, tuLuu: false }
const tra = { copy: { ok: true }, save: { ok: true, filePath: 'x' }, bo: { ok: true }, xoa: { ok: true } }
const anhTheoUrl = new Map()
let treAnh = 0, treChep = 0, boQuaLoi = false // lam cham viec nap anh / viec chep; doan co y lam hong anh thi khong tinh loi console
const anhHong = new Set()
let ngonNgu = 'vi'
ipcMain.on('i18n:lang', (e) => { e.returnValue = ngonNgu })
ipcMain.handle('hotkey:lay', () => ({ chup: 'Ctrl+Shift+S' }))
let dsVideo = []
ipcMain.handle('video:get-data', () => ({ ds: dsVideo, moiId: null, lang: ngonNgu, dangQuay: false, gifToiDaMs: 60000 }))
ipcMain.handle('storyboard:get-data', () => { const d = JSON.parse(JSON.stringify(duLieu)); duLieu.tuLuu = false; return d })
ipcMain.handle('storyboard:copy', async (_e, u8) => { goi.push({ k: 'copy', buf: Buffer.from(u8) }); if (treChep) await cho(treChep); return tra.copy })
ipcMain.handle('storyboard:save', (_e, u8) => { goi.push({ k: 'save', buf: Buffer.from(u8) }); return tra.save })
ipcMain.handle('storyboard:bo-khung', (_e, id, seq) => { goi.push({ k: 'bo', id, seq }); return tra.bo })
ipcMain.handle('storyboard:xoa-dai', (_e, id) => { goi.push({ k: 'xoa', id }); return tra.xoa })
ipcMain.handle('storyboard:chuan-bi-keo', (_e, id, ver, u8) => { goi.push({ k: 'chuan-bi', id, ver, n: u8.byteLength }); return { ok: true, boDi: [] } })
ipcMain.on('storyboard:keo-dai', (_e, id, ver) => goi.push({ k: 'keo', id, ver }))
ipcMain.on('storyboard:close', () => goi.push({ k: 'dong' }))

app.whenReady().then(async () => {
  protocol.handle('aioshot', async (req) => { if (treAnh) await cho(treAnh); const b = !anhHong.has(req.url) && anhTheoUrl.get(req.url.split('?')[0]); return b ? new Response(b, { headers: { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*' } }) : new Response('', { status: 404 }) })
  const ve = new BrowserWindow({ show: false, width: 100, height: 100 })
  await ve.loadURL('about:blank')
  const dais = []
  const themDai = async (kieu, w, h, cachPhut) => {
    const ds = await ve.webContents.executeJavaScript(VE + '(' + w + ',' + h + ',' + JSON.stringify(kieu) + ')')
    const d = new Date(Date.now() - cachPhut * 60000), p = (v, n) => String(v).padStart(n || 2, '0')
    const id = 'dai-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '-' + p(dais.length, 3)
    dais.push({ id, taoLuc: d.toISOString(), khung: ds.map((s, i) => { const url = 'aioshot://dai/' + id + '/' + (i + 1) + '.jpg'; anhTheoUrl.set(url, Buffer.from(s.split(',')[1], 'base64')); return { seq: i + 1, w, h, url } }) })
  }
  await themDai('bien', 1280, 720, 0); await themDai('dem', 1280, 720, 40); await themDai('rung', 591, 1080, 60 * 26); await themDai('trang', 1280, 720, 60 * 80)
  ve.destroy()

  const loiTrang = []
  const w = new BrowserWindow({ x: 0, y: 0, width: 1180, height: 760, show: false, frame: false, webPreferences: { offscreen: true, preload: path.join(ROOT, 'src', 'preload-khay.js'), contextIsolation: true, sandbox: false } })
  w.webContents.on('console-message', (e, level, msg) => {
    const s = String(msg || e.message)
    if (boQuaLoi || /willReadFrequently/.test(s)) return // willReadFrequently: do chinh bai do doc diem anh cua khung chieu
    if (typeof level === 'number' ? level >= 2 : ['error', 'warning'].includes(e.level)) loiTrang.push(s.slice(0, 160))
  })
  const js = (s) => w.webContents.executeJavaScript(s, true)
  const mo = async (o = {}) => {
    ngonNgu = o.lang || 'vi'
    duLieu = { dais: o.dais || dais, moiId: o.moiId || null, tuLuu: !!o.tuLuu }
    goi.length = 0
    w.webContents.sendInputEvent({ type: 'mouseMove', x: 5, y: 5 })
    await w.loadFile(path.join(ROOT, 'src', 'khay', 'index.html'), { query: { tab: o.tab || 'dai' } })
    if (o.tab === 'video') { for (let i = 0; i < 60 && !(await js("document.querySelectorAll('.dai.vd').length")); i++) await cho(40); return }
    for (let i = 0; i < 60; i++) { if (!(o.dais ? o.dais : dais).length || await js("document.querySelectorAll('.pc-k.nay').length === 1")) break; await cho(40) }
  }
  const tt = () => js(`(() => { const o = [...document.querySelectorAll('.pc-k')], h = document.getElementById('pc-hinh'), x = h.getContext('2d'); let ma = 0
    for (let b = 0; b < 3; b++) ma = ma * 2 + (x.getImageData(Math.round((b + .5) * h.width / 20), Math.round(h.height / 30), 1, 1).data[1] > 128 ? 1 : 0)
    const n = document.querySelector('.pc-muc[aria-current]'); return { o: o.length, nay: o.findIndex((e) => e.classList.contains('nay')), ma, phat: document.getElementById('tab-dai').classList.contains('dang-phat'),
      vt: Number(document.getElementById('pc-phim').style.getPropertyValue('--vt')), gio: document.getElementById('pc-gio').textContent, ten: document.getElementById('pc-ten').textContent, chon: n ? n.dataset.id : null, muc: document.querySelectorAll('.pc-muc').length,
      rong: h.width, cao: h.height, moc: [...document.querySelectorAll('#pc-moc span')].map((e) => e.textContent), lap: document.getElementById('pc-phim').classList.contains('lap'), dem: document.getElementById('dem-dai').textContent } })()`)
  const giua = (sel, i = 0, kx = .5, ky = .5) => js(`(() => { const r = document.querySelectorAll(${JSON.stringify(sel)})[${i}].getBoundingClientRect(); return [Math.round(r.x + r.width * ${kx}), Math.round(r.y + r.height * ${ky})] })()`)
  const chuot = (type, [x, y], them) => w.webContents.sendInputEvent(Object.assign({ type, x, y }, them))
  const bam = async (p) => { chuot('mouseMove', p); await cho(60); chuot('mouseDown', p, { button: 'left', clickCount: 1 }); chuot('mouseUp', p, { button: 'left', clickCount: 1 }); await cho(60) }
  const phim = async (keyCode, modifiers = []) => { w.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers }); w.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers }); await cho(90) }
  const chup = async (ten) => { await cho(420); fs.writeFileSync(path.join(RA, ten + '.png'), (await w.webContents.capturePage()).toPNG()) }
  const toast = () => js("(() => { const e = document.getElementById('toast'); return e.classList.contains('show') ? e.textContent : '' })()")
  const co = (id, lop) => js("document.getElementById('" + id + "').classList.contains('" + lop + "')")
  /* Keo bang chuot THAT: nhan, di tung nac, tha. dragstart chi ban khi Chromium chiu coi cho do la nguon keo. Ban dau bai nay tu ban DragEvent nen bao dat
     trong khi khung chieu (mot <canvas>) bi luat `-webkit-user-drag: none` cua trang chan (28/12, ban soat bat duoc). */
  const keoThat = async (p) => {
    goi.length = 0
    chuot('mouseMove', p); await cho(40); chuot('mouseDown', p, { button: 'left', clickCount: 1 })
    for (let i = 1; i <= 8; i++) { chuot('mouseMove', [p[0] + i * 5, p[1] - i * 2], { button: 'left', modifiers: ['leftButtonDown'] }); await cho(16) }
    for (let i = 0; i < 12 && !goi.some((x) => x.k === 'keo'); i++) await cho(40)
    chuot('mouseUp', [p[0] + 40, p[1] - 16], { button: 'left', clickCount: 1 }); await cho(60)
    return goi.find((x) => x.k === 'keo')
  }

  /* ── 1. Mo ── */
  await mo()
  let a = await tt()
  kiem('Mo ra: dai moi nhat duoc chon, 4 dai o cot trai, 6 khung trong cuon phim', a.chon === dais[0].id && a.muc === 4 && a.o === 6 && a.dem === '4', JSON.stringify({ muc: a.muc, o: a.o, dem: a.dem }))
  kiem('Khung chieu dung co that cua khung (khong phong pixel)', a.rong === 1280 && a.cao === 720, a.rong + 'x' + a.cao)
  kiem('Mo dai thi tu phat', a.phat === true)
  await cho(1250)
  a = await tt()
  kiem('Dang phat: hinh dang chieu DUNG khung kim dang chi (doc ma tren hinh)', a.phat && a.nay >= 1 && a.ma === a.nay + 1 && Math.floor(a.vt * 6) === a.nay, JSON.stringify({ nay: a.nay, ma: a.ma, vt: +a.vt.toFixed(3) }))
  for (let i = 0; i < 40 && (await tt()).phat; i++) await cho(100)
  a = await tt()
  kiem('Tu phat DUNG MOT luot roi ve dau', !a.phat && a.nay === 0 && a.vt === 0, JSON.stringify({ phat: a.phat, nay: a.nay }))
  kiem('Ngay gio + ten SHOT + giay', a.ten.startsWith('Hôm nay, ') && a.gio === 'SHOT 010,0 / 3,0 giây', a.ten + ' | ' + a.gio)
  await chup('vi-1180-ngang')

  /* ── 2. Chuot ── */
  chuot('mouseMove', await giua('#pc-phim', 0, .75)); await cho(120)
  a = await tt()
  kiem('Re chuot toi 3/4 cuon phim: chieu khung 5, khong can bam', a.nay === 4 && a.ma === 5 && !a.phat, JSON.stringify({ nay: a.nay, ma: a.ma, gio: a.gio }))
  await bam(await giua('#pc-hinh', 0, .5, .4))
  kiem('Bam vao khung chieu = phat', (await tt()).phat === true)
  chuot('mouseMove', await giua('#pc-phim', 0, .3)); await cho(120)
  a = await tt()
  kiem('Dang phat ma re vao cuon phim: dung phat, theo tay', !a.phat && a.nay === 1, JSON.stringify({ phat: a.phat, nay: a.nay }))
  await bam(await giua('.pc-muc', 1))
  await cho(150)
  a = await tt()
  kiem('Bam dai thu 2 o cot trai: doi sang dai do', a.chon === dais[1].id && a.phat, a.chon)

  /* ── 3. Phim ── */
  await phim('Space'); a = await tt(); const dungO = a.phat
  await phim('Space'); a = await tt()
  kiem('Phim cach: dang phat -> dung, bam nua -> phat', dungO === false && a.phat === true)
  await phim('Space'); await phim('Right'); await phim('Right')
  const t1 = (await tt()).nay; await phim('Left'); const t2 = (await tt()).nay
  kiem('Mui ten phai / trai: sang tung khung', t2 === t1 - 1, t1 + ' -> ' + t2)
  await phim('Down'); await cho(200)
  a = await tt()
  kiem('Mui ten xuong: sang dai ke (dai doc 591 x 1080)', a.chon === dais[2].id && a.rong === 591 && a.cao === 1080, a.rong + 'x' + a.cao)
  kiem('Dai doc: hinh nam tron trong o phim, hai ben la hinh mo (khong vach den)', a.lap === true)
  kiem('Dai hom kia ghi ngay, khong ghi "Hom nay"', !/Hôm nay/.test(a.ten), a.ten)
  await phim('Space'); await phim('Right'); await phim('Right'); await chup('vi-1180-doc')

  /* ── 4. Luu / chep / keo cho dai DANG XEM ── */
  await mo(); await phim('Down'); await cho(200)
  goi.length = 0
  await phim('C', ['control']); await cho(500)
  const c1 = goi.find((x) => x.k === 'copy')
  const im = c1 && nativeImage.createFromBuffer(c1.buf)
  kiem('Ctrl+C: chep anh luoi cua dai DANG XEM (PNG doc duoc)', !!im && !im.isEmpty() && im.getSize().width === 2534 && im.getSize().height === 984, im ? JSON.stringify(im.getSize()) : 'khong co lenh')
  // doc mau goc o dau tien cua anh xuat de biet dung dai (dai "dem" nen tim, dai "bien" nen xanh)
  if (im && !im.isEmpty()) { const b = im.crop({ x: 60, y: 420, width: 1, height: 1 }).toBitmap(); kiem('Anh chep la cua dai thu 2 (nen tim), khong phai dai moi nhat', b[2] > b[1] + 15, 'BGR ' + [b[0], b[1], b[2]].join(',')) }
  kiem('Chep xong: nut doi thanh "Da chep", khong hien thong bao trung', await js("(() => { const b = document.getElementById('pc-chep'), x = b.querySelector('.xong'); return b.classList.contains('da-xong') && getComputedStyle(x).opacity > .5 && x.textContent === 'Đã chép' })()") && !(await toast()))
  tra.save = { ok: false }
  await bam(await giua('#pc-luu')); await cho(500)
  kiem('Luu hong: bao ro, nut KHONG bao da luu', /Chưa lưu được/.test(await toast()) && !(await js("document.getElementById('pc-luu').classList.contains('da-xong')")), await toast())
  tra.save = { ok: true, filePath: 'x' }
  await cho(300)
  for (const [ten, sel, kx, ky] of [['khung chieu', '#pc-hinh', .5, .5], ['cuon phim', '#pc-phim', .4, .5], ['nut Keo', '#pc-keo', .5, .5]]) {
    const g = await keoThat(await giua(sel, 0, kx, ky))
    kiem('Giu chuot keo ' + ten + ' (chuot that): gui dung dai dang xem + du 6 khung', !!g && g.id === dais[1].id && g.ver === '1-2-3-4-5-6', JSON.stringify(g))
  }

  /* ── 5. Bo khung, xoa dai ── */
  await cho(200)
  chuot('mouseMove', await giua('.pc-k', 2)); await cho(200)
  kiem('Re vao mot khung: nut x hien ra', await js("getComputedStyle(document.querySelectorAll('.pc-k .bo')[2]).opacity > .9"))
  goi.length = 0
  await bam(await giua('.pc-k .bo', 2)); await cho(700)
  a = await tt()
  kiem('Bam x: bo dung khung 3, con 5 khung, giu SO GOC', goi[0] && goi[0].k === 'bo' && goi[0].seq === 3 && goi[0].id === dais[1].id && a.o === 5 && a.moc.map((s) => s.slice(5, 7)).join() === '01,02,04,05,06', JSON.stringify(a.moc))
  kiem('Bo khung xong: ve san lai de keo voi danh sach moi', goi.some((x) => x.k === 'chuan-bi' && x.ver === '1-2-4-5-6'), JSON.stringify(goi.filter((x) => x.k === 'chuan-bi').map((x) => x.ver)))
  tra.bo = { ok: false }
  chuot('mouseMove', await giua('.pc-k', 0)); await cho(150); await bam(await giua('.pc-k .bo', 0)); await cho(400)
  kiem('Main khong bo duoc: khung con nguyen, co bao', (await tt()).o === 5 && /Chưa xoá được/.test(await toast()), await toast())
  tra.bo = { ok: true }
  goi.length = 0
  await bam(await giua('#pc-xoa'))
  const hoi = await js("(() => { const b = document.getElementById('pc-xoa'); return b.classList.contains('xac-nhan') ? b.textContent : '' })()")
  kiem('Bam thung rac lan 1: chi hoi lai, chua xoa', /Bấm lần nữa/.test(hoi) && !goi.length, hoi)
  await bam(await giua('#pc-xoa', 0, .8)); await cho(350)
  a = await tt()
  kiem('Bam lan 2: xoa dung dai, sang dai ke, so dem giam', goi[0] && goi[0].k === 'xoa' && goi[0].id === dais[1].id && a.muc === 3 && a.dem === '3' && a.chon === dais[2].id, JSON.stringify({ muc: a.muc, dem: a.dem }))
  await bam(await giua('#pc-xoa')); await cho(3200)
  kiem('Hoi xoa ma khong bam tiep: 3 giay sau tu ve nhu cu', !(await js("document.getElementById('pc-xoa').classList.contains('xac-nhan')")))

  /* ── 6. Dai vua quay: tu luu mot lan ── */
  await mo({ moiId: dais[0].id, tuLuu: true }); await cho(700)
  kiem('Vua quay xong: tu luu PNG dung 1 lan + bao', goi.filter((x) => x.k === 'save').length === 1 && /Đã lưu dải/.test(await toast()), await toast())

  /* ── 7. Khong co dai / mot dai ── */
  await mo({ dais: [] }); await cho(150)
  kiem('Chua co dai: chi hien cau huong dan + nut Chup ngay', await js("(() => { const t = document.getElementById('trong-dai'), r = t.getBoundingClientRect(); return !t.hidden && r.height > 40 && getComputedStyle(document.querySelector('.pc-chinh')).display === 'none' && /Ctrl\\+Shift\\+S/.test(t.textContent) })()"))
  await chup('vi-1180-trong')
  await mo({ dais: [dais[0]] }); await cho(200)
  kiem('Mot dai: an cot trai, khung chieu rong ra', await js("getComputedStyle(document.getElementById('ds-dai')).display === 'none' && document.querySelector('.pc-chinh').getBoundingClientRect().left === 17"))
  await chup('vi-1180-mot')

  /* ── 7b. Tay nhanh hon may (8 diem ban soat 28/12 bao) ── */
  await mo(); await cho(300)
  treAnh = 500; goi.length = 0
  await bam(await giua('#pc-xoa')); await phim('Down'); await bam(await giua('#pc-xoa')); await cho(150)
  kiem('Dang hoi xoa dai A ma sang dai B: cu bam ke tiep khong xoa dai nao', !goi.some((x) => x.k === 'xoa'), JSON.stringify(goi.filter((x) => x.k === 'xoa')))
  treAnh = 0

  await mo(); await cho(500)
  treChep = 500; goi.length = 0
  await phim('C', ['control']); await phim('Down'); await phim('C', ['control'])
  await cho(420)
  const giuaChung = await co('pc-chep', 'da-xong')
  await cho(900)
  const chep = goi.filter((x) => x.k === 'copy'), mau = (x) => { const b = nativeImage.createFromBuffer(x.buf).crop({ x: 60, y: 420, width: 1, height: 1 }).toBitmap(); return b[2] > b[1] + 15 ? 'tim' : 'xanh' }
  kiem('Chep A chua xong ma sang B chep tiep: ca hai lenh deu chay, B la lenh sau', chep.map(mau).join() === 'xanh,tim', chep.map(mau).join())
  kiem('Dang xem B thi khong hien "Da chep" cua A; B chep xong moi hien', giuaChung === false && await co('pc-chep', 'da-xong'), 'giua chung ' + giuaChung)
  treChep = 0
  await phim('C', ['control']); await cho(300)
  const truocDoi = await co('pc-chep', 'da-xong')
  await phim('Down')
  kiem('Sang dai khac: chu "Da chep" cua dai truoc tat ngay', truocDoi && !(await co('pc-chep', 'da-xong')), String(truocDoi))

  await mo(); await phim('Down'); await phim('Down'); await cho(400); goi.length = 0 // dai DOC: o phim cao co dinh nen x cua khung ke dich toi DUNG cho cu
  const oX = await giua('.pc-k .bo', 5)
  await bam(oX); await cho(210); await bam(oX); await cho(500)
  const lanDau = goi.filter((x) => x.k === 'bo').length
  await bam(oX); await cho(400)
  kiem('Bam dup vao x cua khung cuoi: chi mat MOT khung; bam lai sau do van an', lanDau === 1 && goi.filter((x) => x.k === 'bo').map((x) => x.seq).join() === '6,5', lanDau + ' | ' + goi.filter((x) => x.k === 'bo').map((x) => x.seq).join())

  await mo(); await cho(400); goi.length = 0
  for (let i = 0; i < 8; i++) { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'S', modifiers: i ? ['control', 'isAutoRepeat'] : ['control'] }); await cho(130) }
  w.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'S', modifiers: ['control'] })
  kiem('Giu Ctrl+S mot giay: chi luu MOT file', goi.filter((x) => x.k === 'save').length === 1, goi.filter((x) => x.k === 'save').length + ' file')

  const mp4 = path.join(RA, 'trong.mp4')
  fs.writeFileSync(mp4, '')
  const urlTrong = require('url').pathToFileURL(mp4).href
  dsVideo = [{ id: 'v', ten: 'v.mp4', url: urlTrong, ms: 8000, w: 640, h: 360, bytes: 1048576, taoLuc: new Date().toISOString(), loi: false, coNutTieng: true, gifDuoc: true }]
  await mo({ tab: 'video' }); await cho(700)
  const phatLen = await co('tab-dai', 'dang-phat')
  await bam(await giua('#tab [data-tab=dai]')); await cho(250)
  kiem('Mo o the Video: Storyboard khong tu phat sau lung; sang the Storyboard moi phat', !phatLen && (await tt()).phat, 'sau lung ' + phatLen)
  await bam(await giua('#tab [data-tab=video]')); await bam(await giua('#tab [data-tab=dai]')); await cho(100)
  const p0 = (await tt()).phat
  await phim('Space')
  kiem('Vua bam the Storyboard xong: phim cach la phat / dung', (await tt()).phat === !p0 && await js("document.body.dataset.tab") === 'dai', p0 + ' -> ' + (await tt()).phat)
  dsVideo = []

  await mo(); await cho(500); goi.length = 0
  await phim('C', ['control']); await cho(400)
  const du = goi.find((x) => x.k === 'copy')
  const hong = JSON.parse(JSON.stringify(dais)); hong[0].khung.forEach((k) => { k.url += '?h=1' }) // duong dan moi: khong thi trang lay lai anh cu trong bo nho dem, khong ai hong ca
  boQuaLoi = true; anhHong.add(hong[0].khung[2].url)
  await mo({ dais: hong }); await cho(500); goi.length = 0
  await phim('C', ['control']); await cho(400)
  const thieu = goi.find((x) => x.k === 'copy'), bao = await toast()
  anhHong.clear(); goi.length = 0
  await phim('C', ['control']); await cho(600)
  const lai = goi.find((x) => x.k === 'copy')
  kiem('Mot khung khong doc duoc: chep van chay nhung NOI RO la thieu', !!thieu && !thieu.buf.equals(du.buf) && /Thiếu 1 khung/.test(bao), bao)
  kiem('File doc lai duoc: lan chep sau du 6 khung, giong tung byte ban lanh', !!lai && lai.buf.equals(du.buf) && await js("document.querySelectorAll('.pc-k canvas.ro').length") === 6)
  boQuaLoi = false

  /* ── 8. Moi co cua so: khong tran, khong de, khong cat chu ── */
  const coCua = [[1180, 760], [1080, 700], [900, 600], [760, 520], [640, 460]]
  const loi = []
  for (const lang of ['vi', 'en']) {
    for (const [rw, rh] of coCua) {
      w.setContentSize(rw, rh)
      await mo({ lang })
      for (const vt of [0, 2]) {
        if (vt) { await phim('Down'); await phim('Down') }
        await cho(130)
        const l = await js(`(() => { const R = (e) => e.getBoundingClientRect(), b = R(document.querySelector('.pc-ban')), l = [], W = innerWidth, H = innerHeight
          const ds = [...document.querySelectorAll('.pc-hang > *')].filter((e) => e.offsetWidth && !e.classList.contains('gian')).map((e) => [e.id || e.className, R(e)])
          for (const [n, r] of ds) { if (r.left < b.left + 8 || r.right > b.right - 8) l.push(n + ' ra ngoai ban'); if (Math.abs((r.top + r.bottom) / 2 - (ds[0][1].top + ds[0][1].bottom) / 2) > 1.5) l.push(n + ' lech hang') }
          for (let i = 1; i < ds.length; i++) if (ds[i][1].left < ds[i - 1][1].right - .5) l.push(ds[i - 1][0] + ' de ' + ds[i][0])
          for (const e of document.querySelectorAll('.pc-hang .nut .chu, #pc-gio')) if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) l.push('cat chu ' + e.textContent)
          const p = R(document.getElementById('pc-phim')), h = R(document.getElementById('pc-hinh')), x = R(document.getElementById('pc-xem')), t = R(document.getElementById('tieu-de'))
          if (p.right > b.right - 8 || b.bottom > H - 8) l.push('ban / phim tran'); if (h.top < t.bottom - 2) l.push('hinh de thanh tren ' + h.top); if (h.bottom > b.top) l.push('hinh de ban'); if (h.height < 105) l.push('hinh qua be ' + Math.round(h.height))
          if (Math.abs((h.left + h.right) / 2 - (x.left + x.right) / 2) > 1.5) l.push('hinh lech giua'); if (document.documentElement.scrollWidth > W || document.getElementById('viewport').scrollHeight > document.getElementById('viewport').clientHeight + 1) l.push('co thanh cuon')
          for (const e of document.querySelectorAll('#pc-moc span')) { const d = e.lastChild; if (d.offsetWidth && e.scrollWidth > e.clientWidth + 1) { l.push('moc cat chu'); break } }
          return l })()`)
        for (const s of l) loi.push(lang + ' ' + rw + 'x' + rh + (vt ? ' doc' : '') + ': ' + s)
      }
      if (rw === 640 || rw === 900) await chup(lang + '-' + rw)
    }
  }
  kiem('5 co cua so x 2 ngon ngu x dai ngang / doc: khong tran, khong de nhau, khong cat chu', loi.length === 0, loi.slice(0, 4).join(' · ') + (loi.length > 4 ? ' … ' + loi.length : ''))

  /* ── 9. Tuong phan khi khung hinh TRANG TOAT (nen phong sang nhat) ── */
  w.setContentSize(1180, 760)
  await mo(); for (let i = 0; i < 3; i++) await phim('Down')
  await phim('Space'); await cho(900)
  const anh = await w.webContents.capturePage(), bm = anh.toBitmap(), rong = anh.getSize().width
  const sang = (r, g, b) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) }
  const cap = await js("['pc-ten', 'pc-gio', 'pc-moc'].map((i) => { const e = document.getElementById(i), r = e.getBoundingClientRect(), m = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number); return { i, x: Math.round(r.left - 4), y: Math.round(r.top + r.height / 2), m } })")
  const cr = cap.map((c) => { const o = (c.y * rong + c.x) * 4, n = sang(bm[o + 2], bm[o + 1], bm[o]), t = sang(c.m[0], c.m[1], c.m[2]); return c.i + ' ' + ((Math.max(n, t) + .05) / (Math.min(n, t) + .05)).toFixed(1) })
  kiem('Khung hinh trang toat: chu tren ban dieu khien van doc duoc (>= 4,5:1)', cr.every((s) => Number(s.split(' ')[1]) >= 4.5), cr.join(', '))
  await chup('vi-1180-trang')

  /* ── 10. The Video: hang tieu de o moi be rong. MOC an chu / xuong hang trong khay.css lay tu so do o day ──
     Can bao nhieu px = be rong tu nhien cua moi thu tren hang (do luc hang con rong) + le cua so. */
  const cu = new Date(Date.now() - 40 * 86400000).toISOString()
  const vd = (id, o) => Object.assign({ id, ten: id + '.mp4', url: urlTrong, ms: 8000, w: 2560, h: 1440, bytes: 148 * 1048576, bytesXoa: 148 * 1048576, taoLuc: cu, loi: false, coNutTieng: true, boTieng: false, gifDuoc: true, chonGif: false, bytesGif: 0 }, o)
  dsVideo = [vd('a', {}), vd('b', { loi: true }), vd('c', { coNutTieng: false }), vd('d', { chonGif: true, bytesGif: 99 * 1048576 })]
  const mocCss = [...fs.readFileSync(path.join(ROOT, 'src', 'khay', 'khay.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@media \(max-width: (\d+)px\)/g)].map((m) => Number(m[1])).sort((x, y) => y - x)
  const HANG = `(() => [...document.querySelectorAll('.vd .dai-dau')].map((d) => { const c = [...d.children].filter((e) => e.offsetWidth && !e.classList.contains('spacer')), g = parseFloat(getComputedStyle(d).columnGap) || 0, r = d.getBoundingClientRect()
    const loi = [], o = c.map((e) => e.getBoundingClientRect())
    o.forEach((x, i) => { if (x.right > r.right + .6) loi.push('tran ' + c[i].className + ' ' + Math.round(x.right - r.right)); o.forEach((y, j) => { if (j > i && x.left < y.right - .6 && y.left < x.right - .6 && x.top < y.bottom - .6 && y.top < x.bottom - .6) loi.push(c[i].className + ' de ' + c[j].className) }) })
    for (const e of d.querySelectorAll('.dai-ten, .dai-meta, .vd-bi-ngat, .nut, .chon-nut, .chu')) if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) loi.push('cat ' + e.textContent)
    return { can: Math.ceil(c.reduce((s, e) => s + Math.max(e.scrollWidth, e.getBoundingClientRect().width), 0) + g * (c.length) + innerWidth - r.width), loi } }))()`
  /* 3 trang thai co that: thuong · dang tao GIF (nut xoa bi khoa) · dang hoi xoa (chu dai hon, tu tat sau 3 giay). */
  const loiVd = [], can = {}
  for (const lang of ['vi', 'en']) {
    await mo({ lang, tab: 'video' })
    for (const vt of ['thuong', 'gif', 'xoa']) {
      if (vt === 'gif') await js("document.querySelectorAll('.vd .chon-gif').forEach((b) => { b.textContent = 'GIF 99%' }); 1")
      if (vt === 'xoa') await js("document.querySelectorAll('.vd .chon-gif').forEach((b) => { b.textContent = 'GIF' }); document.querySelectorAll('.vd .nut.icon').forEach((b) => b.click()); 1")
      for (let rw = 1180; rw >= 640; rw -= 20) {
        w.setContentSize(rw, 700); await cho(25)
        const h = await js(HANG)
        for (const x of h) for (const s of x.loi) if (!(vt === 'xoa' && /^cat .* · .* MB$/.test(s))) loiVd.push(lang + ' ' + vt + ' ' + rw + ': ' + s) // dang hoi xoa: dong thong tin duoc co lai trong 3 giay do
        const k = vt + (rw > mocCss[0] ? ' du chu' : rw > mocCss[1] ? ' an chu' : ' xuong hang')
        can[k] = Math.max(can[k] || 0, ...h.map((x) => x.can))
      }
      w.setContentSize(1180, 700)
      if (vt === 'thuong') await chup('video-' + lang + '-1180')
    }
  }
  kiem('The Video, 640 toi 1180 px x 2 ngon ngu x thuong / dang tao GIF / dang hoi xoa: khong tran, khong de, khong cat chu', loiVd.length === 0, loiVd.slice(0, 4).join(' · ') + (loiVd.length > 4 ? ' … ' + loiVd.length : ''))
  kiem('MOC trong khay.css du rong (thuong, dang tao GIF)', ['thuong', 'gif'].every((k) => can[k + ' du chu'] <= mocCss[0] + 1 && can[k + ' an chu'] <= mocCss[1] + 1), 'moc ' + mocCss.join(' / ') + ', can ' + JSON.stringify(can))
  dsVideo = []

  /* ── 11. The Video dung phat, khong loi trang ── */
  await mo(); await js("document.querySelector('#tab [data-tab=video]').click(); 1"); await cho(120)
  kiem('Sang the Video: thoi phat ben Storyboard', (await tt()).phat === false)
  await phim('Escape')
  kiem('Esc: xin dong cua so', goi.some((x) => x.k === 'dong'))
  kiem('Trang khong co loi / canh bao console', loiTrang.length === 0, loiTrang.slice(0, 3).join(' | '))
  xong()
})
