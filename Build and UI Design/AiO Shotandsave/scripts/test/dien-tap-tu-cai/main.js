'use strict'
/* APP THU cho bai dien tap `scripts/test/dien-tap-tu-cai.cjs` (13/11/2026). KHONG phai mot phan cua Shot & Save.
   Mot app Electron khong cua so, khong khay, khong phim tat. No noi `src/cap-nhat.js` + `src/cap-nhat-tai.js` THAT
   (bai dien tap chep 2 file do vao canh file nay) theo DUNG cach `src/main.js` noi (khoiTaoCapNhat), roi tu bam "Cap nhat".
   Cau hinh + nhat ky nam o <thu muc tam>/aio-dien-tap-tu-cai/ (ten co dinh de bai dien tap doc duoc);
   trang thai cap nhat + bo cai tai ve nam trong userData THAT cua app thu (duong dan co dau "&" nhu Shot & Save). */
const { app, net } = require('electron')
const fs = require('fs')
const path = require('path')
const os = require('os')
const { taoCapNhat } = require('./src/cap-nhat')
const { taoTuCai, goiBoCai } = require('./src/cap-nhat-tai')

const DIR = path.join(os.tmpdir(), 'aio-dien-tap-tu-cai')
const LOG = path.join(DIR, 'log.txt')
const ghiLog = (m) => { try { fs.appendFileSync(LOG, Date.now() + ' [' + app.getVersion() + '] ' + m + '\n') } catch (e) {} }
const coZone = (f) => { try { fs.statSync(f + ':Zone.Identifier'); return true } catch (e) { return false } }
const lietKe = (d) => { try { return fs.readdirSync(d) } catch (e) { return [] } }

app.on('window-all-closed', () => {})
if (!app.requestSingleInstanceLock()) {
  ghiLog('DA-CO-BAN-KHAC-DANG-CHAY -> thoat')
  app.quit()
} else {
  app.whenReady().then(async () => {
    let cfg = {}
    try { cfg = JSON.parse(fs.readFileSync(path.join(DIR, 'cau-hinh.json'), 'utf8')) } catch (e) {}
    const ud = app.getPath('userData')
    ghiLog('MO packaged=' + app.isPackaged + ' exe=' + JSON.stringify(process.execPath) + ' userData=' + JSON.stringify(ud) + ' argv=' + JSON.stringify(process.argv.slice(1)))
    const file = path.join(ud, 'cap-nhat.json')
    const thuMuc = path.join(ud, 'cap-nhat')
    const dangBan = () => false
    let tuCai = null
    const capNhat = taoCapNhat({
      fetch: (url, opt) => net.fetch(url, opt),
      phienBan: app.getVersion(), nenTang: process.platform, ghiLog,
      choTuCai: process.platform === 'win32' && app.isPackaged,
      doc: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { return null } },
      ghi: (st) => { fs.mkdirSync(ud, { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(st, null, 2)); fs.renameSync(file + '.tmp', file) },
      dangBan, link: cfg.link, chapNhanHttp: true, // CHI app thu moi nhan http://127.0.0.1; Shot & Save that chi nhan https
      khiDoi: () => {}, baoMot: () => {},
    })
    tuCai = taoTuCai({
      fetch: (url, opt) => net.fetch(url, opt), fs, crypto: require('crypto'),
      thuMuc, phienBan: app.getVersion(), ghiLog, dangBan, chapNhanHttp: true,
      layBan: () => {
        const tt = capNhat.trangThai()
        return tt.tuCai ? { phienBan: tt.phienBan, link: tt.link, kichThuoc: tt.win.kichThuoc, sha256: tt.win.sha256 } : null
      },
      chay: (exe, thamSo) => {
        ghiLog('GOI ' + JSON.stringify({ exe, thamSo, co: fs.statSync(exe).size, zone: coZone(exe) }))
        return goiBoCai(require('child_process').spawn, exe, thamSo)
      },
      thoat: () => { ghiLog('THOAT'); app.quit() },
      khiDoi: (tt, doiBuoc) => { if (doiBuoc) ghiLog('BUOC ' + tt.buoc + ' ' + tt.phanTram + '%') },
    })
    const lanTruoc = tuCai.donDep()
    ghiLog('LAN-TRUOC ' + JSON.stringify(lanTruoc) + ' conLai=' + JSON.stringify(lietKe(thuMuc)))
    if (cfg.tuDong && !lanTruoc) {
      const k = await capNhat.kiemTra({ ep: true, imLang: true })
      const tt = capNhat.trangThai()
      ghiLog('KIEM ' + k.ketQua + ' ' + JSON.stringify({ coBanMoi: tt.coBanMoi, phienBan: tt.phienBan, tuCai: tt.tuCai }))
      const r = await tuCai.cai()
      ghiLog('CAI ' + JSON.stringify(r) + ' conLai=' + JSON.stringify(lietKe(thuMuc)))
      if (!r.ok) setTimeout(() => { ghiLog('TU-THOAT'); app.quit() }, 1500)
    } else {
      // Song toi khi bo cai da dung bi xoa (app thu lai sau 15 giay vi luc mo lai bo cai con giu khoa file), toi da 50 giay
      const t0 = Date.now()
      const xem = setInterval(() => {
        const con = lietKe(thuMuc).filter((f) => f.endsWith('.exe'))
        const giay = Math.round((Date.now() - t0) / 1000)
        if (con.length && giay < 50) return
        clearInterval(xem)
        ghiLog('DON ' + (con.length ? 'CHUA-XONG' : 'XONG') + ' sau ' + giay + ' giay conLai=' + JSON.stringify(lietKe(thuMuc)))
        ghiLog('TU-THOAT'); app.quit()
      }, 1000)
    }
  })
}
