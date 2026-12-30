/*
  dung-thu.js - khach de lai email tren web -> nhan link tai ban DUNG THU 14 NGAY cua Shot & Save (30/12/2026).
  Anh chot 23/09: dung thu 14 ngay du tinh nang, tai phai qua buoc de lai EMAIL (khong hoi so dien thoai). 30/12: "mo tai dung thu luon di em".

  Luong: web POST { email, tin, ng, web2 } -> kiem email -> gui 2 thu qua Gmail (chung mat khau ung dung voi polar-webhook.js):
     1. thu cho KHACH: link tai + 3 buoc cai (khach xem bang dien thoai van co link de mo tren may tinh)
     2. thu GHI SO cho chinh hop thu cua minh: email, nuoc, co nhan tin moi khong, gio -> anh tim chu "[Dung thu]" trong Gmail la ra danh sach
  -> tra { url } de trang tai luon.
  Thu ghi so hong thi khach VAN duoc tai (khong bat khach chiu loi cua minh), loi nam trong nhat ky Vercel, khong in email.

  Chong pha: chi nhan tu trang cua minh (Origin), o bay web2, toi da 3 lan / email / ngay va 20 lan / IP / gio trong mot phien ham.
  Noi dung thu co dinh, khong chep lai chu nao nguoi gui go vao, nen khong dung ham nay de gui thu rac duoc.

  Bien moi truong: GMAIL_USER, GMAIL_APP_PASSWORD (bat buoc), REPLY_TO, MAIL_FROM_NAME (tuy chon).
  Doi ban moi: sua PHIEN_BAN + LINK_WIN duoi day. Bai thu: node scripts/thu-dung-thu.cjs (khong mang).
*/
'use strict'
const { guiSmtp } = require('./polar-webhook.js')

const PHIEN_BAN = '0.16.1'
const LINK_WIN = 'https://github.com/hadangtien0702-dot/AiO-Studio/releases/download/shotandsave-v' + PHIEN_BAN + '/AiO-Shot-and-Save-Setup-' + PHIEN_BAN + '.exe'
const WEB = 'https://aio-shotsave.vercel.app'
const NGUON = new Set([WEB, 'https://aioshotandsave.com', 'https://www.aioshotandsave.com'])
const TOI_DA_BYTE = 2048

function tra(res, code, obj) {
  res.statusCode = code
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(obj ? JSON.stringify(obj) : '')
}
function doc(req, hanMs) {
  return new Promise((resolve, reject) => {
    const c = []; let n = 0
    const t = setTimeout(() => reject(new Error('gui dang do')), hanMs)
    const xong = (ham, x) => { clearTimeout(t); ham(x) }
    req.on('data', (x) => { n += x.length; if (n > TOI_DA_BYTE) xong(reject, new Error('qua to')); else c.push(x) })
    req.on('end', () => xong(resolve, Buffer.concat(c)))
    req.on('error', (e) => xong(reject, e))
  })
}
/* Chi nhan email dang thuong. Khong cho dau cach, xuong dong, dau nhon: chuoi nay di thang vao lenh RCPT TO va dong To. */
function emailSach(s) {
  const e = typeof s === 'string' ? s.trim() : ''
  if (e.length < 6 || e.length > 200) return ''
  return /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/.test(e) && !e.includes('..') ? e.toLowerCase() : ''
}

function thuKhach(email, ng) {
  const L = ng === 'vi'
    ? { sub: 'Link tải Shot & Save, dùng thử 14 ngày', h: 'Link tải của bạn đây.', p: 'Dùng thử đủ mọi tính năng trong 14 ngày, không cần thẻ. Mở thư này trên máy Windows rồi bấm nút bên dưới.',
      nut: 'Tải cho Windows', b: ['Mở file vừa tải về.', 'Windows hỏi thì bấm "More info", rồi "Run anyway".', 'Bấm Ctrl + Shift + S để chụp tấm đầu tiên.'],
      c: 'Thấy hợp thì mua một lần $14.99, dùng trọn đời:', d: 'Cần giúp, bạn cứ trả lời thư này. Bạn nhận thư vì địa chỉ này vừa được nhập trên trang Shot & Save. Nếu không phải bạn, cứ bỏ qua.' }
    : { sub: 'Your Shot & Save download, free for 14 days', h: 'Here is your download.', p: 'Every feature is open for 14 days, no card needed. Open this email on your Windows PC and click the button below.',
      nut: 'Download for Windows', b: ['Open the file you downloaded.', 'If Windows asks, click "More info", then "Run anyway".', 'Press Ctrl + Shift + S to take your first shot.'],
      c: 'If you like it, it is $14.99 once, yours for life:', d: 'Need help? Just reply to this email. You got it because this address was entered on the Shot & Save site. If that was not you, ignore it.' }
  const x = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  const f = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
  const html = '<!DOCTYPE html><html lang="' + ng + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#f5f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background:#fff;border-radius:24px;' + f + ';color:#1d1d1f"><tr><td style="padding:36px 30px">' +
    '<p style="margin:0 0 18px;font-size:16px;font-weight:600"><img src="' + WEB + '/img/email/logo.png" width="24" height="22" alt="" style="vertical-align:middle;border:0"> &nbsp;Shot &amp; Save</p>' +
    '<h1 style="margin:0 0 10px;font-size:32px;line-height:1.12;letter-spacing:-.02em">' + x(L.h) + '</h1><p style="margin:0 0 22px;font-size:16px;line-height:1.55;color:#424245">' + x(L.p) + '</p>' +
    '<p style="margin:0 0 26px"><a href="' + LINK_WIN + '" style="display:inline-block;background:#F86820;border-radius:980px;padding:13px 28px;font-size:17px;font-weight:700;color:#fff;text-decoration:none">' + x(L.nut) + '</a></p>' +
    '<ol style="margin:0 0 24px;padding-left:22px;font-size:16px;line-height:1.7">' + L.b.map((s) => '<li>' + x(s) + '</li>').join('') + '</ol>' +
    '<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#424245">' + x(L.c) + ' <a href="' + WEB + '/#checkout" style="color:#b8501a">Shot &amp; Save</a></p>' +
    '<p style="margin:0;font-size:13px;line-height:1.55;color:#6e6e73">' + x(L.d) + '</p></td></tr></table></td></tr></table></body></html>'
  const text = [L.h, '', L.p, '', L.nut + ': ' + LINK_WIN, '', ...L.b.map((s, i) => (i + 1) + '. ' + s), '', L.c + ' ' + WEB + '/#checkout', '', L.d].join('\r\n')
  return { to: email, subject: L.sub, html, text }
}
function thuGhiSo(cfgUser, o) {
  const text = ['Email: ' + o.email, 'Nuoc: ' + o.nuoc, 'Nhan tin ve ban moi: ' + (o.tin ? 'CO' : 'KHONG'), 'Ngon ngu: ' + o.ng, 'Gio (VN): ' + o.gio, 'Ban: ' + PHIEN_BAN].join('\r\n')
  return { to: cfgUser, subject: '[Dung thu] ' + o.email + ' · ' + o.nuoc + (o.tin ? ' · nhan tin' : ''), text, html: '<pre style="font:14px/1.6 Consolas,monospace">' + text + '</pre>' }
}

