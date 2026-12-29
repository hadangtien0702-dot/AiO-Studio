'use strict'
/* Do ANH GHIM: xep hang o goc man, to / nho giu net, khay tu gap, ve tren tam nho, khung xem truoc trong Cai dat (0.16.0, 29/12/2026).
   Chay:  npm run test:ghim            (~45 giay, AN: khong hien gi len man, khong cuop chuot)
   Cach do: chay CHINH src/main.js + moi trang that cua app trong Electron voi cua so offscreen (vo gia lap: ghim-main.cjs; thao tac: ghim-kich-ban.cjs):
   bam phim nem that, lan chuot / nam goc / keo bang su kien chuot cua Chromium, doc o cua so + diem anh chup duoc + file tren dia.
   Ba ban chay song song: man 100 %, man 150 %, va mot ban CO Y LAM HONG 6 cho (doi chung: cac muc tuong ung PHAI truot).
   Tuy chon: giu=<thu muc> luu anh chup. Khong do duoc o day: do muot tren man that, chuot cua Windows, hai man hinh that, macOS. */
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process')
const ROOT = path.resolve(__dirname, '..', '..'), X = require('../../src/xep-ghim')
const giu = (process.argv.find((x) => x.startsWith('giu=')) || '').slice(4)
let dat = 0, truot = 0
const kiem = (ten, ok, ct) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + ten + (ct == null || ct === '' ? '' : ' (' + ct + ')')) }
const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-ghim-')), GH = path.join(TAM, 'goc-hong')
/* Ban lam hong noi node_modules that bang junction: go day noi TRUOC roi moi xoa thu muc tam (xoa xuyen qua day noi la mat node_modules that). */
process.on('exit', () => { const j = path.join(GH, 'node_modules'); try { fs.unlinkSync(j) } catch (e) {} if (!fs.existsSync(j)) try { fs.rmSync(TAM, { recursive: true, force: true }) } catch (e) {} })

/* ── 1. Phep xep, chi tinh toan ── */
console.log('\n[1] Phep xep (khong can cua so)')
{
  let hat = Number(process.env.AIO_HAT || 20261229); const r = (a, b) => { hat = (hat * 1103515245 + 12345) & 0x7fffffff; return a + hat / 0x7fffffff * (b - a) }
  let ngoai = 0, de = 0, can = 0, lat = 0, n = 0, thua = 0
  const cham = (a, b) => a.x < b.x + b.w - 1 && a.x + a.w - 1 > b.x && a.y < b.y + b.h - 1 && a.y + a.h - 1 > b.y
  for (let i = 0; i < 20000; i++) {
    const W = { x: r(-2600, 2600) | 0, y: r(-900, 900) | 0, width: r(1000, 3840) | 0, height: r(600, 2100) | 0 }, p = r(0, 1) < .5 ? 'trai' : 'phai', so = 1 + (r(0, 7) | 0)
    const ds = Array.from({ length: so }, () => X.coGhim(r(60, W.width), r(40, W.height * 1.5), W, r(10, 45)))
    const nut = { x: p === 'phai' ? W.x + W.width - 72 : W.x + 20, y: W.y + W.height - 72, w: 52, h: 52 }
    const o = X.xepCot(ds, W, p, [nut]).map((q, j) => ({ ...q, ...ds[j] }))
    const day = ds.reduce((s, d) => s + (d.w + 12) * (d.h + 12), 0) / (W.width * W.height)
    if (o.some((a) => a.x < W.x || a.y < W.y || a.x + a.w > W.x + W.width + 1 || a.y + a.h > W.y + W.height + 1)) ngoai++
    if (day < .25) { n++; if (o.some((a, j) => o.some((b, k) => k < j && cham(a, b)))) de++; if (o.some((a) => cham(a, nut))) can++ }
    // lat guong: ben trai phai la anh soi guong cua ben phai
    const g = X.xepCot(ds, W, p === 'trai' ? 'phai' : 'trai', [{ x: 2 * W.x + W.width - nut.x - nut.w, y: nut.y, w: 52, h: 52 }])
    if (g.some((q, j) => Math.abs(2 * W.x + W.width - q.x - ds[j].w - o[j].x) > 1 || q.y !== o[j].y)) lat++
    if (o[0].y !== W.y + X.LE) thua++
  }
  kiem('20.000 cach xep ngau nhien: khong tam nao ra ngoai man', ngoai === 0, ngoai)
  kiem('Hang chua day man: khong tam nao de len nhau, khong de len nut tron', de <= n * .001 && can === 0, n + ' cach, de ' + de + ', can ' + can)
  kiem('Ben trai = soi guong cua ben phai; tam dau luon sat dinh', lat === 0 && thua === 0, lat + ' / ' + thua)
  const wa = { x: 0, y: 0, width: 2560, height: 1392 }
  const a = X.coGhim(1690, 823, wa, 20), b = X.coGhim(200, 90, wa, 20), c = X.coGhim(785, 2735, wa, 20), d = X.coGhim(1240, 44, wa, 20)
  kiem('Co: anh to ra dung 20 % be ngang; anh nho giu co that; anh chup cuon khong qua 60 % chieu cao; dai mong van cao 24', a.w === 512 && b.w === 200 && b.h === 90 && c.h === 835 && d.h === 24, JSON.stringify([a, b, c, d]))
  kiem('Cau hinh la: chuoi / NaN / ngoai khoang deu ve gia tri dung', X.coHopLe('x') === 20 && X.coHopLe(NaN) === 20 && X.coHopLe(3) === 10 && X.coHopLe(99) === 45 && X.phiaHopLe('x') === 'phai' && X.phiaHopLe('trai') === 'trai')
}

