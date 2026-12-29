'use strict'
/* Do BOC VA NEM (0.14.0, 28/12/2026) — chay: npm run test:bocnem   (~40 giay, cua so AN, khong cuop chuot, khong mo trinh duyet)
   Nap THAT src/overlay/index.html + preload that; chuot, phim di qua duong nhap lieu cua Chromium (sendInputEvent -> pointerdown / move / up),
   khong goi thang ham. Main gia: phuc vu aioshot:// bang mot anh co mau biet truoc, ghi lai moi lenh confirm / cancel / log.
   Song song: man 100 % VI · man 150 % EN · khong card do hoa (lop 2D) · man 125 % rieng phan "soat" (cac loi hai luot soat 28/12 tim ra) · phan "bat" (29/12: bon hinh thang) · cac ban CO Y LAM HONG.
   KHONG do o day: man that, chuot that, luu file, khay, ghim, Canvas (xem do-boc-nem-that.cjs). */
const path = require('path'), fs = require('fs'), os = require('os')
const ROOT = path.resolve(__dirname, '..', '..')
const LUOT = [
  { ten: 'Man 100 %, tieng Viet', tile: 1, lang: 'vi' },
  { ten: 'Man 150 %, tieng Anh', tile: 1.5, lang: 'en' },
  { ten: 'May khong card do hoa (lop 2D)', tile: 1, lang: 'vi', gpu: 'khong' },
  { ten: 'Man 125 %, cac loi da soat ra', tile: 1.25, lang: 'vi', phan: 'soat' },
  { ten: 'Bon hinh thang bat hinh (1)', tile: 1, lang: 'vi', phan: 'bat', muc: 'a' },
  { ten: 'Bon hinh thang bat hinh (2)', tile: 1, lang: 'vi', phan: 'bat', muc: 'bceg' },
  { ten: 'Bon hinh thang bat hinh (3)', tile: 1.25, lang: 'en', phan: 'bat', muc: 'df' },
]
/* Doi chung: sua hong mot cho trong BAN SAO cua src roi chay lai, muc ten khop `phai` phai TRUOT */
const HONG = {
  chuot: { phai: /khong ve ra net nao/, sua: [['boc-nem.js', "e.preventDefault(); e.stopPropagation()\n      if (!vao(false)) return", 'if (!vao(false)) return'], ['boc-nem.js', "for (const k of ['mousedown', 'mouseup', 'click', 'dblclick']) goc.addEventListener(k, (e) => { e.stopPropagation(); e.preventDefault() })", ''], ['boc-nem.js', "ban: () => s.m !== 'nghi' && s.m !== 'an',", 'ban: () => false,']] },
  hailan: { phai: /chi luu MOT lan/, sua: [['overlay.js', "if (bocNem && bocNem.ban()) { e.preventDefault(); if (e.key === 'Escape') { bocNem.danLai(); escBoc = true } return }", '']] },
  danlai: { phai: /dan lai cho cu/, sua: [['boc-nem.js', "function danLai() { if (s.m !== 'boc' && s.m !== 'cam') return;", 'function danLai() { return;']] },
  netdo: { phan: 'soat', muc: 'a', phai: /o Che dang keo do/, sua: [['overlay.js', "  chotNetDo()\n  chotOGoChu()\n", "  chotOGoChu()\n"], ['overlay.js', 'batDau: () => { chotNetDo(); chotOGoChu();', 'batDau: () => { chotOGoChu();']] },
  nuaanh: { phan: 'soat', muc: 'b', phai: /nua do phan giai/, sua: [['overlay.js', 'curRect.x * tn.x, curRect.y * tn.y, curRect.w * tn.x, curRect.h * tn.y,\n          0, 0, out.width', 'curRect.x * DPR, curRect.y * DPR, curRect.w * DPR, curRect.h * DPR,\n          0, 0, out.width']] },
  esc: { phan: 'soat', muc: 'f', phai: /Giu Esc/, sua: [['overlay.js', "if (e.key === 'Escape' && escBoc && e.repeat) { e.preventDefault(); return }", '']] },
  matchuot: { phan: 'soat', muc: 'd', phai: /Mat chuot giua chung/, sua: [['boc-nem.js', "goc.addEventListener('lostpointercapture', roi); g.addEventListener('blur', roi)", '']] },
  kham: { phan: 'soat', muc: 'b2', phai: /Kham o va mo min/, sua: [['overlay.js', "  return L ? { x: mot(frozenImg.naturalWidth, L.w), y: mot(frozenImg.naturalHeight, L.h) } : { x: DPR, y: DPR }", "  return { x: DPR, y: DPR }"]] },
  doiy: { phan: 'soat', muc: 'd1', phai: /keo nguoc lai/, sua: [['boc-nem.js', "tay.vx * CHIEU[tay.huong][0] + tay.vy * CHIEU[tay.huong][1] < -60", 'false']] },
  lomo: { phan: 'soat', muc: 'd2', phai: /lo sang con nguyen/, sua: [['boc-nem.js', "if (!giuLo) { ho.hidden = true;", "if (giuLo) ho.hidden = true; if (!giuLo) { ho.hidden = true;"]] },
  mep: { phan: 'soat', muc: 'e', phai: /sat mep phai/, sua: [['boc-nem.js', 'if (daToi(k, d, xa) && trongTui(', 'if (trongTui(']] },
  buongsom: { phan: 'bat', muc: 'a', phai: /nhich ra mot chut/, sua: [['boc-nem.js', 'const RA = 1.35, GAN', 'const RA = 1.0, GAN']] },
  vunghep: { phan: 'bat', muc: 'c', phai: /vung nhin thay = vung nhan/, sua: [['boc-nem.js', 'return d <= c.F * 0.4 || (d <= c.F && u <=', 'return d <= c.F * 0.4 || (d <= c.F * 0.6 && u <=']] },
}

