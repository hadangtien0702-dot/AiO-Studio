'use strict'

/* =========================================================================
   kho.js — noi anh SONG THAT tren dia + cau hinh nho vi tri khay.
   -------------------------------------------------------------------------
   Khay anh chi la CAI NHIN. File that nam trong thu muc nay — do la ly do
   dong cua so ghim / tat app khong lam mat anh, va la nen de sau nay
   keo-tha file ra Premiere / Zalo / Messenger.
   ========================================================================= */

const { app } = require('electron')
const path = require('path')
const { ghiBen } = require('./ghi-ben')
const fs = require('fs')

/**
 * Thu muc GOC cua tool (noi dat package.json / file .exe khi da dong goi).
 * Khi chua dong goi: `app.getAppPath()` = thu muc du an.
 * Khi da dong goi: ma nguon nam trong app.asar (KHONG ghi duoc) — phai lay
 * thu muc chua file .exe.
 */
function thuMucGoc() {
  return app.isPackaged ? path.dirname(app.getPath('exe')) : app.getAppPath()
}

/**
 * Thu muc luu anh. Mac dinh:
 *   - ban dong goi: %LOCALAPPDATA%/AiO Shot & Save/Anh chup (NGOAI thu muc cai)
 *   - chay tu nguon: <thu muc du an>/Anh chup
 *
 * ☠️ 14/09 MAT ANH THAT: mac dinh cu la <thu muc cai>/Anh chup. Bo cai NSIS
 * one-click khi CAI DE xoa sach thu muc cai roi moi chep ban moi -> 2 anh anh
 * Tien chup sang 14/09 bien mat (khong vao thung rac), phai cuu tu ban sao
 * harness. Moi lan cap nhat = mat het anh nguoi dung de mac dinh. Anh KHONG
 * duoc nam trong thu muc cai. Dung LOCALAPPDATA (khong roaming, khong OneDrive)
 * — cung thu muc ban Tauri tung dung, 75 anh cu van o do.
 *
 * ☠️ ANH TIEN NGHIEM CAM luu vao `Pictures` mac dinh cua may (24/08).
 * Ly do do duoc: may nay co `Pictures` bi OneDrive doi huong sang
 * `C:\Users\hadan\OneDrive\Pictures` — moi tam chup se tu dong bay len dam may.
 * ⇒ Anh phai nam TRONG thu muc cua tool. Dung `app.getPath('pictures')` o day.
 */
function thuMucAnh() {
  const c = docCauHinh()
  if (c.thuMucAnh) return c.thuMucAnh
  if (app.isPackaged) {
    /* ☠️ 14/09 (0.4.16): KHONG dau '&', KHONG dau cach trong duong dan mac dinh.
       Do that: cung file, cung vi tri AppData\Local, cung quyen — thu muc
       `AiO Shot & Save\Anh chup` keo vao Chrome/Messenger/Lark/Teams/Zalo web
       la file RONG (Chrome: size=0, lastMod=gio tha; Lark: -1 byte); doi sang
       `AiOTest` (khong &, khong cach) la nhan du 805.735 byte. Chromium cap
       quyen doc file tha theo chuoi duong dan, gap '&' la lech. Thu muc nguoi
       dung tu chon co '&' van se dinh — viec cho. */
    const goc = process.env.LOCALAPPDATA || app.getPath('userData')
    return path.join(goc, 'shotandsave') // 14/09 anh Tien: "doi ten folder, file thanh shotandsave"
  }
  return path.join(thuMucGoc(), 'Anh chup')
}

/* ── KEO-THA AN TOAN (14/09) ─────────────────────────────────────────────
   Anh Tien: "anh khong biet '&' la ky tu dac biet — em lam sao de khong loi ky tu
   do anh la duoc". Do that: duong dan co '&' (thu muc nguoi dung tu chon) -> app
   Chromium (Chrome/Lark/Teams/Zalo/Messenger) nhan file RONG. Cach: luc keo, neu
   duong dan co ky tu ngoai [A-Za-z0-9 _ - . : \ /] thi tao HARD LINK (tuc thi,
   khong ton dung luong; khac o dia thi copy) trong thu muc an toan
   %LOCALAPPDATA%/shotandsave/.keo/<ten file> va dua LIEN KET do cho app dich.
   Anh goc nam nguyen cho cu. ~~Thu muc .keo don sach moi lan mo app.~~ 04/10: KHONG don sach nua, xem ghi chu ngay duoi. */