/* ── 2. App that, an ── */
function chay(ten, sf, goc) {
  const U = path.join(TAM, ten), anh = path.join(U, 'anh'), ra = path.join(U, 'kq.json'); fs.mkdirSync(anh, { recursive: true })
  fs.writeFileSync(path.join(U, 'cau-hinh.json'), JSON.stringify({ thuMucAnh: anh, hotkey: 'Control+Alt+Shift+F9', lang: 'vi', lanDauDaHien: true, tuChepXong: false, khayTuThu: 0, vungCuoi: { x: 614, y: 288, w: 973, h: 634 } }))
  const env = Object.assign({}, process.env, { AIO_USERDATA: U, AIO_LUONG: '0', AIO_THU_KHONG_MO: '1', AIO_GIU: giu && ten !== 'hong' ? path.resolve(giu) : '' }); delete env.ELECTRON_RUN_AS_NODE
  return new Promise((res) => {
    const p = spawn(require('electron'), [path.join(__dirname, 'ghim-main.cjs'), '--force-device-scale-factor=' + sf, '--', path.join(goc, 'src', 'main.js'), ra, path.join(__dirname, 'ghim-kich-ban.cjs')], { env, stdio: ['ignore', 'ignore', 'pipe'] })
    let loi = ''; p.stderr.on('data', (d) => { loi += d })
    const hen = setTimeout(() => { try { p.kill() } catch (e) {} }, 125000)
    p.on('close', (ma) => { clearTimeout(hen); let k = null; try { k = JSON.parse(fs.readFileSync(ra, 'utf8')) } catch (e) {} res(k || { loi: ['khong co ket qua, ma ' + ma + ' ' + loi.slice(-300)], trang: [] }) })
  })
}
/** Ban co y lam hong: chep src + assets roi doi dung nhung dong nay. Dong nao khong con thi bai bao ngay (doi chung chet). */
function banHong() {
  const g = GH; fs.cpSync(path.join(ROOT, 'src'), path.join(g, 'src'), { recursive: true }); fs.cpSync(path.join(ROOT, 'assets'), path.join(g, 'assets'), { recursive: true })
  fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(g, 'package.json')); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(g, 'node_modules'), 'junction')
  const sua = (f, a, b) => { const p = path.join(g, 'src', f), s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) throw new Error('doi chung khong khop trong ' + f + ': ' + a); fs.writeFileSync(p, s.replace(a, () => b)) }
  sua('preload-pin.js', "quality: 'best'", "quality: 'nearest'".replace('nearest', 'good') + ', _x: 0'); sua('pin/pin.js', 'const b = window.pinNet.ve(w, h)', 'const b = null')
  sua('pin/pin.js', 'if (coVe) { const nw', 'if (false) { const nw'); sua('pin/pin.js', 'daPhong = !!coVe', 'daPhong = false') // ve ngay tren tam nho
  sua('main.js', "khayThu.veNut('ghim thang')", "showShelf()")                                          // khay bung ra khi nem len ghim
  sua('main.js', 'if (!giu) { closeOverlay();', 'if (true) { closeOverlay();')                          // dong man chup truoc khi tam ghim hien
  sua('ghim-xep.js', 'if (rec.hang) xep(rec.man, 180) }', '}')                                          // dong mot tam, hang khong don
  sua('settings/settings.js', 'XepGhim.xepCot(ds, wa, gXem.phia, [nut])', "XepGhim.xepCot(ds, wa, 'trai', [nut])") // khung xem truoc noi sai ben
  return g
}
const gan = (a, b, s) => Math.abs(a - b) <= (s == null ? 2 : s)
const oGan = (a, b, s) => !!a && !!b && gan(a.x, b.x, s) && gan(a.y, b.y, s) && gan(a.w, b.w, s) && gan(a.h, b.h, s)

