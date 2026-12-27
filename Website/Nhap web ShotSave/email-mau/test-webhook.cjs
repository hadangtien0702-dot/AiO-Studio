// Bai thu cua api/polar-webhook.js. Khong mang, khong Gmail that: Polar + Gmail deu gia. Chay: node test-webhook.cjs
// Doi chung chu ky bang thu vien CHUAN "standardwebhooks" (cai o scratchpad/sw-check neu co; khong co thi bo qua muc doi chung).
const path = require('path'), crypto = require('crypto'), tls = require('tls'), fs = require('fs'), cp = require('child_process'), os = require('os')
const { Readable } = require('stream')
const hook = require(path.join(__dirname, '..', '..', 'aio-mail', 'api', 'polar-webhook.js'))
let dat = 0, hong = 0
const t = (ten, dk, ct) => { if (dk) { dat++; console.log('  DAT   ' + ten) } else { hong++; console.log('  HONG  ' + ten + (ct ? '  -> ' + ct : '')) } }

let SW = null
for (const p of [process.env.SW_LIB, 'C:/Users/hadan/AppData/Local/Temp/claude/D--Production-AiO-Studio/6f9562f2-a023-4de3-aead-8f5e0d584969/scratchpad/sw-check/node_modules/standardwebhooks']) {
  if (!p) continue
  try { SW = require(p).Webhook; break } catch (_) {}
}

const KHOA = 'AIOSS-7K2P-9QM4-X8TD-3WNB'
const bay = () => Math.floor(Date.now() / 1000)
function ky(secret, id, ts, body) {
  const k = secret.startsWith('whsec_') ? Buffer.from(secret.slice(6), 'base64') : Buffer.from(secret, 'utf8')
  return 'v1,' + crypto.createHmac('sha256', k).update(id + '.' + ts + '.' + body).digest('base64')
}
function order(tuy = {}) {
  return Object.assign({
    id: '7f1c2a9e-0000-4000-8000-123456789abc', created_at: new Date().toISOString(), customer_id: 'cus-1',
    customer: { email: 'khach@example.com', name: 'Khach' }, total_amount: 1499, net_amount: 1499, currency: 'usd',
    billing_address: { country: 'VN' }
  }, tuy)
}
function req(body, h, method = 'POST') { const r = Readable.from([Buffer.from(body)]); r.method = method; r.headers = h; return r }
function res() { return { statusCode: 0, h: {}, body: '', setHeader(k, v) { this.h[k] = v }, end(b) { this.body = b } } }
function ghep(secret, ev, id, ts) {
  const body = JSON.stringify(ev)
  return { body, h: { 'webhook-id': id, 'webhook-timestamp': String(ts), 'webhook-signature': ky(secret, id, ts, body) } }
}
function khoKey(items) { return async () => ({ ok: true, json: async () => ({ items, pagination: { max_page: 1 } }) }) }
const mauMa = (o = {}) => Object.assign({ customer_id: 'cus-1', key: KHOA, status: 'granted', created_at: new Date().toISOString() }, o)