if (!process.versions.electron) {
  const { spawn } = require('child_process')
  const chay = (tuy) => new Promise((res) => {
    const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
    const p = spawn(require('electron'), [__filename, 'tuy=' + Buffer.from(JSON.stringify(tuy)).toString('base64')], { env }); let ra = ''
    p.stdout.on('data', (d) => { ra += d }); p.stderr.on('data', (d) => { ra += d })
    const h = setTimeout(() => p.kill(), 100000)
    p.on('exit', (ma) => { clearTimeout(h); setTimeout(() => fs.rm(path.join(os.tmpdir(), 'aio-bocnem-ud-' + p.pid), { recursive: true, force: true }, () => {}), 600); const m = /KQ=(\{.*\})/.exec(ra); res(m ? JSON.parse(m[1]) : { loi: 'ma thoat ' + ma + ' ' + ra.split('\n').filter((l) => /LOI|Error/.test(l)).slice(0, 4).join(' | '), kq: [] }) })
  })
  const chi = process.argv[2]
  const banSao = (kieu) => { // chep src + vai file trong assets, sua hong dung cho da khai
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-bocnem-' + kieu + '-'))
    fs.cpSync(path.join(ROOT, 'src'), path.join(d, 'src'), { recursive: true }); fs.mkdirSync(path.join(d, 'assets'))
    for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) if (/\.(css|js)$/.test(f)) fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(d, 'assets', f))
    for (const [f, a, b] of HONG[kieu].sua) { const p = path.join(d, 'src', 'overlay', f), t = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); if (t.split(a).length !== 2) throw new Error('doi chung ' + kieu + ': khong thay dung mot cho can lam hong trong ' + f); fs.writeFileSync(p, t.replace(a, () => b)) }
    return d
  }
  ;(async () => {
    const t0 = Date.now(); let dang = 0; const cho4 = []
    // toi da 5 cua so mot luc: may qua tai thi chuot gia bi cham, truot oan. Luot chinh xep truoc, xong cai nao thi mot ban hong vao cho cai do
    const luot = (f) => new Promise((res) => { const lam = () => { dang++; f().then((r) => { dang--; if (cho4.length) cho4.shift()(); res(r) }) }; if (dang < 5) lam(); else cho4.push(lam) })
    const viec = LUOT.filter((l) => !chi || l.ten.includes(chi)).map((l) => ({ l, p: luot(() => chay(Object.assign({}, l, { goc: process.env.AIO_GOC }))) })) // AIO_GOC=<thu muc ma cu>: chay chinh bai nay tren ma cu de biet no co bat duoc loi khong
    const ds = chi ? [] : Object.keys(HONG).map((k) => { const d = banSao(k); return { k, d, p: luot(() => chay({ ten: k, tile: HONG[k].phan === 'soat' ? 1.25 : 1, lang: 'vi', goc: d, phan: HONG[k].phan, muc: HONG[k].muc })) } })
    let dat = 0, truot = 0
    const in_ = (ok, t) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + t) }
    for (const { l, p } of viec) { const r = await p; console.log('\n== ' + l.ten + ' =='); if (r.loi) in_(false, 'chay duoc (' + r.loi + ')'); for (const c of r.kq) in_(c.ok, c.ten + (c.ct ? ' (' + c.ct + ')' : '')); if (r.muot) console.log('  [do] ' + r.muot.join('\n  [do] ')) }
    if (ds.length) console.log('\n== DOI CHUNG: co y lam hong, bai do PHAI bat duoc ==')
    for (const { k, d, p } of ds) { const r = await p, t = r.kq.filter((c) => !c.ok && HONG[k].phai.test(c.ten)); in_(t.length > 0, 'lam hong "' + k + '" -> bat duoc ' + t.length + ' muc' + (r.loi ? ' (' + r.loi + ')' : '')); fs.rmSync(d, { recursive: true, force: true }) }
    console.log('\nTONG: ' + dat + ' dat, ' + truot + ' truot, ' + Math.round((Date.now() - t0) / 1000) + ' giay'); setTimeout(() => process.exit(truot ? 1 : 0), 1500) // cho don het thu muc tam
  })()
  return
}

/* ───────────── PHAN ELECTRON ───────────── */
process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const { app, BrowserWindow, ipcMain, protocol, nativeImage } = require('electron')
const TUY = JSON.parse(Buffer.from(process.argv.find((x) => x.startsWith('tuy=')).slice(4), 'base64').toString())
const SRC = path.join(TUY.goc || ROOT, 'src'), T = TUY.tile, W = 1440, H = 900
const chet = (e) => { console.log('LOI ' + ((e && e.stack) || e)); app.exit(2) }
process.on('uncaughtException', chet); process.on('unhandledRejection', chet); setTimeout(() => chet('qua 95 giay'), 95000)
if (TUY.gpu === 'khong') app.disableHardwareAcceleration()
app.setPath('userData', path.join(app.getPath('temp'), 'aio-bocnem-ud-' + process.pid))
app.commandLine.appendSwitch('force-device-scale-factor', String(T))
app.on('window-all-closed', () => {})
protocol.registerSchemesAsPrivileged([{ scheme: 'aioshot', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
const kq = [], kiem = (ten, ok, ct) => kq.push({ ten, ok: !!ok, ct: ct == null ? '' : String(ct) })
let rawTre = 0 // ms: gia lap anh goc ve cham
let gui = [], huy = 0, nk = []; const loiTrang = [], muot = []
ipcMain.on('i18n:lang', (e) => { e.returnValue = TUY.lang })
ipcMain.on('overlay:confirm', (_e, p) => gui.push(Object.assign({ luc: Date.now() }, p))); ipcMain.on('overlay:cancel', () => huy++); ipcMain.on('overlay:log', (_e, m) => nk.push(m))

const mau = (x, y) => [Math.round(40 + 160 * x / W), Math.round(60 + 120 * y / H), Math.round(200 - 120 * x / W)] // mau nen tai diem (DIP): biet truoc nen so duoc
let goc_ = null
function anhNen() { const w = Math.round(W * T), h = Math.round(H * T), b = Buffer.alloc(w * h * 4); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = mau(x / T, y / T); b[i] = c[2]; b[i + 1] = c[1]; b[i + 2] = c[0]; b[i + 3] = 255 } return nativeImage.createFromBitmap(b, { width: w, height: h }) }

let w = null
async function moi(vung, tuy) { // moi kich ban mot trang moi, nhu app that (moi luot chup mot man chup)
  if (w) w.destroy()
  gui = []; huy = 0; nk = []; tuy = tuy || {}
  w = new BrowserWindow({ x: 0, y: 0, width: tuy.W || W, height: tuy.H || H, show: false, frame: false, transparent: true, webPreferences: { offscreen: { deviceScaleFactor: T }, preload: path.join(SRC, 'preload-overlay.js'), contextIsolation: true, sandbox: false, backgroundThrottling: false } })
  w.webContents.setFrameRate(60)
  w.webContents.on('console-message', (e) => { if (e.level === 'error') loiTrang.push(e.message.slice(0, 160)) })
  await w.loadFile(path.join(SRC, 'overlay', 'index.html'))
  w.webContents.send('overlay:init', Object.assign({ origin: { x: 0, y: 0 }, bocNem: true, nemAI: { id: 'claude', ten: 'Claude' }, lamMoKieu: 'mosaic', anNut: [], kinhLup: false, veTay: false, luuLopSua: true }, tuy.init || {}))
  if (tuy.nghe) w.webContents.on('paint', (_e, _d, anh) => { const c = anh.getSize().width / W; tuy.nghe(NGHE.map(([x, y]) => { const b = anh.crop({ x: Math.round(x * c), y: Math.round(y * c), width: 1, height: 1 }).toBitmap(); return [b[2], b[1], b[0]] })) })
  if (!tuy.khongNen) { guiNen(tuy.nua); await js('new Promise((r) => { const k = () => (frozenImg && frozenImg.complete ? r() : setTimeout(k, 15)); k() })') }
  if (vung) { w.webContents.send('overlay:annotate', vung); await cho(60); await js('document.getElementById("boc-goc").getAnimations().forEach((a) => a.finish())'); await cho(60) }
}
const guiNen = (nua) => w.webContents.send('overlay:frozen', { layers: [{ x: 0, y: 0, w: W, h: H, sf: T, url: nua ? 'aioshot://frozen/2/nhanh.jpg' : 'aioshot://frozen/1/1.jpg', key: nua ? '2/1' : '1/1', px: 0, py: 0, pw: W * T, ph: H * T }] })
const js = (s) => w.webContents.executeJavaScript(s, true)
const tt = () => js('(() => { const g = document.getElementById("boc-goc"), r = g.getBoundingClientRect(), b = bocNem, c = document.getElementById("boc-gl"); return { m: b._s.m, den: b._s.den, goc: !g.hidden && getComputedStyle(g).visibility === "visible" ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width } : null, lop: document.body.classList.contains("dang-boc"), tb: !toolbarEl.hidden && getComputedStyle(toolbarEl).visibility === "visible", net: shapes.length, cv: c.width + "x" + c.height, chay: b._chay(), may: b._may(), ho: !document.getElementById("boc-ho").hidden, vung: { ...curRect }, s2d: !!document.getElementById("boc-2d") } })()')
const ch = (type, x, y, nhan) => w.webContents.sendInputEvent({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1, modifiers: nhan ? ['leftButtonDown'] : [] })
const phim = (k) => { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: k }); w.webContents.sendInputEvent({ type: 'keyUp', keyCode: k }) }
const doi = async (f, ms) => { const t = Date.now(); for (;;) { const v = await f(); if (v || Date.now() - t > ms) return v; await cho(20) } }
let tay = [0, 0]
const xuong = async (x, y) => { ch('mouseMove', x, y); await cho(20); ch('mouseDown', x, y, true); tay = [x, y]; await cho(20) }
const di = async (x, y, buoc, ms) => { const [a, b] = tay; for (let i = 1; i <= buoc; i++) { ch('mouseMove', a + (x - a) * i / buoc, b + (y - b) * i / buoc, true); await cho(ms) } tay = [x, y] }
const len = () => ch('mouseUp', tay[0], tay[1])
/** Nam goc giay, keo ra giua man roi (tuy) quat ve huong do. */
async function cam(v) { const g = (await tt()).goc; if (!g) return false; await xuong(g.r - g.w * .6, g.b - g.w * .6); await di(v.x + v.w * .62, v.y + v.h * .55, 9, 14); return true }
const DICH = { khay: [0, 1], ghim: [0, -1], ai: [1, 0], canvas: [-1, 0] }
async function quat(den, tre) { // ☠️ may ban lam tay GIA khung giua cu quat -> dung la khong con la nem: lui lai quat lai, chi nha chuot khi cu quat du nhanh
  const [dx, dy] = DICH[den], [a, b] = tay
  for (let l = 0; ; l++) { const t = Date.now(); await di(a + dx * 330, b + dy * 260, 6, 12); if (Date.now() - t < 125 || l > 5) { if (tre) await cho(tre); len(); return { tha: Date.now(), mat: Date.now() - t, lan: l } } await di(a, b, 10, 16); await cho(260) }
}
const diem = async (x, y) => { const i = await w.webContents.capturePage(), s = i.getSize(), k = s.width / w.getContentSize()[0], b = i.crop({ x: Math.round(x * k), y: Math.round(y * k), width: 3, height: 3 }).toBitmap(); return [b[2], b[1], b[0]] }

