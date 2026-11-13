'use strict'
/* =========================================================================
   DIEN TAP TU CAP NHAT TREN BO CAI THAT (13/11/2026) — chay: npm run test:tucai-that   (khoang 3-6 phut)

   ☠️ CANH BAO: bai nay CAI mot app thu len may roi GO di. Khong mo cua so nao, khong dung phim tat, KHONG dung toi
   Shot & Save dang cai (ten khac, thu muc khac, khong dang ky link aioshot://, khong tu mo cung Windows).
     - cai vao   %LOCALAPPDATA%/Programs/aio-thu-cap-nhat
     - du lieu   %APPDATA%/AiO Thu & Cap Nhat          (ten co dau "&" + dau cach nhu Shot & Save that)
     - nhat ky   <thu muc tam>/aio-dien-tap-tu-cai
   Thay bat ky thu nao trong 3 thu tren DA TON TAI truoc khi chay -> DUNG, khong dung vao. Xong thi go bang trinh go cua
   chinh no, xoa dung 3 thu tren, roi so danh sach truoc / sau (thu muc Programs, AppData, Desktop, Start Menu, khoa go cai
   dat, khoa Run): phai GIONG NHAU.

   Vi sao can: `test:tucai` dung may chu gia + ham `chay` gia, nen CHUA do duoc 4 thu chi co o may that:
     (1) net.fetch cua Electron (khong phai fetch cua Node) doc luong bo cai;
     (2) bo cai NSIS that nhan `--updated /S --force-run`: cai im lang de len ban dang chay roi TU MO LAI app;
     (3) app goi bo cai tu ban DONG GOI, tach roi, roi thoat; duong dan co dau "&";
     (4) file app tu tai co bi Windows danh dau "tai tu Internet" (Zone.Identifier) khong.
   App thu (scripts/test/dien-tap-tu-cai/main.js) dung DUNG 2 file that src/cap-nhat.js + src/cap-nhat-tai.js va noi theo
   dung cach src/main.js noi. Thu KHONG do duoc o day: chinh cac dong noi trong src/main.js cua Shot & Save (forceQuit,
   menu khay, man Cai dat) -> phai do tren ban Shot & Save dong goi.

   Kich ban: dung 2 bo cai 0.0.1 + 0.0.2 -> cai 0.0.1 -> [A] may chu dua ma SAI: app phai tu choi, van 0.0.1
             -> [B] may chu dua dung: app tu tai, kiem, goi bo cai, thoat; bo cai mo lai app o 0.0.2; app biet "vua cap nhat xong".
   ========================================================================= */
process.stdout.on('error', () => {}); process.stderr.on('error', () => {})
const fs = require('fs')
const path = require('path')
const os = require('os')
const http = require('http')
const crypto = require('crypto')
const { spawnSync, spawn } = require('child_process')

if (process.platform !== 'win32') { console.log('Bai nay chi chay tren Windows.'); process.exit(0) }
const APP = path.join(__dirname, '..', '..')
const TEN_GOI = 'aio-thu-cap-nhat'
const TEN_APP = 'AiO Thu & Cap Nhat'
const NOI_CAI = path.join(process.env.LOCALAPPDATA, 'Programs', TEN_GOI)
const DU_LIEU = path.join(process.env.APPDATA, TEN_APP)
const DIR = path.join(os.tmpdir(), 'aio-dien-tap-tu-cai')
const DUNG = path.join(os.tmpdir(), 'aio-dien-tap-dung-' + process.pid) // noi dung 2 bo cai
const EXE = path.join(NOI_CAI, TEN_APP + '.exe')
const LOG = path.join(DIR, 'log.txt')