;(async () => {
  const SEC = 'whsec_' + crypto.randomBytes(32).toString('base64')
  const ENV = { POLAR_WEBHOOK_SECRET: SEC, POLAR_ACCESS_TOKEN: 'oat_test', GMAIL_USER: 'gui@example.com', GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop', MAIL_BCC: 'toi@example.com' }
  let n = 0

  console.log('1. Chu ky')
  const b1 = JSON.stringify({ a: 1 }), id1 = 'msg_1', ts1 = bay()
  t('chu ky dung (cach moi) duoc nhan', hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': ky(SEC, id1, ts1, b1) }, SEC, Date.now()))
  t('chu ky sai bi tu choi', !hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': ky(SEC, id1, ts1, b1 + 'x') }, SEC, Date.now()))
  t('noi dung bi sua 1 ky tu bi tu choi', !hook.kiemChuKy(Buffer.from(b1 + ' '), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': ky(SEC, id1, ts1, b1) }, SEC, Date.now()))
  t('moc thoi gian cu 10 phut bi tu choi', !hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1 - 600), 'webhook-signature': ky(SEC, id1, ts1 - 600, b1) }, SEC, Date.now()))
  t('thieu header bi tu choi', !hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1 }, SEC, Date.now()))
  t('nhieu chu ky (v1,a v1,b) chi can 1 dung', hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': 'v1,AAAA ' + ky(SEC, id1, ts1, b1) }, SEC, Date.now()))
  const SEC_CU = 'whsec_' + crypto.randomBytes(16).toString('hex')   // webhook cu: khoa = byte UTF-8 cua ca chuoi
  t('webhook cu (khoa UTF-8 ca chuoi) van duoc nhan', hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': ky(SEC_CU, id1, ts1, b1) }, SEC_CU, Date.now()))
  if (SW) {
    const w = new SW(SEC), sig = w.sign(id1, new Date(ts1 * 1000), b1)
    t('DOI CHUNG: chu ky do thu vien chuan ky thi ham cua minh nhan', hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': sig }, SEC, Date.now()))
    let thuVienNhan = true
    try { w.verify(b1, { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': ky(SEC, id1, ts1, b1) }) } catch (e) { thuVienNhan = false }
    t('DOI CHUNG: thu vien chuan nhan chu ky do ham cua minh tinh', thuVienNhan)
    const wCu = new SW(Buffer.from(SEC_CU, 'utf8').toString('base64')), sigCu = wCu.sign(id1, new Date(ts1 * 1000), b1)
    t('DOI CHUNG: cach cu theo tai lieu Polar (base64 ca chuoi) cung nhan', hook.kiemChuKy(Buffer.from(b1), { 'webhook-id': id1, 'webhook-timestamp': String(ts1), 'webhook-signature': sigCu }, SEC_CU, Date.now()))
  } else console.log('  (bo qua doi chung: khong co thu vien standardwebhooks)')

  console.log('2. Xu ly don hang')
  async function chay(ev, tuy = {}, wid) {
    const gui = []; let lanFetch = 0
    const id = wid || ('msg_' + (++n)), ts = bay()
    const { body, h } = ghep(tuy.secret || SEC, ev, id, ts)
    const d = Object.assign({
      env: ENV, now: () => Date.now(), sleep: ms => new Promise(r => setTimeout(r, ms)), nganSachMs: 300, choMs: 10,
      fetch: async (u, o) => { lanFetch++; return (tuy.fetch || khoKey([mauMa()]))(u, o) },
      guiSmtp: async (cfg, thu) => { if (tuy.smtpLoi) throw new Error('SMTP 535 gia'); gui.push({ cfg, thu }) }
    }, tuy.d || {})
    const r = res(); await hook.taoXuLy(d)(req(body, h, tuy.method || 'POST'), r)
    return { r, gui, lanFetch, code: r.statusCode }
  }
  let k = await chay({ type: 'order.paid', data: order() })
  t('don hop le -> 200 + gui dung 1 thu', k.code === 200 && k.gui.length === 1, k.code + ' ' + k.r.body)
  const th = k.gui[0] && k.gui[0].thu
  t('thu gui dung dia chi khach', th && th.to === 'khach@example.com')
  t('khach o Viet Nam -> thu tieng Viet', th && /^Cảm ơn bạn/.test(th.subject), th && th.subject)
  t('ma ban quyen nam trong thu (HTML)', th && th.html.includes(KHOA))
  t('ma ban quyen nam trong thu (ban chu)', th && th.text.includes(KHOA))
  t('thu khong con o trong {{...}}', th && !/\{\{[a-z_]+\}\}/.test(th.html))
  t('anh tro toi dia chi cong khai tren web', th && th.html.includes('https://aio-shotsave.vercel.app/img/email/hero-stack.gif') && th.html.includes('https://aio-shotsave.vercel.app/img/email/kich-hoat-vi.gif'))
  t('gia hien $14.99', th && th.html.includes('$14.99'))
  t('ngay don theo gio Viet Nam dd/mm/yyyy', th && /\d{2}\/\d{2}\/\d{4}/.test(th.html.slice(th.html.indexOf('Mã đơn'))), '')
  t('nut tai tro toi cong khach Polar mac dinh', th && th.html.includes('href="https://polar.sh/aiostudio/portal"'))
  t('ban chep (BCC) truyen cho tang gui', k.gui[0] && k.gui[0].cfg.bcc === 'toi@example.com')
  k = await chay({ type: 'order.paid', data: order({ billing_address: { country: 'US' }, total_amount: 0, net_amount: 0 }) })
  t('khach nuoc ngoai -> thu tieng Anh + anh kich hoat ban en', k.gui[0] && /^Thank you!/.test(k.gui[0].thu.subject) && k.gui[0].thu.html.includes('kich-hoat-en.gif'), k.gui[0] && k.gui[0].thu.subject)
  t('don 0 dong hien $0.00', k.gui[0] && k.gui[0].thu.html.includes('$0.00'))
  k = await chay({ type: 'order.paid', data: order({ customer: { email: 'a"<b>@x.com' } }) })
  t('email la co dau nhay / < > duoc thoat trong HTML', k.gui[0] && !k.gui[0].thu.html.includes('a"<b>@x.com') && k.gui[0].thu.html.includes('a&quot;&lt;b&gt;@x.com'))

  k = await chay({ type: 'order.paid', data: order({ product: { name: 'AiO Shot & Save Tester' } }) })
  t('don san pham Tester -> thu ghi 1 may (HTML + ban chu), khong con 2 may', k.gui[0] && k.gui[0].thu.html.includes('Dùng trên 1 máy') && !k.gui[0].thu.html.includes('2 máy') && k.gui[0].thu.text.includes('1 máy') && !k.gui[0].thu.text.includes('2 máy'))
  k = await chay({ type: 'order.paid', data: order({ product: { name: 'AiO Shot & Save' }, billing_address: { country: 'US' } }) })
  t('don san pham ban that -> ghi 1 may (anh chot 07/11: mot ma la mot may)', k.gui[0] && k.gui[0].thu.html.includes('Works on 1 computer') && !k.gui[0].thu.html.includes('2 computers'))
  k = await chay({ type: 'order.paid', data: order({ product: { name: 'aio shot & save TESTER' }, billing_address: { country: 'US' } }) })
  t('Tester tieng Anh -> Works on 1 computer', k.gui[0] && k.gui[0].thu.html.includes('Works on 1 computer') && !k.gui[0].thu.html.includes('2 computers'))
  k = await chay({ type: 'order.created', data: order() })
  t('su kien khac order.paid -> 200, khong goi API, khong gui', k.code === 200 && k.gui.length === 0 && k.lanFetch === 0)
  k = await chay({ type: 'order.paid', data: order() }, { secret: 'whsec_' + crypto.randomBytes(32).toString('base64') })
  t('sai chu ky -> 401, khong goi API, khong gui', k.code === 401 && k.gui.length === 0 && k.lanFetch === 0)
  k = await chay({ type: 'order.paid', data: order() }, { method: 'GET' })
  t('khong phai POST -> 405', k.code === 405)
  k = await chay({ type: 'order.paid', data: order({ customer: { email: null } }) })
  t('don khong co email -> 200, khong gui, khong ket Polar thu lai', k.code === 200 && k.gui.length === 0)

  let lan = 0
  k = await chay({ type: 'order.paid', data: order() }, { fetch: async () => ({ ok: true, json: async () => ({ items: ++lan < 3 ? [] : [mauMa()], pagination: { max_page: 1 } }) }), d: { nganSachMs: 2000 } })
  t('duong lui: ma tao cham (chua co ngay lan hoi dau) van lay duoc va gui', k.code === 200 && k.gui.length === 1 && lan === 3, 'code=' + k.code + ' lan=' + lan)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([]) })
  t('khong bao gio thay ma -> 500 (de Polar thu lai), khong gui', k.code === 500 && k.gui.length === 0)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([mauMa({ customer_id: 'cus-KHAC' })]) })
  t('chi co ma cua KHACH KHAC -> khong gui nham, 500', k.code === 500 && k.gui.length === 0)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([mauMa({ created_at: new Date(Date.now() - 3600e3).toISOString() })]) })
  t('ma cu hon don 1 gio (cua lan mua truoc) khong lay nham, 500', k.code === 500 && k.gui.length === 0)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([mauMa({ key: 'AIOSS-CU', created_at: new Date(Date.now() - 60e3).toISOString() }), mauMa({ key: 'AIOSS-MOI' })]) })
  t('duong lui: ma cap TRUOC khi don nay ra doi 1 phut (cua don truoc) bi bo, lay dung ma cua don nay', k.gui[0] && k.gui[0].thu.text.includes('AIOSS-MOI') && !k.gui[0].thu.text.includes('AIOSS-CU'), k.code + ' gui ' + k.gui.length)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([mauMa({ key: 'AIOSS-CU', created_at: new Date(Date.now() - 60e3).toISOString() })]) })
  t('duong lui: ma cua don nay chua cap, chi co ma cua don truoc 1 phut -> KHONG gui nham, 500', k.code === 500 && k.gui.length === 0, k.code + ' gui ' + k.gui.length)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: khoKey([mauMa({ key: 'AIOSS-1' }), mauMa({ key: 'AIOSS-2' })]) })
  t('duong lui: hai ma cap cung luc -> KHONG doan, 500 (truoc 28/12: lay cai moi nhat)', k.code === 500 && k.gui.length === 0, k.code + ' gui ' + k.gui.length)
  {
    const r0 = Readable.from([Buffer.from('{"a":')]); const treo = new Readable({ read() {} }); treo.push(Buffer.from('{"type":')); treo.method = 'POST'; treo.headers = {}
    const luc0 = Date.now(), rr = res(); await hook.taoXuLy({ env: ENV, docMs: 200 })(treo, rr); r0.destroy(); treo.destroy()
    t('ben gui giu ket noi khong gui het than -> tra 408 dung han, khong treo', rr.statusCode === 408 && Date.now() - luc0 < 1000, rr.statusCode + ' ' + (Date.now() - luc0) + ' ms')
  }

  // 28/12/2026: Polar gia day du (phien khach + quyen loi theo don + ma theo id)
  const polar = (o) => async (u, opt) => {
    const j = (s, b) => ({ ok: s < 400, status: s, json: async () => b })
    const url = new URL(u)
    if (url.pathname === '/v1/customer-sessions/') {
      if (o.phienLoi) return j(o.phienLoi, {})
      return opt.method === 'POST' && JSON.parse(opt.body).customer_id === 'cus-1' && opt.headers.Authorization === 'Bearer oat_test' ? j(201, { token: 'phien-1' }) : j(401, {})
    }
    if (url.pathname === '/v1/customer-portal/benefit-grants/') {
      if (opt.headers.Authorization !== 'Bearer phien-1') return j(401, {})
      const ds = o.cap.filter((x) => x.order_id === url.searchParams.get('order_id'))
      return j(200, { items: ds.map((x) => ({ order_id: x.order_id, is_granted: !x.chua, is_revoked: !!x.thuHoi, properties: { license_key_id: x.kid } })), pagination: { max_page: 1 } })
    }
    const m = /^\/v1\/customer-portal\/license-keys\/([^/]+)$/.exec(url.pathname)
    if (m) { const x = o.cap.find((y) => y.kid === m[1]); return x && opt.headers.Authorization === 'Bearer phien-1' ? j(200, { id: x.kid, key: x.key, status: 'granted' }) : j(404, {}) }
    if (url.pathname === '/v1/license-keys/') return j(200, { items: o.cap.map((x) => mauMa({ key: x.key })), pagination: { max_page: 1 } })
    return j(500, {})
  }
  const A = '7f1c2a9e-0000-4000-8000-00000000000a', B = '7f1c2a9e-0000-4000-8000-00000000000b'
  const cap = [{ order_id: A, kid: 'k-a', key: 'AIOSS-CUA-A' }, { order_id: B, kid: 'k-b', key: 'AIOSS-CUA-B' }]
  const kA = await chay({ type: 'order.paid', data: order({ id: A }) }, { fetch: polar({ cap }) })
  const kB = await chay({ type: 'order.paid', data: order({ id: B }) }, { fetch: polar({ cap }) })
  t('hai don sat nhau cua cung khach: thu nao mang dung ma cua don do', kA.gui[0] && kB.gui[0] && kA.gui[0].thu.text.includes('AIOSS-CUA-A') && !kA.gui[0].thu.text.includes('AIOSS-CUA-B') && kB.gui[0].thu.text.includes('AIOSS-CUA-B') && !kB.gui[0].thu.text.includes('AIOSS-CUA-A'))
  k = await chay({ type: 'order.paid', data: order({ id: B }) }, { fetch: polar({ cap: [cap[0], Object.assign({ chua: true }, cap[1])] }) })
  t('ma cua don nay chua cap xong -> 500 cho lan sau, KHONG gui nham ma cua don truoc', k.code === 500 && k.gui.length === 0, k.code + ' gui ' + k.gui.length)
  k = await chay({ type: 'order.paid', data: order({ id: A }) }, { fetch: polar({ cap: [cap[0]], phienLoi: 403 }) })
  t('token thieu quyen tao phien khach -> di duong lui, van gui dung ma duy nhat', k.code === 200 && k.gui[0].thu.text.includes('AIOSS-CUA-A'), k.code)
  let t0 = Date.now()
  k = await chay({ type: 'order.paid', data: order() }, { fetch: () => new Promise(() => {}), d: { tongMs: 500, nganSachMs: 300, deSmtpMs: 100 } })
  t('Polar khong tra loi -> dung han, tra 500 (khong treo qua 10 giay)', k.code === 500 && Date.now() - t0 < 1500, (Date.now() - t0) + ' ms')
  t0 = Date.now()
  k = await chay({ type: 'order.paid', data: order() }, { fetch: async () => ({ ok: true, json: () => new Promise(() => {}) }), d: { tongMs: 500, nganSachMs: 300, deSmtpMs: 100 } })
  t('Polar tra dau roi dung giua than -> dung han, tra 500', k.code === 500 && Date.now() - t0 < 1500, (Date.now() - t0) + ' ms')
  let hanNhan = null
  k = await chay({ type: 'order.paid', data: order({ id: A }) }, { fetch: polar({ cap }), d: { tongMs: 2000, deSmtpMs: 500, guiSmtp: async (c, th2, tuy) => { hanNhan = tuy } } })
  t('phan gui thu nhan dung thoi gian CON LAI cua han chung', k.code === 200 && hanNhan && hanNhan.hanMs > 0 && hanNhan.hanMs <= 2000, JSON.stringify(hanNhan))
  const maThu = (x) => (/Message-ID: <([^>]+)>/.exec(hook.mimeThu(Object.assign({ from: 'gui@example.com', to: 'a@b.c', ten: 'x' }, x))) || [])[1]
  t('cung don + cung ngay -> cung Message-ID; khong co don thi ngau nhien', kA.gui[0].thu.maThu && maThu(kA.gui[0].thu) === maThu(kA.gui[0].thu) && kA.gui[0].thu.maThu !== kB.gui[0].thu.maThu && maThu({ subject: '', html: '', text: '' }) !== maThu({ subject: '', html: '', text: '' }), kA.gui[0].thu.maThu)
  k = await chay({ type: 'order.paid', data: order() }, { fetch: async () => ({ ok: false, status: 401, json: async () => ({}) }) })
  t('Polar tu choi token (401) -> 500, khong gui', k.code === 500 && k.gui.length === 0)
  k = await chay({ type: 'order.paid', data: order() }, { smtpLoi: true })
  t('Gmail loi -> 500 (Polar thu lai), khong bao da gui', k.code === 500)
  const k1 = await chay({ type: 'order.paid', data: order() }, {}, 'msg_trung')
  const k2 = await chay({ type: 'order.paid', data: order() }, {}, 'msg_trung')
  t('Polar gui lai cung webhook-id -> chi gui 1 thu', k1.gui.length === 1 && k2.gui.length === 0 && k2.code === 200)
  for (const thieu of ['POLAR_ACCESS_TOKEN', 'GMAIL_USER', 'GMAIL_APP_PASSWORD']) {
    const e2 = Object.assign({}, ENV); delete e2[thieu]
    k = await chay({ type: 'order.paid', data: order() }, { d: { env: e2 } })
    t('thieu ' + thieu + ' -> 500, khong gui, khong goi API', k.code === 500 && k.gui.length === 0 && k.lanFetch === 0)
  }

  console.log('3. Noi SMTP that voi may chu gia co TLS')
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'smtp-'))
  cp.execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(tam, 'k.pem'), '-out', path.join(tam, 'c.pem'), '-days', '1', '-subj', '/CN=127.0.0.1'], { stdio: 'ignore' })
  const nhat = []
  const srv = tls.createServer({ key: fs.readFileSync(path.join(tam, 'k.pem')), cert: fs.readFileSync(path.join(tam, 'c.pem')) }, s => {
    let buf = '', data = null
    s.write('220 gia ESMTP\r\n')
    s.on('data', d => {
      buf += d.toString('utf8')
      for (;;) {
        if (data !== null) { const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return; nhat.push(['NOIDUNG', buf.slice(0, i)]); buf = buf.slice(i + 5); data = null; s.write('250 OK queued\r\n'); continue }
        const i = buf.indexOf('\r\n'); if (i < 0) return
        const l = buf.slice(0, i); buf = buf.slice(i + 2); nhat.push([l.split(' ')[0], l])
        if (/^EHLO/.test(l)) s.write('250-gia\r\n250 AUTH PLAIN\r\n')
        else if (/^AUTH/.test(l)) s.write('235 2.7.0 OK\r\n')
        else if (/^MAIL|^RCPT/.test(l)) s.write('250 OK\r\n')
        else if (/^DATA/.test(l)) { s.write('354 go\r\n'); data = '' }
        else if (/^QUIT/.test(l)) { s.write('221 bye\r\n'); s.end() }
      }
    })
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const cong = srv.address().port
  const cfg = { host: '127.0.0.1', port: cong, user: 'gui@example.com', pass: 'mat khau 16 ky tu', ten: 'AiO Studio', bcc: 'toi@example.com', tls: { rejectUnauthorized: false, servername: 'localhost' } } // Node 26 khong nhan dia chi IP lam servername
  const dd = hook.dungThu(order(), KHOA, {})
  await hook.guiSmtp(cfg, dd)
  await new Promise(r => setTimeout(r, 150))   // QUIT con tren duong toi may chu gia khi ham vua tra ve
  const lenh = nhat.map(x => x[0])
  t('thu tu lenh SMTP dung (EHLO, AUTH, MAIL, RCPT x2, DATA, noi dung, QUIT)', lenh.join(',') === 'EHLO,AUTH,MAIL,RCPT,RCPT,DATA,NOIDUNG,QUIT', lenh.join(','))
  const auth = nhat.find(x => x[0] === 'AUTH')[1].split(' ')[2]
  t('AUTH PLAIN mang dung tai khoan + mat khau', Buffer.from(auth, 'base64').toString('utf8') === '\u0000gui@example.com\u0000mat khau 16 ky tu')
  t('RCPT: khach va ban sao', nhat.filter(x => x[0] === 'RCPT').map(x => x[1]).join('|') === 'RCPT TO:<khach@example.com>|RCPT TO:<toi@example.com>')
  const nd = nhat.find(x => x[0] === 'NOIDUNG')[1]
  const dongDai = Math.max(...nd.split('\r\n').map(x => x.length))
  t('moi dong thu <= 998 ky tu (chuan RFC)', dongDai <= 998, 'dai nhat ' + dongDai)
  t('From mang ten AiO Studio', /From: "AiO Studio" <gui@example\.com>/.test(nd))
  t('BCC khong lo trong dau thu', !/toi@example\.com/.test(nd.split('\r\n\r\n')[0]))
  const sub = nd.match(/Subject: =\?UTF-8\?B\?([^?]+)\?=/)
  t('tieu de tieng Viet ma hoa dung', sub && Buffer.from(sub[1], 'base64').toString('utf8') === dd.subject, sub && Buffer.from(sub[1], 'base64').toString('utf8'))
  const phan = nd.split(/--=_aio_[0-9a-f]+/).slice(1, 3).map(p => Buffer.from(p.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8'))
  t('phan chu mang ma ban quyen', phan[0] && phan[0].includes(KHOA))
  t('phan HTML giai ma ra dung nguyen ban (tieng Viet khong hong)', phan[1] === dd.html, phan[1] && ('lech o ky tu ' + [...phan[1]].findIndex((c, i) => c !== dd.html[i])))
  await new Promise(r => srv.close(r))
  let loiDuoc = false
  try { await hook.guiSmtp(Object.assign({}, cfg, { port: cong }), dd, { timeoutMs: 800 }) } catch (e) { loiDuoc = true }
  t('may chu tat -> bao loi (khong treo)', loiDuoc)
  // 28/12: may chu cham nhung van NOI CHUYEN deu (moi 100 ms mot dong) -> timeout im lang khong bao gio no, chi han tuyet doi moi cuu
  const lai = tls.createServer({ key: fs.readFileSync(path.join(tam, 'k.pem')), cert: fs.readFileSync(path.join(tam, 'c.pem')) }, s => { s.on('error', () => {}); s.write('220 gia\r\n'); s.once('data', () => { const iv = setInterval(() => { if (s.destroyed) clearInterval(iv); else s.write('250-cham\r\n') }, 100) }) })
  await new Promise(r => lai.listen(0, '127.0.0.1', r))
  const luc = Date.now(); let ly = ''
  try { await hook.guiSmtp(Object.assign({}, cfg, { port: lai.address().port }), dd, { timeoutMs: 5000, hanMs: 600 }) } catch (e) { ly = e.message }
  t('may chu noi chuyen deu ma khong xong -> dung dung han tuyet doi', ly === 'SMTP qua han' && Date.now() - luc < 1500, ly + ' ' + (Date.now() - luc) + ' ms')
  lai.close()
  fs.rmSync(tam, { recursive: true, force: true })

  console.log('\nKET QUA: ' + dat + ' DAT / ' + hong + ' HONG')
  process.exit(hong ? 1 : 0)
})().catch(e => { console.error('BAI THU CHET:', e); process.exit(2) })