const AN_TOAN = /^[A-Za-z0-9_\-.:\\/]+$/
function thuMucKeo() {
  const goc = process.env.LOCALAPPDATA || app.getPath('userData')
  return path.join(goc, 'shotandsave', '.keo')
}
/* 04/10 (ECC soat, DA DO; anh chot huong A "giu file tam lai"): ban cu XOA SACH `.keo` moi lan mo app. Nguoi dung
   Windows co ten chua dau cach / dau tieng Viet thi thu muc anh MAC DINH (%LOCALAPPDATA%) da "khong an toan" -> moi lan
   keo deu di qua `.keo` -> keo anh vao Premiere, mo lai app la file do MAT (do: `Nguyen Van A` va `Tiến` mat, `DRT-G21`
   con). Nay:
     - KHONG xoa `.keo` luc mo app. So `.keo/.goc.json` ghi { <ten lien ket>: <duong dan file goc> }.
     - Luc mo app chi bo lien ket khi DU 3 dieu: file goc khong con o cho cu + thu muc cua no van con (khong phai o dia
       dang thao) + lien ket la ban DUY NHAT con lai cua du lieu (nlink 1: anh goc da bi xoa han, hoac day la ban chep
       sang o khac). Anh goc chi DOI CHO / dang nam trong Thung rac thi lien ket khong ton dia -> giu. Khong ro goc -> giu.
     - Hai file goc khac nhau trung ten sau khi lam sach -> lien ket thu hai them hau to -2, -3 (truoc: de len nhau). */
const TEN_SO_KEO = '.goc.json'
const khoaDuong = (p) => {
  const r = path.resolve(String(p || ''))
  return process.platform === 'win32' ? r.toLowerCase() : r
}
/** So lien ket. {} = chua co / hong (so chi la bo nho phu: mat thi chi la khong don duoc). null = co ma khong doc duoc. */
let choGhiKeo = {} // 28/12: lien ket tao luc so dang bi khoa, chua ghi vao so duoc. Doc duoc so la ghi bu ngay, khong thi sua anh goc ban da keo khong doi theo
function docSoKeo() {
  let txt = '', s = {}
  try { txt = fs.readFileSync(path.join(thuMucKeo(), TEN_SO_KEO), 'utf8') } catch (e) {
    if (!e || e.code !== 'ENOENT') return null
  }
  try {
    const j = JSON.parse(txt)
    if (j && typeof j === 'object' && !Array.isArray(j)) s = j
  } catch (e) {}
  if (Object.keys(choGhiKeo).length) {
    Object.assign(s, choGhiKeo)
    if (ghiSoKeo(s)) choGhiKeo = {}
  }
  return s
}
function ghiSoKeo(so) {
  try {
    ghiBen(path.join(baoDamThuMuc(thuMucKeo()), TEN_SO_KEO), JSON.stringify(so, null, 1))
    return true
  } catch (e) {
    baoKho('keo: KHONG GHI DUOC so lien ket: ' + ((e && e.code) || e))
    return false
  }
}
/* 28/12 (soat): ban cu GO file dang nam o `dich` roi moi tao lai. Tao lai ma hong (thu muc anh o o dia khac + dia day) la duong dan Premiere
   dang tro vao mat trang. Nay dung ban moi o ten tam CUNG thu muc, du byte roi moi dua vao cho cu; hong o buoc nao thi file cu con nguyen.
   Nem loi: ben goi phai bat. */
const DUOI_NOI_TAM = '.moi-'
function noiLienKet(filePath, dich) {
  const moi = dich + DUOI_NOI_TAM + process.pid
  try { fs.unlinkSync(moi) } catch (e) {}
  try {
    try { fs.linkSync(filePath, moi) } catch (e) {
      fs.copyFileSync(filePath, moi) // khac o dia -> copy
      if (fs.statSync(moi).size !== fs.statSync(filePath).size) throw new Error('chep thieu byte')
    }
    const r = thayFile(moi, dich)
    if (!r.ok) throw new Error(r.loi)
  } finally {
    try { fs.unlinkSync(moi) } catch (e) {} // doi ten giua hai lien ket cua CUNG mot file thi ten tam van con: luon go
  }
}

/** Ten `ten` trong thu muc .keo da co mot lien ket KHONG phai cua `filePath`? */
function tenDaCoChu(dir, ten, so, filePath) {
  const dich = path.join(dir, ten)
  let b
  try { b = fs.statSync(dich) } catch (e) { return false } // chua co file: dung duoc
  if (so && so[ten] && khoaDuong(so[ten]) === khoaDuong(filePath)) return false // so ghi dung file nay
  try { const a = fs.statSync(filePath); if (a.ino && a.ino === b.ino && a.dev === b.dev) return false } catch (e) {} // hard link toi cung file
  return true
}

