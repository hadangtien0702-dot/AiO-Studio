'use strict'
/* KHO DAI STORYBOARD (29/09, anh chot): moi luot QUAY 3 GIAY = 1 dai, GIU LAI sau khi tat app, tach han khoi khay
   anh thuong. Moi dai = 1 thu muc <userData>/storyboard/<id>/ gom khung-<seq>.jpg (JPEG q92, cao toi da 1080 px) +
   dai.json { id, taoLuc, khung: [{ seq, w, h }] }. Xoa khung = xoa DUNG file khung + bo khoi dai.json (giu SO GOC —
   anh chon "Giu so goc"). Xoa dai = xoa DUNG thu muc dai do (ten = id do app tao, khong bao gio xoa theo mau).
   ☠️ userData, KHONG phai thu muc cai (cai de NSIS xoa sach $INSTDIR — so loi #11).
   28/12 (soat, cung goc so loi #30): dai.json ghi qua ghiBen (ep xuong dia). dai.json mat / hong ma khung-*.jpg con thi DUNG LAI tu chinh
   cac khung do; truoc day ca dai bien khoi khay trong im lang. File chi dang bi khoa thi khong ket luan, lan sau doc lai. */
const fs = require('fs')
const path = require('path')
const { ghiBen } = require('./ghi-ben')

let GOC = null
const MAU_ID = /^dai-\d{8}-\d{6}-\d{3}$/ // dai-YYYYMMDD-HHMMSS-mmm: chi dung dung ten do app tao

function khoiTao(thuMucUserData) { GOC = path.join(thuMucUserData, 'storyboard') }
function thuMuc(id) {
  if (!GOC || !MAU_ID.test(String(id))) return null
  return path.join(GOC, id)
}

/* khung: [{ seq, image (NativeImage) }] -> id dai moi, hoac null neu ghi hong (ben goi phai kiem). */
function luuDai(khung) {
  if (!GOC || !khung || !khung.length) return null
  const d = new Date()
  const p = (v, k) => String(v).padStart(k || 2, '0')
  let id = '', dir = '', cuaMinh = false
  try {
    fs.mkdirSync(GOC, { recursive: true })
    for (let i = 0; ; i++) { // thu muc phai la MOI (dong ho bi chinh lui: ten da co thi nhich mot mili giay)
      id = 'dai-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '-' + p(d.getMilliseconds(), 3)
      dir = path.join(GOC, id)
      try { fs.mkdirSync(dir); cuaMinh = true; break } catch (e) {
        if (!e || e.code !== 'EEXIST' || i >= 5000) throw e
        d.setMilliseconds(d.getMilliseconds() + 1)
      }
    }
    const ghi = []
    for (const k of khung) {
      const sz = k.image.getSize()
      const img = sz.height > 1080 ? k.image.resize({ height: 1080, quality: 'best' }) : k.image
      const s2 = img.getSize()
      fs.writeFileSync(path.join(dir, 'khung-' + k.seq + '.jpg'), img.toJPEG(92))
      ghi.push({ seq: k.seq, w: s2.width, h: s2.height })
    }
    ghiMeta(dir, { id, taoLuc: d.toISOString(), khung: ghi })
    return id
  } catch (e) {
    if (cuaMinh) { try { fs.rmSync(dir, { recursive: true, force: true }) } catch (e2) {} } // thu muc do chinh lan goi nay tao: khong de lai dai thieu khung
    return null
  }
}

function ghiMeta(dir, meta) { ghiBen(path.join(dir, 'dai.json'), JSON.stringify(meta)) }

