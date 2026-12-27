/*
  polar-webhook.js - Polar bao "don da tra tien" (order.paid) -> gui THU CAM ON co ma ban quyen cho khach.
  Lap 16/10/2026 (anh Tien: thu "AiO Studio" co chuyen dong, KHONG dung n8n, gui qua Gmail + mat khau ung dung).

  Luong: Polar POST /api/polar-webhook -> kiem chu ky (Standard Webhooks) -> chi xu ly "order.paid"
         -> lay MA BAN QUYEN qua API Polar (ma khong nam trong su kien) -> dung mau thu (api/_mau-thu.js, sinh tu
         email/cam-on-mua.v3.*.html) -> gui qua smtp.gmail.com:465.
  Khong dung thu vien ngoai (de khong doi cach dung cua web tinh): tu noi SMTP bang node:tls.

  BIEN MOI TRUONG (dat trong Vercel, KHONG ghi vao repo):
    POLAR_WEBHOOK_SECRET   chuoi whsec_... Polar hien khi tao webhook
    POLAR_ACCESS_TOKEN     Organization Access Token, quyen customer_sessions:write (tim ma theo dung don) + license_keys:read (duong lui)
    GMAIL_USER             dia chi Gmail gui thu
    GMAIL_APP_PASSWORD     "mat khau ung dung" 16 ky tu cua Google (khong phai mat khau Gmail)
    MAIL_BCC               (tuy chon) dia chi nhan ban sao moi thu gui di, de anh tu theo doi
    DOWNLOAD_WIN_URL / DOWNLOAD_MAC_URL   (tuy chon) link nut Tai; mac dinh = cong khach cua Polar
    POLAR_ORG_ID           (tuy chon) mac dinh = to chuc aiostudio

  Ma tra ve: 200 xu ly xong hoac bo qua (khong phai order.paid); 401 sai chu ky; 405 khong phai POST;
  500 loi TAM THOI (chua thay ma, Gmail loi, thieu cau hinh) de Polar thu lai (toi da 10 lan cho mot su kien; 10 su kien hong lien tiep thi Polar tat endpoint).
  Polar cho toi da 10 giay. 28/12/2026: MOT han chung 8,5 giay tinh tu luc nhan cho ca tim ma lan gui thu (truoc day tim ma 6 giay va SMTP 8 giay tinh
  rieng: cong lai qua 10 giay, Polar coi la hong va gui lai du Gmail da nhan thu).

  ☠️ NHA CUA HAM NAY: thu muc `Website/aio-mail/` la MOT DU AN VERCEL RIENG (ten du an dat khi tao, root directory = Website/aio-mail).
  KHONG dat ham vao `Website/AiO ShotSave Web/`: Vercel dat ten ham theo duong dan tu goc repo, ten co dau cach bi tu choi
  (loi invalid_function_name, do 16/10/2026: "Website/AiO ShotSave Web/api/polar-webhook.js ... must not contain any space"),
  va lan do loi LAM HONG CA TRANG BAN HANG (moi lan dung sau do deu loi). Thu muc co ham phai KHONG co dau cach.
*/
'use strict'
const crypto = require('node:crypto')
const tls = require('node:tls')
const MAU = require('./_mau-thu.js')

const ORG_ID_MAC_DINH = '05f1edf9-2456-4d3f-8ff1-a824e433673e'
const ASSET_BASE = 'https://aio-shotsave.vercel.app/img/email'
const CONG_KHACH = 'https://polar.sh/aiostudio/portal'
const DA_GUI = new Set()   // webhook-id da gui (chi trong 1 phien chay cua ham, dung de chong gui trung khi Polar thu lai)

