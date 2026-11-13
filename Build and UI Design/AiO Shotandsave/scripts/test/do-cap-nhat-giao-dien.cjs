'use strict'
// Bai do GIAO DIEN cap nhat trong man Cai dat (05/11/2026): mo CUA SO AN (show:false) nap that settings/index.html +
// preload-settings.js, IPC gia o main. Doc DOM + bam nut that. 2 ngon ngu. Khong man hinh, khong cua so hien.
// Chay: node scripts/test/do-cap-nhat-giao-dien.cjs   (tu goi electron; can NODE_PATH toi node_modules co electron)
const path = require('path')
if (!process.versions.electron) {
  const { spawnSync } = require('child_process')
  const exe = require('electron') // ngoai electron, require('electron') tra duong dan exe
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  const r = spawnSync(exe, [__filename], { env, stdio: 'inherit', timeout: 90000 })
  process.exit(r.status == null ? 1 : r.status)
}

const { app, BrowserWindow, ipcMain } = require('electron')
const os = require('os')
app.setPath('userData', path.join(os.tmpdir(), 'aio-thu-cn-gd-' + process.pid))
app.on('window-all-closed', () => {}) // dong het cua so khong duoc thoat app giua bai do
let dat = 0, truot = 0
const kiem = (ten, ok, ct) => { if (ok) { dat++; console.log('  DAT   ' + ten) } else { truot++; console.log('  TRUOT ' + ten + (ct !== undefined ? '  -> ' + ct : '')) } }
const doi = (ms) => new Promise((r) => setTimeout(r, ms))

let lang = 'vi'
let tt = { hienTai: '0.10.1', coBanMoi: false, phienBan: null, ghiChu: { vi: '', en: '' }, link: null }
let kqKiem = null
let daMoLink = 0
const mac = (o) => Object.assign({ hienTai: '0.10.1', coBanMoi: false, phienBan: null, ghiChu: { vi: '', en: '' }, link: null }, o)

ipcMain.on('i18n:lang', (e) => { e.returnValue = lang })
ipcMain.handle('settings:get', () => ({ hotkey: 'CommandOrControl+Shift+S', def: 'CommandOrControl+Shift+S', isMac: false, saveFolder: os.tmpdir(), lang, version: '0.10.1',
  anhLoai: 'jpeg', anhChatLuong: 'cao', khayKieu: 'ngang', khaySoAnh: 5, lamMoKieu: 'mosaic' }))
ipcMain.handle('bq:get', () => null)
ipcMain.handle('capnhat:get', () => tt)
ipcMain.handle('capnhat:kiem-ngay', async () => { await doi(120); return kqKiem })
ipcMain.handle('capnhat:tai', () => { daMoLink++ })

async function mo() {
  const w = new BrowserWindow({ width: 440, height: 700, show: false, webPreferences: { preload: path.join(__dirname, '..', '..', 'src', 'preload-settings.js'), contextIsolation: true, sandbox: false } })
  await w.loadFile(path.join(__dirname, '..', '..', 'src', 'settings', 'index.html'))
  await doi(300)
  const js = (code) => w.webContents.executeJavaScript(code)
  const doc = () => js(`({ dong: document.getElementById('cn-dong').textContent, ghi: document.getElementById('cn-ghi-chu').textContent,
    tai: !document.getElementById('cn-tai').hidden, taiNhan: document.getElementById('cn-tai').textContent, kiemNhan: document.getElementById('cn-kiem').textContent,
    kiemTat: document.getElementById('cn-kiem').disabled, nhom: [...document.querySelectorAll('.nhom-ten')].map(e => e.textContent) })`)
  return { w, js, doc }
}

