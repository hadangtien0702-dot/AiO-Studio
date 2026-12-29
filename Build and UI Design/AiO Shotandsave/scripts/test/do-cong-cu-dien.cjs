'use strict'
/* Do CONG CU TU DIEN KHI DUOC CHON (29/12, ban 0.15.0) — chay: npm run test:congcudien   (~15 giay, cua so AN, khong cuop chuot)
   Nap THAT src/overlay/index.html va src/pin/index.html, bam phim that (sendInputEvent), doc getAnimations() va hinh hoc nut.
   Doi chung: ba ban CO Y LAM HONG phai bi bat. KHONG do o day: mat thay dep hay khong (xem anh dong), man that. */
const path = require('path'), fs = require('fs'), os = require('os')
const ROOT = path.resolve(__dirname, '..', '..')
const HONG = {
  ketphim: { phai: /khong con phim gia nao/, sua: [['assets/cong-cu-dien.js', "moi.classList.remove('den'); p.classList.add('loe')", "p.classList.add('loe')"]] },
  tatdien: { phai: /icon cua dung nut do tu dien/, sua: [['assets/cong-cu-dien.js', "nut.classList.add('dien'); luc.set", 'luc.set']] },
  dichnut: { phai: /nut dung yen/, sua: [['assets/thanh-cong-cu.css', '.dien > svg { animation: dien-nay', '.dien { animation: dien-nay 400ms; }\n.dien > svg { animation: dien-nay']] },
}
if (!process.versions.electron) {
  const { spawn } = require('child_process')
  const chay = (tuy) => new Promise((res) => {
    const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
    const p = spawn(require('electron'), [__filename, 'tuy=' + Buffer.from(JSON.stringify(tuy)).toString('base64')], { env }); let ra = ''
    p.stdout.on('data', (d) => { ra += d }); p.stderr.on('data', (d) => { ra += d }); const h = setTimeout(() => p.kill(), 60000)
    p.on('exit', (ma) => { clearTimeout(h); setTimeout(() => fs.rm(path.join(os.tmpdir(), 'aio-dien-ud-' + p.pid), { recursive: true, force: true }, () => {}), 500); const m = /KQ=(\[.*\])/.exec(ra); res(m ? JSON.parse(m[1]) : [{ ten: 'chay duoc', ok: false, ct: 'ma thoat ' + ma + ' ' + ra.slice(-300) }]) })
  })
  ;(async () => {
    const t0 = Date.now(); let dat = 0, truot = 0; const in_ = (ok, t) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + t) }
    const chinh = [{ noi: 'overlay' }, { noi: 'pin' }].map((x) => [x, chay(Object.assign({ goc: process.env.AIO_GOC }, x))])
    const hong = Object.keys(HONG).map((k) => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-dien-' + k + '-')); fs.cpSync(path.join(ROOT, 'src'), path.join(d, 'src'), { recursive: true }); fs.cpSync(path.join(ROOT, 'assets', 'fonts'), path.join(d, 'assets', 'fonts'), { recursive: true })
      for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) if (/\.(css|js)$/.test(f)) fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(d, 'assets', f))
      for (const [f, a, b] of HONG[k].sua) { const p = path.join(d, f), t = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); if (t.split(a).length !== 2) throw new Error('doi chung ' + k + ': khong thay dung mot cho can lam hong'); fs.writeFileSync(p, t.replace(a, () => b)) }
      return [k, d, chay({ noi: 'overlay', goc: d })]
    }) // chay cung luc voi hai ban chinh: 5 cua so an, may van nhe
    for (const [x, p] of chinh) { console.log('\n== ' + (x.noi === 'pin' ? 'Anh ghim' : 'Man chup') + ' =='); for (const c of await p) in_(c.ok, c.ten + (c.ct ? ' (' + c.ct + ')' : '')) }
    console.log('\n== DOI CHUNG: co y lam hong, bai do PHAI bat duoc ==')
    for (const [k, d, p] of hong) { const r = await p, t = r.filter((c) => !c.ok && HONG[k].phai.test(c.ten)); in_(t.length > 0, 'lam hong "' + k + '" -> bat duoc ' + t.length + ' muc' + (t.length ? '' : ' ' + JSON.stringify(r.filter((c) => !c.ok)))); fs.rmSync(d, { recursive: true, force: true }) }
    console.log('\nTONG: ' + dat + ' dat, ' + truot + ' truot, ' + Math.round((Date.now() - t0) / 1000) + ' giay'); setTimeout(() => process.exit(truot ? 1 : 0), 900)
  })().catch((e) => { console.log('TRUOT ' + e.stack); process.exit(1) })
  return
}