let dat = 0, truot = 0
let TRUOC = null // anh chup may truoc khi bai dung vao bat cu thu gi
const kiem = (ten, ok, ct) => { if (ok) { dat++; console.log('  DAT   ' + ten) } else { truot++; console.log('  TRUOT ' + ten + (ct !== undefined ? '  -> ' + ct : '')) } }
const doi = (ms) => new Promise((r) => setTimeout(r, ms))
const docLog = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean) } catch (e) { return [] } }
async function choLog(dk, toiDaMs) { const t0 = Date.now(); for (;;) { const ds = docLog(); if (dk(ds)) return ds; if (Date.now() - t0 > toiDaMs) return null; await doi(250) } }
const ps = (lenh) => { const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', lenh], { encoding: 'utf8' }); return (r.stdout || '').trim() }
const dangChay = () => /AiO Thu/i.test(spawnSync('tasklist', ['/FO', 'CSV', '/NH'], { encoding: 'utf8' }).stdout || '')

function chupMay() {
  const ls = (d) => { try { return fs.readdirSync(d).sort() } catch (e) { return [] } }
  const reg = (k) => (spawnSync('reg', ['query', k], { encoding: 'utf8' }).stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).sort()
  return {
    programs: ls(path.join(process.env.LOCALAPPDATA, 'Programs')),
    appdata: ls(process.env.APPDATA),
    desktop: ls(path.join(os.homedir(), 'Desktop')),
    startMenu: ls(path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs')),
    goCaiDat: reg('HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'),
    run: reg('HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'),
    lienKet: reg('HKCU\\Software\\Classes\\aioshot'),
  }
}
function khac(a, b) {
  const ra = []
  for (const k of Object.keys(a)) {
    const them = b[k].filter((x) => !a[k].includes(x)), mat = a[k].filter((x) => !b[k].includes(x))
    if (them.length || mat.length) ra.push(k + ': them ' + JSON.stringify(them) + ', mat ' + JSON.stringify(mat))
  }
  return ra
}

function timBuilder() {
  const noi = [APP].concat((process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean).map((p) => path.dirname(p)))
  for (const n of noi) { const f = path.join(n, 'node_modules', 'electron-builder', 'cli.js'); if (fs.existsSync(f)) return f }
  return null
}
function dungBoCai(cli, v) {
  const d = path.join(DUNG, 'v' + v)
  fs.mkdirSync(path.join(d, 'src'), { recursive: true })
  fs.copyFileSync(path.join(__dirname, 'dien-tap-tu-cai', 'main.js'), path.join(d, 'main.js'))
  for (const f of ['cap-nhat.js', 'cap-nhat-tai.js']) fs.copyFileSync(path.join(APP, 'src', f), path.join(d, 'src', f)) // 2 file THAT cua app
  const dv = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).devDependencies || {}
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({
    name: TEN_GOI, productName: TEN_APP, version: v, description: 'App thu: dien tap tu cap nhat cua AiO Shot & Save', author: 'AiO Studio', main: 'main.js',
    build: {
      appId: 'com.aiostudio.thucapnhat', electronVersion: String(dv.electron || '43.4.1').replace(/^[^0-9]*/, ''), compression: 'normal', npmRebuild: false,
      directories: { output: 'dist' }, files: ['main.js', 'src/**/*', 'package.json'],
      win: { target: [{ target: 'nsis', arch: ['x64'] }] },
      // GIONG Shot & Save: oneClick + perMachine false + runAfterFinish. KHAC: khong tao loi tat, khong dang ky link aioshot://
      nsis: { oneClick: true, perMachine: false, runAfterFinish: true, createDesktopShortcut: false, createStartMenuShortcut: false, artifactName: 'Thu-Setup-${version}.exe' },
    },
  }, null, 2))
  const t0 = Date.now()
  const r = spawnSync(process.execPath, [cli, '--win', 'nsis', '--x64', '--publish', 'never', '--projectDir', d], { encoding: 'utf8', env: Object.assign({}, process.env, { CSC_IDENTITY_AUTO_DISCOVERY: 'false' }), timeout: 15 * 60 * 1000 })
  const exe = path.join(d, 'dist', 'Thu-Setup-' + v + '.exe')
  if (r.status !== 0 || !fs.existsSync(exe)) { console.log(((r.stdout || '') + (r.stderr || '')).split('\n').slice(-25).join('\n')); return null }
  console.log('  da dung bo cai ' + v + ': ' + fs.statSync(exe).size + ' byte, ' + Math.round((Date.now() - t0) / 1000) + ' giay')
  return exe
}
const caiImLang = (exe, ts) => spawnSync(exe, ts, { timeout: 5 * 60 * 1000 }).status
const banCai = () => { try { return ps('(Get-Item -LiteralPath \'' + EXE.replace(/'/g, "''") + '\').VersionInfo.ProductVersion') } catch (e) { return '' } }

async function chay() {
  // 0. Moi truong sach: thay thu trung ten thi DUNG, khong dung vao
  for (const p of [NOI_CAI, DU_LIEU, DIR]) if (fs.existsSync(p)) { console.log('DUNG: da ton tai ' + p + ' (khong phai do lan chay nay tao). Kiem tay roi chay lai.'); process.exit(2) }
  if (dangChay()) { console.log('DUNG: dang co tien trinh ten "AiO Thu..." chay.'); process.exit(2) }
  const cli = timBuilder()
  if (!cli) { console.log('DUNG: khong thay electron-builder (can node_modules cua app, hoac NODE_PATH).'); process.exit(2) }
  const truoc = TRUOC = chupMay()

  console.log('\n[0] Thuoc do "file bi danh dau tai tu Internet" co song khong (doi chung)')
  {
    fs.mkdirSync(DUNG, { recursive: true })
    const f = path.join(DUNG, 'thu-zone.bin'); fs.writeFileSync(f, 'x')
    const co = (x) => { try { fs.statSync(x + ':Zone.Identifier'); return true } catch (e) { return false } }
    const a = co(f); fs.writeFileSync(f + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n'); const b = co(f)
    kiem('file thuong: khong co dau; gan dau ZoneId=3 vao thi thuoc thay', a === false && b === true, a + ' / ' + b)
  }

  console.log('\n[1] Dung 2 bo cai that bang electron-builder (NSIS mot-cu-bam, cung kieu Shot & Save)')
  const bo1 = dungBoCai(cli, '0.0.1'), bo2 = dungBoCai(cli, '0.0.2')
  kiem('dung duoc ca 2 bo cai', !!bo1 && !!bo2)
  if (!bo1 || !bo2) return { truoc }
  const buf2 = fs.readFileSync(bo2), ma2 = crypto.createHash('sha256').update(buf2).digest('hex')

  console.log('\n[2] Cai 0.0.1 im lang (khong --force-run: khong duoc tu mo app)')
  const m1 = caiImLang(bo1, ['/S'])
  kiem('bo cai thoat ma 0, co file exe o ' + NOI_CAI, m1 === 0 && fs.existsSync(EXE), 'ma ' + m1)
  kiem('ban dang cai = 0.0.1', /^0\.0\.1/.test(banCai()), banCai())
  await doi(1500)
  kiem('cai im lang KHONG tu mo app (doi chung cho --force-run)', !dangChay() && docLog().length === 0, docLog().join(' | '))

  // may chu cuc bo: ban-moi.json + bo cai 0.0.2
  let maDua = ma2, soTai = 0
  const maychu = http.createServer((req, res) => {
    if (req.url === '/ban-moi.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ phienBan: '0.0.2', linkWin: 'http://127.0.0.1:' + maychu.address().port + '/Thu-Setup-0.0.2.exe', win: { kichThuoc: buf2.length, sha256: maDua }, ghiChu: { vi: 'thu', en: 'test' } })) }
    if (req.url === '/Thu-Setup-0.0.2.exe') { soTai++; res.writeHead(200, { 'content-length': buf2.length }); return res.end(buf2) }
    res.writeHead(404); res.end()
  })
  await new Promise((r) => maychu.listen(0, '127.0.0.1', r))
  fs.mkdirSync(DIR, { recursive: true })
  fs.writeFileSync(path.join(DIR, 'cau-hinh.json'), JSON.stringify({ link: 'http://127.0.0.1:' + maychu.address().port + '/ban-moi.json', tuDong: true }))
  const mo = () => { const c = spawn(EXE, [], { detached: true, stdio: 'ignore' }); c.unref() }

  console.log('\n[A] May chu dua ma kiem SAI (1 ky tu) -> app phai tu choi, KHONG chay bo cai')
  {
    maDua = (ma2[0] === '0' ? '1' : '0') + ma2.slice(1)
    mo()
    const ds = await choLog((d) => d.some((l) => /TU-THOAT/.test(l)), 90000)
    const tat = (ds || docLog()).join('\n')
    kiem('app chay tu ban DONG GOI, userData dung thu muc co dau "&"', /MO packaged=true/.test(tat) && tat.includes(JSON.stringify(DU_LIEU)), tat.split('\n')[0])
    kiem('app thay ban moi 0.0.2 + biet tu cai duoc (qua net.fetch cua Electron)', /KIEM moi .*"phienBan":"0\.0\.2","tuCai":true/.test(tat), (tat.match(/KIEM.*/) || [''])[0])
    kiem('tai xong roi TU CHOI vi sai ma: "sai-ma-kiem"', /CAI \{"ok":false,"loi":"sai-ma-kiem"\}/.test(tat) && soTai === 1, (tat.match(/CAI.*/) || [''])[0] + ' · so lan tai ' + soTai)
    kiem('KHONG goi bo cai, KHONG de lai file tai do', !/GOI /.test(tat) && /CAI .*conLai=\[\]/.test(tat))
    await doi(2500)
    kiem('app da tu thoat, ban dang cai VAN la 0.0.1', !dangChay() && /^0\.0\.1/.test(banCai()), banCai())
  }

  console.log('\n[B] May chu dua DUNG -> app tu tai, kiem, goi bo cai, thoat; bo cai mo lai app o ban 0.0.2')
  {
    maDua = ma2; const soDong = docLog().length; const t0 = Date.now()
    mo()
    const ds = await choLog((d) => d.slice(soDong).some((l) => /\[0\.0\.2\] LAN-TRUOC/.test(l)), 180000)
    const moi = (ds || docLog()).slice(soDong)
    const tat = moi.join('\n')
    const tg = (re) => { const l = moi.find((x) => re.test(x)); return l ? Number(l.split(' ')[0]) : null }
    kiem('ban 0.0.1: tai 100% -> san sang -> dang cai', /\[0\.0\.1\] BUOC dang-tai/.test(tat) && /\[0\.0\.1\] BUOC san-sang 100%/.test(tat) && /\[0\.0\.1\] BUOC dang-cai/.test(tat), tat.split('\n').slice(0, 8).join(' | '))
    const goi = (tat.match(/GOI (\{.*\})/) || [])[1]; let g = null; try { g = JSON.parse(goi) } catch (e) {}
    kiem('goi bo cai dung tham so, file nam trong userData/cap-nhat (duong dan co "&"), dung ' + buf2.length + ' byte', !!g && g.thamSo.join(' ') === '--updated /S --force-run' && g.exe === path.join(DU_LIEU, 'cap-nhat', 'AiO-Shot-and-Save-Setup-0.0.2.exe') && g.co === buf2.length, goi)
    kiem('file app tu tai KHONG bi danh dau "tai tu Internet" (khong co Zone.Identifier)', !!g && g.zone === false, goi)
    kiem('app 0.0.1 thoat sau khi goi bo cai', /\[0\.0\.1\] THOAT/.test(tat) && /CAI \{"ok":true\}/.test(tat))
    kiem('bo cai TU MO LAI app: ban 0.0.2 chay tu dung cho cai, nhan co --updated', /\[0\.0\.2\] MO packaged=true/.test(tat) && tat.includes('[0.0.2] MO packaged=true exe=' + JSON.stringify(EXE)) && /\[0\.0\.2\] MO .*--updated/.test(tat), (tat.match(/\[0\.0\.2\] MO.*/) || ['khong thay ban 0.0.2 mo len'])[0])
    kiem('ban 0.0.2 biet "vua cap nhat xong" (tu 0.0.1 den 0.0.2, thanhCong)', /\[0\.0\.2\] LAN-TRUOC \{"tu":"0\.0\.1","den":"0\.0\.2","link":null,"thanhCong":true\}/.test(tat), (tat.match(/\[0\.0\.2\] LAN-TRUOC.*/) || [''])[0])
    const tBam = tg(/\[0\.0\.1\] KIEM/), tGoi = tg(/GOI /), tMo = tg(/\[0\.0\.2\] MO/)
    if (tBam && tGoi && tMo) console.log('  so do: tu luc bam toi luc goi bo cai ' + ((tGoi - tBam) / 1000).toFixed(1) + ' giay (tai ' + Math.round(buf2.length / 1048576) + ' MB tu may cuc bo) · tu luc goi bo cai toi luc app MO LAI ' + ((tMo - tGoi) / 1000).toFixed(1) + ' giay · tong ' + ((tMo - t0) / 1000).toFixed(1) + ' giay')
    kiem('ban dang cai tren dia = 0.0.2', /^0\.0\.2/.test(banCai()), banCai())
    const cuoi = (await choLog((d) => d.slice(soDong).some((l) => /\[0\.0\.2\] TU-THOAT/.test(l)), 70000) || docLog()).slice(soDong).join('\n')
    // 13/11: lan dien tap DAU bat duoc bo cai da dung KHONG bi xoa (bo cai con giu khoa file luc app mo lai) -> app phai tu xoa lai
    kiem('bo cai da dung (' + Math.round(buf2.length / 1048576) + ' MB) duoc xoa khoi userData sau khi app mo lai: ' + ((cuoi.match(/DON .*/) || ['khong thay dong DON'])[0]), /\[0\.0\.2\] DON XONG sau \d+ giay conLai=\[\]/.test(cuoi), (cuoi.match(/LAN-TRUOC.*/) || [''])[0])
    await doi(1500)
    kiem('khong con tien trinh app thu nao chay', !dangChay())
    kiem('chi tai bo cai 1 lan o kich ban nay', soTai === 2, String(soTai))
  }
  maychu.closeAllConnections && maychu.closeAllConnections(); maychu.close()
  return { truoc }
}

async function don(truoc) {
  console.log('\n[don] Go app thu + xoa dung 3 thu muc cua bai')
  for (let i = 0; i < 20 && dangChay(); i++) await doi(500)
  const go = path.join(NOI_CAI, 'Uninstall ' + TEN_APP + '.exe')
  if (fs.existsSync(go)) { spawnSync(go, ['/S'], { timeout: 120000 }); for (let i = 0; i < 120 && fs.existsSync(NOI_CAI); i++) await doi(500) }
  kiem('trinh go da xoa thu muc cai', !fs.existsSync(NOI_CAI), NOI_CAI)
  const xoa = (p, ten) => { if (path.basename(p) === ten && fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }) } // chi xoa khi ten KHOP CHINH XAC
  xoa(DU_LIEU, TEN_APP); xoa(DIR, 'aio-dien-tap-tu-cai'); xoa(DUNG, path.basename(DUNG))
  await doi(500)
  if (truoc) { const k = khac(truoc, chupMay()); kiem('MAY TRUOC = SAU (Programs, AppData, Desktop, Start Menu, khoa go cai dat, khoa Run, link aioshot)', k.length === 0, k.join(' ; ')) }
  kiem('khong con thu muc nao cua bai', ![NOI_CAI, DU_LIEU, DIR, DUNG].some((p) => fs.existsSync(p)), [NOI_CAI, DU_LIEU, DIR, DUNG].filter((p) => fs.existsSync(p)).join(' ; '))
}

;(async () => {
  let kq = null
  try { kq = await chay() } catch (e) { truot++; console.log('  TRUOT ngoai le: ' + (e && e.stack || e)) }
  if (truot) { console.log('\n--- nhat ky app thu ---'); console.log(docLog().join('\n')) }
  try { await don(TRUOC) } catch (e) { truot++; console.log('  TRUOT luc don: ' + (e && e.stack || e)) }
  console.log('\nTong: ' + dat + ' dat, ' + truot + ' truot')
  process.exit(truot ? 1 : 0)
})()