function duongDanKeoAnToan(filePath) {
  if (!filePath) return filePath
  danhDauDaGiao(filePath) // 06/11: moi duong keo ra ngoai deu qua day -> tu dat ten khong bao gio doi ten file nay nua
  if (AN_TOAN.test(filePath)) return filePath
  try {
    const dir = baoDamThuMuc(thuMucKeo())
    const so = docSoKeo()
    // Ten file cung phai sach (thu muc nguoi dung co the dat ten anh co '&'/dau cach)
    const sach = path.basename(filePath).replace(/[^A-Za-z0-9_.-]/g, '-')
    let ten = sach
    const duoi = path.extname(sach)
    const than = sach.slice(0, sach.length - duoi.length)
    /* 06/11 (Codex soat, loi 6): ten nay da co LIEN KET tren dia (Premiere co the dang tro vao no) ma khong phai cua
       chinh file nay -> lay ten khac. Ban cu chi tranh khi file GOC cua lien ket kia con ton tai: goc da doi cho thi
       lien ket bi ghi de bang anh khac, Premiere dang tham chieu doi sang anh la. Giu dung neu la cung file (cung inode)
       hoac so ghi dung file nay.
       28/12 (soat): so tam thoi KHONG DOC DUOC (so = null) thi cang phai do ten, truoc day bo qua ca buoc nay. */
    for (let i = 2; tenDaCoChu(dir, ten, so, filePath); i++) ten = than + '-' + i + duoi
    const dich = path.join(dir, ten)
    let conMoi = false
    try {
      const a = fs.statSync(filePath), b = fs.statSync(dich)
      conMoi = a.size === b.size && a.mtimeMs <= b.mtimeMs // da co, con moi
    } catch (e) {}
    if (!conMoi) noiLienKet(filePath, dich)
    if (!so) choGhiKeo[ten] = filePath
    else if (so[ten] !== filePath) { so[ten] = filePath; ghiSoKeo(so) }
    return dich
  } catch (e) { return filePath } // khong lam duoc thi keo duong cu, con hon khong keo
}

/** Goi 1 lan luc mo app. KHONG xoa sach nua (xem ghi chu 04/10 o tren). Tra { giu, bo, khongRo }. */
function donKeoAnToan() {
  /* 04/10 14:4x: banChep / byteChep = lien ket dang GIU ma la BAN CHEP day du (nlink 1 trong khi anh goc con): thu muc
     anh nam o o dia khac `.keo` nen khong noi cung duoc. Truoc huong A no bi don moi lan mo app; nay nam lai toi khi
     xoa file goc, ke ca VIDEO. Chua co cach bo ma khong lam file da dua cho Premiere mat lai -> dem de biet that. */
  const kq = { giu: 0, bo: 0, khongRo: 0, banChep: 0, byteChep: 0 }
  try {
    const dir = thuMucKeo()
    if (!fs.existsSync(dir)) return kq
    const ds = fs.readdirSync(dir).filter((t) => t !== TEN_SO_KEO && t !== TEN_SO_KEO + '.tmp').filter((t) => {
      if (!/\.moi-\d+$/.test(t)) return true
      try { fs.unlinkSync(path.join(dir, t)) } catch (e) {} // ten tam cua noiLienKet (app tat giua chung): chua bao gio dua cho app khac
      return false
    })
    const so = docSoKeo()
    if (!so) { kq.khongRo = ds.length; return kq } // khong doc duoc so: giu het
    let doi = false
    for (const ten of ds) {
      const goc = so[ten]
      if (!goc) { kq.khongRo++; continue }                               // khong ro goc: GIU
      if (fs.existsSync(goc)) {                                           // anh goc con: GIU
        kq.giu++
        try { const s = fs.statSync(path.join(dir, ten)); if (s.nlink === 1) { kq.banChep++; kq.byteChep += s.size } } catch (e) {}
        continue
      }
      if (!fs.existsSync(path.dirname(goc))) { kq.khongRo++; continue }   // ca thu muc / o dia khong thay: khong ket luan
      const f = path.join(dir, ten)
      let nlink = 1
      try { nlink = fs.statSync(f).nlink } catch (e) {}
      if (nlink > 1) { kq.giu++; continue }                               // du lieu con o cho khac (doi cho / Thung rac): giu
      try { fs.unlinkSync(f); kq.bo++; delete so[ten]; doi = true } catch (e) { kq.khongRo++ }
    }
    for (const ten of Object.keys(so)) {
      if (!fs.existsSync(path.join(dir, ten))) { delete so[ten]; doi = true } // muc trong so ma lien ket khong con
    }
    if (doi) ghiSoKeo(so)
  } catch (e) {}
  return kq
}

/** File goc vua duoc GHI DE bang ghiDeAnh (file moi doi ten vao cho cu -> lien ket cung van tro ban CU): noi lai.
    Tra so lien ket da lam moi. Cai nao khong lam moi duoc thi ban cu con nguyen + mot dong nhat ky (28/12: truoc day nuot loi). */
