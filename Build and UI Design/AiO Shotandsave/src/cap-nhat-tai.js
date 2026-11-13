'use strict'
/* Tu cap nhat TRONG APP tren Windows (13/11/2026).
   Anh: "giong nhu anh xai Adobe ... nguoi ta co the update truc tiep o trong app luon, khong can phai di ra ngoai trang web".

   Luong: cap-nhat.js bao co ban moi (file ban-moi.json co them khoi `win: { kichThuoc, sha256 }`)
     -> chuanBi(): TAI NEN bo cai vao <userData>/cap-nhat/ (im lang, loi chi ghi log)
     -> nguoi dung bam "Cap nhat" -> cai(): cho tai xong (hien %), kiem lai ma file, ghi moc, goi bo cai
        `--updated /S --force-run` (NSIS mot-cu-bam cua electron-builder: cai im lang roi TU MO LAI app), thoat app.
     -> lan mo ke tiep: donDep() doc moc -> biet vua cap nhat xong hay cai hong, xoa bo cai da dung.

   Vi sao khong dung electron-updater: app chua ky so, da co san cap-nhat.js + bai do voi may chu gia; phan them chi
   la tai + bam + chay. Doi lai: moi lan tai CA bo cai (~96 MB), khong tai phan chenh lech.

   An toan: chi chay file co DUNG kich thuoc + DUNG sha256 ghi trong ban-moi.json (file nay lay qua https tu web cua
   minh). Sai mot byte -> xoa, khong chay. Link cuoi cung (sau chuyen huong) phai la https.

   Mac: KHONG di qua day (quyet dinh 21/09: khong mua Apple Developer) -> trangThai().tuCai luon false tren Mac.
   Module thuan (khong require electron): moi thu ben ngoai truyen qua tham so de bai do chay an. */

const path = require('path')
const { chuanPhienBan, soSanh } = require('./cap-nhat')

const TOI_DA_BYTE = 600 * 1024 * 1024 // bo cai that ~96 MB; qua 600 MB la khong phai file cua minh
const DUNG_IM_MS = 30 * 1000          // 30 giay khong nhan them byte nao -> bo luot tai
const THAM_SO_CAI = ['--updated', '/S', '--force-run'] // --updated: khong hoi "app dang chay"; /S: im lang; --force-run: cai xong mo lai app
const TIEN_TO = 'AiO-Shot-and-Save-Setup-'
const CHO_XOA_LAI_MS = [15 * 1000, 60 * 1000, 5 * 60 * 1000, 30 * 60 * 1000] // thu xoa lai bo cai da dung (xem henXoaLai)

function tenBoCai(v) { return TIEN_TO + v + '.exe' }
function laSha256(s) { return typeof s === 'string' && /^[0-9a-f]{64}$/i.test(s) }
function laKichThuoc(n) { return Number.isInteger(n) && n > 0 && n <= TOI_DA_BYTE }

/** Bam sha256 + dem byte mot file tren dia. */
function bamFile(o, duong) {
  return new Promise((ok, loi) => {
    const h = o.crypto.createHash('sha256')
    let n = 0
    const s = o.fs.createReadStream(duong)
    s.on('data', (d) => { h.update(d); n += d.length })
    s.on('error', loi)
    s.on('end', () => ok({ sha256: h.digest('hex'), kichThuoc: n }))
  })
}

/**
 * Tai bo cai ve `dich`. Ghi vao `dich.part` truoc, DUNG kich thuoc + DUNG sha256 moi doi ten thanh `dich`.
 * File `dich` da co san va dung ma -> dung lai, khong tai (tra daCoSan: true).
 * @param {object} o  fetch, fs, crypto, link, dich, kichThuoc, sha256, onTienDo(phanTram, byte), dungImMs, chapNhanHttp
 * @returns {Promise<{duong:string, daCoSan:boolean}>}  loi -> nem Error(ma loi ngan), khong de lai file do
 */