/* Co cua mot file JPEG doc tu dau file, null neu khong phai JPEG tron ven (rong, toan so 0, cut duoi). */
function coJpeg(f) {
  try {
    const b = fs.readFileSync(f)
    if (b.length < 100 || b[0] !== 0xFF || b[1] !== 0xD8 || b[b.length - 2] !== 0xFF || b[b.length - 1] !== 0xD9) return null
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xFF) return null
      const m = b[i + 1]
      if (m === 0xFF) { i++; continue }
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }
      if (m === 0xDA || m === 0xD9) return null
      i += 2 + b.readUInt16BE(i + 2)
    }
  } catch (e) {}
  return null
}
function dungLai(id, dir) {
  const khung = []
  for (const t of fs.readdirSync(dir)) {
    const r = /^khung-(\d{1,2})\.jpg$/.exec(t)
    const c = r && coJpeg(path.join(dir, t))
    if (c && c.w && c.h) khung.push({ seq: Number(r[1]), w: c.w, h: c.h })
  }
  if (!khung.length) return null
  khung.sort((a, b) => a.seq - b.seq)
  const g = /^dai-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)-(\d{3})$/.exec(id)
  return { id, taoLuc: new Date(+g[1], g[2] - 1, +g[3], +g[4], +g[5], +g[6], +g[7]).toISOString(), khung }
}

function docMeta(id) {
  const dir = thuMuc(id)
  if (!dir) return null
  const f = path.join(dir, 'dai.json')
  let txt = null
  try { txt = fs.readFileSync(f, 'utf8') } catch (e) {
    if (!e || e.code !== 'ENOENT') return null // dang bi khoa / mat quyen: khong dung toi, lan sau doc lai
  }
  try {
    if (txt !== null) {
      try {
        const m = JSON.parse(txt.charCodeAt(0) === 0xFEFF ? txt.slice(1) : txt)
        if (m && Array.isArray(m.khung)) return m
      } catch (e) {}
      fs.renameSync(f, path.join(dir, 'dai.hong-' + Date.now() + '.json')) // giu ban hong, khong ghi de len no
    }
    const m = dungLai(id, dir)
    if (m) ghiMeta(dir, m)
    return m
  } catch (e) { return null }
}

/* Moi dai con khung, MOI NHAT truoc. */
function danhSach() {
  if (!GOC || !fs.existsSync(GOC)) return []
  const ds = []
  let tenDai = []
  try { tenDai = fs.readdirSync(GOC) } catch (e) { return [] }
  for (const ten of tenDai) {
    if (!MAU_ID.test(ten)) continue
    const m = docMeta(ten)
    if (m && m.khung && m.khung.length) ds.push(m)
  }
  return ds.sort((a, b) => (a.taoLuc < b.taoLuc ? 1 : -1))
}

function duongKhung(id, seq) {
  const dir = thuMuc(id)
  if (!dir || !/^\d{1,2}$/.test(String(seq))) return null
  const f = path.join(dir, 'khung-' + seq + '.jpg')
  return fs.existsSync(f) ? f : null
}

/* Bo 1 khung. Het khung -> xoa ca dai. Tra ve meta moi (null = dai da het/khong co). Nem loi khi dai CON ma so khong doc / ghi duoc (dang bi khoa, dia day):
   ben goi phai bao that bai, khong thi giao dien an khung roi mo lai khung hien ra nhu cu (28/12). */
function boKhung(id, seq) {
  const m = docMeta(id)
  if (!m) {
    const dir = thuMuc(id)
    if (dir && fs.existsSync(path.join(dir, 'dai.json'))) throw new Error('so cua dai dang bi khoa')
    return null
  }
  const f = duongKhung(id, seq)
  m.khung = m.khung.filter((k) => k.seq !== Number(seq))
  if (!m.khung.length) { xoaDai(id); return null }
  ghiMeta(thuMuc(id), m)
  if (f) { try { fs.unlinkSync(f) } catch (e) {} }
  return m
}

function xoaDai(id) {
  const dir = thuMuc(id)
  if (!dir || !fs.existsSync(dir)) return false
  fs.rmSync(dir, { recursive: true, force: true })
  return true
}

module.exports = { khoiTao, luuDai, danhSach, duongKhung, boKhung, xoaDai, MAU_ID }
