// Bai thu cua api/dung-thu.js. Khong mang, Gmail gia. Chay: node scripts/thu-dung-thu.cjs
'use strict'
const path = require('path'), fs = require('fs')
const { Readable } = require('stream')
const m = require(path.join(__dirname, '..', 'api', 'dung-thu.js'))
let dat = 0, hong = 0
const t = (ten, dk, ct) => { if (dk) { dat++; console.log('  DAT   ' + ten) } else { hong++; console.log('  HONG  ' + ten + (ct !== undefined ? '  -> ' + JSON.stringify(ct) : '')) } }
const WEB = 'https://aio-shotsave.vercel.app'
const ENV = { GMAIL_USER: 'minh@example.com', GMAIL_APP_PASSWORD: 'x' }
function moi(tuy = {}) {
  const thu = []
  const xl = m.taoXuLy(Object.assign({ env: ENV, guiSmtp: async (c, x) => { thu.push(x) } }, tuy))
  const goi = async (body, h = {}, method = 'POST') => {
    const r = Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]); r.method = method
    r.headers = Object.assign({ origin: WEB, 'x-real-ip': '1.1.1.1', 'x-vercel-ip-country': 'US' }, h)
    const s = { statusCode: 0, h: {}, b: '', setHeader(k, v) { this.h[k] = v }, end(x) { this.b = x } }
    await xl(r, s); return { ma: s.statusCode, h: s.h, j: s.b ? JSON.parse(s.b) : null }
  }
  return { thu, goi }
}
;(async () => {
  let a = moi(), r = await a.goi({ email: ' Khach.Mot@Example.com ', tin: true, ng: 'en' })
  t('email dung: tra link dung ban', r.ma === 200 && r.j.url === m.LINK_WIN && r.j.daGui === true, r)
  t('gui dung 2 thu: khach + ghi so', a.thu.length === 2 && a.thu[0].to === 'khach.mot@example.com' && a.thu[1].to === ENV.GMAIL_USER, a.thu.map((x) => x.to))
  t('thu khach co link tai ca ban HTML lan ban chu', a.thu[0].html.includes(m.LINK_WIN) && a.thu[0].text.includes(m.LINK_WIN))
  t('thu ghi so co email, nuoc, dong y nhan tin', /khach\.mot@example\.com/.test(a.thu[1].text) && /US/.test(a.thu[1].text) && /CO$/m.test(a.thu[1].text.replace(/\r/g, '')))
  t('CORS dung trang', r.h['Access-Control-Allow-Origin'] === WEB)
  a = moi(); await a.goi({ email: 'b@example.com', ng: 'vi' })
  t('khong tich nhan tin -> ghi KHONG; tieng Viet dung', /KHONG/.test(a.thu[1].text) && /dùng thử 14 ngày/.test(a.thu[0].subject))
  t('chu khach thay khong co gach ngang dai', !/—/.test(a.thu[0].html + a.thu[0].text))
  for (const x of ['', 'abc', 'a@b', 'a b@c.com', 'a@b.com\r\nRCPT TO:<z@z.com>', 'a@b.com>', '<a@b.com', 'a@b.com,c@d.com', 'a..b@c.com', 123, null, 'x'.repeat(250) + '@a.com']) {
    a = moi(); r = await a.goi({ email: x }); t('email sai bi chan: ' + JSON.stringify(x).slice(0, 40), r.ma === 400 && a.thu.length === 0, r)
  }
  a = moi(); r = await a.goi({ email: 'c@example.com' }, { origin: 'https://ke-xau.example' }); t('trang la: 403, khong gui', r.ma === 403 && !a.thu.length && !r.h['Access-Control-Allow-Origin'])
  a = moi(); r = await a.goi({ email: 'c@example.com' }, { origin: 'https://aioshotandsave.com' }); t('ten mien moi duoc nhan', r.ma === 200 && a.thu.length === 2)
  a = moi(); r = await a.goi({ email: 'c@example.com', web2: 'spam' }); t('o bay: khong gui thu', r.ma === 200 && !a.thu.length)
  a = moi(); for (let i = 0; i < 5; i++) r = await a.goi({ email: 'd@example.com' }); t('mot email toi da 3 lan / ngay, van cho tai', a.thu.length === 6 && r.j.url === m.LINK_WIN && r.j.daGui === false, a.thu.length)
  a = moi(); for (let i = 0; i < 25; i++) r = await a.goi({ email: 'e' + i + '@example.com' }); t('mot IP toi da 20 lan / gio', a.thu.length === 40, a.thu.length)
  const loi = console.error; console.error = () => {}
  a = moi({ guiSmtp: async () => { throw new Error('gmail chet') } }); r = await a.goi({ email: 'f@example.com' }); t('Gmail hong: khach van tai duoc, bao daGui false', r.ma === 200 && r.j.url && r.j.daGui === false)
  a = moi({ env: {} }); r = await a.goi({ email: 'f@example.com' }); t('thieu cau hinh: van tai duoc', r.ma === 200 && r.j.url)
  console.error = loi
  a = moi(); r = await a.goi('{hong'); t('JSON hong: 400', r.ma === 400)
  a = moi(); r = await a.goi('x'.repeat(5000)); t('qua to: 400', r.ma === 400)
  a = moi(); r = await a.goi('', {}, 'OPTIONS'); t('OPTIONS 204 co CORS', r.ma === 204 && /POST/.test(r.h['Access-Control-Allow-Methods']))
  a = moi(); r = await a.goi('', {}, 'GET'); t('GET 405', r.ma === 405)
  const pk = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../Build and UI Design/AiO Shotandsave/package.json'), 'utf8')).version
  const bm = JSON.parse(fs.readFileSync(path.join(__dirname, '../../AiO ShotSave Web/ban-moi.json'), 'utf8')).phienBan
  const so = (v) => v.split(".").reduce((a, x) => a * 1000 + Number(x), 0)
  t("ban dung thu = so ban cua app, khong cu hon ban bao cap nhat", m.PHIEN_BAN === pk && so(m.PHIEN_BAN) >= so(bm), [m.PHIEN_BAN, bm, pk])
  console.log('dung-thu: dat ' + dat + ', truot ' + hong); process.exit(hong ? 1 : 0)
})()
