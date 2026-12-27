'use strict'
/* =========================================================================
   Do luc MO MOT LUOT QUAY VIDEO (28/12/2026) — chay bang: npm run test:moquay   (chay AN, khong quay man hinh that: nguon la canvas gia)
   1. Nguon man hinh TREO (getDisplayMedia khong tra loi): qua han thi app thoi "dang quay", phim chup dung lai duoc. Nguon mo xong MUON thi trang dong
      nguon do, khong ghi, khong cuop luot quay moi.
   2. HAM NONG bo nen: lan quay dau tien sau khi mo app khong co quang dung hinh o giay dau. Doi chung = tat ham nong (chi co nghia tren may co bo nen
      khoi dong cham, vi du RTX 3060 may nha: 0,8-1,3 giay; may khoi dong nhanh thi hai ben nhu nhau).
   DOI CHUNG phan 1: ma truoc khi sua (86fc200) phai truot.
   ========================================================================= */
const path = require('path')
const fs = require('fs')
const ROOT = path.resolve(__dirname, '..', '..')
const BAN_CU = '86fc200'
const RA = path.join(ROOT, '.selftest', 'mo-quay')

if (!process.versions.electron) {
  const { spawnSync, execFileSync } = require('child_process')
  const electron = require('electron')
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  fs.mkdirSync(RA, { recursive: true })
  const cu = path.join(RA, 'ban-cu')
  fs.rmSync(cu, { recursive: true, force: true }); fs.mkdirSync(cu, { recursive: true })
  const g = spawnSync('git', ['archive', '--format=tar', '-o', path.join(RA, 'ban-cu.tar'), BAN_CU, 'src'], { cwd: ROOT, encoding: 'utf8' })
  spawnSync('tar', ['-xf', 'ban-cu.tar', '-C', 'ban-cu'], { cwd: RA })
  let dat = 0, tong = 0
  const kiem = (ten, ok, ct) => { tong++; if (ok) dat++; console.log((ok ? '  DAT   ' : '  TRUOT ') + ten + (ct ? ' (' + String(ct).slice(0, 200) + ')' : '')) }
  const chay = (viec, src) => {
    const r = spawnSync(electron, [__filename, viec, src], { env, encoding: 'utf8', timeout: 60000 })
    const d = (r.stdout || '').split(/\r?\n/).find((l) => l.startsWith('KQ='))
    return d ? JSON.parse(d.slice(3)) : { loi: ((r.stdout || '') + (r.stderr || '')).slice(-300) }
  }

  /* Phia tien trinh chinh: trich ham that tu src/luong-chup.js, thay cua so bang do gia khong bao gio tra loi. */
  const phiaChinh = async (src) => {
    const ma = fs.readFileSync(path.join(src, 'luong-chup.js'), 'utf8').replace(/\r\n/g, '\n')
    const i = ma.indexOf('async function batDauQuay('), j = ma.indexOf('\n}\n', i)
    const gui = []
    const D = {
      CHAY_SAN: true, TAT: false, sanSang: () => true, khoiDong: async () => {}, dongLuong: () => {}, quay: null, soQuay: 0, cauHinh: [{ displayId: 1, srcId: 'x', w: 100, h: 100 }],
      coKhaiBaoMic: () => true, systemPreferences: {}, hangChon: [], QUAY_FPS: 30, QUAY_NHIP: 'xuly', QUAY_TOI_DA: { w: 1, h: 1 }, MO_QUAY_TOI_DA_MS: 150, nhapQuay: { dung() {} }, batNghe: () => null,
      win: { isDestroyed: () => false, webContents: { executeJavaScript: () => new Promise(() => {}), send: (k, d) => gui.push(k + ':' + d.id) } },
    }
    const ham = new Function('D', 'with (D) { return (' + ma.slice(i, j + 2) + ') }')(D)
    const r = await Promise.race([ham({ id: 1, bounds: { x: 0, y: 0, width: 100, height: 100 } }, { x: 0, y: 0, w: 50, h: 50 }, { onKhuc() {}, onXong() {} }), new Promise((x) => setTimeout(() => x('KET'), 700))])
    return { r, quay: D.quay, gui, hang: D.hangChon.length }
  }

  ;(async () => {
    console.log('1. Nguon man hinh treo')
    const a = await phiaChinh(path.join(ROOT, 'src'))
    kiem('Qua han: tra that bai, khong con "dang quay", bao trang bo luot do', a.r && a.r.ok === false && a.quay === null && a.gui.join() === 'luong:quay-dung:1' && a.hang === 0, JSON.stringify(a))
    const a0 = await phiaChinh(path.join(cu, 'src'))
    kiem('DOI CHUNG ma cu: ket o "dang quay" mai', a0.r === 'KET' && !!a0.quay, JSON.stringify(a0.r))
    const b = chay('muon', path.join(ROOT, 'src'))
    kiem('Nguon cua luot da bo mo xong muon: khong ghi, dong nguon', b.r1 && b.r1.ok === false && b.dongNguon1 === true && b.khuc1 === 0, JSON.stringify(b))
    kiem('Luot quay moi khong bi cuop: ghi binh thuong, dung khong loi', b.r2 && b.r2.ok === true && b.khuc2 > 0 && b.xong2 && b.xong2.loi === null && b.xong2.ms > 700, JSON.stringify(b.xong2))
    const b0 = chay('muon', path.join(cu, 'src'))
    kiem('DOI CHUNG ma cu: luot da bo van ghi / cuop luot moi', !(b0.r1 && b0.r1.ok === false && b0.khuc1 === 0 && b0.xong2 && b0.xong2.loi === null), JSON.stringify(b0).slice(0, 160))

    const c = chay('mic', path.join(ROOT, 'src'))
    kiem('Man hinh da mo nhung MICRO treo: bo luot thi dong ngay nguon man hinh, tra loi ngay', c.r1 && c.r1.ok === false && c.dongNgay === true && c.ms < 800, JSON.stringify(c))

    console.log('2. Ham nong bo nen (lan quay dau sau khi mo app)')
    let fp = null
    for (const f of [process.env.FFPROBE, 'ffprobe', ...['AiO Autocut', 'AiO Transcripts', 'AiO Auto Short Viral'].map((p) => path.join(ROOT, '..', p, 'bin', 'win64', 'ffprobe.exe')), path.join(process.env.HOME || '', 'Library', 'Application Support', 'AiO-Studio', 'bin', 'mac', 'ffprobe')]) {
      if (!f || fp) continue
      try { execFileSync(f, ['-version'], { stdio: 'ignore' }); fp = f } catch (e) {}
    }
    if (!fp) { // Windows: ffprobe nam canh ffmpeg cua WinGet (khong co trong PATH)
      try { const w = execFileSync('where', ['ffmpeg'], { encoding: 'utf8' }).split(/\r?\n/)[0]; const p = path.join(path.dirname(fs.realpathSync(w)), 'ffprobe.exe'); if (fs.existsSync(p)) fp = p } catch (e) {}
    }
    const hoLon = (f) => {
      let ra = ''
      try { ra = execFileSync(fp, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch (e) { return { khung: 0, hoMs: 9999, dai: 0 } } // bo nen chua ra byte nao: file khong mo duoc
      const t = ra.split(/\r?\n/).map(parseFloat).filter(Number.isFinite).sort((x, y) => x - y)
      let m = 0; for (let i = 1; i < t.length; i++) m = Math.max(m, t[i] - t[i - 1])
      return { khung: t.length, hoMs: Math.round(m * 1000), dai: t.at(-1) }
    }
    if (!fp) console.log('  (khong co ffprobe tren may nay: bo qua phan 2)')
    else {
      const n = chay('nong', path.join(ROOT, 'src'))
      const hn = n.file ? hoLon(n.file) : { hoMs: -1 }
      kiem('Lan quay dau co ham nong: khong co quang dung hinh (khoang ho lon nhat <= 150 ms)', n.r && n.r.ok && hn.hoMs >= 0 && hn.hoMs <= 150 && hn.khung >= 45, JSON.stringify(hn) + ' mo ' + (n.r && n.r.msMo) + ' ms')
      const l = chay('nguoi', path.join(ROOT, 'src'))
      const hl = l.file ? hoLon(l.file) : { hoMs: -1 }
      console.log('  doi chung khong ham nong: ho lon nhat ' + hl.hoMs + ' ms, ' + hl.khung + ' khung' + (hl.hoMs > 400 ? ' -> dung la loi cu' : ' (bo nen may nay khoi dong nhanh, hai ben nhu nhau)'))
    }
    console.log('\nTONG: ' + dat + '/' + tong + ' DAT')
    process.exit(dat === tong ? 0 : 1)
  })()
  return
}

/* ───────────── ELECTRON (cua so an) ───────────── */
const { app, BrowserWindow, ipcMain } = require('electron')
const ds = process.argv.slice(process.argv.findIndex((x) => path.resolve(x) === __filename) + 1)
const viec = ds[0], SRC = path.resolve(ds[1])
app.setPath('userData', path.join(RA, 'ud-' + viec + '-' + process.pid)) // userData moi: bo nen chua tung khoi dong trong tien trinh nay
process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
process.on('uncaughtException', () => app.exit(1))
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
setTimeout(() => app.exit(3), 50000)
app.whenReady().then(async () => {
  const khuc = {}, xong = {}
  ipcMain.on('luong:quay-khuc', (_e, d) => { (khuc[d.id] = khuc[d.id] || []).push(Buffer.from(d.buf)) })
  ipcMain.on('luong:quay-xong', (_e, d) => { if (!xong[d.id] || !d.loi || !/khong co luot quay/.test(d.loi)) xong[d.id] = d })
  const win = new BrowserWindow({ show: false, width: 320, height: 200, webPreferences: { preload: path.join(SRC, 'preload-luong.js'), contextIsolation: true, sandbox: false, backgroundThrottling: false } })
  await win.loadFile(path.join(SRC, 'luong', 'index.html'))
  const js = (s) => win.webContents.executeJavaScript(s, true)
  await js(`(() => {
    window.__nguon = () => { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; const cx = cv.getContext('2d'); let n = 0
      setInterval(() => { n++; cx.fillStyle = 'hsl(' + (n * 9 % 360) + ',70%,50%)'; cx.fillRect(0, 0, 640, 360); cx.fillStyle = '#fff'; cx.fillRect((n * 6) % 600, 100, 40, 40) }, 16)
      return cv.captureStream(30) }
    window.__cho = []
    navigator.mediaDevices.getDisplayMedia = () => (window.__treo ? new Promise((r) => { window.__cho.push(r) }) : Promise.resolve(window.__nguon()))
    return 1 })()`)
  const q = (id, them) => JSON.stringify(Object.assign({ id, tieng: false, rect: { x: 0, y: 0, w: 640, h: 360 }, w: 640, h: 360, dipW: 640, dipH: 360, fps: 30, nhip: 'xuly', displayId: '1', nang: true, toiDaW: 2560, toiDaH: 1440, mic: false, hienNhap: { chuot: false, phim: false } }, them))
  const kq = {}
  if (viec === 'mic') {
    await js('window.__s1 = window.__nguon(); navigator.mediaDevices.getDisplayMedia = () => Promise.resolve(window.__s1); navigator.mediaDevices.getUserMedia = () => new Promise(() => {}); 1')
    const p1 = js('window.batDauQuay(' + q(1, { mic: true }) + ')')
    await cho(1500)
    const t0 = Date.now()
    win.webContents.send('luong:quay-dung', { id: 1 })
    kq.r1 = await Promise.race([p1, cho(3000).then(() => ({ treo: true }))])
    kq.ms = Date.now() - t0
    kq.dongNgay = await js("window.__s1.getTracks().every((t) => t.readyState === 'ended')")
  } else if (viec === 'muon') {
    await js('window.__treo = true; 1')
    const p1 = js('window.batDauQuay(' + q(1) + ')')
    await cho(300)
    win.webContents.send('luong:quay-dung', { id: 1 }) // main bo luot 1 vi qua han
    await cho(100)
    await js('window.__treo = false; 1')
    kq.r2 = await js('window.batDauQuay(' + q(2) + ')')
    await js('window.__s1 = window.__nguon(); window.__cho[0](window.__s1); 1') // nguon cua luot 1 mo xong MUON
    kq.r1 = await Promise.race([p1, cho(6000).then(() => ({ treo: true }))])
    await cho(1200)
    kq.dongNguon1 = await js("window.__s1.getTracks().every((t) => t.readyState === 'ended')")
    win.webContents.send('luong:quay-dung', { id: 2 })
    for (let i = 0; i < 40 && !xong[2]; i++) await cho(50)
    kq.xong2 = xong[2] ? { loi: xong[2].loi, ms: xong[2].ms, khung: xong[2].khung } : null
    kq.khuc1 = (khuc[1] || []).length; kq.khuc2 = (khuc[2] || []).length
  } else {
    kq.r = await js('window.batDauQuay(' + q(7, viec === 'nguoi' ? { hamNong: false } : {}) + ')')
    await cho(2500)
    win.webContents.send('luong:quay-dung', { id: 7 })
    for (let i = 0; i < 60 && !xong[7]; i++) await cho(50)
    kq.xong = xong[7] ? { loi: xong[7].loi, ms: xong[7].ms, khung: xong[7].khung } : null
    kq.file = path.join(RA, viec + '.mp4')
    fs.writeFileSync(kq.file, Buffer.concat(khuc[7] || []))
  }
  console.log('KQ=' + JSON.stringify(kq))
  app.exit(0)
})