const V = { x: 300, y: 200, w: 640, h: 380 }
const NGHE = [[V.x + V.w / 2, V.y + V.h / 2], [V.x + 30, V.y + 30], [V.x + V.w / 2, H - 37], [60, V.y + V.h / 2], [W - 60, V.y + V.h / 2], [V.x + V.w / 2, H - 2]] // giua vung, goc vung, ba nhan mep, vach mep duoi

/** Chu cua mot hang (nghi | bat) trong ca bon hinh thang, kem: bon goc cua khoi chu co nam trong net nap dang ve khong. */
const NHAN = (hang) => `[...document.querySelectorAll('.boc-tui')].map((e) => { const s = e.querySelector('.hang.${hang} span'), r = s.getBoundingClientRect(), p = e.querySelector('.nen'), m = p.getScreenCTM().inverse(), q = (x, y) => { const o = p.ownerSVGElement.createSVGPoint(); o.x = x; o.y = y; return p.isPointInFill(o.matrixTransform(m)) }; return { den: e.dataset.den, t: s.textContent, l: r.left, tr: r.top, r: r.right, b: r.bottom, trong: [[r.left - 4, r.top - 3], [r.right + 4, r.top - 3], [r.left - 4, r.bottom + 3], [r.right + 4, r.bottom + 3]].every((c) => q(...c)) } })`

