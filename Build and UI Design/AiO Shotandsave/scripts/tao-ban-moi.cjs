'use strict'
// Sinh file `ban-moi.json` (file app hoi moi 24 gio de biet co ban moi, xem dau src/cap-nhat.js) tu BO CAI THAT.
// Kich thuoc + sha256 duoc TINH tu file .exe, khong go tay: sai mot ky tu la app tu choi cai (dung y dinh).
//
// Dung:
//   node scripts/tao-ban-moi.cjs <bo cai .exe> --link-win <https://.../Setup-X.exe> [--link-mac <https://...dmg>]
//        [--vi "ghi chu tieng Viet"] [--en "English note"] [--ra <file json>] [--kiem-link]
//
//   --ra         noi ghi file (mac dinh: in ra man hinh, KHONG ghi gi)
//   --kiem-link  tai thu file tu --link-win, so kich thuoc + sha256 voi bo cai tren may. Chay buoc nay SAU khi da dua
//                bo cai len noi dat cong khai va TRUOC khi dang ban-moi.json: link sai / file len thieu thi biet ngay.
//
// So phien ban lay tu TEN file (AiO-Shot-and-Save-Setup-<phien ban>.exe). Ten khong dung mau -> dung, khong doan.
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

function loi(m) { console.error('LOI: ' + m); process.exit(1) }
const a = process.argv.slice(2)
const exe = a[0] && !a[0].startsWith('--') ? a[0] : null
const lay = (ten) => { const i = a.indexOf(ten); return i >= 0 && a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : null }
const co = (ten) => a.includes(ten)
if (!exe) loi('thieu duong dan bo cai .exe. Xem cach dung o dau file nay.')
if (!fs.existsSync(exe)) loi('khong thay file: ' + exe)
const m = /^AiO-Shot-and-Save-Setup-(\d{1,6}(?:\.\d{1,6}){1,3})\.exe$/.exec(path.basename(exe))
if (!m) loi('ten file khong dung mau AiO-Shot-and-Save-Setup-<phien ban>.exe: ' + path.basename(exe))
const linkWin = lay('--link-win')
if (!linkWin || !/^https:\/\//i.test(linkWin)) loi('thieu --link-win (phai la https://...)')
const linkMac = lay('--link-mac')
if (linkMac && !/^https:\/\//i.test(linkMac)) loi('--link-mac phai la https://...')

const buf = fs.readFileSync(exe)
const sha256 = crypto.createHash('sha256').update(buf).digest('hex')
const ban = {
  phienBan: m[1],
  linkWin,
  win: { kichThuoc: buf.length, sha256 },
}
if (linkMac) ban.linkMac = linkMac
ban.ghiChu = { vi: lay('--vi') || '', en: lay('--en') || '' }

// Tu kiem: dua chinh JSON vua sinh qua bo doc cua app. App khong doc duoc thi khong duoc phat hanh.
const { docBanMoi } = require('../src/cap-nhat.js')
const text = JSON.stringify(ban, null, 2) + '\n'
const r = docBanMoi(text, false)
if (!r.ok || !r.ban.win || r.ban.win.sha256 !== sha256 || r.ban.win.kichThuoc !== buf.length || r.ban.linkWin !== new URL(linkWin).href) loi('app KHONG doc duoc JSON vua sinh: ' + JSON.stringify(r))

async function kiemLink() {
  console.error('dang tai thu ' + linkWin + ' ...')
  const res = await fetch(linkWin, { redirect: 'follow' })
  if (res.status !== 200) loi('link tra ma ' + res.status + ' (can 200)')
  if (!/^https:/i.test(res.url)) loi('link chuyen huong sang dia chi khong phai https: ' + res.url)
  const h = crypto.createHash('sha256'); let n = 0
  for await (const khuc of res.body) { h.update(khuc); n += khuc.length }
  const ma = h.digest('hex')
  if (n !== buf.length || ma !== sha256) loi('file tren link KHAC bo cai tren may: link ' + n + ' byte ' + ma.slice(0, 12) + ', may ' + buf.length + ' byte ' + sha256.slice(0, 12))
  console.error('link dung: ' + n + ' byte, sha256 khop')
}

;(async () => {
  if (co('--kiem-link')) await kiemLink()
  const ra = lay('--ra')
  if (ra) { fs.writeFileSync(ra, text); console.error('da ghi ' + ra + ' (ban ' + ban.phienBan + ', ' + buf.length + ' byte)') }
  else process.stdout.write(text)
})().catch((e) => loi(e && e.message || String(e)))