// ---------- chu ky (Standard Webhooks) ----------
// Webhook tao tu 08/09/2026: khoa = base64-giai-ma(phan sau "whsec_"). Webhook cu hon: khoa = byte UTF-8 cua ca chuoi. Thu ca hai.
function kiemChuKy(raw, h, secret, nowMs) {
  const id = h['webhook-id'], ts = h['webhook-timestamp'], sigs = h['webhook-signature']
  if (!id || !ts || !sigs || !secret) return false
  const t = Number(ts)
  if (!Number.isFinite(t) || Math.abs(nowMs / 1000 - t) > 300) return false
  const khoa = []
  if (secret.startsWith('whsec_')) khoa.push(Buffer.from(secret.slice(6), 'base64'))
  khoa.push(Buffer.from(secret, 'utf8'))
  const ky = Buffer.concat([Buffer.from(id + '.' + ts + '.', 'utf8'), raw])
  const ungVien = String(sigs).split(' ').map(s => s.split(',')).filter(p => p[0] === 'v1' && p[1]).map(p => Buffer.from(p[1], 'base64'))
  for (const k of khoa) {
    const mong = crypto.createHmac('sha256', k).update(ky).digest()
    for (const c of ungVien) if (c.length === mong.length && crypto.timingSafeEqual(c, mong)) return true
  }
  return false
}

// ---------- tim ma ban quyen qua API Polar ----------
// 28/12/2026 (soat): thu phai mang ma CUA CHINH DON NAY. Ban cu lay "ma moi nhat cua khach": khach mua hai lan sat nhau thi hai thu co the mang cung mot ma,
// ma moi ma chi dung duoc 1 may. Nay hoi quyen loi Polar da cap theo order_id. Danh sach ma cu chi con la duong lui khi khong tao duoc phien khach,
// va chi dung khi khop DUNG MOT ma (khong doan).
const API = 'https://api.polar.sh/v1'

/** Hoi Polar mot lan, tinh ca luc doc than tra loi vao han `het`. Nem loi khi khong 2xx (e.status) hoac qua han. */
async function hoi(d, url, opt, het) {
  const con = het - d.now()
  if (con <= 0) throw new Error('het gio truoc khi hoi Polar')
  const ac = new AbortController()
  let t
  const han = new Promise((_, rj) => { t = setTimeout(() => { ac.abort(); rj(new Error('Polar khong tra loi kip')) }, con) })
  const viec = (async () => {
    const r = await d.fetch(url, Object.assign({ signal: ac.signal }, opt))
    if (!r.ok) throw Object.assign(new Error('Polar API ' + r.status), { status: r.status })
    return r.json()
  })()
  viec.catch(() => {})
  try { return await Promise.race([viec, han]) } finally { clearTimeout(t) }
}

async function maTheoDon(order, d, phien, het) {
  const headers = { Authorization: 'Bearer ' + phien, Accept: 'application/json' }
  const u = new URL(API + '/customer-portal/benefit-grants/')
  u.searchParams.set('order_id', order.id)
  u.searchParams.set('type', 'license_keys')
  u.searchParams.set('limit', '100')
  const j = await hoi(d, u.toString(), { headers }, het)
  const g = (j.items || []).find(x => x && x.order_id === order.id && x.is_granted && !x.is_revoked && x.properties && x.properties.license_key_id)
  if (!g) return null   // Polar chua cap xong
  const k = await hoi(d, API + '/customer-portal/license-keys/' + encodeURIComponent(g.properties.license_key_id), { headers }, het)
  return k && k.key && k.status === 'granted' ? k.key : null
}

async function maDuyNhat(order, d, het) {
  const u = new URL(API + '/license-keys/')
  u.searchParams.set('organization_id', d.env.POLAR_ORG_ID || ORG_ID_MAC_DINH)
  u.searchParams.set('status', 'granted')
  u.searchParams.set('limit', '100')
  // Ma cua don nay luon duoc cap SAU khi don ra doi. Truoc 28/12 lay lui 10 phut: khach vua mua don truoc thi ma cua don truoc cung lot vao day.
  const tuLuc = Date.parse(order.created_at) - 2000
  const thay = new Set()
  let trang = 1, maxTrang = 1
  do {
    u.searchParams.set('page', String(trang))
    const j = await hoi(d, u.toString(), { headers: { Authorization: 'Bearer ' + d.env.POLAR_ACCESS_TOKEN, Accept: 'application/json' } }, het)
    maxTrang = (j.pagination && j.pagination.max_page) || 1
    for (const k of j.items || []) if (k.customer_id === order.customer_id && k.key && Date.parse(k.created_at) >= tuLuc) thay.add(k.key)
    trang++
  } while (trang <= maxTrang && trang <= 5)
  if (thay.size > 1) { console.error('order ' + order.id + ': khach co ' + thay.size + ' ma cung luc, khong doan'); return null }
  return thay.size ? [...thay][0] : null
}