function lamMoiKeo(filePath) {
  let n = 0
  try {
    const so = docSoKeo()
    if (!so) { baoKho('keo: khong doc duoc so lien ket nen chua lam moi ban da keo cua ' + path.basename(String(filePath))); return 0 }
    for (const ten of Object.keys(so)) {
      if (khoaDuong(so[ten]) !== khoaDuong(filePath)) continue
      const dich = path.join(thuMucKeo(), ten)
      if (!fs.existsSync(dich)) continue
      try { noiLienKet(filePath, dich); n++ } catch (e) {
        baoKho('keo: KHONG lam moi duoc ' + dich + ' (' + ((e && e.code) || (e && e.message) || e) + '), app khac dang dung ban truoc khi sua')
      }
    }
  } catch (e) { baoKho('keo: lam moi lien ket LOI ' + ((e && e.message) || e)) }
  return n
}

/** Ghi de MOT file anh co san, ATOMIC: ghi sang file tam CUNG thu muc roi doi ten vao. Hong (file dang bi app khac
    giu, dia day, mat quyen) thi file cu con NGUYEN — truoc: writeFileSync thang vao file that, hong giua chung la file
    cut. Tra { ok, loi }. Ben goi PHAI kiem `ok` truoc khi coi nhu da luu (04/10, loi "lam mo ma file gui di chua mo"). */
/* 04/10 14:4x (soat commit 565b446): DOI TEN hong thi THU GHI THANG vao file dich mot lan, tu file tam da ghi du.
   Vi sao: tren Windows doi ten de len file dang bi app khac mo ma khong cho xoa la hong (EPERM / EBUSY), trong khi cach
   cu (ghi thang vao file) van ghi duoc neu app do cho ghi. Khong co duong lui thi ca TRUOC DAY ghi duoc bien thanh
   "khong luu duoc", va anh ghim bi tra ve ban cu = mat net vua ve. Ca hai cach deu hong moi tra ok=false.
   CHUA DO tren Windows that (bai kiem gia loi doi ten). Tra { ok, loi, cach: 'doi-ten' | 'ghi-thang', loiDoiTen }. */
function ghiDeAnh(filePath, buf) {
  const tam = filePath + '.tam-' + process.pid
  const ma = (e) => (e && e.code) || (e && e.message) || 'loi'
  try {
    // Sap nguon giua luc ghi de la mat luon anh CU: ep xuong dia truoc khi doi ten (06/11)
    const fd = fs.openSync(tam, 'w')
    try { fs.writeFileSync(fd, buf); fs.fsyncSync(fd) } finally { fs.closeSync(fd) }
  } catch (e) {
    try { fs.unlinkSync(tam) } catch (e2) {} // file tam do chinh lan goi nay tao, dung ten
    return { ok: false, loi: ma(e) }
  }
  return thayFile(tam, filePath)
}

/** Dua file `tam` (DA GHI DU, cung thu muc) vao cho `filePath`: doi ten, khong duoc thi chep thang co ban du phong. Nua sau cua ghiDeAnh,
    tach ra 28/12 de noiLienKet dung chung. Tra { ok, loi, cach, ... } nhu ghiDeAnh. */