async function chayNgonNgu(l) {
  lang = l; const vi = l === 'vi'
  console.log('\n--- ngon ngu ' + l + ' ---')
  // A: khong co ban moi
  tt = mac({})
  let m = await mo(); let d = await m.doc()
  kiem(l + ': nhom "' + (vi ? 'Ung dung' : 'App') + '" co trong Cai dat', d.nhom.includes(vi ? 'Ứng dụng' : 'App'), JSON.stringify(d.nhom))
  kiem(l + ': khong ban moi -> dong "dang dung 0.10.1", khong nut Tai ve', d.dong === (vi ? 'Bạn đang dùng bản 0.10.1.' : 'You are on version 0.10.1.') && !d.tai && d.ghi === '', JSON.stringify(d))
  kiem(l + ': nut Kiem tra ngay dung ngon ngu', d.kiemNhan === (vi ? 'Kiểm tra ngay' : 'Check now'), d.kiemNhan)
  // bam kiem tra: moi nhat
  kqKiem = { ketQua: 'moi-nhat', trangThai: mac({}) }
  await m.js(`document.getElementById('cn-kiem').click()`); await doi(30)
  d = await m.doc()
  kiem(l + ': dang kiem: nut khoa + chu "Dang kiem tra"', d.kiemTat && /(Đang kiểm tra|Checking)/.test(d.dong), JSON.stringify(d))
  await doi(300); d = await m.doc()
  kiem(l + ': moi nhat', !d.kiemTat && d.dong === (vi ? 'Bạn đang dùng bản mới nhất (0.10.1).' : 'You have the latest version (0.10.1).'), d.dong)
  // loi im lang: chi noi nhe "chua kiem tra duoc", khong ma loi
  kqKiem = { ketQua: 'loi', trangThai: mac({}) }
  await m.js(`document.getElementById('cn-kiem').click()`); await doi(400); d = await m.doc()
  kiem(l + ': loi mang -> cau nhe, khong lo ma loi', d.dong === (vi ? 'Chưa kiểm tra được lúc này.' : 'Could not check right now.') && !/http|json|ENOTFOUND|het-gio/i.test(d.dong), d.dong)
  kqKiem = { ketQua: 'ban', trangThai: mac({}) }
  await m.js(`document.getElementById('cn-kiem').click()`); await doi(400); d = await m.doc()
  kiem(l + ': dang chup/quay -> cau rieng', d.dong === (vi ? 'Đang chụp hoặc quay, thử lại sau.' : 'Capturing or recording, try again later.'), d.dong)
  // co ban moi qua nut
  kqKiem = { ketQua: 'moi', trangThai: mac({ coBanMoi: true, phienBan: '0.11.0', ghiChu: { vi: 'Sua loi chup', en: 'Capture fixes' }, link: 'https://x.test/a.exe' }) }
  await m.js(`document.getElementById('cn-kiem').click()`); await doi(400); d = await m.doc()
  kiem(l + ': co ban moi -> dong + ghi chu dung ngon ngu + nut Tai ve', d.dong === (vi ? 'Có bản mới 0.11.0' : 'New version 0.11.0 available') && d.ghi === (vi ? 'Sua loi chup' : 'Capture fixes') && d.tai && d.taiNhan === (vi ? 'Tải về' : 'Download'), JSON.stringify(d))
  const truoc = daMoLink
  await m.js(`document.getElementById('cn-tai').click()`); await doi(100)
  kiem(l + ': bam Tai ve -> main nhan lenh mo trang', daMoLink === truoc + 1, String(daMoLink))
  m.w.destroy(); await doi(300)
  // B: mo cua so khi da co ban moi san (ghi chu thieu ngon ngu -> lay ngon ngu kia)
  tt = mac({ coBanMoi: true, phienBan: '0.12.0', ghiChu: { vi: vi ? '' : 'Chi co tieng Viet', en: vi ? 'Only English' : '' }, link: null })
  m = await mo(); d = await m.doc()
  kiem(l + ': mo san co ban moi: hien ghi chu (roi ve ngon ngu con lai), khong link -> an nut Tai ve', d.dong.includes('0.12.0') && d.ghi === (vi ? 'Only English' : 'Chi co tieng Viet') && !d.tai, JSON.stringify(d))
  m.w.destroy(); await doi(300)
  // DOI CHUNG: neu doi tt ve "khong ban moi" thi dong Tai ve phai mat
  tt = mac({}); m = await mo(); d = await m.doc()
  kiem(l + ': DOI CHUNG: khong ban moi thi nut Tai ve an', !d.tai && !/0\.12\.0/.test(d.dong), JSON.stringify(d))
  m.w.destroy(); await doi(300)
}

/* ── 13/11/2026: Windows tu cap nhat TRONG APP (nut Cap nhat + % + cai + hong) ──────────────────────────
   main gia: 'capnhat:cai' tra ve theo kich ban; tien do day qua 'capnhat:tien-do' nhu main.js that.
   Do bang DOM that: chu, nut nao THAT SU hien (computed display, khong chi thuoc tinh hidden), be rong thanh,
   chu co bi cat khong (do bang span thu cung font, vi phan tu ellipsis luon bao scrollWidth = clientWidth). */