async function taiBoCai(o) {
  const fs = o.fs
  if (!laSha256(o.sha256) || !laKichThuoc(o.kichThuoc)) throw new Error('thieu-ma-kiem')
  const duocPhep = (u) => typeof u === 'string' && (/^https:/i.test(u) || (!!o.chapNhanHttp && /^http:/i.test(u)))
  if (!duocPhep(o.link)) throw new Error('link-khong-https')
  const ma = o.sha256.toLowerCase()
  const xoa = (f) => { try { fs.unlinkSync(f) } catch (e) {} }
  if (fs.existsSync(o.dich)) {
    let cu = null
    try { cu = await bamFile(o, o.dich) } catch (e) {}
    if (cu && cu.kichThuoc === o.kichThuoc && cu.sha256 === ma) return { duong: o.dich, daCoSan: true }
    xoa(o.dich)
  }
  const tam = o.dich + '.part'
  xoa(tam)
  fs.mkdirSync(path.dirname(o.dich), { recursive: true })
  const ac = new AbortController()
  const dungIm = o.dungImMs || DUNG_IM_MS
  let canh = null, lyDoHuy = null, ra = null
  const datCanh = () => {
    clearTimeout(canh)
    canh = setTimeout(() => { lyDoHuy = 'dung-im'; try { ac.abort() } catch (e) {} }, dungIm)
  }
  try {
    datCanh()
    const res = await o.fetch(o.link, { signal: ac.signal, cache: 'no-store', redirect: 'follow' })
    if (!res || res.status !== 200) throw new Error('http-' + (res && res.status))
    const cuoi = typeof res.url === 'string' && res.url ? res.url : o.link
    if (!duocPhep(cuoi)) throw new Error('link-khong-https') // chuyen huong sang http -> bo
    const cl = res.headers && res.headers.get ? res.headers.get('content-length') : null
    if (cl && Number(cl) !== o.kichThuoc) throw new Error('sai-kich-thuoc')
    if (!res.body || !res.body.getReader) throw new Error('khong-co-luong')
    const doc = res.body.getReader()
    ra = fs.createWriteStream(tam)
    let loiGhi = null
    ra.on('error', (e) => { loiGhi = e; try { ac.abort() } catch (e2) {} })
    const h = o.crypto.createHash('sha256')
    let n = 0, pCu = -1
    for (;;) {
      const { done, value } = await doc.read()
      if (done) break
      datCanh()
      n += value.length
      if (n > o.kichThuoc) throw new Error('sai-kich-thuoc')
      h.update(value)
      if (!ra.write(value)) {
        // Dia ghi cham hon mang: cho 'drain'. Go CA HAI tai nghe khi xong, khong thi moi lan cho de lai mot tai nghe
        // 'error' (bo cai 96 MB cho hang nghin lan -> Node canh bao ro ri, bai do bat duoc 13/11).
        const dang = ra
        await new Promise((r) => {
          const xong = () => { dang.removeListener('drain', xong); dang.removeListener('error', xong); r() }
          dang.once('drain', xong); dang.once('error', xong)
        })
      }
      if (loiGhi) throw loiGhi
      const p = Math.floor(n * 100 / o.kichThuoc)
      if (p !== pCu) { pCu = p; try { o.onTienDo && o.onTienDo(p, n) } catch (e) {} }
    }
    clearTimeout(canh)
    const dong = ra
    await new Promise((ok, loi) => { dong.once('error', loi); dong.end(ok) })
    ra = null
    if (loiGhi) throw loiGhi
    if (n !== o.kichThuoc) throw new Error('thieu-byte')
    if (h.digest('hex') !== ma) throw new Error('sai-ma-kiem')
    fs.renameSync(tam, o.dich)
    return { duong: o.dich, daCoSan: false }
  } catch (e) {
    clearTimeout(canh)
    try { ac.abort() } catch (e2) {}
    if (ra) {
      const dong = ra
      await new Promise((r) => { if (dong.destroyed) return r(); dong.once('close', r); dong.destroy(); setTimeout(r, 2000) })
    }
    xoa(tam)
    throw new Error(lyDoHuy || (e && e.message) || String(e))
  }
}

/**
 * Goi bo cai TACH ROI khoi app (detached) de no con song sau khi app thoat.
 * Cho su kien 'spawn' moi coi la da goi duoc; file khong chay duoc (bi xoa, bi chan) -> nem loi.
 * @param {Function} spawn  child_process.spawn
 */
function goiBoCai(spawn, exe, thamSo) {
  return new Promise((ok, loi) => {
    let con
    try { con = spawn(exe, thamSo, { detached: true, stdio: 'ignore' }) } catch (e) { return loi(e) }
    con.once('error', loi)
    con.once('spawn', () => { try { con.unref() } catch (e) {} ok() })
  })
}

/**
 * @param {object} o
 *  fetch, fs, crypto      -> truyen thang cho taiBoCai
 *  thuMuc                 -> noi dat bo cai tai ve (<userData>/cap-nhat); thu muc cua RIENG phan nay
 *  phienBan               -> ban dang chay
 *  layBan()               -> { phienBan, link, kichThuoc, sha256 } neu co ban moi TU CAI DUOC, khong thi null
 *  dangBan()              -> true khi dang chup / quay (khong tai nen, khong cai)
 *  chay(duongExe, thamSo) -> Promise: goi bo cai tach roi khoi app; nem loi neu khong goi duoc
 *  thoat()                -> thoat app (main.js: forceQuit)
 *  khiDoi(tt, doiBuoc)    -> trang thai doi; doiBuoc = true khi BUOC doi (khong chi phan tram)
 *  ghiLog(m), now(), dungImMs, chapNhanHttp
 */