/* ── 29/12 BON HINH THANG BAT HINH (anh: "keo vao 1 xiu la mat hieu ung vao o do nguoi dung se kho chiu la cho do no dang nhan khong"). ── */
async function phanBat() {
  const can = (m) => !TUY.muc || TUY.muc.includes(m)
  const doc = () => js(`(() => { const b = bocNem, n = document.querySelector('.boc-tui.nham'), h = n && n.querySelector('.hang.bat'); return { m: b._s.m, tui: b._tay.tui, sang: n ? n.dataset.den : null, soSang: document.querySelectorAll('.boc-tui.nham').length, chu: h && +getComputedStyle(h).opacity > .9 ? h.textContent.trim() : '', co: b._s.co, x: b._s.x, y: b._s.y, mo: Object.fromEntries(Object.entries(b._tui).map(([k, t]) => [k, t.mo])), an: Object.fromEntries(Object.entries(b._tui).map(([k, t]) => [k, t.an])), kt: b._kich() } })()`)
  const giua = async (w_, h_) => { await di(w_ / 2, h_ / 2, 12, 12); await cho(220) }
  const cho_ = (k, ti, kt, w_, h_) => { const n = k === 'canvas' || k === 'ai', F = (n ? kt.n : kt.d).F * ti; return k === 'khay' ? [w_ / 2, h_ - F] : k === 'ghim' ? [w_ / 2, F] : k === 'canvas' ? [F, h_ / 2] : [w_ - F, h_ / 2] }
  let s
  if (can('a')) for (const den of Object.keys(DICH)) { // dua cham vao, keo ra mot chut, keo ra han
    await moi(V); await cam(V); await giua(W, H); const kt = (await doc()).kt
    await di(...cho_(den, .8, kt, W, H), 16, 16); await cho(320); const a = await doc()
    kiem('Dua cham vao ' + den + ': vung do sang, ghi ro viec se lam, hinh thu nho chui vao, ba vung kia rut di', a.sang === den && a.soSang === 1 && a.chu.length > 4 && a.co < .75 && a.mo[den] > .95 && Object.keys(DICH).every((k) => k === den || a.an[k] > .95), JSON.stringify([a.sang, a.chu, +a.co.toFixed(2)]))
    await di(...cho_(den, 1.2, kt, W, H), 10, 18); await cho(260); const b = await doc()
    kiem('O ' + den + ', keo nguoc lai ra ngoai mep vung (1,2 lan): nhich ra mot chut van sang, hinh van nam trong', b.sang === den && b.co < .75, b.sang + ', co ' + b.co.toFixed(2))
    await di(...cho_(den, 1.5, kt, W, H), 10, 18); await cho(420); const c = await doc()
    kiem('O ' + den + ', keo ra han: tat den, hinh ve tay dung co cu', c.sang === null && c.co > .97 && c.m === 'cam', c.sang + ', co ' + c.co.toFixed(2))
    await di(...cho_(den, .8, kt, W, H), 12, 16); await cho(200); await di(...cho_(den, 1.2, kt, W, H), 8, 18); await cho(200); len(); await doi(() => gui.length, 1500); await cho(60)
    kiem('Tha tay luc ' + den + ' con sang (tay da ra ngoai mep vung): vao dung ' + den + ', luu mot lan', gui.length === 1 && gui[0].nem.den === den, gui.length ? gui[0].nem.den : 'khong luu')
  }
  if (can('b')) { // tay lai gan: vuon ra don truoc khi bat; vung o giua man khong sang gi
    await moi(V); await cam(V); await giua(W, H); s = await doi(async () => { const x = await doc(); return Object.values(x.an).every((v) => v < .05) ? x : null }, 1500) || await doc(); kiem('Cam hinh o giua man: khong vung nao sang, bon vung nam cho', s.sang === null && Object.values(s.an).every((v) => v < .05) && Object.values(s.mo).every((v) => Math.abs(v) < .1), JSON.stringify([s.sang, s.mo, s.an]))
    const kt = s.kt; await di(...cho_('khay', 1.3, kt, W, H), 14, 16); await cho(300); s = await doc(); kiem('Tay lai gan mep duoi (chua toi): vung do vuon ra don, chua sang', s.sang === null && s.mo.khay > .12 && s.mo.khay < .7 && s.mo.ghim < .05, 'mo ' + s.mo.khay.toFixed(2))
    len(); await cho(450); s = await doc(); kiem('Tha tay khi chua vung nao sang: dan lai cho cu', s.m === 'nghi' && gui.length === 0, s.m)
  }
  if (can('c')) { // hinh ve that tren man (net SVG) so voi ham quyet dinh nhan
    await moi(V); await cam(V); await giua(W, H); const sai = []; let n = 0; const kt = (await doc()).kt
    for (const den of Object.keys(DICH)) {
      await di(...cho_(den, .5, kt, W, H), 14, 14); await cho(420)
      const r = await js(`(() => { const e = document.querySelector('.boc-long[data-den="${den}"] .nen'), m = e.getScreenCTM().inverse(), W = innerWidth, H = innerHeight, kt = BocNem.kichTui(W, H), c = (${den === 'canvas' || den === 'ai'} ? kt.n : kt.d), sai = []; let n = 0
        const trong = (x, y) => { const o = e.ownerSVGElement.createSVGPoint(); o.x = x; o.y = y; return e.isPointInFill(o.matrixTransform(m)) }
        for (let x = 6; x < W; x += 23) for (let y = 6; y < H; y += 23) { const d = BocNem.cachMep(x, y, W, H)['${den}']; if (d < c.F * .42) continue; n++; const a = trong(x, y), b = BocNem.trongTui('${den}', x, y, W, H, kt); if (a !== b) { let gan = false; for (const [i, j] of [[26, 0], [-26, 0], [0, 26], [0, -26], [19, 19], [-19, -19], [19, -19], [-19, 19]]) if (trong(x + i, y + j) !== a) { gan = true; break } if (!gan) sai.push([x, y, a]) } }
        return { n, sai: sai.slice(0, 4), so: sai.length } })()`)
      n += r.n; if (r.so) sai.push(den + ' ' + r.so + ' diem, vd ' + JSON.stringify(r.sai)); await giua(W, H)
    }
    kiem('Do ' + n + ' diem tren man: vung nhin thay = vung nhan (chi lech trong 26 px quanh net)', sai.length === 0 && n > 2000, sai.join(' | ')); len(); await cho(300)
  }
  if (can('d')) { // LUAT: dang sang cai nao thi tha la vao cai do. Di lung tung cham, dung lai, doc den, tha.
    let hat = +process.env.AIO_HAT || 7; const nn = () => (hat = (hat * 16807) % 2147483647) / 2147483647, sai = [], ra = {}
    for (let l = 0; l < 14; l++) {
      await moi(V); await cam(V); for (let i = 0; i < 3; i++) await di(20 + nn() * (W - 40), 16 + nn() * (H - 32), 12, 14)
      await cho(230); const a = await doc(); len(); await doi(async () => gui.length || (await doc()).m === 'nghi', 5000); if (!gui.length) await cho(120); /* cho toi khi co ket cuc that (da luu, hoac da dan lai xong), khong cho theo giay: may ban thi cham */ const den = gui.length ? gui[0].nem.den : null; ra[a.sang] = (ra[a.sang] || 0) + 1; if (den !== a.sang || a.sang !== a.tui) sai.push(a.sang + ' -> ' + den)
    }
    kiem('Di lung tung 14 lan roi tha: vung dang sang = noi hinh toi, lan nao cung vay', sai.length === 0 && Object.keys(ra).length >= 3, JSON.stringify(ra) + ' ' + sai.join(' | '))
  }
  if (can('e')) { // goc man, sat mep: hinh thang truot toi cho tay
    await moi(V); await cam(V); await giua(W, H); await di(W * .1, H - 30, 16, 14); await cho(320); s = await doc(); const tam = await js('(() => { const r = document.querySelector(".boc-tui[data-den=khay] .nen").getBoundingClientRect(); return r.left + r.width / 2 })()')
    kiem('Dua xuong sat mep duoi o goc trai: khay van bat, hinh thang truot ve phia tay', s.sang === 'khay' && tam < W * .32, s.sang + ', tam ' + Math.round(tam)); len(); await doi(() => gui.length, 1200); kiem('Tha o goc trai duoi: vao khay', gui.length === 1 && gui[0].nem.den === 'khay')
  }
  if (can('g')) { // 29/12, 4 loi soat doc lap tim ra tren 0.15.0
    await moi(V); await cam(V); await giua(W, H); const kt = (await doc()).kt; await di(...cho_('ghim', .6, kt, W, H), 14, 14); await cho(320); s = await doc()
    await js(`(() => { const e = document.getElementById('boc-goc'), g = (t, x, y) => e.dispatchEvent(new PointerEvent(t, { pointerId: bocNem._tay.id, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true })); g('pointermove', ${W / 2}, ${H * .5}); g('pointerup', ${W / 2}, ${H * .5}) })()`) // tay chay ra giua roi tha TRONG CUNG mot khung hinh
    await doi(async () => gui.length || (await doc()).m === 'nghi', 4000); await cho(80); kiem('Vung con sang tren man ma tay chay ra va tha truoc khung hinh ke: van vao vung dang sang', s.sang === 'ghim' && gui.length === 1 && gui[0].nem.den === 'ghim', s.sang + ' -> ' + (gui[0] ? gui[0].nem.den : 'dan lai')); len(); await cho(60)
    await moi(V); await cam(V); await giua(W, H); const F = kt.d.F, x = W * .75; await di(x, H * .5, 10, 12); await di(x, F * .5, 14, 16); await cho(380); s = await doc(); const h = await js('(() => { const r = document.querySelector(".boc-tui[data-den=ghim] .nen").getBoundingClientRect(); return [r.left, r.right] })()')
    kiem('Tay di sat mep tren, lech xa giua mep: hinh thang da truot toi duoi tay TRUOC khi bat', s.sang === null && h[0] < x && h[1] > x, s.sang + ', hinh thang ' + h.map(Math.round).join(' toi ') + ', tay ' + Math.round(x)); await di(x, F * .3, 8, 16); await cho(260); s = await doc(); kiem('Di tiep vao sat mep: bat', s.sang === 'ghim', s.sang)
    await di(W - kt.n.F * .3, F * .55, 14, 14); await cho(260); s = await doc(); kiem('Dang bat o Ghim, re ngang vao goc man (vung AI cung nhan): van giu Ghim', s.sang === 'ghim', s.sang); await di(W - kt.n.F * .3, F * 1.2, 10, 14); await cho(260); s = await doc(); kiem('Ra khoi do sau cua Ghim trong khi AI cung nhan: chuyen sang AI', s.sang === 'ai', s.sang); await di(W - kt.n.F * .8, F * .2, 12, 14); await cho(260); s = await doc(); kiem('Dang bat o AI ma tay ap han vao mep tren: nhuong cho Ghim', s.sang === 'ghim', s.sang); await giua(W, H); len(); await cho(300)
    const M = { x: 500, y: 40, w: 300, h: 90 }; await moi(M, { init: { vungLam: { x: 0, y: 48, w: W, h: H - 48 } } }); await js('Object.defineProperty(navigator, "platform", { get: () => "MacIntel" }); 1'); w.webContents.send('overlay:annotate', M); await cho(300)
    const g = (await tt()).goc; await xuong(g.r - 14, g.b - 14); await cho(120); s = await doc(); const lech = await js('bocNem._tui.ghim.lech'); len(); await cho(500); kiem('Mac co thanh menu 48: bam goc giay roi tha tai cho, khong vung nao bat', lech === 48 && s.sang === null && gui.length === 0, 'lech ' + lech + ', ' + s.sang + ', luu ' + gui.length)
  }
  if (can('f')) for (const [w_, h_, ten] of [[1280, 720, 'ChatGPT'], [2560, 1440, 'Gemini'], [1920, 1080, 'Claude']]) { // co man khac, ten AI dai: chu khong tran
    const v2 = { x: Math.round(w_ * .3), y: Math.round(h_ * .25), w: Math.round(w_ * .4), h: Math.round(h_ * .4) }; await moi(v2, { W: w_, H: h_, init: { nemAI: { id: 'x', ten } } }); await cam(v2); await giua(w_, h_); const a = await js(NHAN('nghi')), kt = (await doc()).kt, b = []
    for (const den of Object.keys(DICH)) { await di(...cho_(den, .6, kt, w_, h_), 12, 12); await cho(330); b.push((await js(NHAN('bat'))).find((x) => x.den === den)); await giua(w_, h_) }
    kiem('Man ' + w_ + 'x' + h_ + ': chu ca hai trang thai nam gon trong hinh thang', a.every((x) => x.trong) && b.every((x) => x.trong), [...a, ...b].filter((x) => !x.trong).map((x) => x.t).join(' | ') || 'khay ' + kt.d.day + '/' + kt.d.mui + ' x ' + kt.d.F + ', ben ' + kt.n.day + '/' + kt.n.mui + ' x ' + kt.n.F); len(); await cho(200)
  }
}