function cham(k, K) {
  const wa = k.wa, s = k.sf > 1 ? 3 : 1, mep = wa.x + wa.width - X.LE // man ti le le: Windows lam tron o cua so toi 2 diem moi canh
  K('App chay het kich ban, trang khong bao loi nao', k.loi.length === 0 && k.trang.length === 0 && (k.hopThoai || []).length === 0, [...k.loi, ...k.trang, ...(k.hopThoai || [])].join(' ; ').slice(0, 400))
  if (!k.nem || k.nem.length < 3) { K('Nem duoc 3 tam', false); return }
  const n = k.nem
  K('NEM LEN = GHIM: ba tam ve goc tren ben phai, tam sau nam ngay duoi tam truoc', n.every((x, i) => gan(x.o.x + x.o.w, mep, s) && gan(x.o.y, i ? n[i - 1].o.y + n[i - 1].o.h + X.KHE : wa.y + X.LE, s + 1)), JSON.stringify(n.map((x) => x.o)))
  K('Co mac dinh = 20 % be ngang man', n.every((x) => gan(x.o.w, wa.width * .2, s)), n[0].o.w + ' / ' + wa.width)
  K('Hinh bay trong man chup dap xuong DUNG cho cua so ghim hien ra', n.every((x) => x.cho && x.cho.cho && oGan(x.cho.cho, x.o, s + 1)), JSON.stringify(n.map((x) => x.cho && x.cho.cho && [x.cho.cho.x - x.o.x, x.cho.cho.y - x.o.y].map(Math.round))))
  K('Man chup chi dong SAU khi tam ghim da hien (khong ho mot nhip trong)', n.every((x) => x.dongSau >= 0 && x.dongSau < 400), n.map((x) => x.dongSau + ' ms').join(', '))
  K('Khay KHONG bung ra, chi con nut tron (nguoi dung dang de "Khong thu")', n.every((x) => x.nut === 1 && x.khay === 0 && x.khayHien === 0), n.map((x) => x.khayHien).join(','))
  K('Moi lan nem ra dung 1 file trong thu muc anh', k.fileNem === 3, k.fileNem)
  const z = k.sac || {}
  for (const t of ['macdinh', 'le', 'to']) if (z[t]) K('NET (' + t + ' ' + z[t].W + 'x' + z[t].H + '): hinh tren man khop anh goc thu bang Lanczos cua bai do, sac hon de Chromium tu thu', z[t].co.lech < 2 && z[t].co.sac > .97 && z[t].co.sac > z[t].khong.sac + .05, 'lech ' + z[t].co.lech + ', sac ' + z[t].co.sac + ' · khong co lop net: lech ' + z[t].khong.lech + ', sac ' + z[t].khong.sac)
  const l = k.lan
  K('LAN CHUOT: mot nac len to 10 %, ba nac xuong nho lai, luon dung ti le, giu goc phai', gan(l[1].Q.w / l[0].Q.w, 1.1, .02) && l[2].Q.w < l[1].Q.w * .8 && l.every((x) => gan(x.Q.w / x.Q.h, l[0].Q.w / l[0].Q.h, .06) && gan(x.Q.x + x.Q.w, mep, s)), l.map((x) => x.Q.w + 'x' + x.Q.h).join(' -> '))
  K('Tam duoi tu xich theo (cach dung ' + X.KHE + ')', l.every((x) => gan(x.P.y, x.Q.y + x.Q.h + X.KHE, s + 2)), l.map((x) => x.P.y - x.Q.y - x.Q.h).join(', '))
  K('Co san va co tran: khong nho hon 96 o canh dai, khong lon hon man', Math.max(k.lanSan.w, k.lanSan.h) >= 95 && k.lanTran.x >= wa.x && k.lanTran.y >= wa.y && k.lanTran.h <= wa.height, JSON.stringify([k.lanSan, k.lanTran]))
  K('Lan qua co that thi hit vao dung 100 % (diem doi diem)', k.vao100 === true)
  K('Phim 0 ve dung co mac dinh', gan(k.phim0.w, wa.width * .2, s), k.phim0.w)
  const g = k.goc
  K('NAM GOC KEO: to dan deu theo tay, dung ti le, goc doi dien dung yen', g.giua.every((x, i) => gan(x.x + x.w, g.truoc.x + g.truoc.w, s) && gan(x.y, g.truoc.y, s) && (!i || x.w > g.giua[i - 1].w)) && gan(g.sau.w / g.sau.h, g.truoc.w / g.truoc.h, .05), g.truoc.w + ' -> ' + g.sau.w)
  K('Nam goc tren-phai cung duoc; tha ra tam ve lai hang, tam duoi xich theo', g.giua2.length === 8 && g.q.w > g.qTruoc.w + 20 && gan(g.q.y, wa.y + X.LE, s) && gan(g.q.x + g.q.w, mep, s) && gan(g.p.y, g.q.y + g.q.h + X.KHE, s + 2), JSON.stringify([g.q, g.p]))
  K('File anh tren dia khong doi mot byte sau moi lan to nho', k.bamFile === true)
  const e = k.keo
  K('KEO RA khoi hang: tam do nam cho moi, tam con lai don len dau hang', gan(e.ra[0].x, e.truoc[0].x - 700, 4) && gan(e.ra[1].y, wa.y + X.LE, s), JSON.stringify(e.ra))
  K('THA GAN HANG: tu vao lai, xep o cuoi', gan(e.vao[0].x + e.vao[0].w, mep, s) && gan(e.vao[0].y, e.vao[1].y + e.vao[1].h + X.KHE, s + 2), JSON.stringify(e.vao))
  const v = k.ve
  K('VE: tam nho phong ra co that (vua man), tam khac dung yen', gan(v.trong.w, v.tt.coVe.w, 3) && v.trong.w > v.truoc.w * 1.5 && v.trong.x >= wa.x && v.trong.x + v.trong.w <= wa.x + wa.width + 1 && oGan(v.khac, v.khac2, 1), v.truoc.w + ' -> ' + v.trong.w)
  K('Luu xong tam thu ve dung cho cu, dung co cu; bo ve cung vay', oGan(v.sau, v.truoc, s) && oGan(v.huy, v.truoc, s), JSON.stringify([v.truoc, v.sau, v.huy]))
  K('File luu giu nguyen so diem anh (1600x900), net khung day 2 toi 4 px nhu ve tren anh to', v.co.width === 1600 && v.co.height === 900 && v.day >= 1.5 && v.day <= 4.5, v.co.width + 'x' + v.co.height + ', net ' + v.day)
  const q = k.cat, u = k.hong
  if (q && u) {
    const tl = q.sz.width / q.sz.height
    K('CAT bo khuc giua tren tam nho: file thap xuong, tam ghim thu ve giu dung muc phong, khong meo', q.sz.width === 1600 && q.sz.height < 720 && gan(q.P.w, q.c0.P.w, s) && gan(q.P.w / q.P.h, tl, .08), q.sz.width + 'x' + q.sz.height + ', tam ' + q.P.w + 'x' + q.P.h)
    K('Tam thu hai cua CUNG file doi theo anh moi, giu co rieng cua no', q.ttE.ih === q.sz.height && gan(q.E.w, q.c0.E.w, s) && gan(q.E.w / q.E.h, tl, .1), JSON.stringify(q.E))
    K('Luu HONG (file chi doc): bao nguoi dung 1 lan, file nguyen ven, tam ghim ve dung cho va dung co cu', u.bao === 1 && u.nguyen && oGan(u.truoc, u.sau, s) && u.tt.mode === 'view', JSON.stringify([u.bao, u.truoc, u.sau]))
  } else K('Chay duoc phan cat bo va luu hong', false)
  const D = k.dua
  if (D) K('Hai tam CUNG file bam Xong cung luc: net cua tam truoc con trong file, tam sau khong ghi de ma bao nguoi dung', D.P >= 2 && D.E === 0 && D.bao === 1 && D.ttP.mode === 'view' && D.ttE.mode === 'view', JSON.stringify([D.P, D.E, D.bao]))
  else K('Chay duoc phan hai tam cung file', false)
  const Z = k.cham
  K('Ghi file cham, tam sau bam Xong roi DONG luon: net cua tam truoc van con, tam sau khong ghi de', !!Z && Z.A >= 2 && Z.B === 0 && Z.dong, Z && JSON.stringify([Z.A, Z.B]))
  K('Mot tam luu hai lan lien nhau khi may ghi cham: ca hai net deu con trong file', !!Z && Z.lien[0] >= 2 && Z.lien[1] >= 2 && Z.tt.mode === 'view', Z && JSON.stringify(Z.lien))
  K('Dang ghi cham: Ctrl+C chep ban VUA ve, khong phai anh cu', !!Z && Z.chep >= 2, Z && Z.chep)
  K('Lop sua cu con mo, luu roi vao ve lai ngay va luu tiep: bon net truoc sau deu con', !!Z && Z.coLop && Z.lop.every((n) => n >= 2), Z && JSON.stringify(Z.lop))
  const V = k.giuaVe
  K('Doi co trong Cai dat luc DANG VE: cua so dung yen, thoat ve moi theo co moi', !!V && oGan(V.r0, V.r1, s) && gan(V.r2.w, wa.width * .1, s) && V.tt.mode === 'view', V && JSON.stringify([V.r0.w, V.r1.w, V.r2.w]))
  K('Tam ti hon 24x24: bam nut Dong bang chuot la dong', !!k.ti && k.ti.dong === true, JSON.stringify(k.ti))
  const h = k.khay
  K('Bam anh trong KHAY: tam hinh bay (san dien hien roi an), vao cuoi hang, khay van mo', h.co && h.o.length === h.n0 + 1 && h.sanDien.join() === 'show,hide' && h.moSau === true, JSON.stringify(h.sanDien))
  K('Hang ghim khong de len khay dang mo', h.co && h.o.every((a) => !(a.x < h.b.x + h.b.width && a.x + a.w > h.b.x && a.y < h.b.y + h.b.height && a.y + a.h > h.b.y)))
  const c = k.cd
  if (c && c.co30 && c.trai) {
    const B = k.bounds, p = (x) => ({ x: x.x * B.width + B.x, y: x.y * B.height + B.y, w: x.w * B.width, h: x.h * B.height })
    const moi = c.co30.o[c.co30.o.length - 1]
    K('CAI DAT: khung xem truoc ve dung be rong + dung mep nhu tam ghim that (20 %, 30 %)', gan(p(c.dau.tam[0]).w, wa.width * .2, 6) && gan(p(c.dau.tam[0]).x + p(c.dau.tam[0]).w, mep, 8) && gan(p(c.co30.xem.tam[0]).w, wa.width * .3, 6) && c.co30.xem.so === '30%', Math.round(p(c.co30.xem.tam[0]).w) + ' / ' + moi.w)
    K('Keo thanh truot: tam dang ghim doi co ngay, tam da tu keo co thi giu nguyen', gan(moi.w, wa.width * .3, s) && gan(c.co30.o[0].w, c.truoc[0].w, s) && gan(c.co30.o[1].w, c.truoc[1].w, s), c.truoc.map((x) => x.w) + ' -> ' + c.co30.o.map((x) => x.w))
    K('Chon Ben trai: ca hang sang mep trai, khung xem truoc cung vay, luu vao cau hinh', c.trai.o.filter((x) => gan(x.x, wa.x + X.LE, s)).length >= 2 && c.trai.o.every((x) => x.x < wa.x + wa.width / 2) && gan(p(c.trai.xem.tam[0]).x, wa.x + X.LE, 6) && c.luu.ghimPhia === 'trai' && c.luu.ghimCo === 30, JSON.stringify(c.trai.o.map((x) => x.x)))
  } else K('Mo duoc Cai dat', false)
  const d = k.dong, dau = (a) => Math.min(...a.map((x) => x.y))
  K('DONG mot tam: cac tam con lai don len, khong de lo cho trong', d.sau.length === d.truoc.length - 1 && gan(dau(d.sau), wa.y + X.LE, s) && d.sau.slice().sort((a, b) => a.y - b.y).every((x, i, a) => !i || x.x !== a[i - 1].x || gan(x.y, a[i - 1].y + a[i - 1].h + X.KHE, s + 2)), JSON.stringify(d.sau))
}