function taoTuCai(o) {
  const fs = o.fs
  const now = o.now || Date.now
  const log = (m) => { try { o.ghiLog && o.ghiLog('tu-cai: ' + m) } catch (e) {} }
  const fileMoc = path.join(o.thuMuc, 'vua-cai.json')
  const xoa = (f) => { try { fs.unlinkSync(f) } catch (e) {} }

  /* buoc: 'nghi' | 'dang-tai' | 'san-sang' | 'dang-cai' | 'loi'
     nguoiBam: true khi nguoi dung DA bam Cap nhat (giao dien chi hien % va loi khi co co nay; tai nen thi im lang) */
  const st = { buoc: 'nghi', phanTram: 0, phienBan: null, loi: null, nguoiBam: false }
  function trangThai() { return Object.assign({}, st) }
  function dat(m) {
    const doiBuoc = m.buoc !== undefined && m.buoc !== st.buoc
    Object.assign(st, m)
    try { o.khiDoi && o.khiDoi(trangThai(), doiBuoc) } catch (e) {}
  }

  let dangTai = null // { phienBan, p }: mot luot tai cho mot phien ban, ai goi cung cho chung luot do
  function taiVe(ban) {
    if (dangTai && dangTai.phienBan === ban.phienBan) return dangTai.p
    const sanRoi = st.buoc === 'san-sang' && st.phienBan === ban.phienBan
    const p = (async () => {
      dat({ buoc: 'dang-tai', phanTram: sanRoi ? 100 : 0, phienBan: ban.phienBan, loi: null })
      const r = await taiBoCai({
        fetch: o.fetch, fs, crypto: o.crypto, dungImMs: o.dungImMs, chapNhanHttp: o.chapNhanHttp,
        link: ban.link, dich: path.join(o.thuMuc, tenBoCai(ban.phienBan)), kichThuoc: ban.kichThuoc, sha256: ban.sha256,
        onTienDo: (pt) => { if (pt !== st.phanTram) dat({ phanTram: pt }) },
      })
      dat({ buoc: 'san-sang', phanTram: 100 })
      return r
    })()
    const luot = { phienBan: ban.phienBan, p }
    dangTai = luot
    p.catch(() => {}).finally(() => { if (dangTai === luot) dangTai = null })
    return p
  }

  /** Tai nen, im lang. Goi khi vua biet co ban moi + luc mo app. Loi -> ve 'nghi', chi ghi log. */
  async function chuanBi() {
    const ban = o.layBan && o.layBan()
    if (!ban) return { ok: false, loi: 'khong-co-ban' }
    if (st.buoc === 'dang-cai' || st.buoc === 'loi') return { ok: false, loi: st.buoc }
    if (st.buoc === 'san-sang' && st.phienBan === ban.phienBan) return { ok: true }
    if (!dangTai) {
      let busy = false
      try { busy = !!(o.dangBan && o.dangBan()) } catch (e) {}
      if (busy) return { ok: false, loi: 'ban' }
    }
    try {
      const r = await taiVe(ban)
      log('bo cai ' + ban.phienBan + (r.daCoSan ? ' da co san' : ' da tai xong'))
      return { ok: true }
    } catch (e) {
      log('tai nen khong duoc: ' + e.message)
      if (!st.nguoiBam) dat({ buoc: 'nghi', phanTram: 0, loi: null })
      return { ok: false, loi: e.message }
    }
  }

  let dangCai = null
  /** Nguoi dung bam "Cap nhat". Tra { ok } (app sap thoat) hoac { ok:false, loi }. */
  function cai() {
    if (dangCai) return dangCai
    dangCai = (async () => {
      const ban = o.layBan && o.layBan()
      if (!ban) return { ok: false, loi: 'khong-co-ban' }
      const ban0 = () => { try { return !!(o.dangBan && o.dangBan()) } catch (e) { return false } }
      if (ban0()) return { ok: false, loi: 'ban' }
      st.nguoiBam = true
      try {
        const r = await taiVe(ban) // file da san thi buoc nay chi bam lai file (kiem lan cuoi truoc khi chay)
        if (ban0()) { // nguoi dung bat dau chup / quay trong luc cho tai -> khong cat ngang
          st.nguoiBam = false
          return { ok: false, loi: 'ban' }
        }
        dat({ buoc: 'dang-cai', phanTram: 100 })
        fs.mkdirSync(o.thuMuc, { recursive: true })
        fs.writeFileSync(fileMoc, JSON.stringify({ tu: o.phienBan, den: ban.phienBan, link: ban.link, luc: now() }))
        await o.chay(r.duong, THAM_SO_CAI.slice())
        log('da goi bo cai ' + ban.phienBan + ' (dang chay ' + o.phienBan + '), thoat app')
        await o.thoat()
        return { ok: true }
      } catch (e) {
        xoa(fileMoc)
        const loi = (e && e.message) || String(e)
        log('khong cap nhat duoc: ' + loi)
        dat({ buoc: 'loi', loi })
        return { ok: false, loi }
      }
    })().finally(() => { dangCai = null })
    return dangCai
  }

  /** Sau loi, nguoi dung bam "Kiem tra ngay" -> cho thu lai tu dau. */
  function datLai() {
    if (st.buoc !== 'loi') return
    st.nguoiBam = false
    dat({ buoc: 'nghi', phanTram: 0, loi: null })
  }

  /* Xoa bo cai da dung. ☠️ Dien tap tren bo cai that (13/11) bat duoc: luc bo cai MO LAI app thi chinh bo cai CON DANG CHAY
     va giu khoa file cua no -> xoa ngay luc mo app that bai im lang, ~100 MB nam lai toi lan mo app sau (app khay hiem khi
     mo lai). Nen: xoa khong duoc thi hen thu lai 15 giay / 1 phut / 5 phut / 30 phut. Bai do gia khong the thay loi nay. */
  const hen = o.hen || ((fn, ms) => setTimeout(fn, ms))
  const thuXoa = (f) => { try { fs.unlinkSync(f); return true } catch (e) { return !fs.existsSync(f) } }
  function henXoaLai(ds, lan) {
    const h = hen(() => {
      const con = ds.filter((f) => !thuXoa(f))
      if (!con.length) return log('da xoa bo cai da dung (thu lai lan ' + (lan + 1) + ')')
      if (lan + 1 < CHO_XOA_LAI_MS.length) return henXoaLai(con, lan + 1)
      log('KHONG xoa duoc ' + con.length + ' file bo cai da dung, de lan mo app sau')
    }, CHO_XOA_LAI_MS[lan])
    if (h && h.unref) h.unref() // hen gio khong giu app song
  }

  /**
   * Goi MOT lan luc mo app: doc moc lan cap nhat truoc + xoa bo cai da dung / file tai do.
   * Chi dung toi file trong `thuMuc` co ten dung mau cua minh.
   * @returns {{tu:string, den:string, link:string|null, thanhCong:boolean}|null}
   */
  function donDep() {
    let kq = null
    try {
      const m = JSON.parse(fs.readFileSync(fileMoc, 'utf8'))
      if (m && chuanPhienBan(m.den)) {
        kq = {
          tu: typeof m.tu === 'string' ? m.tu : '', den: m.den,
          link: typeof m.link === 'string' && /^https:/i.test(m.link) ? m.link : null,
          thanhCong: soSanh(o.phienBan, m.den) >= 0,
        }
      }
    } catch (e) {}
    xoa(fileMoc)
    let ds = []
    try { ds = fs.readdirSync(o.thuMuc) } catch (e) {}
    const chuaXoa = []
    for (const f of ds) {
      if (!f.startsWith(TIEN_TO)) continue
      const p = path.join(o.thuMuc, f)
      if (f.endsWith('.exe.part')) { if (!thuXoa(p)) chuaXoa.push(p); continue }
      if (!f.endsWith('.exe')) continue
      const v = f.slice(TIEN_TO.length, -4)
      if ((!chuanPhienBan(v) || soSanh(v, o.phienBan) <= 0) && !thuXoa(p)) chuaXoa.push(p)
    }
    if (chuaXoa.length) henXoaLai(chuaXoa, 0)
    if (kq) log('lan truoc cap nhat ' + kq.tu + ' -> ' + kq.den + ': ' + (kq.thanhCong ? 'XONG' : 'KHONG THANH (dang chay ' + o.phienBan + ')'))
    return kq
  }

  return { trangThai, chuanBi, cai, datLai, donDep }
}

module.exports = { CHO_XOA_LAI_MS, taoTuCai, taiBoCai, goiBoCai, bamFile, tenBoCai, laSha256, laKichThuoc, THAM_SO_CAI, TOI_DA_BYTE, DUNG_IM_MS }