/* ── Cac loi hai luot soat doc lap 28/12 tim ra (truoc khi toi tay anh). Moi muc deu truot tren ma truoc khi va. ── */
async function phanSoat() {
  let s, r
  const layAnh = (g) => { const i = nativeImage.createFromDataURL(g.dataUrl); return (x, y) => { const b = i.crop({ x: Math.round(x * T), y: Math.round(y * T), width: 1, height: 1 }).toBitmap(); return [b[2], b[1], b[0]] } }
  const lech = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))
  const can = (m) => !TUY.muc || TUY.muc === m
  if (can('a')) { // dang giu chuot keo do mot o Che (To kin) ma bam mui ten / Enter
  for (const k of ['Right', 'Enter']) {
    await moi(V, { init: { lamMoKieu: 'kin' } }); phim('4'); await cho(40); await xuong(V.x + 60, V.y + 60); await di(V.x + 260, V.y + 200, 6, 14); phim(k); await doi(() => gui.length, 2500); await cho(60); len(); await cho(80)
    const g = gui[0], lay = g && g.dataUrl && layAnh(g)
    kiem('Bam ' + k + ' luc o Che dang keo do: anh luu CO o che do, luu mot lan', !!lay && gui.length === 1 && lech(lay(160, 130), mau(V.x + 160, V.y + 130)) > 40 && lech(lay(400, 300), mau(V.x + 400, V.y + 300)) <= 4, lay ? 'trong o ' + lay(160, 130).join(',') + ' / nen that ' + mau(V.x + 160, V.y + 130).join(',') : 'khong co net nao duoc gui')
  }
  }
  if (can('b')) { // anh nen con la ban nhanh nua do phan giai + anh goc khong lay duoc
  await moi(V, { nua: true, init: { lamMoKieu: 'kin' } }); phim('4'); await cho(40); await xuong(V.x + 60, V.y + 60); await di(V.x + 260, V.y + 200, 6, 12); len(); await cho(60); await cam(V); await quat('khay'); await doi(() => gui.length, 3000); await cho(80)
  { const g = gui[0], lay = g && g.dataUrl && layAnh(g), ds = [[30, 30], [500, 60], [600, 340], [330, 250]]
    kiem('Anh nen la ban nua do phan giai: nen va o Che van dung cho', !!lay && ds.every(([x, y]) => lech(lay(x, y), mau(V.x + x, V.y + y)) <= 5) && lech(lay(160, 130), mau(V.x + 160, V.y + 130)) > 40, lay ? ds.map(([x, y]) => lech(lay(x, y), mau(V.x + x, V.y + y))).join(' ') + ' (lech tung diem)' : 'khong co anh') }
  }
  if (can('b2')) for (const kieu of ['mosaic', 'blur']) { // nua PHAI man: lay mau sai ti le la roi ra ngoai anh -> trong suot, chu goc lo nguyen
    await moi({ x: 860, y: 460, w: 520, h: 380 }, { nua: true, init: { lamMoKieu: kieu } }); phim('4'); await cho(40); await xuong(900, 500); await di(1260, 760, 6, 12); len(); await cho(80)
    const d = await js('(() => { const c = document.getElementById("ve"), k = c.width / curRect.w, x = c.getContext("2d"); return [[120, 120], [220, 170], [330, 250]].map(([a, b]) => [...x.getImageData(Math.round(a * k), Math.round(b * k), 1, 1).data]) })()')
    kiem('Kham o va mo min (' + kieu + ') tren nen nua do phan giai: o che dac, dung mau vung do', d.every((p, i) => { const [a, b] = [[120, 120], [220, 170], [330, 250]][i]; return p[3] === 255 && lech(p.slice(0, 3), mau(860 + a, 460 + b)) <= 9 }), JSON.stringify(d))
  }
  if (can('c')) { // bam Xong khi nen chua ve
  await moi(V, { khongNen: true }); phim('1'); await xuong(V.x + 60, V.y + 60); await di(V.x + 200, V.y + 160, 5, 12); len(); await cho(40); phim('Enter'); await cho(30); guiNen(); let thay = 0; await doi(async () => { if ((await tt()).goc) thay++; return gui.length }, 3000); await cho(60)
  kiem('Da bam Xong, dang cho anh nen: goc giay khong moc ra chen ngang, luu mot lan', gui.length === 1 && !gui[0].nem && thay === 0, gui.length + ' lan, thay goc giay ' + thay + ' lan')
  }
  if (can('d')) { // mat quyen giu chuot / cua so mat tieu diem
  await moi(V); await cam(V); await js('document.getElementById("boc-goc").releasePointerCapture(bocNem._tay.id)'); ch('mouseMove', tay[0] + 2, tay[1], true); await cho(520); s = await tt(); kiem('Mat chuot giua chung (khong co cu tha): hinh dan lai, khong ket', s.m === 'nghi' && s.tb && gui.length === 0, s.m); len()
  await moi(V); await cam(V); await js('dispatchEvent(new Event("blur"))'); await cho(480); s = await tt(); kiem('Mat chuot giua chung (cua so khac cuop tieu diem): hinh dan lai', s.m === 'nghi' && s.tb && gui.length === 0, s.m); len()
  }
  if (can('d1')) { await moi(V); await cam(V); await quat('ai', 70); await doi(() => gui.length, 1500); kiem('Quat xong 0,07 giay moi nha nut chuot: van la nem', gui.length === 1 && gui[0].nem.den === 'ai', gui.length + ' lan')
  await moi(V); await cam(V); { const [a, b] = tay; await di(a + 330, b, 6, 12); await di(a + 296, b, 4, 18); len() } await cho(520); s = await tt(); kiem('Quat sang phai roi keo nguoc lai moi tha: doi y, khong nem', gui.length === 0 && s.m === 'nghi', gui.length ? 'nem ' + gui[0].nem.den : s.m)
  }
  if (can('d2')) { // ghep anh cham: lo sang phai con nguyen toi luc man chup dong (net Che dang an phia sau)
  rawTre = 700; await moi(V, { init: { lamMoKieu: 'kin' } }); phim('4'); await cho(40); await xuong(V.x + 60, V.y + 60); await di(V.x + 260, V.y + 200, 6, 12); len(); await cho(40); await cam(V); await quat('khay'); await cho(640)
  { const o = await js('(() => { const h = document.getElementById("boc-ho"), c = getComputedStyle(h); return { hien: !h.hidden, o: +c.opacity } })()'), n = gui.length; await doi(() => gui.length, 2500); rawTre = 0
    kiem('Anh goc ghep cham: lo sang con nguyen toi luc luu xong, chu can che khong hien lai', n === 0 && o.hien && o.o === 1 && gui.length === 1, 'chua luu ' + (n === 0) + ', lo ' + JSON.stringify(o)) }
  }
  if (can('d3')) { // Enter khi co net + anh goc ghep cham: goc giay an ngay
  rawTre = 500; await moi(V); phim('1'); await xuong(V.x + 60, V.y + 60); await di(V.x + 200, V.y + 160, 5, 12); len(); await cho(40); phim('Enter'); await cho(80); s = await tt(); const gocLuc = !!s.goc, nLuc = gui.length; phim('Down'); await doi(() => gui.length, 2000); await cho(300); rawTre = 0
  kiem('Da bam Enter, anh dang ghep: goc giay an, phim nem khong chen them viec', !gocLuc && nLuc === 0 && gui.length === 1 && !gui[0].nem, 'goc ' + gocLuc + ', ' + gui.length + ' lan')
  }
  if (can('e')) { // vung chon nam sat mep
  const M = { x: W - 420, y: 200, w: 412, h: 320 }; await moi(M); s = await tt(); await xuong(s.goc.r - 14, s.goc.b - 14); await di(s.goc.r - 14, s.goc.b - 84, 14, 30); await cho(220); const sang = await js('document.querySelectorAll(".boc-tui.nham").length'); len(); await cho(500); s = await tt()
  kiem('Vung nam sat mep phai, keo cham doc theo mep roi tha: dan lai, khong tu mo AI', gui.length === 0 && s.m === 'nghi' && sang === 0, gui.length ? 'nem ' + gui[0].nem.den : s.m + ', nhan sang ' + sang)
  }
  if (can('f')) { // giu Esc
  await moi(V); await cam(V); for (let i = 0; i < 22; i++) { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape', modifiers: i ? ['isautorepeat'] : [] }); await cho(33) } w.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' }); len(); await cho(60); s = await tt(); const h1 = huy; phim('Escape'); await cho(60)
  kiem('Giu Esc 0,7 giay luc dang cam: chi dan lai, luot chup con nguyen; nhan them mot lan moi huy', s.m === 'nghi' && h1 === 0 && huy === 1, 'huy ' + h1 + ' -> ' + huy)
  }
  if (can('g')) { // vung det, vung be
  const D = { x: 400, y: 300, w: 200, h: 60 }; await moi(D); s = await tt(); const coGoc = !!s.goc; await cam(D); await quat('khay'); await doi(() => gui.length, 1500); kiem('Vung det 200 x 60: co goc giay, boc va nem duoc', coGoc && gui.length === 1 && gui[0].nem.den === 'khay', coGoc + ', ' + gui.length)
  await moi({ x: 400, y: 300, w: 30, h: 24 }); s = await tt(); phim('Left'); await doi(() => gui.length, 1500); kiem('Vung be 30 x 24: khong goc giay nhung phim mui ten van nem', !s.goc && gui.length === 1 && gui[0].nem.den === 'canvas', gui.length + ' lan')
  await moi({ x: 100, y: 500, w: 1240, h: 44 }); phim('Up'); await doi(() => gui.length, 1500); kiem('Vung rat det 1240 x 44 nem len: ghim khong thu nho duoi 24', gui.length === 1 && gui[0].nem.cho.h >= 23.9, gui[0] && gui[0].nem.cho ? gui[0].nem.cho.w.toFixed(0) + 'x' + gui[0].nem.cho.h.toFixed(1) : '')
  await moi(V, { khongNen: true }); phim('Down'); await doi(() => gui.length, 1500); kiem('Bam mui ten khi anh nen chua ve: van luu va vao khay, phim khong im', gui.length === 1 && gui[0].nem.den === 'khay', gui.length + ' lan')
  }
  if (can('h')) { // dang go chu ma nam goc giay
  await moi(V); phim('3'); await cho(40); await xuong(V.x + 80, V.y + 80); len(); await cho(80); await js('oGoChu.value = "HHHH"'); await cho(40); await cam(V)
  const khac = await js('(() => { const a = bocNem._hinh(), b = nenVungBoc(); if (!a) return -1; const p = a.getContext("2d").getImageData(0, 0, a.width, a.height).data, q = b.getContext("2d").getImageData(0, 0, b.width, b.height).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 60) n++; return n })()')
  kiem('Dang go chu ma nam goc giay: to giay tren tay co luon chu vua go', khac > 80 && (await js('shapes.length')) === 1, khac + ' diem khac nen, ' + (await js('JSON.stringify(shapes.map((s) => [s.type, s.text]))'))); len(); await cho(300)
  }
  if (can('i')) { // giam chuyen dong
  await moi(V); w.webContents.debugger.attach('1.3'); await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await cam(V); await cho(60); const cong = await js('bocNem._s.c'); r = await quat('khay'); await doi(() => gui.length, 1500); w.webContents.debugger.detach()
  kiem('May dat giam chuyen dong: to giay phang, bay ngan, van nem duoc', cong === 0 && gui.length === 1 && gui[0].luc - r.tha < 260, 'cong ' + cong + ', ' + (gui[0] ? gui[0].luc - r.tha : '?') + ' ms')
  }
  if (can('j')) { // thanh menu / thanh tac vu nam tren
  await moi(V, { init: { vungLam: { x: 0, y: 48, w: W, h: H - 48 } } }); await cam(V); await quat('ghim'); await doi(() => gui.length, 1500); kiem('Thanh menu nam tren cao 48: ghim dap duoi no 28', gui.length === 1 && Math.abs(gui[0].nem.cho.y - 76) < .6, gui[0] && gui[0].nem.cho && gui[0].nem.cho.y)
  }
  if (can('k')) { // dien thu tang hinh
  const mau_ = []; let bat_ = 0; await moi(V, { nghe: (m) => { if (bat_) mau_.push([Date.now() - bat_, m]) } }); bat_ = Date.now(); await js('document.body.style.setProperty("--ve-lai", Date.now())'); await cho(650); await w.webContents.capturePage(); s = await tt()
  const cuoi = await Promise.all(NGHE.map(([x, y]) => diem(x, y))), xa = mau_.length ? Math.max(...mau_.map(([, m]) => Math.max(...m.map((c, i) => lech(c, cuoi[i]))))) : 0
  kiem('Dien thu luc ranh: co chay, mat khong thay (lech toi da ≤ 3 / 255), xong thu lop ve ve 1 x 1', (await js('bocNem._daThu()')) && xa <= 3 && s.cv === '1x1' && !s.lop && !s.ho, mau_.length + ' khung, lech ' + xa + ', ' + s.cv)
  }
}
app.whenReady().then(async () => {
  goc_ = anhNen(); const jpg = goc_.toJPEG(94)
  protocol.handle('aioshot', async (q) => {
    if (rawTre && /raw/.test(q.url)) await cho(rawTre)
    const h = { 'Access-Control-Allow-Origin': '*' }; if (/nhanh/.test(q.url)) return new Response(goc_.resize({ width: Math.round(W * T / 2), height: Math.round(H * T / 2) }).toJPEG(94), { headers: Object.assign({ 'Content-Type': 'image/jpeg' }, h) }); if (/frozen/.test(q.url)) return new Response(jpg, { headers: Object.assign({ 'Content-Type': 'image/jpeg' }, h) })
    const m = /raw\/1\/1\/(\d+)_(\d+)_(\d+)_(\d+)\.png$/.exec(q.url); if (!m) return new Response('', { status: 404 })
    return new Response(goc_.crop({ x: +m[1], y: +m[2], width: +m[3], height: +m[4] }).toPNG(), { headers: Object.assign({ 'Content-Type': 'image/png' }, h) })
  })
  const xongHet = () => { kiem('Khong co loi nao trong trang', loiTrang.length === 0, [...new Set(loiTrang)].slice(0, 3).join(' | ')); if (w) w.destroy(); console.log('KQ=' + JSON.stringify({ kq, muot })); app.exit(0) }
  if (TUY.phan === 'soat') { await phanSoat(); return xongHet() }
  if (TUY.phan === 'bat') { await phanBat(); return xongHet() }
  const chiDoiChung = !!TUY.goc
  let s, r

  // ── 1. Goc giay luc nghi
  await moi(V); s = await tt()
  kiem('Khoanh xong: goc giay hien, nam gon o goc duoi phai cua khung', s.goc && Math.abs(s.goc.r - V.x - V.w) < 1 && Math.abs(s.goc.b - V.y - V.h) < 1 && s.goc.w >= 20 && s.goc.w <= 34, s.goc ? 'rong ' + s.goc.w.toFixed(0) : 'khong co')
  if (!chiDoiChung) {
    kiem('Diem giua goc giay dung la goc giay (khong bi net ve / tay nam che)', (await js(`document.elementFromPoint(${V.x + V.w - s.goc.w * .6}, ${V.y + V.h - s.goc.w * .6}).id`)) === 'boc-goc')
    kiem('Ngay ngoai goc khung van la tay nam doi co (goc giay khong lan ra)', /handle-se/.test(await js(`document.elementFromPoint(${V.x + V.w + 3}, ${V.y + V.h + 3}).className`)))
    kiem('Goc giay co loi chi dan khi re chuot', (await js('document.getElementById("boc-goc").title')).length > 10, await js('document.getElementById("boc-goc").title'))
    phim('s'); await cho(80); kiem('Bat Storyboard: goc giay an', !(await tt()).goc); phim('s'); await cho(80); kiem('Tat Storyboard: goc giay hien lai', !!(await tt()).goc)
    w.webContents.send('overlay:update-config', { bocNem: false }); await cho(60); kiem('Tat trong Cai dat: goc giay an ngay', !(await tt()).goc)
    w.webContents.send('overlay:update-config', { bocNem: true }); await cho(60); kiem('Bat lai trong Cai dat: goc giay hien ngay', !!(await tt()).goc)
    await xuong(V.x + V.w, V.y + V.h); await di(V.x + V.w - 160, V.y + V.h - 90, 6, 12); const giua = await tt(); len(); await doi(async () => (await tt()).goc, 1500); await cho(40); s = await tt()
    kiem('Keo tay nam doi co khung: goc giay an luc keo, tha ra nam dung goc moi', !giua.goc && s.goc && Math.abs(s.goc.r - s.vung.x - s.vung.w) < 1 && Math.abs(s.vung.w - (V.w - 160)) < 3, 'khung con ' + s.vung.w + 'x' + s.vung.h + ', goc luc keo ' + !!giua.goc + ', sau ' + !!s.goc)
    await moi({ x: 200, y: 200, w: 40, h: 40 }); kiem('Vung be (40 x 40): khong co goc giay', !(await tt()).goc)
    await moi(V, { khongNen: true }); const chua = (await tt()).goc; guiNen(); const co = await doi(async () => (await tt()).goc, 1500); kiem('Anh nen chua ve: chua co goc giay; ve roi thi hien', !chua && !!co)
  }

  // ── 2. Keo nhe roi tha: dan lai
  await moi(V); s = await tt(); await xuong(s.goc.r - 14, s.goc.b - 14); await di(s.goc.r - 44, s.goc.b - 32, 6, 20); const gi = await tt(); await cho(180); len(); await cho(520); s = await tt()
  kiem('Keo nhe goc giay: bat dau boc (man chup nhuong cho, thanh cong cu an)', gi.m === 'boc' && gi.lop && !gi.tb && gi.ho, gi.m)
  kiem('Keo nhe goc giay: khong ve ra net nao', gi.net === 0 && s.net === 0, 'net ' + s.net)
  kiem('Tha tay nhe: manh hinh dan lai cho cu, man chup nhu cu, khong luu gi', s.m === 'nghi' && !s.lop && s.tb && !s.ho && !!s.goc && gui.length === 0 && huy === 0, s.m)
  kiem('Dan lai xong: het vong ve, lop ve thu ve 1 x 1', !s.chay && s.cv === '1x1' && !s.s2d, 'vong ' + s.chay + ', ' + s.cv)

  // ── 3. Cam tren tay: hinh that su bong ra
  await moi(V); await cam(V); await di(V.x + V.w * .62 + 150, V.y + V.h * .55 + 120, 8, 16); await cho(420); s = await tt()
  kiem('Keo xa: cam manh hinh tren tay', s.m === 'cam', s.m)
  if (!chiDoiChung) {
    const lo = await diem(V.x + 26, V.y + V.h * .5), p = await js('({ x: bocNem._s.x, y: bocNem._s.y, w: bocNem._s.w, h: bocNem._s.h })'), giay = await diem(p.x, p.y), nenG = mau(V.x + V.w / 2, V.y + V.h / 2)
    kiem('Cho vua boc ho ra lo sang cam', lo[0] > 70 && lo[0] > lo[2] * 2.2, lo.join(','))
    kiem('Manh hinh tren tay dung la hinh trong vung chon (tam lech mau <= 30)', giay.every((v, i) => Math.abs(v - nenG[i]) <= 30), giay.join(',') + ' / ' + nenG.join(','))
    kiem('May ve dung loai: ' + (TUY.gpu === 'khong' ? 'lop 2D' : 'WebGL'), TUY.gpu === 'khong' ? s.may === '2d' && s.s2d : s.may === 'webgl' && s.cv !== '1x1', s.may + ' ' + s.cv)
    const nhan = await js(NHAN('nghi'))
    kiem('Bon hinh thang o bon mep: du chu, chu nam gon trong hinh, khong ra ngoai man', nhan.length === 4 && nhan.every((n) => n.t.length > 2 && n.trong && n.l >= 0 && n.tr >= 0 && n.r <= W && n.b <= H), nhan.map((n) => n.t + (n.trong ? '' : ' [TRAN]')).join(' · '))
    if (process.env.AIO_GIU) { fs.mkdirSync(process.env.AIO_GIU, { recursive: true }); fs.writeFileSync(path.join(process.env.AIO_GIU, 'cam-' + T + (TUY.gpu || '') + '.png'), (await w.webContents.capturePage()).toPNG()) }
  }
  await cho(200); len(); await cho(480); s = await tt()
  kiem('Dung tay roi tha giua man: dan lai cho cu, khong luu', s.m === 'nghi' && gui.length === 0 && s.tb, s.m)

  // ── 4. Nem bon huong
  for (const den of Object.keys(DICH)) {
    await moi(V); await cam(V); r = await quat(den); await doi(() => gui.length, 1500); await cho(160)
    const g = gui[0]
    kiem('Nem ' + den + ': luu DUNG mot lan, dung noi', gui.length === 1 && g.nem && g.nem.den === den, gui.length + ' lan' + (g && g.nem ? ', ' + g.nem.den : ' ' + (await tt()).m + ' | ' + nk.slice(-3).join(' | ')))
    kiem('Nem ' + den + ': vung luu y nguyen vung da khoanh', g && g.rect && ['x', 'y', 'w', 'h'].every((k) => g.rect[k] === V[k]), g && JSON.stringify(g.rect))
    kiem('Nem ' + den + ': tu luc tha tay toi luc luu duoi 0,45 giay', g && g.luc - r.tha < 450, g ? g.luc - r.tha + ' ms' : '')
    if (den === 'ghim' && g) { const c = g.nem.cho; kiem('Nem ghim: cho ghim nam trong man, dung ti le hinh', c && c.x >= 0 && c.y >= 0 && c.x + c.w <= W && c.y + c.h <= H && Math.abs(c.w / c.h - V.w / V.h) < .02, c && [c.x, c.y, c.w, c.h].map(Math.round).join(' ')) }
    muot.push(...nk.filter((x) => /^boc: nem/.test(x)))
  }
  if (!chiDoiChung) { // tha cham sat mep cung la nem
    await moi(V); await cam(V); await di(V.x + V.w / 2, H - 18, 24, 20); await cho(220); len(); await doi(() => gui.length, 1200); kiem('Mang cham toi sat mep duoi roi tha: cung vao khay', gui.length === 1 && gui[0].nem.den === 'khay', gui.length ? gui[0].nem.den : 'khong luu')
  }

  // ── 5. Co net ve: net phai nam trong anh
  await moi(V); phim('1'); await xuong(V.x + 60, V.y + 60); await di(V.x + 260, V.y + 180, 6, 12); len(); await cho(60); const n1 = (await tt()).net
  await cam(V); await quat('khay'); await doi(() => gui.length, 2500); await cho(120)
  {
    const g = gui[0], i = g && g.dataUrl ? nativeImage.createFromDataURL(g.dataUrl) : null, z = i && i.getSize(), lay = (x, y) => { const b = i.crop({ x: Math.round(x * T), y: Math.round(y * T), width: 1, height: 1 }).toBitmap(); return [b[2], b[1], b[0]] }
    kiem('Ve mot khung roi nem: van dung 1 net, luu mot lan', n1 === 1 && gui.length === 1 && g.nem.den === 'khay', n1 + ' net, ' + gui.length + ' lan')
    kiem('Ve roi nem: anh du co, net cam nam dung cho, nen dung mau', z && z.width === Math.round(V.w * T) && z.height === Math.round(V.h * T) && (() => { const c = lay(160, 60), e = lay(500, 300), m = mau(V.x + 500, V.y + 300); return c[0] > 200 && c[1] < 150 && c[2] < 90 && e.every((v, k) => Math.abs(v - m[k]) <= 3) })(), z ? z.width + 'x' + z.height + ' net ' + lay(160, 60).join(',') + ' nen ' + lay(500, 300).join(',') : 'khong co anh')
    kiem('Ve roi nem: van kem lop sua de mo lai sua tiep', !!(g && g.lop && g.lop.shapes.length === 1))
  }

  // ── 6. Tay nhanh hon may
  await moi(V); await cam(V); await quat('khay'); phim('Enter'); await cho(90); phim('Enter'); phim('Down'); await cho(900)
  kiem('Bam Enter va mui ten giua luc hinh dang bay: chi luu MOT lan', gui.length === 1 && huy === 0, gui.length + ' lan')
  await moi(V); await cam(V); phim('Escape'); await cho(500); s = await tt(); const h1 = huy; len(); await cho(60); phim('Escape'); await cho(60)
  kiem('Esc luc dang cam: dan lai cho cu, chua huy chup; Esc lan nua moi huy', s.m === 'nghi' && h1 === 0 && huy === 1 && gui.length === 0, s.m + ', huy ' + h1 + ' -> ' + huy)
  if (!chiDoiChung) {
    await moi(V); s = await tt(); for (let i = 0; i < 6; i++) { await xuong(s.goc.r - 14, s.goc.b - 14); await cho(8); len(); await cho(30) } await cho(500); s = await tt()
    kiem('Bam lien tuc vao goc giay 6 lan: khong ket, khong luu', s.m === 'nghi' && s.tb && gui.length === 0 && s.net === 0, s.m)
    await moi(V); await cam(V); ch('mouseDown', 40, 40, true); ch('mouseUp', 40, 40); await cho(600); s = await tt(); kiem('Bam cho khac luc dang cam: khong mo vung chon moi', (await js('mode')) === 'annotate' && s.net === 0, await js('mode'))

    // ── 7. Ban phim
    for (const [k, den] of [['Down', 'khay'], ['Up', 'ghim'], ['Left', 'canvas'], ['Right', 'ai']]) { await moi(V); const t = Date.now(); phim(k); await doi(() => gui.length, 1500); await cho(100); kiem('Phim mui ten ' + k + ' = nem ' + den, gui.length === 1 && gui[0].nem.den === den, gui.length ? gui[0].nem.den + ', ' + (gui[0].luc - t) + ' ms' : 'khong') }
    await moi(V); phim('v'); await cho(40); phim('Down'); await cho(700); kiem('Dang o cong cu chon (V): mui ten KHONG nem', gui.length === 0 && (await tt()).m === 'nghi')
    await moi(V); phim('3'); await xuong(V.x + 80, V.y + 80); len(); await cho(80); w.webContents.sendInputEvent({ type: 'char', keyCode: 'a' }); phim('Down'); await cho(600); kiem('Dang go chu: mui ten KHONG nem', gui.length === 0 && (await tt()).m === 'nghi')

    // ── 8. Doi vung chon, card mat giua chung, nhieu lan lien
    await moi(V); await xuong(1200, 780); await cho(80); s = await tt(); len(); kiem('Bam ra ngoai de khoanh vung moi: goc giay an han', !s.goc && s.m === 'an', s.m)
    if (TUY.gpu !== 'khong') {
      await moi(V); await cam(V); await js("bocNem._gl().getExtension('WEBGL_lose_context').loseContext()"); await cho(120); s = await tt(); await quat('ai'); await doi(() => gui.length, 1500)
      kiem('Card do hoa mat giua luc dang cam: doi sang lop 2D, van nem duoc', s.s2d && gui.length === 1 && gui[0].nem.den === 'ai', s.may + ', ' + gui.length + ' lan')
    }
    await moi(V); let hong = 0; for (let i = 0; i < 12; i++) { await cam(V); await cho(170); len(); const v = await doi(async () => { const x = await tt(); return x.m === 'nghi' && x.goc ? x : null }, 1200); if (!v) hong++ }
    kiem('Boc roi tha 12 lan lien: lan nao cung ve cho cu', hong === 0 && gui.length === 0 && (await tt()).net === 0, hong + ' lan ket')
    for (const v2 of [{ x: 0, y: 0, w: W, h: H }, { x: 0, y: H - 120, w: 300, h: 120 }, { x: W - 90, y: 0, w: 90, h: 400 }]) { await moi(v2); s = await tt(); const g = s.goc; await xuong(g.r - g.w * .6, g.b - g.w * .6); await di(W * .5, H * .4, 8, 14); await di(W * .5, H * .4 + 330, 6, 12); len(); await doi(() => gui.length, 1500); kiem('Vung ' + v2.w + 'x' + v2.h + ' sat mep man: boc va nem duoc', gui.length === 1 && gui[0].nem.den === 'khay', gui.length ? gui[0].nem.den : 'khong luu') }

    // ── 9. Do muot khi CPU cham di 6 lan (gia lap may yeu)
    await moi(V); w.webContents.debugger.attach('1.3'); await w.webContents.debugger.sendCommand('Emulation.setCPUThrottlingRate', { rate: 6 }); nk = []; await cam(V); await di(V.x + V.w * .62 + 160, V.y + V.h * .55 + 90, 14, 16); await quat('khay'); await doi(() => gui.length, 3000); w.webContents.debugger.detach()
    kiem('CPU cham di 6 lan: van nem duoc, luu mot lan', gui.length === 1); muot.push(...nk.filter((x) => /^boc:/.test(x)).map((x) => '[CPU cham 6 lan] ' + x))
  }
  xongHet()
})
