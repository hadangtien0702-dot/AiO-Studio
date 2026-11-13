'use strict'
// Bai do HANH VI cho src/cap-nhat-tai.js + phan `win` cua src/cap-nhat.js (13/11/2026): Windows tu cap nhat trong app.
// Chay AN: khong Electron, khong cua so, khong mang ngoai. May chu GIA 127.0.0.1 tra "bo cai" 3 MB (byte gia) theo nhieu
// kieu hong: sai ma, thieu byte, dut giua chung, treo, thua byte, chuyen huong. KHONG chay bo cai that nao:
// `chay` la ham gia ghi lai tham so; rieng muc [9] goi node.exe that (tach roi) de do ham goiBoCai.
// File tam nam trong thu muc rieng cua bai (os.tmpdir()/aio-thu-tu-cai-<pid>), xong xoa dung thu muc do.
// Chay: node scripts/test/do-tu-cai.cjs   (npm run test:tucai)
const http = require('http')
const path = require('path')
const fs = require('fs')
const os = require('os')
const crypto = require('crypto')
const { spawn } = require('child_process')
const { taoCapNhat } = require('../../src/cap-nhat.js')
const { taoTuCai, taiBoCai, goiBoCai, tenBoCai, THAM_SO_CAI } = require('../../src/cap-nhat-tai.js')
const i18n = require('../../src/i18n.js')

let dat = 0, truot = 0
function kiem(ten, dung, chiTiet) {
  if (dung) { dat++; console.log('  DAT   ' + ten) } else { truot++; console.log('  TRUOT ' + ten + (chiTiet !== undefined ? '  -> ' + chiTiet : '')) }
}
let khongBatDuoc = 0
process.on('unhandledRejection', () => { khongBatDuoc++ })
const canhBao = [] // canh bao cua Node (vd ro ri tai nghe su kien) trong luc chay ma that: phai la 0
process.on('warning', (w) => { canhBao.push(w.name + ': ' + String(w.message).slice(0, 90)) })
const doi = (ms) => new Promise((r) => setTimeout(r, ms))

const GOC = path.join(os.tmpdir(), 'aio-thu-tu-cai-' + process.pid)
fs.mkdirSync(GOC, { recursive: true })
let soThuMuc = 0
function thuMucMoi() { const d = path.join(GOC, 'm' + (++soThuMuc)); fs.mkdirSync(d, { recursive: true }); return d }

// "Bo cai" gia: 3 MB byte co quy luat (khong phai file chay duoc)
const CO = 3 * 1024 * 1024
const BO_CAI = Buffer.alloc(CO)
for (let i = 0; i < CO; i++) BO_CAI[i] = (i * 31 + (i >> 8) * 7) & 255
const MA = crypto.createHash('sha256').update(BO_CAI).digest('hex')
const SAI = Buffer.from(BO_CAI); SAI[CO - 5] ^= 1 // cung co, lech DUNG 1 bit
const bam = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')

let soGoi = {}
const maychu = http.createServer((req, res) => {
  soGoi[req.url] = (soGoi[req.url] || 0) + 1
  const u = req.url
  if (u === '/bo-cai.exe') { res.writeHead(200, { 'content-length': CO }); return res.end(BO_CAI) }
  if (u === '/sai-ma.exe') { res.writeHead(200, { 'content-length': CO }); return res.end(SAI) }
  if (u === '/ngan.exe') { res.writeHead(200, { 'content-length': CO - 100 }); return res.end(BO_CAI.subarray(0, CO - 100)) }
  if (u === '/dut.exe') { res.writeHead(200, { 'content-length': CO }); res.write(BO_CAI.subarray(0, CO / 2)); return setTimeout(() => res.destroy(), 50) }
  if (u === '/treo.exe') { res.writeHead(200, { 'content-length': CO }); return res.write(BO_CAI.subarray(0, CO / 2)) } // gui nua roi im
  if (u === '/khong-cl.exe') { res.writeHead(200); res.write(BO_CAI.subarray(0, 1000)); return res.end(BO_CAI.subarray(1000)) }
  if (u === '/thieu-khong-cl.exe') { res.writeHead(200); return res.end(BO_CAI.subarray(0, CO - 1)) }
  if (u === '/thua.exe') { res.writeHead(200); res.write(BO_CAI); return res.end(Buffer.alloc(10)) }
  if (u === '/chuyen.exe') { res.writeHead(302, { location: '/bo-cai.exe' }); return res.end() }
  if (u === '/cham.exe') { // 10 khuc, moi khuc cach 40 ms (~400 ms)
    res.writeHead(200, { 'content-length': CO })
    const khuc = Math.ceil(CO / 10); let i = 0
    const gui = () => { if (i >= CO) return res.end(); res.write(BO_CAI.subarray(i, i + khuc)); i += khuc; setTimeout(gui, 40) }
    return gui()
  }
  if (u.startsWith('/json/')) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(Buffer.from(decodeURIComponent(u.slice(6)), 'utf8')) }
  res.writeHead(404); res.end('x')
})