;(async () => {
  const t0 = Date.now(), hong = banHong()
  const [a, b, c] = await Promise.all([chay('man100', 1, ROOT), chay('man150', 1.5, ROOT), chay('hong', 1, hong)])
  console.log('\n[2] App that, man 100 %'); cham(a, kiem)
  console.log('\n[3] App that, man 150 %'); cham(b, kiem)
  console.log('\n[4] Doi chung: ban co y lam hong 6 cho, cac muc nay PHAI truot')
  const kqC = []; try { cham(c, (t, ok) => kqC.push([t, ok])) } catch (e) { kqC.loi = e.message }
  for (const m of ['NET (macdinh', 'File luu giu nguyen', 'Khay KHONG bung ra', 'Man chup chi dong SAU', 'DONG mot tam', 'CAI DAT: khung xem truoc']) { const x = kqC.find(([t]) => t.startsWith(m)); kiem('bat duoc: ' + m, !!x && !x[1], x ? '' : 'muc khong chay: ' + (kqC.loi || '') + ' ' + c.loi.join(' ').slice(0, 200)) }
  console.log('\nTONG: ' + dat + ' dat, ' + truot + ' truot · ' + Math.round((Date.now() - t0) / 1000) + ' giay')
  process.exit(truot ? 1 : 0)
})()