async function timMa(order, d, het) {
  let phien = null, khongCoPhien = false
  for (;;) {
    if (!phien && !khongCoPhien) {
      try {
        const s = await hoi(d, API + '/customer-sessions/', {
          method: 'POST', headers: { Authorization: 'Bearer ' + d.env.POLAR_ACCESS_TOKEN, 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ customer_id: order.customer_id })
        }, het)
        phien = s && s.token
        if (!phien) khongCoPhien = true
      } catch (e) {
        if (!(e.status >= 400 && e.status < 500) || e.status === 429) throw e
        khongCoPhien = true   // token chua co quyen customer_sessions:write
        console.error('order ' + order.id + ': khong tao duoc phien khach (' + e.status + '), tim ma theo duong lui')
      }
    }
    const ma = phien ? await maTheoDon(order, d, phien, het) : await maDuyNhat(order, d, het)
    if (ma) return ma
    if (d.now() + d.choMs >= het) return null
    await d.sleep(d.choMs)
  }
}

// ---------- mau thu ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
function ngonNgu(order) {
  const q = order.billing_address && order.billing_address.country
  const q2 = order.customer && order.customer.billing_address && order.customer.billing_address.country
  return (q || q2) === 'VN' ? 'vi' : 'en'
}
function dinhDang(order, ng) {
  const so = (order.total_amount != null ? order.total_amount : order.net_amount || 0) / 100
  const gia = new Intl.NumberFormat('en-US', { style: 'currency', currency: String(order.currency || 'usd').toUpperCase() }).format(so)
  const ngay = ng === 'vi'
    ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(order.created_at))
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(order.created_at))
  return { gia, ngay }
}
function dungThu(order, ma, env) {
  const ng = ngonNgu(order)
  const { gia, ngay } = dinhDang(order, ng)
  const email = (order.customer && order.customer.email) || ''
  const win = env.DOWNLOAD_WIN_URL || CONG_KHACH, mac = env.DOWNLOAD_MAC_URL || CONG_KHACH
  const idNgan = String(order.id).replace(/-/g, '').slice(0, 8).toUpperCase()
  const dien = {
    asset_base: ASSET_BASE, customer_email: esc(email), license_key: esc(ma), order_id: esc(idNgan), order_date: esc(ngay),
    price: esc(gia), download_win: esc(win), download_mac: esc(mac)
  }
  let html = MAU[ng]
  for (const [k, v] of Object.entries(dien)) html = html.split('{{' + k + '}}').join(v)
  const chuaDien = html.match(/\{\{[a-z_]+\}\}/g)
  if (chuaDien) throw new Error('mau thu con o trong: ' + chuaDien.join(','))
  const L = ng === 'vi'
    ? { sub: 'Cảm ơn bạn! Mã bản quyền Shot & Save của bạn', t: ['Cảm ơn bạn đã mua Shot & Save.', 'Mã bản quyền của bạn:', 'Tải cho Windows:', 'Tải cho macOS:', 'Kích hoạt: mở app từ biểu tượng ở khay hệ thống, vào Cài đặt, thẻ Bản quyền, dán mã rồi bấm Kích hoạt.', 'Dùng trên 1 máy. Cập nhật miễn phí trọn đời. Hoàn tiền trong 14 ngày. Cần hỗ trợ, bạn cứ trả lời thư này.', 'Mã đơn'] }
    : { sub: 'Thank you! Your Shot & Save license key', t: ['Thank you for buying Shot & Save.', 'Your license key:', 'Download for Windows:', 'Download for macOS:', 'Activate: open the app from the system tray icon, go to Settings, the License tab, paste the key and click Activate.', 'Works on 1 computer. Free updates for life. 14-day refund. Need help? Just reply to this email.', 'Order'] }
  let text = [L.t[0], '', L.t[1], ma, '', L.t[2] + ' ' + win, L.t[3] + ' ' + mac, '', L.t[4], '', L.t[5], '', L.t[6] + ' ' + idNgan + ' · ' + ngay].join('\r\n')
  // 07/11: ban that cung 1 may (anh chot "mot ma la mot may"); giu nhanh Tester cho thu cu con chu 2 may.
  if (/tester/i.test((order.product && order.product.name) || '')) {
    html = html.split('2 máy').join('1 máy').split('2 computers').join('1 computer')
    text = text.split('2 máy').join('1 máy').split('2 computers').join('1 computer')
  }
  return { to: email, subject: L.sub, html, text }
}

