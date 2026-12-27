'use strict'
/* =========================================================================
   Do cac loi PHAN CHAY NGAM tim ra dot soat 28/12/2026 (hai luot soat doc lap + mo tung cho trong ma) — chay bang: npm run test:soat2812
   Anh: "chay cho anh mot cai skill backend de kiem tra cai backend truoc".
   Node thuan, khong mo cua so, khong mang, khong dung thu muc anh that. Loi dia day / file bi khoa la GIA (thay ham cua fs).
   DOI CHUNG: cung bai nay chay tren ma TRUOC KHI SUA (commit 86fc200) phai TRUOT dung tung muc, tru muc ghi "Giu nguyen".
   Phan quay video (mo nguon treo, ham nong bo nen) do bang trang quay that: scripts/test/do-mo-quay.cjs (npm run test:moquay).
   ========================================================================= */
const path = require('path')
const fs = require('fs')
const os = require('os')
const ROOT = path.resolve(__dirname, '..', '..')
const BAN_CU = '86fc200'

/* ───────────── CHA: chay hai luot (ma hien tai, ma cu) ───────────── */
if (process.argv[2] !== '--con') {
  const { spawnSync } = require('child_process')
  const RA = path.join(ROOT, '.selftest', 'soat-28-12')
  fs.mkdirSync(RA, { recursive: true })
  const chay = (src) => {
    const r = spawnSync(process.execPath, [__filename, '--con', src], { encoding: 'utf8', timeout: 120000, env: Object.assign({}, process.env, { AIO_OCR_HAN_MS: '200' }) })
    const d = (r.stdout || '').split(/\r?\n/).find((l) => l.startsWith('KQ='))
    return d ? JSON.parse(d.slice(3)) : [{ ten: 'Chay het bai', ok: false, ct: ((r.stdout || '') + (r.stderr || '')).slice(-600) }]
  }
  const moi = chay(path.join(ROOT, 'src'))
  console.log('== Ma hien tai ==')
  let dat = 0
  for (const c of moi) { if (c.ok) dat++; console.log((c.ok ? '  DAT   ' : '  TRUOT ') + c.ten + (c.ct ? ' (' + c.ct + ')' : '')) }
  const cu = path.join(RA, 'ban-cu')
  fs.rmSync(cu, { recursive: true, force: true }); fs.mkdirSync(cu, { recursive: true })
  const g = spawnSync('git', ['archive', '--format=tar', '-o', path.join(RA, 'ban-cu.tar'), BAN_CU, 'src'], { cwd: ROOT, encoding: 'utf8' })
  if (g.status !== 0) { console.log('  TRUOT khong lay duoc ma cu de doi chung: ' + g.stderr); process.exit(1) }
  spawnSync('tar', ['-xf', 'ban-cu.tar', '-C', 'ban-cu'], { cwd: RA })
  const kqCu = chay(path.join(cu, 'src'))
  console.log('\n== DOI CHUNG: ma truoc khi sua (' + BAN_CU + ') ==')
  const can = moi.filter((c) => !/^Giu nguyen/.test(c.ten)).map((c) => c.ten)
  let dc = 0
  for (const t of can) {
    const c = kqCu.find((x) => x.ten === t)
    const ok = !!c && !c.ok
    if (ok) dc++
    console.log((ok ? '  DAT   ma cu truot: ' : '  TRUOT ma cu KHONG truot: ') + t + (c && c.ct ? ' (' + c.ct + ')' : ''))
  }
  const giu = moi.filter((c) => /^Giu nguyen/.test(c.ten)).map((c) => c.ten).filter((t) => { const c = kqCu.find((x) => x.ten === t); return !(c && c.ok) })
  if (giu.length) console.log('  (muc "Giu nguyen" ma ma cu cung truot: ' + giu.join(' · ') + ')')
  const tong = moi.length + can.length
  console.log('\nTONG: ' + (dat + dc) + '/' + tong + ' DAT')
  process.exit(dat + dc === tong ? 0 : 1)
}

/* ───────────── CON: do mot thu muc src ───────────── */
process.on('unhandledRejection', () => {}) // ma cu khong cho lenh chay bo cai: loi hong o ngoai, khong duoc lam chet ca bai do
const SRC = path.resolve(process.argv[3])
const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-soat-2812-'))
const kq = []
const kiem = (ten, ok, ct = '') => kq.push({ ten, ok: !!ok, ct: String(ct).slice(0, 220) })
const that = Object.assign({}, fs)
const loi = (code) => Object.assign(new Error(code + ' (gia)'), { code })
/** Thay tam vai ham cua fs trong luc chay `fn` (ho tro ham bat dong bo). */
async function voiFs(thay, fn) {
  for (const k of Object.keys(thay)) fs[k] = thay[k]
  try { return await fn() } finally { for (const k of Object.keys(thay)) fs[k] = that[k] }
}
const muc = async (ten, fn) => { try { await fn() } catch (e) { kiem(ten + ': chay duoc het', false, (e && e.stack) || e) } }
const coTen = (d, mau) => (fs.existsSync(d) ? that.readdirSync(d).filter((t) => mau.test(t)) : [])