function conLai(d) { try { return fs.readdirSync(d).sort() } catch (e) { return ['<khong doc duoc>'] } }

async function chay(cong) {
  const L = (p) => 'http://127.0.0.1:' + cong + p
  const tai = (d, p, o = {}) => taiBoCai(Object.assign({ fetch, fs, crypto, link: L(p), dich: path.join(d, tenBoCai('0.12.0')), kichThuoc: CO, sha256: MA, chapNhanHttp: true, dungImMs: 400 }, o))
  const loiCua = async (p) => { try { await p; return null } catch (e) { return e.message } }

  console.log('\n[1] Tai bo cai: dung co + dung ma moi giu')
  {
    const d = thuMucMoi(); const tien = []
    const r = await tai(d, '/bo-cai.exe', { onTienDo: (p) => tien.push(p) })
    kiem('tai xong: file dung ten, khong phai file co san', r.duong === path.join(d, tenBoCai('0.12.0')) && r.daCoSan === false, JSON.stringify(r))
    kiem('file tren dia dung ' + CO + ' byte + dung sha256', fs.statSync(r.duong).size === CO && bam(r.duong) === MA)
    kiem('khong de lai file .part', conLai(d).join() === tenBoCai('0.12.0'), conLai(d).join())
    kiem('tien do tang dan, ket thuc 100', tien.length > 0 && tien[tien.length - 1] === 100 && tien.every((p, i) => i === 0 || p > tien[i - 1]), JSON.stringify(tien.slice(0, 5)) + '...' + tien.length)
    const truoc = soGoi['/bo-cai.exe']
    const r2 = await tai(d, '/bo-cai.exe')
    kiem('goi lai: file da co + dung ma -> KHONG tai lai', r2.daCoSan === true && soGoi['/bo-cai.exe'] === truoc, soGoi['/bo-cai.exe'] + ' so voi ' + truoc)
    const b = fs.readFileSync(r.duong); b[100] ^= 1; fs.writeFileSync(r.duong, b) // file tren dia bi sua 1 bit
    const r3 = await tai(d, '/bo-cai.exe')
    kiem('file tren dia bi sua 1 bit -> bo, tai lai, ra file dung', r3.daCoSan === false && soGoi['/bo-cai.exe'] === truoc + 1 && bam(r.duong) === MA)
    const r4 = await tai(thuMucMoi(), '/khong-cl.exe')
    kiem('may chu khong gui content-length (chunked) van tai dung', bam(r4.duong) === MA)
    const r5 = await tai(thuMucMoi(), '/chuyen.exe')
    kiem('link chuyen huong (302) van tai dung', bam(r5.duong) === MA)
  }

  console.log('\n[2] File hong / mang hong: KHONG giu lai gi')
  {
    for (const [p, mong, ten] of [
      ['/sai-ma.exe', 'sai-ma-kiem', 'lech 1 bit so voi ma'],
      ['/ngan.exe', 'sai-kich-thuoc', 'may chu bao co khac'],
      ['/thieu-khong-cl.exe', 'thieu-byte', 'thieu 1 byte (khong content-length)'],
      ['/thua.exe', 'sai-kich-thuoc', 'thua 10 byte'],
      ['/khong-co.exe', 'http-404', '404'],
      ['/treo.exe', 'dung-im', 'gui nua roi im 400 ms'],
    ]) {
      const d = thuMucMoi(); const e = await loiCua(tai(d, p))
      kiem(ten + ' -> loi "' + mong + '", thu muc trong', e === mong && conLai(d).length === 0, e + ' | ' + conLai(d).join())
    }
    const d = thuMucMoi(); const e = await loiCua(tai(d, '/dut.exe'))
    kiem('dut ket noi giua chung -> co loi, thu muc trong', !!e && conLai(d).length === 0, e + ' | ' + conLai(d).join())
    const d2 = thuMucMoi(); const g0 = soGoi['/bo-cai.exe']
    const e2 = await loiCua(tai(d2, '/bo-cai.exe', { chapNhanHttp: false }))
    kiem('link http khi khong cho phep -> tu choi TRUOC khi goi mang', e2 === 'link-khong-https' && soGoi['/bo-cai.exe'] === g0 && conLai(d2).length === 0, e2)
    for (const [o, ten] of [[{ sha256: 'abc' }, 'ma sai dang'], [{ sha256: undefined }, 'thieu ma'], [{ kichThuoc: 0 }, 'co = 0'], [{ kichThuoc: 1.5 }, 'co le'], [{ kichThuoc: 700 * 1024 * 1024 }, 'co qua 600 MB']]) {
      const e3 = await loiCua(tai(thuMucMoi(), '/bo-cai.exe', o))
      kiem(ten + ' -> "thieu-ma-kiem", khong goi mang', e3 === 'thieu-ma-kiem' && soGoi['/bo-cai.exe'] === g0, e3)
    }
    const d3 = thuMucMoi(); const r = await tai(d3, '/sai-ma.exe', { sha256: crypto.createHash('sha256').update(SAI).digest('hex') })
    kiem('DOI CHUNG: cung file "sai" do, dua dung ma cua no thi tai duoc (thuoc ma song)', r.daCoSan === false && conLai(d3).length === 1)
  }

  /** Mot "app" gia: ghi lai moi lan goi bo cai / thoat / doi trang thai. */
  function app(o = {}) {
    const x = { d: o.d || thuMucMoi(), chay: [], thoat: 0, thuTu: [], doi: [], log: [], ban: false,
      banMoi: o.banMoi === undefined ? { phienBan: '0.12.0', link: L(o.duong || '/bo-cai.exe'), kichThuoc: CO, sha256: MA } : o.banMoi }
    x.tc = taoTuCai({
      fetch, fs, crypto, thuMuc: x.d, phienBan: o.phienBan || '0.11.0', chapNhanHttp: true, dungImMs: 400,
      layBan: () => x.banMoi, dangBan: () => x.ban, ghiLog: (m) => x.log.push(m),
      chay: async (exe, ts) => { x.thuTu.push('chay'); if (o.chayLoi) throw new Error('ENOENT'); x.chay.push({ exe, ts, ma: bam(exe), moc: fs.existsSync(path.join(x.d, 'vua-cai.json')) }) },
      thoat: async () => { x.thuTu.push('thoat'); x.thoat++ },
      khiDoi: (tt, doiBuoc) => x.doi.push({ buoc: tt.buoc, p: tt.phanTram, nguoiBam: tt.nguoiBam, doiBuoc }),
    })
    return x
  }
  const buocDi = (x) => x.doi.filter((e) => e.doiBuoc).map((e) => e.buoc).join('>')

  console.log('\n[3] Tai NEN (im lang) roi nguoi dung bam Cap nhat')
  {
    const x = app(); const g0 = soGoi['/bo-cai.exe']
    const r = await x.tc.chuanBi()
    kiem('tai nen xong: san-sang, 100%, KHONG goi bo cai, KHONG thoat', r.ok && x.tc.trangThai().buoc === 'san-sang' && x.tc.trangThai().phanTram === 100 && x.chay.length === 0 && x.thoat === 0, JSON.stringify(x.tc.trangThai()))
    kiem('tai nen khong bat co nguoiBam (giao dien khong hien %)', x.doi.every((e) => e.nguoiBam === false))
    kiem('buoc di: dang-tai > san-sang', buocDi(x) === 'dang-tai>san-sang', buocDi(x))
    const r1 = await x.tc.chuanBi()
    kiem('goi tai nen lan nua: khong tai lai', r1.ok && soGoi['/bo-cai.exe'] === g0 + 1)
    const k = await x.tc.cai()
    kiem('bam Cap nhat: ok', k.ok === true, JSON.stringify(k))
    kiem('goi bo cai DUNG 1 lan, tham so dung --updated /S --force-run', x.chay.length === 1 && x.chay[0].ts.join(' ') === '--updated /S --force-run' && THAM_SO_CAI.join(' ') === '--updated /S --force-run', JSON.stringify(x.chay.map((c) => c.ts)))
    kiem('file dem chay la bo cai 0.12.0 trong thu muc cua minh, dung ma', x.chay[0].exe === path.join(x.d, tenBoCai('0.12.0')) && x.chay[0].ma === MA)
    kiem('moc "vua cai" da ghi TRUOC khi goi bo cai, dung tu 0.11.0 den 0.12.0', x.chay[0].moc === true && JSON.parse(fs.readFileSync(path.join(x.d, 'vua-cai.json'), 'utf8')).den === '0.12.0' && JSON.parse(fs.readFileSync(path.join(x.d, 'vua-cai.json'), 'utf8')).tu === '0.11.0')
    kiem('thoat app DUNG 1 lan, SAU khi goi bo cai', x.thoat === 1 && x.thuTu.join('>') === 'chay>thoat', x.thuTu.join('>'))
    kiem('da tai nen roi thi bam khong tai lai tu mang', soGoi['/bo-cai.exe'] === g0 + 1, String(soGoi['/bo-cai.exe'] - g0))
    kiem('trang thai cuoi: dang-cai', x.tc.trangThai().buoc === 'dang-cai')
  }

  console.log('\n[4] Bam khi chua tai gi / dang tai nen / bam hai lan')
  {
    const x = app({ duong: '/cham.exe' })
    const k = await x.tc.cai()
    kiem('bam khi chua tai: tu tai roi cai, goi bo cai 1 lan', k.ok && x.chay.length === 1 && x.chay[0].ma === MA && x.thoat === 1)
    const pt = x.doi.filter((e) => e.buoc === 'dang-tai' && e.nguoiBam).map((e) => e.p)
    kiem('trong luc tai co bao % cho giao dien (nguoiBam), tang dan', pt.length >= 5 && pt.every((p, i) => i === 0 || p >= pt[i - 1]), JSON.stringify(pt.slice(0, 8)))
    kiem('buoc di: dang-tai > san-sang > dang-cai', buocDi(x) === 'dang-tai>san-sang>dang-cai', buocDi(x))

    const y = app({ duong: '/cham.exe' }); const g0 = soGoi['/cham.exe']
    const nen = y.tc.chuanBi(); await doi(120)
    kiem('dang tai nen (chua xong)', y.tc.trangThai().buoc === 'dang-tai' && y.tc.trangThai().phanTram < 100, JSON.stringify(y.tc.trangThai()))
    const k2 = await y.tc.cai(); await nen
    kiem('bam giua luc tai nen: dung chung luot tai (1 lan goi mang), cai 1 lan', k2.ok && soGoi['/cham.exe'] === g0 + 1 && y.chay.length === 1, (soGoi['/cham.exe'] - g0) + ' luot, ' + y.chay.length + ' lan cai')

    const z = app({ duong: '/cham.exe' }); const g1 = soGoi['/cham.exe']
    const [a, b] = await Promise.all([z.tc.cai(), z.tc.cai()])
    kiem('bam hai lan lien: 1 luot tai, 1 lan goi bo cai, 1 lan thoat', a.ok && b.ok && soGoi['/cham.exe'] === g1 + 1 && z.chay.length === 1 && z.thoat === 1, z.chay.length + ' / ' + z.thoat)
  }

  console.log('\n[5] Dang chup / quay: khong cat ngang')
  {
    const x = app(); x.ban = true; const g0 = soGoi['/bo-cai.exe']
    const k = await x.tc.cai(); const n = await x.tc.chuanBi()
    kiem('dang ban: bam Cap nhat -> tu choi "ban", khong tai, khong cai', k.ok === false && k.loi === 'ban' && n.loi === 'ban' && soGoi['/bo-cai.exe'] === g0 && x.chay.length === 0 && x.thoat === 0, JSON.stringify([k, n]))
    const y = app({ duong: '/cham.exe' })
    const p = y.tc.cai(); await doi(120); y.ban = true // bat dau chup trong luc cho tai
    const k2 = await p
    kiem('bat dau chup TRONG luc tai: tai xong KHONG cai, KHONG thoat', k2.ok === false && k2.loi === 'ban' && y.chay.length === 0 && y.thoat === 0 && !fs.existsSync(path.join(y.d, 'vua-cai.json')), JSON.stringify(k2))
    kiem('...bo cai giu lai (san-sang), het co nguoiBam', y.tc.trangThai().buoc === 'san-sang' && y.tc.trangThai().nguoiBam === false && conLai(y.d).join() === tenBoCai('0.12.0'), JSON.stringify(y.tc.trangThai()))
    y.ban = false; const k3 = await y.tc.cai()
    kiem('chup xong bam lai: cai duoc, khong tai lai', k3.ok && y.chay.length === 1)
  }

  console.log('\n[6] Hong: bao cho nguoi bam, im lang khi tai nen')
  {
    const x = app({ duong: '/sai-ma.exe' })
    const n = await x.tc.chuanBi()
    kiem('tai NEN hong -> ve "nghi" (giao dien van la "Co ban moi"), co ghi log', n.ok === false && x.tc.trangThai().buoc === 'nghi' && x.tc.trangThai().loi === null && x.log.some((m) => /tai nen khong duoc: sai-ma-kiem/.test(m)), JSON.stringify(x.tc.trangThai()))
    const k = await x.tc.cai()
    kiem('nguoi BAM ma file sai ma -> buoc "loi", KHONG goi bo cai, KHONG thoat, khong de lai file', k.ok === false && k.loi === 'sai-ma-kiem' && x.tc.trangThai().buoc === 'loi' && x.chay.length === 0 && x.thoat === 0 && conLai(x.d).length === 0, JSON.stringify(k) + ' ' + conLai(x.d).join())
    const n2 = await x.tc.chuanBi()
    kiem('dang "loi" thi tai nen khong tu chay lai (khong xoa cau bao loi)', n2.ok === false && x.tc.trangThai().buoc === 'loi')
    x.banMoi.link = L('/bo-cai.exe'); x.tc.datLai()
    kiem('Kiem tra ngay (datLai) -> ve "nghi"', x.tc.trangThai().buoc === 'nghi' && x.tc.trangThai().nguoiBam === false)
    const k2 = await x.tc.cai()
    kiem('thu lai voi link dung -> cai duoc', k2.ok && x.chay.length === 1 && x.chay[0].ma === MA)

    const y = app({ chayLoi: true })
    const k3 = await y.tc.cai()
    kiem('bo cai khong goi duoc (ENOENT) -> "loi", KHONG thoat app, xoa moc', k3.ok === false && y.tc.trangThai().buoc === 'loi' && y.thoat === 0 && !fs.existsSync(path.join(y.d, 'vua-cai.json')), JSON.stringify(k3))

    const z = app(); await z.tc.chuanBi(); const g0 = soGoi['/bo-cai.exe']
    fs.writeFileSync(path.join(z.d, tenBoCai('0.12.0')), SAI) // file da tai bi thay sau luc kiem
    const k4 = await z.tc.cai()
    kiem('bo cai bi thay sau khi tai nen -> bam la kiem lai, tai lai, chay file DUNG ma', k4.ok && soGoi['/bo-cai.exe'] === g0 + 1 && z.chay.length === 1 && z.chay[0].ma === MA, String(z.chay[0] && z.chay[0].ma === MA))

    const w = app({ banMoi: null })
    const k5 = await w.tc.cai()
    kiem('khong co ban moi tu cai duoc -> "khong-co-ban", khong lam gi', k5.ok === false && k5.loi === 'khong-co-ban' && w.chay.length === 0 && conLai(w.d).length === 0)
  }

  console.log('\n[7] Mo app lan sau: biet xong hay hong + don bo cai da dung')
  {
    const d = thuMucMoi()
    const dat0 = () => {
      fs.writeFileSync(path.join(d, 'vua-cai.json'), JSON.stringify({ tu: '0.11.0', den: '0.12.0', link: 'https://x.test/a.exe', luc: 1 }))
      for (const f of [tenBoCai('0.11.0'), tenBoCai('0.12.0'), tenBoCai('0.13.0'), tenBoCai('0.12.0') + '.part', tenBoCai('abc'), 'ghi-chu-cua-nguoi-khac.txt']) fs.writeFileSync(path.join(d, f), 'x')
    }
    dat0()
    const moi = app({ d, phienBan: '0.12.0' })
    const kq = moi.tc.donDep()
    kiem('dang chay 0.12.0, moc den 0.12.0 -> thanhCong', kq && kq.thanhCong === true && kq.den === '0.12.0' && kq.tu === '0.11.0', JSON.stringify(kq))
    kiem('xoa bo cai <= ban dang chay + file .part + ten sai dang; GIU ban moi hon va file khong phai cua minh', conLai(d).join() === [tenBoCai('0.13.0'), 'ghi-chu-cua-nguoi-khac.txt'].sort().join(), conLai(d).join())
    kiem('moc chi doc 1 lan', moi.tc.donDep() === null)
    dat0()
    const cu = app({ d, phienBan: '0.11.0' })
    const kq2 = cu.tc.donDep()
    kiem('van dang chay 0.11.0 sau khi "cap nhat" -> thanhCong false + co link de tai tay', kq2 && kq2.thanhCong === false && kq2.link === 'https://x.test/a.exe', JSON.stringify(kq2))
    kiem('...bo cai 0.12.0 con giu (de bam lai khong phai tai)', conLai(d).includes(tenBoCai('0.12.0')) && !conLai(d).includes(tenBoCai('0.11.0')), conLai(d).join())
    fs.writeFileSync(path.join(d, 'vua-cai.json'), '{hong')
    kiem('moc hong -> null, khong nem loi, moc bi xoa', cu.tc.donDep() === null && !fs.existsSync(path.join(d, 'vua-cai.json')))
    fs.writeFileSync(path.join(d, 'vua-cai.json'), JSON.stringify({ tu: '0.11.0', den: '0.12.0', link: 'http://x.test/a.exe' }))
    const kq3 = cu.tc.donDep()
    kiem('link http trong moc bi bo', kq3 && kq3.link === null, JSON.stringify(kq3))
    kiem('thu muc chua co -> khong nem loi', app({ d: path.join(GOC, 'chua-co') }).tc.donDep() === null)

    // 13/11 (dien tap tren bo cai that bat duoc): luc app mo lai, bo cai CON DANG CHAY giu khoa file -> xoa that bai. Phai hen xoa lai.
    const dk = thuMucMoi(); const fk = path.join(dk, tenBoCai('0.12.0')); fs.writeFileSync(fk, 'x'); fs.writeFileSync(path.join(dk, tenBoCai('0.13.0')), 'x')
    let khoa = true; const henDs = []; const logK = []
    const fsKhoa = Object.assign(Object.create(fs), { unlinkSync: (f) => { if (khoa && f === fk) { const e = new Error('EBUSY: resource busy or locked'); e.code = 'EBUSY'; throw e } return fs.unlinkSync(f) } })
    const tk = taoTuCai({ fetch, fs: fsKhoa, crypto, thuMuc: dk, phienBan: '0.12.0', layBan: () => null, ghiLog: (m) => logK.push(m), hen: (fn, ms) => { henDs.push({ fn, ms }); return null } })
    tk.donDep()
    kiem('bo cai da dung dang bi KHOA: chua xoa duoc, co HEN thu lai sau 15 giay', fs.existsSync(fk) && henDs.length === 1 && henDs[0].ms === 15000, JSON.stringify(henDs.map((h) => h.ms)))
    henDs[0].fn()
    kiem('thu lai ma van khoa: van con file, hen tiep sau 60 giay', fs.existsSync(fk) && henDs.length === 2 && henDs[1].ms === 60000, JSON.stringify(henDs.map((h) => h.ms)))
    khoa = false; henDs[1].fn()
    kiem('het khoa: thu lai thi XOA duoc, khong hen them, co ghi log, khong dung ban moi hon', !fs.existsSync(fk) && henDs.length === 2 && logK.some((m) => /da xoa bo cai da dung/.test(m)) && fs.existsSync(path.join(dk, tenBoCai('0.13.0'))), conLai(dk).join() + ' | ' + logK.join(' ; '))
    const dk2 = thuMucMoi(); const fk2 = path.join(dk2, tenBoCai('0.12.0')); fs.writeFileSync(fk2, 'x'); const hen2 = []; const log2 = []
    const fsMai = Object.assign(Object.create(fs), { unlinkSync: (f) => { if (f === fk2) throw new Error('EBUSY') ; return fs.unlinkSync(f) } })
    taoTuCai({ fetch, fs: fsMai, crypto, thuMuc: dk2, phienBan: '0.12.0', layBan: () => null, ghiLog: (m) => log2.push(m), hen: (fn, ms) => { hen2.push(ms); fn(); return null } }).donDep()
    kiem('khoa MAI: thu dung 4 lan (15 giay, 1 phut, 5 phut, 30 phut) roi thoi, khong lap vo han', hen2.join() === '15000,60000,300000,1800000' && log2.some((m) => /KHONG xoa duoc 1 file/.test(m)), hen2.join() + ' | ' + log2.join(' ; '))
    const dk3 = thuMucMoi(); fs.writeFileSync(path.join(dk3, tenBoCai('0.12.0')), 'x'); const hen3 = []
    taoTuCai({ fetch, fs, crypto, thuMuc: dk3, phienBan: '0.12.0', layBan: () => null, hen: (fn, ms) => { hen3.push(ms); return null } }).donDep()
    kiem('DOI CHUNG: file khong bi khoa -> xoa ngay, KHONG hen gi', hen3.length === 0 && conLai(dk3).length === 0)
  }

  console.log('\n[8] cap-nhat.js: khoi `win` trong ban-moi.json quyet dinh co tu cai khong')
  {
    const may = (json, o = {}) => {
      const kho = o.kho || { v: null }
      const cn = taoCapNhat({
        fetch, now: () => 1_700_000_000_000, doc: () => kho.v, ghi: (s) => { kho.v = JSON.parse(JSON.stringify(s)) },
        phienBan: '0.11.0', nenTang: o.nenTang || 'win32', choTuCai: o.choTuCai !== false, chapNhanHttp: true, hetGioMs: 400,
        link: L('/json/' + encodeURIComponent(JSON.stringify(json))),
      })
      return { cn, kho }
    }
    const goc = { phienBan: '0.12.0', linkWin: L('/bo-cai.exe'), linkMac: L('/a.dmg'), ghiChu: { vi: 'a', en: 'b' } }
    const co = Object.assign({}, goc, { win: { kichThuoc: CO, sha256: MA.toUpperCase() } })
    const a = may(co); await a.cn.kiemTra()
    const tt = a.cn.trangThai()
    kiem('Windows + ban dong goi + co `win` -> tuCai, ma doi ve chu thuong', tt.tuCai === true && tt.win.kichThuoc === CO && tt.win.sha256 === MA, JSON.stringify(tt))
    const b = may(co, { nenTang: 'darwin' }); await b.cn.kiemTra()
    kiem('Mac: KHONG bao gio tu cai, van co link dmg', b.cn.trangThai().tuCai === false && b.cn.trangThai().win === null && /a\.dmg$/.test(b.cn.trangThai().link))
    const c = may(co, { choTuCai: false }); await c.cn.kiemTra()
    kiem('ban chay tu ma nguon (khong dong goi) -> khong tu cai', c.cn.trangThai().tuCai === false && c.cn.trangThai().coBanMoi === true)
    const e = may(goc); await e.cn.kiemTra()
    kiem('JSON kieu cu (khong co `win`) -> khong tu cai, van co nut Tai ve', e.cn.trangThai().tuCai === false && /bo-cai\.exe$/.test(e.cn.trangThai().link))
    for (const [w, ten] of [[{ kichThuoc: CO, sha256: 'xyz' }, 'ma sai dang'], [{ kichThuoc: 1.5, sha256: MA }, 'co le'], [{ kichThuoc: -1, sha256: MA }, 'co am'], [{ sha256: MA }, 'thieu co'], [[CO, MA], 'la mang'], ['abc', 'la chuoi']]) {
      const m = may(Object.assign({}, goc, { win: w })); await m.cn.kiemTra()
      kiem('`win` ' + ten + ' -> khong tu cai (ve nut Tai ve), khong vo', m.cn.trangThai().tuCai === false && m.cn.trangThai().coBanMoi === true)
    }
    const f = may(Object.assign({}, co, { linkWin: undefined })); await f.cn.kiemTra()
    kiem('co `win` ma thieu linkWin -> khong tu cai', f.cn.trangThai().tuCai === false)
    const g = may(co, { kho: a.kho })
    kiem('khoi dong lai app (cung kho): van biet tu cai duoc ma chua can hoi mang', g.cn.trangThai().tuCai === true && g.cn.trangThai().win.sha256 === MA)

    // Noi that: trang thai cua cap-nhat.js -> layBan cua cap-nhat-tai.js (dung cach main.js noi)
    const d = thuMucMoi(); const goi = []
    const tc = taoTuCai({ fetch, fs, crypto, thuMuc: d, phienBan: '0.11.0', chapNhanHttp: true,
      layBan: () => { const t = a.cn.trangThai(); return t.tuCai ? { phienBan: t.phienBan, link: t.link, kichThuoc: t.win.kichThuoc, sha256: t.win.sha256 } : null },
      chay: async (exe, ts) => { goi.push(exe) }, thoat: async () => {} })
    const k = await tc.cai()
    kiem('noi cap-nhat.js -> cap-nhat-tai.js: tu JSON toi luc goi bo cai dung file', k.ok && goi.length === 1 && bam(goi[0]) === MA && path.basename(goi[0]) === 'AiO-Shot-and-Save-Setup-0.12.0.exe', JSON.stringify(k))
  }

  console.log('\n[9] goiBoCai: goi mot chuong trinh THAT tach roi (node.exe ghi 1 file), va file khong ton tai')
  {
    const d = thuMucMoi(); const dau = path.join(d, 'da-chay.txt')
    await goiBoCai(spawn, process.execPath, ['-e', 'require("fs").writeFileSync(process.argv[1], process.argv.slice(2).join(" "))', dau, '--updated', '/S', '--force-run'])
    let co = false
    for (let i = 0; i < 50 && !co; i++) { await doi(100); co = fs.existsSync(dau) }
    kiem('chuong trinh con chay that va nhan DUNG 3 tham so', co && fs.readFileSync(dau, 'utf8') === '--updated /S --force-run', co ? fs.readFileSync(dau, 'utf8') : 'khong thay file')
    let loi = null
    try { await goiBoCai(spawn, path.join(d, 'khong-co-that.exe'), ['/S']) } catch (e) { loi = e.code || e.message }
    kiem('file khong ton tai -> nem loi (ENOENT), khong treo', loi === 'ENOENT', String(loi))
  }

  console.log('\n[10] Chu hai ngon ngu')
  {
    const khoa = ['cn.capNhat', 'cn.dangCapNhat', 'cn.dangCai', 'cn.chuaDuoc', 'cn.chuaDuocGoiY', 'cn.trayCapNhat', 'cn.baoMoiTuCai', 'cn.daCapNhat', 'cn.caiHong']
    for (const k of khoa) {
      const vi = i18n.t('vi', k), en = i18n.t('en', k)
      const cho = (s) => (s.match(/\{[a-z]\}/g) || []).join()
      kiem(k + ': co VI + EN khac nhau, cung cho dien', !!(vi && en && vi !== k && en !== k && vi !== en && cho(vi) === cho(en)), vi + ' | ' + en)
    }
    kiem('khong dung gach ngang dai', khoa.every((k) => !/—/.test(i18n.t('vi', k) + i18n.t('en', k))))
    kiem('cau dang cap nhat KHONG lo ten buoc (tai / kiem ma / bo cai)', !/tải|kiểm|bộ cài|download|verify|installer/i.test(i18n.t('vi', 'cn.dangCapNhat') + i18n.t('en', 'cn.dangCapNhat')))
  }

  kiem('khong co unhandledRejection nao', khongBatDuoc === 0, String(khongBatDuoc))
  await doi(50)
  kiem('Node khong canh bao gi trong ca bai (ro ri tai nghe su kien...)', canhBao.length === 0, canhBao.length + ' canh bao, vd: ' + canhBao[0])
}

maychu.listen(0, '127.0.0.1', async () => {
  const cong = maychu.address().port
  console.log('may chu gia 127.0.0.1:' + cong + ' · thu muc tam ' + GOC)
  try { await chay(cong) } catch (e) { truot++; console.log('  TRUOT ngoai le: ' + (e && e.stack || e)) }
  maychu.closeAllConnections && maychu.closeAllConnections()
  maychu.close()
  try { fs.rmSync(GOC, { recursive: true, force: true }) } catch (e) {}
  console.log('\nTong: ' + dat + ' dat, ' + truot + ' truot')
  process.exit(truot ? 1 : 0)
})