function thayFile(tam, filePath) {
  const ma = (e) => (e && e.code) || (e && e.message) || 'loi'
  try {
    fs.renameSync(tam, filePath)
    return { ok: true, loi: null, cach: 'doi-ten' }
  } catch (e) {
    /* 06/11 (Codex soat, loi 5): copy de len file dich ma hong giua chung thi file dich co the cut mat, va ban cu xoa luon
       file tam chua BAN SUA hoan chinh. Nay: cat ban goc sang file du phong truoc, copy hong thi tra lai ban goc va GIU file
       tam (nguoi dung / lan sau van lay lai duoc ban sua). Chi xoa tam + du phong khi copy xong va doc lai dung kich thuoc. */
    const dp = filePath + '.truoc-' + process.pid
    let coDp = false
    try { fs.copyFileSync(filePath, dp); coDp = true } catch (eDp) {
      /* 06/11 (soat dot 3, muc 4): chi khi KHONG CO file goc de giu (da bi xoa, ENOENT) moi duoc ghi tiep. File goc con ma khong
         sao luu duoc (het dung luong, mat quyen doc...) thi KHONG chep de len no: copy hong giua chung la mat anh goc ma khong con
         ban nao de tra lai. Giu nguyen file goc, giu file tam (ban sua hoan chinh) cho nguoi dung. */
      let conGoc = true
      try { fs.statSync(filePath) } catch (eSt) { if (eSt && eSt.code === 'ENOENT') conGoc = false }
      if (conGoc) {
        try { fs.unlinkSync(dp) } catch (eU) {} // ban du phong do chinh lan nay tao dang do (het dung luong): bo
        return { ok: false, loi: ma(e) + ' / khong-sao-luu-duoc-anh-goc:' + ma(eDp), giuTam: tam, anhGocConNguyen: true, giuDuPhong: null }
      }
    }
    try {
      fs.copyFileSync(tam, filePath)
      if (fs.statSync(filePath).size !== fs.statSync(tam).size) throw new Error('kich-thuoc-sai')
    } catch (e2) {
      /* Anh goc con nguyen (doc lai bang bang ban du phong) -> khong mat gi, don tam + du phong. Hong that -> tra lai tu du phong;
         tra lai duoc thi don du phong, GIU tam (ban sua hoan chinh) cho den khi nguoi dung / lan sau lay lai. */
      const giong = () => { try { return Buffer.compare(fs.readFileSync(filePath), fs.readFileSync(dp)) === 0 } catch (e6) { return false } }
      let conNguyen = coDp && giong()
      let traLai = false
      if (coDp && !conNguyen) { try { fs.copyFileSync(dp, filePath); traLai = giong() } catch (e4) {} }
      if (conNguyen || traLai) { try { fs.unlinkSync(dp) } catch (e5) {} }
      const anhOk = conNguyen || traLai
      if (anhOk) { try { fs.unlinkSync(tam) } catch (e7) {} }
      return { ok: false, loi: ma(e) + ' / ' + ma(e2), giuTam: anhOk ? null : tam, anhGocConNguyen: coDp ? anhOk : null, giuDuPhong: coDp && !anhOk ? dp : null }
    }
    if (coDp) { try { fs.unlinkSync(dp) } catch (e5) {} }
    try { fs.unlinkSync(tam) } catch (e3) {}
    return { ok: true, loi: null, cach: 'ghi-thang', loiDoiTen: ma(e) }
  }
}