process.env.LOCALAPPDATA = path.join(TAM, 'local app data') // co dau cach: moi duong keo deu phai di qua .keo
const userData = path.join(TAM, 'user data')
fs.mkdirSync(userData, { recursive: true })
const Module = require('module')
const goc = Module._load
const thayMod = { }
let ocrTao = 0, ocrTreo = false
Module._load = function (ten, ...a) {
  if (ten === 'electron') {
    return {
      app: { getPath: () => userData, getAppPath: () => TAM, isPackaged: true, on() {} },
      ipcMain: { handle() {}, on() {} }, BrowserWindow: function () { throw new Error('khong mo cua so trong bai nay') }, screen: {}, shell: {},
      nativeImage: { createFromPath: () => null },
    }
  }
  if (ten === './webp' && thayMod.webp) return thayMod.webp
  if (ten === 'tesseract.js') {
    return { createWorker: async () => { const n = ++ocrTao; if (ocrTreo) return new Promise(() => {}); return { recognize: () => (n === 1 ? new Promise(() => {}) : Promise.resolve({ data: { text: 'chu thu ' + n, lines: [] } })), terminate: async () => {} } } }
  }
  if (ten === 'tesseract.js/package.json') return {}
  return goc.call(this, ten, ...a)
}
const nap = (f) => require(path.join(SRC, f))
const docMa = (f) => that.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n')