function taoXuLy(tuy = {}) {
  const d = Object.assign({ env: process.env, now: () => Date.now(), guiSmtp, hanMs: 7000 }, tuy)
  const dem = new Map()   // khoa -> [moc gio]
  function qua(khoa, toiDa, trongMs) {
    const t = d.now(), a = (dem.get(khoa) || []).filter((x) => t - x < trongMs)
    if (a.length >= toiDa) { dem.set(khoa, a); return true }
    a.push(t); dem.set(khoa, a)
    if (dem.size > 5000) dem.delete(dem.keys().next().value)
    return false
  }
  return async function xuLy(req, res) {
    const goc = req.headers.origin || ''
    if (NGUON.has(goc)) { res.setHeader('Access-Control-Allow-Origin', goc); res.setHeader('Vary', 'Origin') }
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Max-Age', '86400')
      return tra(res, 204)
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return tra(res, 405, { loi: 'chi-nhan-post' }) }
    if (!NGUON.has(goc)) return tra(res, 403, { loi: 'sai-trang' })
    let b
    try { b = JSON.parse((await doc(req, 3000)).toString('utf8')) } catch (_) { return tra(res, 400, { loi: 'json-sai' }) }
    const email = emailSach(b && b.email)
    if (!email) return tra(res, 400, { loi: 'email-sai' })
    if (b.web2) return tra(res, 200, { url: LINK_WIN, daGui: false })   // o bay: may tu dien, khong gui gi
    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    if (qua('ip:' + ip, 20, 3600e3) || qua('em:' + email, 3, 86400e3)) return tra(res, 200, { url: LINK_WIN, daGui: false })
    const e = d.env, ng = b.ng === 'vi' ? 'vi' : 'en'
    if (!e.GMAIL_USER || !e.GMAIL_APP_PASSWORD) { console.error('thieu GMAIL_USER / GMAIL_APP_PASSWORD'); return tra(res, 200, { url: LINK_WIN, daGui: false }) }
    const cfg = { host: 'smtp.gmail.com', port: 465, user: e.GMAIL_USER, pass: e.GMAIL_APP_PASSWORD, ten: e.MAIL_FROM_NAME || 'AiO Studio', replyTo: e.REPLY_TO }
    const nuoc = /^[A-Z]{2}$/.test(req.headers['x-vercel-ip-country'] || '') ? req.headers['x-vercel-ip-country'] : '??'
    const gio = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(d.now()))
    const gui = (thu) => d.guiSmtp(cfg, thu, { timeoutMs: d.hanMs, hanMs: d.hanMs })
    const [k, s] = await Promise.allSettled([gui(thuKhach(email, ng)), gui(thuGhiSo(e.GMAIL_USER, { email, nuoc, tin: b.tin === true, ng, gio }))])
    if (k.status === 'rejected') console.error('dung-thu: thu khach hong: ' + (k.reason && k.reason.message))
    if (s.status === 'rejected') console.error('dung-thu: THU GHI SO HONG: ' + (s.reason && s.reason.message))
    console.log('dung-thu: ' + nuoc + ' ' + ng + ' khach ' + k.status + ' so ' + s.status)
    return tra(res, 200, { url: LINK_WIN, daGui: k.status === 'fulfilled' })
  }
}

module.exports = taoXuLy()
module.exports.taoXuLy = taoXuLy
module.exports.emailSach = emailSach
module.exports.LINK_WIN = LINK_WIN
module.exports.PHIEN_BAN = PHIEN_BAN