function baoDamThuMuc(dir) {
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

/** Ten file theo thoi diem chup: AiO-2026-08-24-231530.png */
/* Ten file: 'shotandsave-YYYY-MM-DD-HHMMSS-mmm.ext' (14/09, truoc 'AiO-'). */
function tenTheoGio(d, duoi) {
  const p = (n, k) => String(n).padStart(k || 2, '0')
  return (
    'shotandsave-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) +
    '-' + p(d.getMilliseconds(), 3) + '.' + (duoi || 'png')
  )
}

/** Ghi `buf` ra mot file anh MOI dat ten theo gio, KHONG BAO GIO de len file co san (28/12, soat). Ban cu mo file kieu ghi de: dong ho he thong
    bi chinh lui dung ve mot moc da chup (hoac hai lan luu cung mot mili giay) la anh cu bi thay bang anh moi ma app van bao luu xong. Nay ten
    da co thi nhich them mot mili giay, giu nguyen mau ten. Ghi hong giua chung thi go file cut vua tao. Nem loi, ben goi bat. */
function ghiAnhMoi(duoi, buf) {
  const dir = baoDamThuMuc(thuMucAnh())
  const d = new Date()
  let file = '', fd = -1
  for (let i = 0; ; i++) {
    file = path.join(dir, tenTheoGio(d, duoi))
    try { fd = fs.openSync(file, 'wx'); break } catch (e) {
      if (!e || e.code !== 'EEXIST' || i >= 5000) throw e
      d.setMilliseconds(d.getMilliseconds() + 1)
    }
  }
  try {
    try { fs.writeFileSync(fd, buf) } finally { fs.closeSync(fd) }
  } catch (e) {
    try { fs.unlinkSync(file) } catch (e2) {} // file do chinh lan goi nay tao (mo kieu 'wx')
    throw e
  }
  return file
}

/**
 * Ghi mot NativeImage ra file PNG. Tra ve duong dan, hoac null neu that bai
 * (khong nem — mat anh tren dia thi van con anh ghim, dung lam sap app).
 */
/**
 * Luu anh theo dinh dang nguoi dung chon (anh Tien 26/08):
 * dd = { loai: 'jpeg' | 'png', q: 60|85|95 }. Mac dinh jpeg q85 ("cao").
 * PNG luon lossless (q khong ap dung).
 */
function luuAnh(image, dd) {
  try {
    /* 06/11: 'webp' can bo ma hoa bat dong bo (nativeImage khong co toWEBP) -> luuAnh DONG BO khong the ghi WebP; ben goi nao
       con goi ham dong bo thi nhan JPEG chu khong mat anh. Duong chinh dung luuAnhDoi (ben duoi). */
    const loai = (dd && dd.loai) === 'png' ? 'png' : 'jpeg'
    const q = (dd && dd.q) || 85
    return ghiAnhMoi(loai === 'png' ? 'png' : 'jpg', loai === 'png' ? image.toPNG() : image.toJPEG(q))
  } catch (err) {
    console.error('[kho] khong luu duoc anh:', err)
    return null
  }
}

/** Luu anh (CO WebP). dd = { loai: 'jpeg' | 'png' | 'webp', q (JPEG 1..100), qWebp (0..1, 1 = lossless) }.
    Tra Promise<duong dan | null>. WebP that bai (anh > 16383 px, cua so ma hoa loi) -> luu JPEG thay vi mat anh;
    ben goi doc `kho.lanCuoi().lui` neu can biet. */
let luuCuoi = { lui: '' }
async function luuAnhDoi(image, dd) {
  luuCuoi = { lui: '' }
  if (!dd || dd.loai !== 'webp') return luuAnh(image, dd)
  try {
    const buf = await require('./webp').ma(image, dd.qWebp == null ? 0.95 : dd.qWebp)
    if (buf && buf.length) return ghiAnhMoi('webp', buf)
    luuCuoi.lui = 'webp-khong-ma-hoa-duoc'
  } catch (err) {
    luuCuoi.lui = 'webp-loi: ' + ((err && err.message) || err)
    console.error('[kho] khong luu duoc WebP:', err)
  }
  baoKho('luu WebP KHONG DUOC (' + luuCuoi.lui + ') -> luu JPEG thay the')
  return luuAnh(image, Object.assign({}, dd, { loai: 'jpeg' }))
}
const lanCuoi = () => luuCuoi

/** Doc MOT file anh tren dia thanh NativeImage, CO WebP (nativeImage khong doc duoc WebP -> giai ma qua cua so an). null = khong doc duoc. */
async function docAnhFile(duong) {
  try {
    const { nativeImage } = require('electron')
    if (/\.webp$/i.test(duong)) return await require('./webp').giaiMaFile(duong)
    const img = nativeImage.createFromPath(duong)
    return img && !img.isEmpty() ? img : null
  } catch (e) { return null }
}

/** Kich thuoc anh WebP doc tu dau file (khong giai ma), hoac null. */
function kichThuocWebp(duong) {
  try {
    const fd = fs.openSync(duong, 'r')
    try { const b = Buffer.alloc(40); fs.readSync(fd, b, 0, 40, 0); return require('./webp').docKichThuoc(b) } finally { fs.closeSync(fd) }
  } catch (e) { return null }
}

/** Ma hoa NativeImage theo DUOI cua file dich (ghi de anh ghim da sua): .png / .webp / con lai JPEG. null = ma hoa that bai. */
async function maHoaTheoDuoi(filePath, image, dd) {
  const duoi = path.extname(String(filePath || '')).toLowerCase()
  if (duoi === '.png') return image.toPNG()
  if (duoi === '.webp') return require('./webp').ma(image, dd && dd.qWebp != null ? dd.qWebp : 0.95)
  return image.toJPEG((dd && dd.q) || 85)
}

/** Duoi file anh app nap / hien duoc: png, jpg, jpeg, webp (06/11). */
const DUOI_ANH = /\.(png|jpe?g|webp)$/i
const laFileAnh = (ten) => DUOI_ANH.test(String(ten || ''))

/* ── DA GIAO (06/11, bai 5bi: file da dua cho anh dung la DANG DUNG, khong doi ten) ──────────────────────────────────
   Moi duong keo ra app khac (khay, anh ghim, Tim anh, Canvas) deu di qua duongDanKeoAnToan() -> danh dau o do. Luu o
   userData/da-giao.json de mo lai app van nho. Tu dat ten theo noi dung KHONG BAO GIO doi ten file co mat o day. */
let daGiaoSet = null
let henLuuGiao = null
function fileDaGiao() { return path.join(app.getPath('userData'), 'da-giao.json') }
function napGiao() {
  if (daGiaoSet) return daGiaoSet
  daGiaoSet = new Set()
  try {
    const j = JSON.parse(fs.readFileSync(fileDaGiao(), 'utf8'))
    for (const k of (j && Array.isArray(j.ds) ? j.ds : [])) if (typeof k === 'string') daGiaoSet.add(k)
  } catch (e) {}
  return daGiaoSet
}
function danhDauDaGiao(filePath) {
  if (!filePath) return
  const k = khoaDuong(filePath)
  const s = napGiao()
  if (s.has(k)) return
  s.add(k)
  clearTimeout(henLuuGiao)
  henLuuGiao = setTimeout(() => {
    try { ghiBen(fileDaGiao(), JSON.stringify({ v: 1, ds: Array.from(daGiaoSet).slice(-20000) })) } catch (e) { baoKho('da-giao: KHONG GHI DUOC ' + ((e && e.code) || e)) }
  }, 500)
  if (henLuuGiao.unref) henLuuGiao.unref()
}
/** File nay da tung duoc keo ra ngoai, hoac dang co lien ket trong .keo (anh goc nam trong so)? */
function daGiao(filePath) {
  if (!filePath) return false
  const k = khoaDuong(filePath)
  if (napGiao().has(k)) return true
  try {
    const so = docSoKeo()
    if (!so) return true // khong doc duoc so lien ket: coi nhu DA GIAO (an toan hon)
    for (const t of Object.keys(so)) if (khoaDuong(so[t]) === k) return true
  } catch (e) {}
  return false
}

/** Doi ten file MA KHONG BAO GIO ghi de file khac: tao lien ket cung (loi neu ten da co) roi go ten cu; o dia khong co lien
    ket cung thi kiem ton tai + doi ten. Tra { ok, loi, duong }. */
function doiTenKhongDe(cu, moi) {
  try {
    if (khoaDuong(cu) === khoaDuong(moi)) return { ok: false, loi: 'trung-ten' }
    try {
      fs.linkSync(cu, moi)
    } catch (e) {
      if (e && e.code === 'EEXIST') return { ok: false, loi: 'ten-da-co' }
      if (fs.existsSync(moi)) return { ok: false, loi: 'ten-da-co' }
      fs.renameSync(cu, moi)
      return { ok: true, duong: moi, cach: 'doi-ten' }
    }
    try { fs.unlinkSync(cu) } catch (e) { try { fs.unlinkSync(moi) } catch (e2) {} return { ok: false, loi: 'khong-go-duoc-ten-cu:' + ((e && e.code) || '') } }
    return { ok: true, duong: moi, cach: 'lien-ket' }
  } catch (e) { return { ok: false, loi: (e && e.code) || (e && e.message) || 'loi' } }
}

/* 01/10 QUAY VIDEO: duong dan file video MOI trong thu muc anh — 'shotandsave-video-YYYY-MM-DD-HHMMSS-mmm.<duoi>'.
   Tien to 'shotandsave-video-' de khay anh thuong khong nham (khay anh chi nap .png/.jpg). Tra null neu khong tao
   duoc thu muc (ben goi phai kiem). */
function duongVideoMoi(duoi) {
  try {
    const dir = baoDamThuMuc(thuMucAnh())
    const d = new Date()
    for (let i = 0; i < 5000; i++) { // 28/12: ten da co (dong ho bi chinh lui) thi nhich mot mili giay, khong de len video cu
      const f = path.join(dir, tenTheoGio(d, duoi || 'mp4').replace('shotandsave-', 'shotandsave-video-'))
      if (!fs.existsSync(f) && !fs.existsSync(f + '.tam')) return f
      d.setMilliseconds(d.getMilliseconds() + 1)
    }
    throw new Error('khong tim duoc ten trong')
  } catch (err) {
    console.error('[kho] khong tao duoc duong dan video:', err)
    return null
  }
}

/* ── Cau hinh (vi tri khay, thu muc anh) ─────────────────────────────────
   Nam trong userData, KHONG nam canh ma nguon — de ban cai dat sau nay
   khong ghi de len cau hinh cua nguoi dung. */

function duongDanCauHinh() {
  return path.join(app.getPath('userData'), 'cau-hinh.json')
}

/* 04/10 (ECC soat, DA DO): ban cu `docCauHinh` tra {} cho MOI loi, `ghiCauHinh` ghi de tu {} do -> file co BOM
   (mo bang Notepad) doc ra 0 muc, keo khay 1 lan la file chi con `viTriKhay`: mat phim tat + ngon ngu + thu muc anh.
   Luat (so loi #16): ham DOC phan biet "chua co" voi "khong doc duoc"; ham GHI khong ghi de len thu vua doc that bai.
     nhoCauHinh = ban doc duoc / ghi duoc gan nhat (RAM) -> file tam thoi khong doc duoc thi app van dung dung
                  thu muc anh + phim tat cua nguoi dung, khong roi ve mac dinh.
   That bai KHONG im lang: main.js noi `ghiLog` vao qua noiNhatKy(). */
let nhoCauHinh = null
let ghiNhatKy = null
let loiDocCu = ''
function noiNhatKy(fn) { ghiNhatKy = typeof fn === 'function' ? fn : null }
function baoKho(msg) {
  try { if (ghiNhatKy) ghiNhatKy(msg); else console.error('[kho] ' + msg) } catch (e) {}
}

/** -> { tt: 'co' | 'chua-co' | 'khong-doc-duoc', c } — c luon la object dung duoc ngay. */
function docCauHinhThat() {
  const file = duongDanCauHinh()
  const tuRam = () => (nhoCauHinh ? JSON.parse(nhoCauHinh) : {}) // nho dang CHU: moi lan tra mot ban rieng
  let txt
  try { txt = fs.readFileSync(file, 'utf8') } catch (e) {
    if (e && e.code === 'ENOENT') { loiDocCu = ''; return { tt: 'chua-co', c: {} } }
    const ma = (e && e.code) || 'loi-doc'
    if (ma !== loiDocCu) { loiDocCu = ma; baoKho('cau-hinh: KHONG DOC DUOC (' + ma + '), dung ban trong RAM, khong ghi de') }
    return { tt: 'khong-doc-duoc', c: tuRam() }
  }
  loiDocCu = ''
  try {
    if (txt.charCodeAt(0) === 0xFEFF) txt = txt.slice(1) // BOM tung lam JSON.parse chet (24/08)
    const c = JSON.parse(txt)
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('khong phai object')
    nhoCauHinh = txt
    return { tt: 'co', c }
  } catch (e) {
    /* Hong that: CAT ban hong sang ben (lay lai tay duoc) roi dung ban trong RAM neu co, khong thi ve mac dinh. */
    const d = new Date()
    const p2 = (n) => String(n).padStart(2, '0')
    const dich = file.replace(/\.json$/i, '') + '.hong-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) +
      '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.json'
    try { fs.renameSync(file, dich) } catch (e2) {
      baoKho('cau-hinh: file HONG (' + e.message + ') ma khong cat duoc (' + ((e2 && e2.code) || 'loi') + '), khong ghi de')
      return { tt: 'khong-doc-duoc', c: tuRam() }
    }
    baoKho('cau-hinh: file HONG (' + e.message + '), da cat sang ' + path.basename(dich) +
      (nhoCauHinh ? ', dung ban trong RAM' : ', ve mac dinh'))
    return { tt: 'chua-co', c: tuRam() }
  }
}

function docCauHinh() {
  return docCauHinhThat().c
}

function ghiCauHinh(patch) { return ghiCauHinhTrong(patch).cfg }

/** Nhu ghiCauHinh nhung tra { ok, cfg }: ok=false khi KHONG ghi duoc xuong dia (ben goi phai bao that, dung noi da doi). */
function ghiCauHinhChac(patch) { return ghiCauHinhTrong(patch) }

function ghiCauHinhTrong(patch) {
  const r = docCauHinhThat()
  if (r.tt === 'khong-doc-duoc' && !nhoCauHinh) {
    /* Co file ma khong doc duoc + chua doc duoc lan nao: ghi luc nay = xoa moi cai dat khac. Tra ban ghep cho
       lan nay (app chay tiep), KHONG dung vao dia. */
    baoKho('cau-hinh: BO QUA lan ghi [' + Object.keys(patch || {}).join(',') + '] vi chua doc duoc file')
    return { ok: false, cfg: Object.assign({}, r.c, patch) }
  }
  try {
    const cur = r.c
    const next = Object.assign({}, cur, patch)
    fs.mkdirSync(path.dirname(duongDanCauHinh()), { recursive: true })
    /* Ghi ATOMIC (tmp + rename): file nay duoc ghi RAT thuong xuyen (moi lan
       keo khay la savePos). May sap/restart giua writeFileSync thang vao file
       that -> JSON hong -> docCauHinh tra {} -> MOI cai dat ve mac dinh
       (phim tat, ngon ngu, kieu khay) ma khong ai biet vi sao (31/08). */
    ghiBen(duongDanCauHinh(), JSON.stringify(next, null, 2)) // ep xuong dia: may sap nguon khong de lai file rong ruot (06/11)
    nhoCauHinh = JSON.stringify(next)
    return { ok: true, cfg: next }
  } catch (err) {
    baoKho('cau-hinh: KHONG GHI DUOC [' + Object.keys(patch || {}).join(',') + ']: ' + ((err && err.code) || (err && err.message) || err))
    return { ok: false, cfg: docCauHinh() }
  }
}

module.exports = {
  thuMucGoc, thuMucAnh, baoDamThuMuc, luuAnh, duongDanKeoAnToan, donKeoAnToan, lamMoiKeo, ghiDeAnh, thuMucKeo,
  duongVideoMoi, docCauHinh, ghiCauHinh, ghiCauHinhChac, noiNhatKy,
  luuAnhDoi, lanCuoi, maHoaTheoDuoi, docAnhFile, kichThuocWebp, DUOI_ANH, laFileAnh, daGiao, danhDauDaGiao, doiTenKhongDe, tenTheoGio,
}