// ---------- SMTP toi thieu (TLS ngam dinh, cong 465) ----------
function mimeThu({ from, to, replyTo, subject, html, text, ten, maThu }) {
  const bien = '=_aio_' + crypto.randomBytes(12).toString('hex')
  const b64 = s => Buffer.from(s, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n')
  const tieuDe = '=?UTF-8?B?' + Buffer.from(subject, 'utf8').toString('base64') + '?='
  const dau = [
    'From: "' + ten + '" <' + from + '>', 'To: <' + to + '>', 'Reply-To: <' + (replyTo || from) + '>',
    'Subject: ' + tieuDe, 'Date: ' + new Date().toUTCString(), 'Message-ID: <' + (maThu || crypto.randomBytes(12).toString('hex')) + '@' + from.split('@')[1] + '>',
    'MIME-Version: 1.0', 'Content-Type: multipart/alternative; boundary="' + bien + '"'
  ].join('\r\n')
  const phan = t => '--' + bien + '\r\nContent-Type: ' + t[0] + '; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + b64(t[1]) + '\r\n'
  return dau + '\r\n\r\n' + phan(['text/plain', text]) + phan(['text/html', html]) + '--' + bien + '--\r\n'
}
function guiSmtp(cfg, thu, tuy = {}) {
  const connect = tuy.connect || tls.connect
  const msg = mimeThu({ from: cfg.user, to: thu.to, replyTo: cfg.replyTo, subject: thu.subject, html: thu.html, text: thu.text, ten: cfg.ten, maThu: thu.maThu })
  const nguoiNhan = [thu.to].concat(cfg.bcc ? [cfg.bcc] : [])
  return new Promise((resolve, reject) => {
    const sock = connect(Object.assign({ host: cfg.host, port: cfg.port, servername: cfg.host }, cfg.tls || {}))
    let buf = '', cur = [], xong = false
    const hang = [], cho = []
    let han = null   // han TUYET DOI cua ca lan gui (timeoutMs chi tinh luc duong truyen im lang)
    const chet = e => { if (!xong) { xong = true; clearTimeout(han); try { sock.destroy() } catch (_) {} reject(e) } }
    if (tuy.hanMs) han = setTimeout(() => chet(new Error('SMTP qua han')), tuy.hanMs)
    sock.setTimeout(tuy.timeoutMs || 8000, () => chet(new Error('SMTP het gio')))
    sock.on('error', chet)
    sock.on('close', () => { if (!xong) chet(new Error('SMTP dong ket noi som')) })
    sock.on('data', d => {
      buf += d.toString('utf8')
      let i
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const dong = buf.slice(0, i); buf = buf.slice(i + 2); cur.push(dong)
        if (/^\d{3} /.test(dong) || /^\d{3}$/.test(dong)) {
          const r = { code: Number(dong.slice(0, 3)), text: cur.join('\n') }; cur = []
          if (cho.length) cho.shift()(r); else hang.push(r)
        }
      }
    })
    const doc = () => new Promise(r => { if (hang.length) r(hang.shift()); else cho.push(r) })
    const lenh = async (l, ok) => {
      if (l !== null) sock.write(l + '\r\n')
      const r = await doc()
      if (!ok.includes(r.code)) throw new Error('SMTP ' + r.code + ' ' + r.text.slice(0, 160))
      return r
    }
    ;(async () => {
      await lenh(null, [220])
      await lenh('EHLO aio-shotsave.vercel.app', [250])
      await lenh('AUTH PLAIN ' + Buffer.from('\u0000' + cfg.user + '\u0000' + cfg.pass, 'utf8').toString('base64'), [235])
      await lenh('MAIL FROM:<' + cfg.user + '>', [250])
      for (const n of nguoiNhan) await lenh('RCPT TO:<' + n + '>', [250, 251])
      await lenh('DATA', [354])
      await lenh(msg.replace(/\r\n\./g, '\r\n..') + '\r\n.', [250])
      try { sock.write('QUIT\r\n') } catch (_) {}
      xong = true; clearTimeout(han); sock.end(); resolve()
    })().catch(chet)
  })
}