process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const { app, BrowserWindow, ipcMain, protocol, nativeImage } = require('electron')
const TUY = JSON.parse(Buffer.from(process.argv.find((x) => x.startsWith('tuy=')).slice(4), 'base64').toString()), SRC = path.join(TUY.goc || ROOT, 'src'), W = 1280, H = 720
const chet = (e) => { console.log('LOI ' + ((e && e.stack) || JSON.stringify(e) || e) + ' | ' + loi.join(' ; ')); app.exit(2) }
process.on('uncaughtException', chet); process.on('unhandledRejection', chet); setTimeout(() => chet('qua 55 giay'), 55000)
app.setPath('userData', path.join(app.getPath('temp'), 'aio-dien-ud-' + process.pid)); app.commandLine.appendSwitch('force-device-scale-factor', '1'); app.on('window-all-closed', () => {})
protocol.registerSchemesAsPrivileged([{ scheme: 'aioshot', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
ipcMain.on('i18n:lang', (e) => { e.returnValue = 'vi' }); for (const k of ['overlay:confirm', 'overlay:cancel', 'overlay:log']) ipcMain.on(k, () => {})
const cho = (ms) => new Promise((r) => setTimeout(r, ms)), kq = [], kiem = (ten, ok, ct) => kq.push({ ten, ok: !!ok, ct: ct == null ? '' : String(ct) }), loi = []
app.whenReady().then(async () => {
  const b = Buffer.alloc(W * H * 4); for (let i = 0; i < b.length; i += 4) { b[i] = 90; b[i + 1] = 110; b[i + 2] = 130; b[i + 3] = 255 }
  const anh = nativeImage.createFromBitmap(b, { width: W, height: H }), jpg = anh.toJPEG(90); protocol.handle('aioshot', () => new Response(jpg, { headers: { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*' } }))
  const w = new BrowserWindow({ x: 0, y: 0, width: W, height: H, show: false, frame: false, transparent: true, webPreferences: { offscreen: true, preload: path.join(SRC, 'preload-' + TUY.noi + '.js'), contextIsolation: true, sandbox: false, backgroundThrottling: false } })
  w.webContents.setFrameRate(60); w.webContents.on('console-message', (e) => { if (e.level === 'error') loi.push(e.message.slice(0, 140)) })
  await w.loadFile(path.join(SRC, TUY.noi, 'index.html')); const js = (s) => w.webContents.executeJavaScript(s, true), phim = (k) => { w.webContents.sendInputEvent({ type: 'keyDown', keyCode: k }); w.webContents.sendInputEvent({ type: 'keyUp', keyCode: k }) }
  if (TUY.noi === 'overlay') {
    w.webContents.send('overlay:init', { origin: { x: 0, y: 0 }, bocNem: true, nemAI: { id: 'claude', ten: 'Claude' }, lamMoKieu: 'mosaic', anNut: [], kinhLup: false, veTay: false, luuLopSua: true })
    w.webContents.send('overlay:frozen', { layers: [{ x: 0, y: 0, w: W, h: H, sf: 1, url: 'aioshot://frozen/1/1.jpg', key: '1/1', px: 0, py: 0, pw: W, ph: H }] })
    await js('new Promise((r) => { const k = () => (frozenImg && frozenImg.complete ? r() : setTimeout(k, 15)); k() })'); w.webContents.send('overlay:annotate', { x: 160, y: 80, w: 900, h: 480 })
  } else { w.webContents.send('pin:data', { dataUrl: anh.toDataURL(), pad: 0, w: 1000, h: 600, lamMoKieu: 'mosaic', veTay: false, luuLopSua: false }); await cho(300); await js('vaoCheDoVe(); 1') }
  await cho(1200)
  const DOC = `(() => { const n = toolbarEl.querySelector('.cong-cu.chon:not([data-tool="storyboard"])'), p = toolbarEl.querySelector('.phim-truot'), r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((v) => +v.toFixed(2)) }
    return { tool, chon: toolbarEl.querySelectorAll('.cong-cu.chon:not([data-tool="storyboard"])').length, nut: n && n.dataset.tool, r: n && r(n), thanh: r(toolbarEl), ten: n ? n.getAnimations({ subtree: true }).map((a) => a.animationName).filter((x) => /^dien-/.test(x || '')) : [], khac: [...toolbarEl.querySelectorAll('.dien')].map((e) => e.dataset.tool || e.id), phim: p ? (p.hidden ? 'an' : r(p)) : 'chua', den: toolbarEl.querySelectorAll('.den').length } })()`
  // 1. tung cong cu: icon dien, nut dung yen, phim gia truot toi dung nut roi an
  const BO = TUY.noi === 'overlay' ? [['v', 'select'], ['1', 'rect'], ['2', 'arrow'], ['3', 'text'], ['4', 'blur'], ['0', 'spot'], ['6', 'so'], ['7', 'but'], ['8', 'daquang'], ['i', 'hut'], ['m', 'thuoc']] : [['v', 'select'], ['1', 'rect'], ['2', 'arrow'], ['3', 'text'], ['4', 'blur'], ['6', 'so'], ['7', 'but'], ['8', 'daquang'], ['x', 'cat']]
  await js('chonCongCu("arrow"); 1'); await cho(1000)
  const nghi = await js(DOC), sai = { dien: [], yen: [], toi: [], sach: [] }; const cu = await js(`Object.fromEntries([...toolbarEl.querySelectorAll('.cong-cu')].map((e, i) => { const b = e.getBoundingClientRect(); e.dataset.stt = i; return [i, [b.left, b.top, b.width, b.height]] }))`)
  for (const [k, ten] of BO) {
    phim(k); await cho(70); const a = await js(DOC); await cho(90); const g = await js(`Object.fromEntries([...toolbarEl.querySelectorAll('.cong-cu')].map((e) => { const b = e.getBoundingClientRect(); return [e.dataset.stt, [b.left, b.top, b.width, b.height]] }))`); await cho(140); const c = await js(DOC); await cho(800); const d = await js(DOC)
    if (a.tool !== ten || !a.ten.length) sai.dien.push(ten + ':' + a.tool + '/' + a.ten.join('+'))
    if (Object.keys(cu).some((i) => cu[i].some((v, j) => Math.abs(v - g[i][j]) > .5)) || a.thanh.some((v, i) => Math.abs(v - nghi.thanh[i]) > .5)) sai.yen.push(ten)
    if (c.phim !== 'an' && (Math.abs(c.phim[0] + c.phim[2] / 2 - c.r[0] - 20) > 1.5 || Math.abs(c.phim[1] + c.phim[3] / 2 - c.r[1] - 20) > 1.5)) sai.toi.push(ten + ' ' + c.phim.join(',') + ' / ' + c.r.join(','))
    if (d.phim !== 'an' && d.phim !== 'chua' || d.den || d.khac.length || d.ten.length || d.chon !== 1) sai.sach.push(ten + ' ' + JSON.stringify([d.phim, d.den, d.khac, d.chon]))
  }
  kiem('Chon tung cong cu (' + BO.length + '): icon cua dung nut do tu dien', sai.dien.length === 0, sai.dien.join(' | '))
  kiem('Trong luc dien: moi nut dung yen 40 x 40, thanh khong gian ra', sai.yen.length === 0, sai.yen.join(' '))
  kiem('Phim noi truot toi dung giua nut moi (lech <= 1,5 px)', sai.toi.length === 0, sai.toi.join(' | '))
  kiem('Dien xong: thanh ve nhu cu, khong con phim gia nao, dung mot nut sang', sai.sach.length === 0, sai.sach.slice(0, 3).join(' | '))
  // 2. tay nhanh hon may
  for (const k of ['1', '2', '3', '4', '6', '7', '1', '3', '2', '6']) { phim(k); await cho(24) } await cho(1100); let s = await js(DOC)
  kiem('Bam 10 cong cu lien tay: dung lai o cong cu cuoi, thanh sach', s.tool === 'so' && s.nut === 'so' && s.chon === 1 && s.phim === 'an' && !s.den && !s.khac.length, JSON.stringify([s.tool, s.phim, s.den, s.khac]))
  phim('v'); await cho(900); phim('1'); await cho(70); phim('7'); let ho = 0; for (let i = 0; i < 5; i++) { await cho(16); const x = await js('(() => { const p = toolbarEl.querySelector(".phim-truot"), n = toolbarEl.querySelector(".cong-cu.chon.den"); return !!n && p.hidden })()'); if (x) ho++ } await cho(1000)
  kiem('Doi cong cu khi phim noi con dang truot: khong luc nao mat nen bao dang chon', ho === 0, ho + '/5 lan nhin mat nen')
  // 3. nut lam ngay (hoan tac) cung dien khi bam chuot; bam lai cong cu dang chon thi dien lai
  const bam = async (sel) => { const p = await js(`(() => { const r = toolbarEl.querySelector('${sel}').getBoundingClientRect(); return [r.left + 20, r.top + 20] })()`); for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) w.webContents.sendInputEvent({ type, x: Math.round(p[0]), y: Math.round(p[1]), button: 'left', clickCount: 1 }); await cho(60) }
  await js('chonCongCu("rect"); 1'); await cho(1000); await bam('.cong-cu[data-tool="rect"]'); s = await js(DOC); kiem('Bam lai cong cu dang chon: icon dien lai, khong co phim truot', s.ten.length > 0 && s.phim === 'an', s.ten.join('+') + ' ' + s.phim)
  await cho(950); await js('document.getElementById("undo").disabled = false; 1'); await bam('#undo'); s = await js(DOC); kiem('Bam Hoan tac: icon xoay mot cai', s.khac.includes('undo'), s.khac.join(' ')); await cho(950)
  // 4. may dat giam chuyen dong
  w.webContents.debugger.attach('1.3'); await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); phim('2'); await cho(60); s = await js(DOC); w.webContents.debugger.detach()
  kiem('May dat giam chuyen dong: doi cong cu ngay, khong dien gi', s.tool === 'arrow' && s.nut === 'arrow' && !s.ten.length && !s.den && s.phim === 'an', JSON.stringify([s.tool, s.ten, s.phim]))
  kiem('Phong chu Inter dong goi nap duoc trong cua so nay', await js("document.fonts.load('600 13px \"Inter var\"').then((f) => f.length > 0)"))
  kiem('Khong co loi nao trong trang', loi.length === 0, [...new Set(loi)].slice(0, 2).join(' | '))
  console.log('KQ=' + JSON.stringify(kq)); app.exit(0)
}).catch(chet)