let soCai = 0
let kqCai = null // ham async tra ket qua cho lan bam ke tiep
ipcMain.handle('capnhat:cai', async () => { soCai++; return kqCai ? kqCai() : { ok: true } })
const taiMac = (o) => Object.assign({ buoc: 'nghi', phanTram: 0, phienBan: '0.12.0', loi: null, nguoiBam: false }, o)
const coTuCai = (tai, o) => mac(Object.assign({ coBanMoi: true, phienBan: '0.12.0', ghiChu: { vi: 'Them tu cap nhat', en: 'Adds in-app update' }, link: 'https://x.test/a.exe', tuCai: true, win: { kichThuoc: 1, sha256: 'a'.repeat(64) }, tai: taiMac(tai) }, o))

async function chayTuCai(l) {
  lang = l; const vi = l === 'vi'
  console.log('\n--- tu cap nhat trong app, ngon ngu ' + l + ' ---')
  const doc2 = (m) => m.js(`(() => {
    const hien = (id) => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0 }
    const cat = (id) => { // chu co bi cat (ellipsis) khong: do be rong chu bang span thu chep TUNG thuoc tinh font
      const e = document.getElementById(id), cs = getComputedStyle(e), s = document.createElement('span')
      for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'fontVariantNumeric']) s.style[k] = cs[k]
      s.style.whiteSpace = 'nowrap'; s.style.position = 'absolute'; s.style.visibility = 'hidden'; s.textContent = e.textContent
      document.body.appendChild(s); const w = s.getBoundingClientRect().width; s.remove()
      return { chu: Math.round(w), cho: Math.round(e.getBoundingClientRect().width) }
    }
    const i = document.getElementById('cn-tien-do-i'), th = document.getElementById('cn-tien-do')
    return { dong: document.getElementById('cn-dong').textContent, ghi: document.getElementById('cn-ghi-chu').textContent,
      cai: hien('cn-cai'), caiNhan: document.getElementById('cn-cai').textContent, caiTat: document.getElementById('cn-cai').disabled,
      tai: hien('cn-tai'), kiem: hien('cn-kiem'), thanh: hien('cn-tien-do'),
      rong: i.style.width, tiLe: th.getBoundingClientRect().width ? Math.round(100 * i.getBoundingClientRect().width / th.getBoundingClientRect().width) : -1,
      catDong: cat('cn-dong'), ghiDu: (() => { // dong ghi chu: MOI khuc chu phai nam trong hop cua no (khong bi cat dau / duoi / an dong)
        const e = document.getElementById('cn-ghi-chu'); if (!e.textContent) return { du: true, dong: 0 }
        const h = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e)
        const ks = [...r.getClientRects()]
        return { du: ks.length > 0 && ks.every((k) => k.left >= h.left - 1 && k.right <= h.right + 1 && k.top >= h.top - 1 && k.bottom <= h.bottom + 1) && e.scrollHeight <= e.clientHeight + 1, dong: new Set(ks.map((k) => Math.round(k.top))).size, huong: getComputedStyle(e).direction }
      })() }
  })()`)
  const day = async (m, tai) => { m.w.webContents.send('capnhat:tien-do', taiMac(tai)); await doi(350) } // 350 ms: qua transition .2s cua thanh

  // A: co ban moi, bo cai da tai nen xong -> MOT nut chinh "Cap nhat"
  tt = coTuCai({ buoc: 'san-sang', phanTram: 100 })
  let m = await mo(); let d = await doc2(m)
  kiem(l + ': tu cai duoc -> dong "Co ban moi 0.12.0" + ghi chu', d.dong === (vi ? 'Có bản mới 0.12.0' : 'New version 0.12.0 available') && d.ghi === (vi ? 'Them tu cap nhat' : 'Adds in-app update'), JSON.stringify(d))
  kiem(l + ': hien nut "' + (vi ? 'Cập nhật' : 'Update') + '", AN nut Tai ve, con nut Kiem tra ngay, khong thanh %', d.cai && d.caiNhan === (vi ? 'Cập nhật' : 'Update') && !d.tai && d.kiem && !d.thanh, JSON.stringify(d))
  kiem(l + ': dong "Co ban moi" khong bi cat khi co 2 nut ben phai', d.catDong.chu <= d.catDong.cho, JSON.stringify(d.catDong))
  kiem(l + ': ghi chu ngan hien du chu, 1 dong, doc tu trai', d.ghiDu.du && d.ghiDu.dong === 1 && d.ghiDu.huong === 'ltr', JSON.stringify(d.ghiDu))
  { // ghi chu DAI nhu that (13/11: nhin anh chup thay bi cat mat dau cau) -> phai xuong dong, hien du
    const dai = vi ? 'Cập nhật ngay trong app, sửa lỗi khay ảnh không nhận ảnh khi chụp nhiều.' : 'Update right inside the app, and fix the shelf missing shots when capturing fast.'
    tt = coTuCai({ buoc: 'san-sang', phanTram: 100 }, { ghiChu: { vi: dai, en: dai } })
    const m2 = await mo(); const d2 = await doc2(m2)
    kiem(l + ': ghi chu dai ' + dai.length + ' ky tu -> xuong ' + d2.ghiDu.dong + ' dong, hien DU chu (khong cat dau / duoi)', d2.ghi === dai && d2.ghiDu.du && d2.ghiDu.dong >= 2 && d2.ghiDu.dong <= 3, JSON.stringify(d2.ghiDu))
    m2.w.destroy(); await doi(300)
    tt = coTuCai({ buoc: 'san-sang', phanTram: 100 })
  }
  // tai NEN dang chay (nguoi dung chua bam): giao dien khong doi
  await day(m, { buoc: 'dang-tai', phanTram: 50, nguoiBam: false }); d = await doc2(m)
  kiem(l + ': tai NEN 50% -> van "Co ban moi" + nut Cap nhat, KHONG hien %', /0\.12\.0/.test(d.dong) && d.cai && !d.thanh && !/50/.test(d.dong), JSON.stringify(d))

  // B: bam Cap nhat -> % -> dang cai
  let tha = null
  kqCai = () => new Promise((r) => { tha = r }) // giu lenh cai "dang chay" toi khi bai do tha
  const truoc = soCai
  await m.js(`document.getElementById('cn-cai').click()`); await doi(80)
  kiem(l + ': bam Cap nhat -> main nhan lenh cai dung 1 lan', soCai === truoc + 1, String(soCai - truoc))
  await day(m, { buoc: 'dang-tai', phanTram: 43, nguoiBam: true }); d = await doc2(m)
  kiem(l + ': dang tai 43% -> "' + (vi ? 'Đang cập nhật… 43%' : 'Updating… 43%') + '"', d.dong === (vi ? 'Đang cập nhật… 43%' : 'Updating… 43%') && d.ghi === '', d.dong)
  kiem(l + ': thanh % hien, rong 43% (do tren DOM: ' + d.tiLe + '%)', d.thanh && d.rong === '43%' && Math.abs(d.tiLe - 43) <= 2, d.rong + ' / ' + d.tiLe)
  kiem(l + ': dang cap nhat -> AN ca 3 nut (khong bam chong duoc)', !d.cai && !d.tai && !d.kiem, JSON.stringify([d.cai, d.tai, d.kiem]))
  await day(m, { buoc: 'dang-tai', phanTram: 97, nguoiBam: true }); d = await doc2(m)
  kiem(l + ': 97% -> chu + thanh doi theo', /97%/.test(d.dong) && d.rong === '97%' && Math.abs(d.tiLe - 97) <= 2, d.dong + ' ' + d.tiLe)
  await day(m, { buoc: 'dang-cai', phanTram: 100, nguoiBam: true }); d = await doc2(m)
  kiem(l + ': dang cai -> "' + (vi ? 'Đang cài, app sẽ tự mở lại.' : 'Installing. The app will reopen by itself.') + '", khong nut nao', d.dong === (vi ? 'Đang cài, app sẽ tự mở lại.' : 'Installing. The app will reopen by itself.') && !d.cai && !d.tai && !d.kiem, JSON.stringify(d))
  kiem(l + ': cau "dang cai" khong bi cat', d.catDong.chu <= d.catDong.cho, JSON.stringify(d.catDong))
  kiem(l + ': khong lo ten buoc / ma loi trong luc chay', !/sha|hash|setup|\.exe|NSIS|tải|download/i.test(d.dong + d.ghi), d.dong)

  // C: hong -> cau nhe + nut Tai ve (cai tay) + Kiem tra ngay
  tt = coTuCai({ buoc: 'loi', loi: 'sai-ma-kiem', nguoiBam: true })
  tha({ ok: false, loi: 'sai-ma-kiem' }); await doi(250); d = await doc2(m)
  kiem(l + ': hong -> "' + (vi ? 'Chưa cập nhật được.' : 'Could not update.') + '" + goi y, KHONG lo ma loi', d.dong === (vi ? 'Chưa cập nhật được.' : 'Could not update.') && d.ghi.length > 10 && !/sai-ma|http-|ENOENT/.test(d.dong + d.ghi), JSON.stringify(d))
  kiem(l + ': hong -> hien nut Tai ve + Kiem tra ngay, an nut Cap nhat, an thanh %', d.tai && d.kiem && !d.cai && !d.thanh, JSON.stringify(d))
  kiem(l + ': hong -> cau goi y hien DU chu', d.ghiDu.du && d.ghiDu.dong >= 1, JSON.stringify(d.ghiDu))
  const mo0 = daMoLink
  await m.js(`document.getElementById('cn-tai').click()`); await doi(100)
  kiem(l + ': hong roi bam Tai ve -> mo trang tai (cai tay)', daMoLink === mo0 + 1)
  // Kiem tra ngay sau khi hong -> ve lai "Co ban moi" + nut Cap nhat (duoc thu lai)
  kqKiem = { ketQua: 'moi', trangThai: coTuCai({ buoc: 'nghi' }) }
  await m.js(`document.getElementById('cn-kiem').click()`); await doi(400); d = await doc2(m)
  kiem(l + ': Kiem tra ngay sau khi hong -> lai co nut Cap nhat, bam duoc', d.cai && !d.caiTat && !d.tai && /0\.12\.0/.test(d.dong), JSON.stringify(d))
  m.w.destroy(); await doi(300)

  // D: bam khi dang chup / quay -> cau rieng, nut con nguyen
  tt = coTuCai({ buoc: 'san-sang', phanTram: 100 })
  kqCai = async () => ({ ok: false, loi: 'ban' })
  m = await mo()
  await m.js(`document.getElementById('cn-cai').click()`); await doi(250); d = await doc2(m)
  kiem(l + ': dang chup / quay -> "' + (vi ? 'Đang chụp hoặc quay, thử lại sau.' : 'Capturing or recording, try again later.') + '", nut Cap nhat con do', d.ghi === (vi ? 'Đang chụp hoặc quay, thử lại sau.' : 'Capturing or recording, try again later.') && d.cai && !d.caiTat, JSON.stringify(d))
  m.w.destroy(); await doi(300)

  // E: mo Cai dat GIUA luc dang cap nhat (bam tu menu khay) -> thay ngay %
  tt = coTuCai({ buoc: 'dang-tai', phanTram: 61, nguoiBam: true })
  m = await mo(); d = await doc2(m)
  kiem(l + ': mo Cai dat giua luc dang cap nhat -> thay ngay 61% + thanh, khong nut', /61%/.test(d.dong) && d.thanh && d.rong === '61%' && !d.cai && !d.kiem, JSON.stringify(d))
  m.w.destroy(); await doi(300)

  // DOI CHUNG: cung ban moi do nhung KHONG tu cai duoc (Mac / JSON kieu cu) -> nut Tai ve nhu cu, khong co nut Cap nhat
  tt = coTuCai({ buoc: 'nghi' }, { tuCai: false, win: null, tai: taiMac({}) })
  m = await mo(); d = await doc2(m)
  kiem(l + ': DOI CHUNG: khong tu cai duoc -> nut Tai ve hien, nut Cap nhat an', d.tai && !d.cai && d.kiem && !d.thanh, JSON.stringify(d))
  m.w.destroy(); await doi(300)
  kqCai = null
}

app.whenReady().then(async () => {
  try { await chayNgonNgu('vi'); await chayNgonNgu('en'); await chayTuCai('vi'); await chayTuCai('en') } catch (e) { truot++; console.log('  TRUOT ngoai le: ' + (e && e.stack || e)) }
  console.log('\nTong: ' + dat + ' dat, ' + truot + ' truot')
  app.exit(truot ? 1 : 0)
})