;(async () => {
  const nhatKy = []
  const kho = nap('kho.js')
  kho.noiNhatKy((m) => nhatKy.push(m))

  /* ── 1. Luu anh ── */
  await muc('Luu anh', async () => {
    const D = Date, co = new D(2026, 10, 1, 10, 23, 44, 999).getTime()
    global.Date = class extends D { constructor(...a) { super(...(a.length ? a : [co])) } static now() { return co } }
    let a, b, c
    try {
      a = kho.luuAnh({ toPNG: () => Buffer.from('anh A') }, { loai: 'png' })
      b = kho.luuAnh({ toPNG: () => Buffer.from('anh B') }, { loai: 'png' })
      thayMod.webp = { ma: async () => Buffer.from('anh W1') }
      c = await kho.luuAnhDoi({}, { loai: 'webp' })
      thayMod.webp = { ma: async () => Buffer.from('anh W2') }
      await kho.luuAnhDoi({}, { loai: 'webp' })
    } finally { global.Date = D; delete thayMod.webp }
    kiem('Hai lan luu trung dau gio: anh cu con nguyen, anh moi la file khac', a !== b && that.readFileSync(a, 'utf8') === 'anh A' && that.readFileSync(b, 'utf8') === 'anh B', path.basename(a) + ' / ' + path.basename(b))
    kiem('Giu nguyen: ten file moi van dung mau theo gio', /^shotandsave-\d{4}-\d\d-\d\d-\d{6}-\d{3}\.png$/.test(path.basename(b)), path.basename(b))
    kiem('Trung dau gio khi luu WebP: anh cu con nguyen', that.readFileSync(c, 'utf8') === 'anh W1')
    const thu = kho.thuMucAnh(), truoc = that.readdirSync(thu).length
    let ra = 'x'
    await voiFs({ writeFileSync: (f, d, o) => { if (typeof f === 'number' || /shotandsave-/.test(String(f))) { that.writeFileSync(f, 'cut', o); throw loi('ENOSPC') } return that.writeFileSync(f, d, o) } }, () => { ra = kho.luuAnh({ toPNG: () => Buffer.from('anh C dai') }, { loai: 'png' }) })
    kiem('Dia day giua luc luu: tra null va khong de lai file anh cut', ra === null && that.readdirSync(thu).length === truoc, 'them ' + (that.readdirSync(thu).length - truoc) + ' file')
  })

  /* ── 2. File da keo sang app khac ── */
  await muc('Keo ra app khac', async () => {
    const mot = path.join(TAM, 'nguon A', 'same.png'), hai = path.join(TAM, 'nguon B', 'same.png')
    for (const [p, s] of [[mot, 'AAA'], [hai, 'BBBB']]) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s) }
    const daKeo = kho.duongDanKeoAnToan(mot)
    let keo2 = ''
    await voiFs({ readFileSync: (f, ...r) => { if (path.basename(String(f)) === '.goc.json') throw loi('EBUSY'); return that.readFileSync(f, ...r) } }, () => { keo2 = kho.duongDanKeoAnToan(hai) })
    kiem('So duong keo dang bi khoa: anh trung ten KHONG de len file app khac dang dung', that.readFileSync(daKeo, 'utf8') === 'AAA' && that.readFileSync(keo2, 'utf8') === 'BBBB' && keo2 !== daKeo, path.basename(daKeo) + ' / ' + path.basename(keo2))

    // lien ket tao luc so bi khoa phai duoc ghi bu vao so khi so mo lai, khong thi sua anh goc no khong doi theo
    kho.ghiDeAnh(hai, Buffer.from('BBBB da sua'))
    kho.lamMoiKeo(hai)
    kiem('Anh keo luc so bi khoa: sua anh goc thi ban da keo van doi theo', keo2 !== daKeo && that.readFileSync(keo2, 'utf8') === 'BBBB da sua', that.readFileSync(keo2, 'utf8'))

    // sua anh da keo, thu muc anh o o dia khac + dia day
    const r = kho.ghiDeAnh(mot, Buffer.from('AAA da sua'))
    const n0 = nhatKy.length
    await voiFs({ linkSync: () => { throw loi('EXDEV') }, copyFileSync: () => { throw loi('ENOSPC') } }, () => kho.lamMoiKeo(mot))
    kiem('Lam moi file da keo ma dia day: file app khac dang tro toi van con (ban cu)', r.ok && fs.existsSync(daKeo) && that.readFileSync(daKeo, 'utf8') === 'AAA', fs.existsSync(daKeo) ? that.readFileSync(daKeo, 'utf8') : 'MAT FILE')
    kiem('Lam moi file da keo that bai: co ghi nhat ky, khong im lang', nhatKy.slice(n0).some((m) => /KHONG lam moi duoc/.test(m)), nhatKy.slice(n0).join(' | '))
    const so = kho.lamMoiKeo(mot)
    kiem('Giu nguyen: lam moi binh thuong thi file da keo ra ban moi, khong de rac', so >= 1 && that.readFileSync(daKeo, 'utf8') === 'AAA da sua' && coTen(kho.thuMucKeo(), /\.moi-/).length === 0, so + ' lien ket')
    fs.writeFileSync(path.join(kho.thuMucKeo(), 'same.png.moi-99999'), 'rac')
    kho.donKeoAnToan()
    kiem('Ten tam con sot tu lan app tat giua chung duoc don luc mo app', coTen(kho.thuMucKeo(), /\.moi-/).length === 0)
    let soFsync = 0
    const khac = path.join(TAM, 'nguon C', 'khac.png'); fs.mkdirSync(path.dirname(khac), { recursive: true }); fs.writeFileSync(khac, 'C')
    await voiFs({ fsyncSync: (fd) => { soFsync++; return that.fsyncSync(fd) } }, () => kho.duongDanKeoAnToan(khac))
    kiem('So duong keo ghi ep xuong dia (sap nguon khong ra file rong ruot)', soFsync >= 1, soFsync + ' lan')
  })

  /* ── 3. Dai Storyboard ── */
  await muc('Dai Storyboard', async () => {
    const dai = nap('kho-dai.js')
    dai.khoiTao(userData)
    // JPEG that nho nhat: SOI + APP0 + SOF0 (co) + du lieu + EOI
    const jpg = (w, h) => Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16]), Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1'), Buffer.from([0xFF, 0xC0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]), Buffer.alloc(80, 7), Buffer.from([0xFF, 0xD9])])
    const khung = (n, hong) => Array.from({ length: n }, (_, i) => ({ seq: i + 1, image: { getSize: () => ({ width: 591, height: 1080 }), toJPEG: () => { if (hong === i + 1) throw loi('ENOSPC'); return jpg(591, 1080) } } }))
    let soFsync = 0
    let id = null
    await voiFs({ fsyncSync: (fd) => { soFsync++; return that.fsyncSync(fd) } }, () => { id = dai.luuDai(khung(6)) })
    kiem('So cua dai ghi ep xuong dia', !!id && soFsync >= 1, soFsync + ' lan')
    const d0 = dai.danhSach().find((x) => x.id === id), fMeta = path.join(userData, 'storyboard', id, 'dai.json')
    dai.boKhung(id, 3)
    fs.writeFileSync(fMeta, Buffer.alloc(200)) // sap nguon: toan so 0
    const d1 = dai.danhSach().find((x) => x.id === id)
    kiem('So cua dai toan so 0: dai KHONG bien mat, dung lai tu cac khung con', !!d1 && d1.khung.map((k) => k.seq).join() === '1,2,4,5,6' && d1.khung.every((k) => k.w === 591 && k.h === 1080) && Math.abs(Date.parse(d1.taoLuc) - Date.parse(d0.taoLuc)) < 5, d1 ? d1.khung.map((k) => k.seq).join() : 'mat dai')
    kiem('So hong duoc giu lai ben canh, khong ghi de', coTen(path.dirname(fMeta), /^dai\.hong-/).length === 1)
    fs.unlinkSync(fMeta)
    fs.writeFileSync(path.join(path.dirname(fMeta), 'khung-5.jpg'), Buffer.alloc(300)) // khung nay cung hong
    const d2 = dai.danhSach().find((x) => x.id === id)
    kiem('Mat han so + mot khung toan so 0: dai con cac khung lanh', !!d2 && d2.khung.map((k) => k.seq).join() === '1,2,4,6', d2 ? d2.khung.map((k) => k.seq).join() : 'mat dai')
    const truoc = fs.existsSync(fMeta) ? that.readFileSync(fMeta, 'utf8') : ''
    if (!truoc) fs.writeFileSync(fMeta, JSON.stringify({ id, taoLuc: new Date().toISOString(), khung: [{ seq: 1, w: 1, h: 1 }] }))
    const nay = that.readFileSync(fMeta, 'utf8')
    let boLoi = ''
    await voiFs({ readFileSync: (f, ...r) => { if (path.basename(String(f)) === 'dai.json') throw loi('EBUSY'); return that.readFileSync(f, ...r) } }, () => {
      dai.danhSach()
      try { boLoi = dai.boKhung(id, 1) === null ? 'tra null nhu da het khung' : '?' } catch (e) { boLoi = 'nem loi' }
    })
    kiem('Giu nguyen: so chi dang bi khoa thi khong dung toi', that.readFileSync(fMeta, 'utf8') === nay)
    kiem('Bo khung luc so bi khoa: bao that bai, khong gia vo da bo', boLoi === 'nem loi' && fs.existsSync(path.join(path.dirname(fMeta), 'khung-1.jpg')), boLoi)
    const n0 = that.readdirSync(path.join(userData, 'storyboard')).length
    const hong = dai.luuDai(khung(6, 4))
    kiem('Luu dai do giua chung: tra null va khong de lai dai thieu khung', hong === null && that.readdirSync(path.join(userData, 'storyboard')).length === n0)
  })

  /* ── 4. Keo ca dai ra ngoai: PNG cut ── */
  await muc('PNG cut', async () => {
    const luat = nap('luat-main.js')
    const f = path.join(TAM, 'dai.png')
    const du = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 1), Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])])
    fs.writeFileSync(f, du.subarray(0, 120))
    const r1 = luat.datPng ? luat.datPng(TAM, 'dai.png', du) : null
    kiem('File PNG cut cua lan dia day truoc bi nhan ra va ghi lai cho du', r1 === f && that.readFileSync(f).equals(du))
    let nem = false
    await voiFs({ writeFileSync: (p, d, o) => { that.writeFileSync(p, 'cut', o); throw loi('ENOSPC') } }, () => { try { luat.datPng(TAM, 'moi.png', du) } catch (e) { nem = e.code === 'ENOSPC' } })
    kiem('Dia day khi ghi dai: bao loi, khong co file nao mang ten that', nem && coTen(TAM, /^moi/).length === 0)
    const sua = Buffer.concat([du.subarray(0, 8), Buffer.alloc(300, 9), du.subarray(du.length - 12)]) // nguoi dung da mo ra sua roi luu de
    fs.writeFileSync(f, sua)
    const r2 = luat.datPng ? luat.datPng(TAM, 'dai.png', du) : null
    let r3 = null
    if (luat.datPng) await voiFs({ readFileSync: (p, ...r) => { if (String(p) === f) throw loi('EBUSY'); return that.readFileSync(p, ...r) } }, () => { r3 = luat.datPng(TAM, 'dai.png', du) })
    kiem('PNG nguoi dung da sua: dung lai, khong de len, ke ca luc file dang bi khoa (lay ten khac)', r2 === f && !!r3 && path.basename(r3) === 'dai_2.png' && that.readFileSync(f).equals(sua) && that.readFileSync(r3).equals(du), r3 && path.basename(r3))
    const m = docMa('main.js')
    kiem('Keo dai dung ham do va bao nguoi dung khi hong (co mat trong ma)', /rec\.file = luatMain\.datPng\(dir, ten, rec\.buf\)/.test(m) && /storyboard keo LOI[^\n]*\n\s*baoNguoiDung\(/.test(m))
  })

  /* ── 5. Ghi tung khuc video / GIF ── */
  await muc('Ghi tung khuc', async () => {
    const gb = nap('ghi-ben.js')
    const f = path.join(TAM, 'khuc.bin')
    const fd = fs.openSync(f, 'w')
    const fsNgan = Object.assign({}, that, { writeSync: (a, b, o, l, v) => that.writeSync(a, b, o, Math.min(l, 7), v) })
    const buf = Buffer.from(Array.from({ length: 100 }, (_, i) => i))
    if (gb.ghiHet) { gb.ghiHet(fd, buf, null, fsNgan); gb.ghiHet(fd, buf, null, fsNgan); gb.ghiHet(fd, Buffer.from('XYZ'), 50, fsNgan) }
    fs.closeSync(fd)
    const ra = that.readFileSync(f)
    kiem('He thong chi ghi 7 byte moi lan: khuc van du va dung thu tu', ra.length === 200 && ra[49] === 49 && ra.subarray(50, 53).toString() === 'XYZ' && ra[199] === 99, ra.length + ' byte')
    let nem = ''
    try { gb.ghiHet(1, buf, null, Object.assign({}, that, { writeSync: () => 0 })) } catch (e) { nem = e.code || e.message }
    kiem('Khong ghi them duoc byte nao: nem loi, khong lap mai', nem === 'EGHITHIEU', nem)
    kiem('Video, GIF, Sua video, ban khong tieng deu dung ham ghi het (co mat trong ma)', /ghiHet\(g\.fd, buf\)/.test(docMa('main.js')) && /ghiHet\(viec\.fd, b\)/.test(docMa('xuat-gif.js')) && /ghiHet\(viec\.fd, b, viTri\)/.test(docMa('sua-video.js')) && /ghiHet\(fdRa, b\)/.test(docMa('mp4-bo-tieng.js')))
    kiem('Khuc loi: cat ve cuoi khuc du, khong noi khuc sau (co mat trong ma)', /if \(g\.loiGhi\) return[\s\S]{0,400}ftruncateSync\(g\.fd, g\.bytes\)/.test(docMa('main.js')))
  })

  /* ── 6. GIF khong de len file cung ten ── */
  await muc('GIF', async () => {
    const gif = nap('xuat-gif.js')
    const v = path.join(TAM, 'clip.mp4'), g = path.join(TAM, 'clip.gif')
    fs.writeFileSync(v, 'video'); fs.writeFileSync(g, 'GIF nguoi dung da sua')
    const dich = gif.duongDich ? gif.duongDich(v) : g
    const r = await Promise.race([gif.xuat(v, g), new Promise((x) => setTimeout(() => x({ ok: 'treo' }), 500))]).catch((e) => ({ ok: 'nem ' + e.message }))
    kiem('Da co file GIF cung ten: chon ten khac va khong bao gio de len', path.basename(dich) === 'clip-2.gif' && r.ok === false && that.readFileSync(g, 'utf8') === 'GIF nguoi dung da sua', path.basename(dich) + ' ' + JSON.stringify(r))
    kiem('main.js lay ten qua duongDich (co mat trong ma)', /f = xuatGif\.duongDich\(m\.file\)/.test(docMa('main.js')))
    const gb = nap('ghi-ben.js'), tam = path.join(TAM, 'x.tam'), den = path.join(TAM, 'x.gif')
    fs.writeFileSync(tam, 'moi'); fs.writeFileSync(den, 'cua nguoi dung')
    let tc = '', tc2 = ''
    if (gb.chotTenMoi) {
      try { gb.chotTenMoi(tam, den) } catch (e) { tc = e.code }
      await voiFs({ linkSync: () => { throw loi('EPERM') } }, () => { try { gb.chotTenMoi(tam, den) } catch (e) { tc2 = e.code } }) // o dia khong co lien ket cung
      const con = that.readFileSync(den, 'utf8') === 'cua nguoi dung' && fs.existsSync(tam)
      gb.chotTenMoi(tam, path.join(TAM, 'y.gif'))
      kiem('Chot file moi: file xuat hien dung luc do cung khong bi de; ten trong thi vao dung cho', tc === 'EEXIST' && tc2 === 'EEXIST' && con && that.readFileSync(path.join(TAM, 'y.gif'), 'utf8') === 'moi' && !fs.existsSync(tam), tc + ' ' + tc2)
    } else kiem('Chot file moi: file xuat hien dung luc do cung khong bi de; ten trong thi vao dung cho', false, 'khong co ham')
  })

  /* ── 7. Step by step ── */
  await muc('Step by step', async () => {
    const dl = path.join(TAM, 'tai-lieu'), xuat = path.join(TAM, 'xuat')
    fs.mkdirSync(dl); fs.mkdirSync(xuat)
    const mo = () => nap('tai-lieu-main.js').khoiTao({
      ipcMain: { handle() {}, on() {} }, dialog: { showSaveDialog: async () => ({ filePath: path.join(xuat, 'test.md') }) },
      app: { getPath: () => TAM }, thuMucDuLieu: dl, lang: () => 'vi', layKhay: () => [], kho: { docAnhFile: async () => null }, ghiLog: () => {},
    })
    const fNhap = path.join(dl, 'nhap.json')
    const xa = path.join(TAM, 'o-roi', 'demo.png')
    fs.writeFileSync(fNhap, JSON.stringify({ v: 1, tieuDe: 'Huong dan', buoc: [{ khoa: xa, moTa: 'mo ta can giu' }] }))
    let tl = mo()
    const l1 = await tl.lay()
    kiem('Rut o dia chua anh: buoc + mo ta van con tren man va trong ban nhap', l1.anhMat === 1 && l1.buoc.length === 1 && l1.buoc[0].mat === true && l1.buoc[0].moTa === 'mo ta can giu' && JSON.parse(that.readFileSync(fNhap, 'utf8')).buoc.length === 1, JSON.stringify({ man: l1.buoc.length, dia: JSON.parse(that.readFileSync(fNhap, 'utf8')).buoc.length }))

    tl = mo()
    await voiFs({ readFileSync: (f, ...r) => { if (String(f) === fNhap) throw loi('EBUSY'); return that.readFileSync(f, ...r) } }, () => tl.lay())
    const a = path.join(TAM, 'a.png'); fs.writeFileSync(a, 'anh cu')
    const okLuu = (tl.luuNhap || tl._luuNhap)({ tieuDe: 'moi', buoc: [{ khoa: a, moTa: 'buoc moi' }] })
    const cat = coTen(dl, /^nhap\.cat-/)
    kiem('Ban nhap bi khoa luc mo: lan luu sau khong xoa ban cu (cat sang ben)', okLuu === true && cat.length === 1 && /mo ta can giu/.test(that.readFileSync(path.join(dl, cat[0]), 'utf8')), cat.join() || 'ban cu mat')

    let hong = null, lai = null
    await voiFs({ openSync: (f, ...r) => { if (/nhap\.json/.test(String(f))) throw loi('ENOSPC'); return that.openSync(f, ...r) } }, async () => {
      hong = (tl.luuNhap || tl._luuNhap)({ tieuDe: 'dang go', buoc: [{ khoa: a, moTa: 'chua kip luu' }] })
      lai = await tl.lay()
    })
    kiem('Dia day khi luu mo ta: tra that bai va dong mo lai cua so van con chu vua go', hong === false && lai.tieuDe === 'dang go' && lai.buoc[0].moTa === 'chua kip luu', JSON.stringify({ hong, tieuDe: lai && lai.tieuDe }))
    kiem('Trang Step by step bao "chua luu duoc" va tu thu lai (co mat trong ma)', /tl\.chuaLuuDuoc/.test(docMa('tai-lieu/tai-lieu.js')) && /setTimeout\(luuNgay, 3000\)/.test(docMa('tai-lieu/tai-lieu.js')))

    const b = path.join(TAM, 'b.png'); fs.writeFileSync(b, 'anh moi')
    const mot = (khoa) => tl.xuat({ kieu: 'md', tieuDe: 'test', buoc: [{ khoa, moTa: 'mo ta' }] })
    const x1 = await mot(a)
    const fMd = path.join(xuat, 'test.md'), dMd = path.join(xuat, 'test_anh'), fAnh = path.join(dMd, 'buoc-01.png')
    const md0 = that.readFileSync(fMd, 'utf8')
    let x2
    await voiFs({ openSync: (f, ...r) => { const t = path.basename(String(f)); if (/^test\.md.*\.tmp$/.test(t)) throw loi('ENOSPC'); return that.openSync(f, ...r) } }, async () => { x2 = await mot(b) })
    kiem('Xuat lai Markdown ma dia day o buoc cuoi: tai lieu cu con nguyen ca chu lan anh', x1.ok && x2.ok === false && that.readFileSync(fAnh, 'utf8') === 'anh cu' && that.readFileSync(fMd, 'utf8') === md0, that.readFileSync(fAnh, 'utf8'))
    let x3
    await voiFs({ renameSync: (tu, den) => { if ([tu, den].some((x) => path.basename(String(x)) === 'test.md')) throw loi('EPERM'); return that.renameSync(tu, den) } }, async () => { x3 = await mot(b) })
    kiem('File .md dang bi app khac giu: anh da doi duoc tra lai ban cu, khong de rac', x3.ok === false && that.readFileSync(fAnh, 'utf8') === 'anh cu' && that.readdirSync(dMd).join() === 'buoc-01.png' && that.readdirSync(xuat).sort().join() === 'test.md,test_anh', that.readdirSync(dMd).join() + ' | ' + that.readdirSync(xuat).join())
    const x4 = await mot(b)
    kiem('Giu nguyen: xuat lai binh thuong thi ra anh moi, khong de rac', x4.ok && that.readFileSync(fAnh, 'utf8') === 'anh moi' && that.readdirSync(dMd).join() === 'buoc-01.png')
  })

  /* ── 8. Tim anh ── */
  await muc('Tim anh', async () => {
    const d = path.join(TAM, 'tim'), dl = path.join(TAM, 'tim-dl')
    fs.mkdirSync(d)
    for (const t of ['x.png', 'y.png', 'z.png']) fs.writeFileSync(path.join(d, t), t)
    const cm = nap('tim-anh.js').taoChiMuc({ thuMucDuLieu: dl, layThuMucAnh: () => d })
    cm.quet()
    const r1 = await voiFs({ readdirSync: (p, ...r) => { if (p === d) throw loi('EACCES'); return that.readdirSync(p, ...r) } }, () => cm.quet())
    kiem('O dia anh tam ngat: chi muc chu giu nguyen', cm.trangThai().tong === 3 && r1.bo === 0, cm.trangThai().tong + '/3 muc')
    await voiFs({ statSync: (p, ...r) => { if (path.basename(String(p)) === 'y.png') throw loi('EBUSY'); return that.statSync(p, ...r) } }, () => cm.quet())
    kiem('Mot file dang bi khoa: khong bi coi la da xoa', cm.trangThai().tong === 3, cm.trangThai().tong + '/3 muc')
    fs.unlinkSync(path.join(d, 'z.png'))
    kiem('Giu nguyen: file da xoa that thi ra khoi chi muc', cm.quet().bo === 1 && cm.trangThai().tong === 2)
    let soFsync = 0
    await voiFs({ fsyncSync: (fd) => { soFsync++; return that.fsyncSync(fd) } }, () => cm.luu())
    kiem('Chi muc ghi ep xuong dia', soFsync >= 1 && fs.existsSync(path.join(dl, 'chi-muc.json')), soFsync + ' lan')
    cm.dungHet()
  })

  /* ── 9. Lop sua ── */
  await muc('Lop sua', async () => {
    const anh = path.join(TAM, 'anh-lop.png'); fs.writeFileSync(anh, 'anh')
    const lop = nap('lop-sua.js').taoLopSua(userData)
    lop.ghi(anh, { shapes: [{ type: 'khung' }], sach: Buffer.from('anh sach') })
    const js = coTen(lop.dir, /\.json$/)[0]
    await voiFs({ readFileSync: (f, ...r) => { if (path.basename(String(f)) === js) throw loi('EBUSY'); return that.readFileSync(f, ...r) } }, () => lop.donDep())
    kiem('Don lop sua luc file dang bi khoa: khong xoa nham, mo lai van sua duoc', !!lop.doc(anh))
    fs.writeFileSync(path.join(lop.dir, js), '{hong')
    lop.donDep()
    kiem('Giu nguyen: lop sua hong that thi van duoc don', coTen(lop.dir, /./).length === 0, coTen(lop.dir, /./).join())
  })

  /* ── 10. Canvas ── */
  await muc('Canvas', async () => {
    const d = path.join(TAM, 'canvas'); fs.mkdirSync(d)
    const cv = nap('canvas-kho.js'); cv.khoiTao(path.join(TAM, 'cv-ud'))
    const A = cv.taoKhung(d, 'A', 0, 0).khung, B = cv.taoKhung(d, 'B', 0, 0).khung
    fs.writeFileSync(path.join(d, 'demo.png'), 'gia')
    cv.datThanhVien(d, 'demo.png', A.id)
    fs.renameSync(path.join(d, 'B'), path.join(d, 'B-tam'))
    const r = cv.datThanhVien(d, 'demo.png', B.id)
    kiem('Chuyen anh sang khung khong ghi duoc: anh con o khung cu', r.ok === false && fs.existsSync(path.join(d, 'A', 'demo.png')))
    fs.renameSync(path.join(d, 'B-tam'), path.join(d, 'B'))
    const r2 = cv.datThanhVien(d, 'demo.png', B.id)
    kiem('Giu nguyen: chuyen binh thuong thi sang khung moi, roi khung cu, anh goc con', r2.ok && fs.existsSync(path.join(d, 'B', 'demo.png')) && !fs.existsSync(path.join(d, 'A', 'demo.png')) && fs.existsSync(path.join(d, 'demo.png')))
    cv.datThanhVien(d, 'demo.png', null)
    kiem('Giu nguyen: keo ra ngoai moi khung', !fs.existsSync(path.join(d, 'B', 'demo.png')))
  })

  /* ── 11. Ban quyen ── */
  await muc('Ban quyen', async () => {
    const { taoBanQuyen } = nap('banquyen.js')
    let kho2 = null
    const goi = []
    let mang = true, traCho = 204, diaDay = false
    const tra = (s, b) => ({ status: s, text: async () => (b ? JSON.stringify(b) : '') })
    const bq = taoBanQuyen({
      doc: () => (kho2 ? JSON.parse(JSON.stringify(kho2)) : null), ghi: (s) => { if (diaDay) throw loi('ENOSPC'); kho2 = JSON.parse(JSON.stringify(s)) }, now: () => 1e12,
      fetch: async (u, o) => {
        const b = JSON.parse(o.body), viec = u.split('/').pop()
        goi.push(viec + ':' + b.key)
        if (!mang) throw new Error('mat mang')
        if (viec === 'activate') return /^MA-/.test(b.key) ? tra(200, { id: 'act-' + b.key, license_key: { display_key: '****' } }) : tra(404, { detail: 'not found' })
        if (viec === 'deactivate') { if (traCho === 'rot') throw new Error('rot'); return tra(traCho) }
        return tra(200, {})
      },
    })
    await bq.kichHoat('MA-CU')
    goi.length = 0
    const s1 = await bq.kichHoat('go-nham')
    kiem('Nhap nham mot ma khac: ma dang dung tot van con', s1.ok === false && kho2.key === 'MA-CU' && kho2.activationId === 'act-MA-CU' && bq.trangThai().loai === 'da-kich-hoat', goi.join(', '))
    mang = false
    const s2 = await bq.kichHoat('MA-MOI')
    mang = true
    kiem('Giu nguyen: rot mang luc doi ma: ma dang dung van con', s2.ok === false && bq.trangThai().loai === 'da-kich-hoat', String(kho2.key))
    goi.length = 0; traCho = 'rot'
    const s3 = await bq.kichHoat('MA-MOI')
    kiem('Doi ma duoc nhung chua tra duoc cho ma cu: dung ma moi, nho lai de tra sau', s3.ok && kho2.key === 'MA-MOI' && (kho2.choTra || []).length === 1, goi.join(', '))
    traCho = 204; goi.length = 0
    await bq.kiemTra(true)
    kiem('Lan kiem tra sau tra cho cua ma cu, xong thi quen', goi.includes('deactivate:MA-CU') && !kho2.choTra && kho2.key === 'MA-MOI', goi.join(', '))
    goi.length = 0; diaDay = true
    const s4 = await bq.kichHoat('MA-BA')
    const chuaTra = !goi.some((x) => x.startsWith('deactivate')) && kho2.key === 'MA-MOI'
    diaDay = false
    await bq.kiemTra(true)
    kiem('Dia day luc doi ma: CHUA tra cho ma cu (tren dia van la ma cu); ghi duoc roi moi tra', s4.ok && s4.chuaLuu === true && chuaTra && goi.includes('deactivate:MA-MOI') && kho2.key === 'MA-BA' && !kho2.choTra, goi.join(', '))
  })

  /* ── 12. Cap nhat ngay ── */
  await muc('Cap nhat ngay', async () => {
    const { taoTaiBanMoi } = nap('cap-nhat-tai.js')
    const noiDung = Buffer.from('bo cai gia'.repeat(50)), sha = require('crypto').createHash('sha256').update(noiDung).digest('hex')
    let than = null, thoat = 0, chayLoi = null
    const o = {
      banMoi: () => ({ phienBan: '9.9.9', sha256Win: sha }), layMa: () => ({ key: 'MA', activationId: 'act' }), hetGioCongMs: 60, fs, path, crypto: require('crypto'),
      thuMuc: TAM, thoat: () => { thoat++ }, chayBoCai: () => (chayLoi ? Promise.reject(new Error(chayLoi)) : Promise.resolve()),
      fetch: async (u, opt) => {
        if (/api\/tai-ban-moi/.test(u)) { than = JSON.parse(opt.body); if (o.treo) return { status: 200, json: () => new Promise(() => {}) }; return { status: 200, json: async () => ({ url: 'https://x/y', ten: 'AiO-Shot-and-Save-Setup-9.9.9.exe', sha256: sha }) } }
        let xong = false
        return { status: 200, headers: { get: () => String(noiDung.length) }, body: { getReader: () => ({ read: async () => (xong ? { done: true } : (xong = true, { done: false, value: new Uint8Array(noiDung) })), cancel: async () => {} }) } }
      },
    }
    const t = taoTaiBanMoi(o)
    o.treo = true
    const r1 = await Promise.race([t.capNhatNgay(), new Promise((r) => setTimeout(() => r({ ok: 'ket' }), 400))])
    kiem('May chu tra dau roi dung giua chung: het han thi bao loi, khong ket o "Dang chuan bi"', r1.ok === false && r1.loi === 'het-gio-cong', JSON.stringify(r1))
    o.treo = false; chayLoi = 'khong chay duoc bo cai: EACCES'
    const t2 = taoTaiBanMoi(o)
    const r2 = await t2.capNhatNgay()
    kiem('Windows khong chay duoc bo cai: bao loi, app KHONG tu thoat', r2.ok === false && thoat === 0, JSON.stringify(r2) + ' thoat=' + thoat)
    chayLoi = null
    const r3 = await taoTaiBanMoi(o).capNhatNgay()
    kiem('Giu nguyen: chay duoc bo cai thi app thoat de cai', r3.ok === true && thoat >= 1)
    kiem('Gui kem so ban can tai cho may chu', than && than.phien_ban === '9.9.9', JSON.stringify(than))
    kiem('main.js doi Windows bao "spawn" roi moi coi la da chay (co mat trong ma)', /p\.once\('error'[\s\S]{0,200}p\.once\('spawn'/.test(docMa('main.js')))
  })

  /* ── 13. Doc chu ── */
  await muc('Doc chu', async () => {
    const ocr = nap('ocr.js')
    const cho = (ms) => new Promise((r) => setTimeout(() => r({ ok: 'treo' }), ms))
    const a = await Promise.race([ocr.docChu(Buffer.from('x'), 'tesseract'), cho(1500)])
    kiem('Bo doc chu treo: het han thi tra loi, khong giu hang cho mai', a.ok === false && /qua/.test(a.loi), JSON.stringify(a))
    const b = await Promise.race([ocr.docChu(Buffer.from('x'), 'tesseract'), cho(1500)])
    kiem('Lan doc sau mo bo doc moi va chay duoc', b.ok === true && b.dong[0] === 'chu thu 2', JSON.stringify(b))
    ocr.tatHost()
    await cho(20)
    ocrTreo = true
    const n0 = ocrTao
    for (let i = 0; i < 3; i++) await Promise.race([ocr.docChu(Buffer.from('x'), 'tesseract'), cho(600)])
    kiem('Giu nguyen: bo doc chu treo ngay luc KHOI DONG: ba lan goi chi mo MOT luong, khong ro them', ocrTao - n0 === 1, (ocrTao - n0) + ' luong')
    ocrTreo = false; ocr.tatHost()
  })

  /* ── 14. Cac chot o main.js (chua dung lai duoc o day: chi kiem co mat trong ma) ── */
  const m = docMa('main.js')
  kiem('Ban mo lan hai dung ngay, khong khoi dong tiep (co mat trong ma)', /app\.whenReady\(\)\.then\(\(\) => \{(\s*\/\*[\s\S]*?\*\/)?\s*if \(!gotLock\) return/.test(m))
  kiem('Anh nho WebP: kiem thu muc truoc khi doc file (co mat trong ma)', /\.webp\$\/i\.test\(v\.p\) && trongThuMucAnh\(v\.p\)/.test(m))
  kiem('Lenh xoa video / dai / khung chi nhan tu cua so Khay (co mat trong ma)', ['video:xoa', 'storyboard:bo-khung', 'storyboard:xoa-dai'].every((k) => new RegExp("ipcMain\\.handle\\('" + k + "'[\\s\\S]{0,60}\\n\\s*if \\(!tuCuaSoKhay\\(e\\)\\)").test(m)))

  Module._load = goc
  console.log('KQ=' + JSON.stringify(kq))
  try { fs.rmSync(TAM, { recursive: true, force: true }) } catch (e) {}
  process.exit(0)
})().catch((e) => { console.log('LOI ' + ((e && e.stack) || e)); process.exit(2) })