// ---------- xu ly ----------
function doc(req, hanMs) {   // co han + tran 1 MB: ben gui giu ket noi khong gui het thi khong treo ham
  return new Promise((resolve, reject) => {
    const c = []; let n = 0
    const t = setTimeout(() => reject(new Error('gui dang do')), hanMs)
    const xong = (ham, x) => { clearTimeout(t); ham(x) }
    req.on('data', x => { n += x.length; if (n > 1048576) xong(reject, new Error('qua to')); else c.push(x) })
    req.on('end', () => xong(resolve, Buffer.concat(c)))
    req.on('error', e => xong(reject, e))
  })
}
function tra(res, code, obj) { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)) }

function taoXuLy(tuy = {}) {
  const d = Object.assign({
    env: process.env, fetch: (...a) => fetch(...a), now: () => Date.now(), sleep: ms => new Promise(r => setTimeout(r, ms)),
    tongMs: 8500, docMs: 2000, nganSachMs: 5500, deSmtpMs: 3000, choMs: 1500, guiSmtp
  }, tuy)
  return async function xuLy(req, res) {
    const het = d.now() + d.tongMs
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return tra(res, 405, { loi: 'chi nhan POST' }) }
    let raw
    try { raw = await doc(req, d.docMs) } catch (err) { return tra(res, 408, { loi: 'khong doc duoc yeu cau' }) }
    const e = d.env
    if (!kiemChuKy(raw, req.headers, e.POLAR_WEBHOOK_SECRET || '', d.now())) return tra(res, 401, { loi: 'sai chu ky' })
    let ev
    try { ev = JSON.parse(raw.toString('utf8')) } catch (_) { return tra(res, 400, { loi: 'khong doc duoc JSON' }) }
    if (ev.type !== 'order.paid') return tra(res, 200, { boQua: ev.type })
    const wid = req.headers['webhook-id']
    if (DA_GUI.has(wid)) return tra(res, 200, { trung: true })
    const order = ev.data || {}
    const email = order.customer && order.customer.email
    if (!email) { console.log('order.paid ' + order.id + ' khong co email khach, bo qua'); return tra(res, 200, { boQua: 'khong co email' }) }
    for (const k of ['POLAR_ACCESS_TOKEN', 'GMAIL_USER', 'GMAIL_APP_PASSWORD']) {
      if (!e[k]) { console.error('thieu bien moi truong ' + k); return tra(res, 500, { loi: 'thieu cau hinh' }) }
    }
    try {
      const ma = await timMa(order, d, Math.min(d.now() + d.nganSachMs, het - d.deSmtpMs))
      if (!ma) { console.error('order ' + order.id + ': chua thay ma ban quyen, de Polar thu lai'); return tra(res, 500, { loi: 'chua co ma' }) }
      const thu = dungThu(order, ma, e)
      // Cung don + cung ngay = cung Message-ID: Gmail da nhan ma minh khong kip tra loi Polar thi lan gui lai mang dung ma thu cu (hop thu nhan ra la mot thu).
      thu.maThu = 'aio-' + String(order.id).replace(/[^A-Za-z0-9]/g, '') + '-' + new Date(d.now()).toISOString().slice(0, 10).replace(/-/g, '')
      const con = Math.max(500, het - d.now())
      await d.guiSmtp({ host: 'smtp.gmail.com', port: 465, user: e.GMAIL_USER, pass: e.GMAIL_APP_PASSWORD, ten: e.MAIL_FROM_NAME || 'AiO Studio', bcc: e.MAIL_BCC, replyTo: e.REPLY_TO }, thu, { timeoutMs: con, hanMs: con })
      DA_GUI.add(wid)
      console.log('order ' + order.id + ': da gui thu (' + ngonNgu(order) + ')')
      return tra(res, 200, { daGui: true })
    } catch (err) {
      console.error('order ' + order.id + ': loi ' + (err && err.message))
      return tra(res, 500, { loi: 'tam thoi' })
    }
  }
}

module.exports = taoXuLy()
module.exports.taoXuLy = taoXuLy
module.exports.kiemChuKy = kiemChuKy
module.exports.guiSmtp = guiSmtp
module.exports.dungThu = dungThu
module.exports.mimeThu = mimeThu
