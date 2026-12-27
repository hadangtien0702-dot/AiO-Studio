'use strict'

/* =========================================================================
   AiO Shot & Save — KHAY STORYBOARD
   29/09 Anh Tien: "moi mot shot stripe la mot hang va anh co the xoa di cac anh trong tung stripe" +
   "anh chup thuong chi view o khay anh thuong, khong cho vao khay stripe" (2 khay, 2 tac vu rieng).
   28/12 Anh: "dac biet la cai trang storyboard a thi anh thay cai UI no hoi bi xau va no bi cu roi" -> doi tu DANH SACH HANG sang "PHONG CHIEU"
   (dang + mau: src/khay/phong-chieu.css, nut: assets/bo-nut.css). DU LIEU va moi viec lam duoc giu nguyen:
   - Danh sach DAI trong kho (main: src/kho-dai.js, giu lai sau khi tat app), MOI NHAT dung dau. Cot trai = cac dai, bam de xem; mot dai thi an cot.
   - Xem: khung chieu to + cuon phim cac khung. Mo dai thi tu phat MOT luot; re chuot ngang cuon phim = tua; Space phat / dung; <- -> tung khung;
     mui ten len / xuong doi dai. Bo mot khung = nut x tren khung do trong cuon phim (giu SO GOC SHOT, anh chon 29/09).
   - Keo (tu khung to, cuon phim, hoac nut Keo) · Luu PNG · Sao chep · Xoa dai (bam 2 lan). Anh xuat LUON dang LUOI (anh bo hang 'Xuat dang').
   - Anh XUAT van ve bang canvas (renderFilmstrip / renderGrid) — canvas chay AN, chi dung khi Luu/Sao chep/Keo.
     Khung nap qua aioshot://dai/... (main tra ACAO) + crossOrigin -> canvas khong bi taint.
   ========================================================================= */

/* 01/10 GOP KHAY: file nay va src/video/video.js cung nap vao MOT trang (src/khay/index.html, 2 the). Boc trong ham de
   ten bien (t, dsEl, nut, ICON, init...) cua hai file khong dung nhau. Dong ham o cuoi file. */
;(() => {
const t = (k, params) => window.i18n ? window.i18n.t(k, params) : k
const laVi = !window.i18n || window.i18n.lang !== 'en'

const canvas = document.getElementById('main-canvas')
const ctx = canvas.getContext('2d', { alpha: false })
const pcEl = document.getElementById('tab-dai')
const rayEl = document.getElementById('ds-dai')           // cot cac dai
const xemEl = document.getElementById('pc-xem')
const hinhEl = document.getElementById('pc-hinh')         // khung dang chieu
const hinhCtx = hinhEl.getContext('2d', { alpha: false })
const nenEls = [...document.querySelectorAll('.pc-nen canvas')]
const phimEl = document.getElementById('pc-phim')         // cuon phim
const mocEl = document.getElementById('pc-moc')           // hang ten SHOT + giay duoi cuon phim
const tenEl = document.getElementById('pc-ten')
const gioEl = document.getElementById('pc-gio')
const trongEl = document.getElementById('trong-dai')
const badgeCountEl = document.getElementById('dem-dai') // so dai, nam tren the Storyboard
const toastEl = document.getElementById('toast')

const btnClose = document.getElementById('btn-close')
const bPhat = document.getElementById('pc-phat')
phimEl.setAttribute('aria-label', t('sb.phim')) // khong dat title: re chuot tua ma o chu thich noi len thi che mat hinh

const BUOC_GIAY = 0.5   // main quay 6 khung cach nhau 0,5 giay (QUAY_BUOC_MS)
const itChuyenDong = matchMedia('(prefers-reduced-motion: reduce)')

let dais = []          // [{ id, taoLuc, khung: [{ seq, w, h, url, imgEl }] }], moi nhat dung dau
let iDai = 0           // dai dang xem
let viTri = 0          // vi tri kim, don vi KHUNG (0 .. so khung)
let iKhung = -1        // khung dang chieu
let phat = null        // { tu, luc, lap, raf } khi dang phat
let activeItems = []   // khung cua dai DANG XUAT (renderFilmstrip / renderGrid doc bien nay)
// 29/09 anh: XOA hang 'Xuat dang', anh xuat LUON la LUOI (renderFilmstrip giu lai, chua dung)
const currentLayout = 'grid'
const showShotBadge = true
const showInfoBar = false
let toastTimer = null
/* [ra 28/09] ti le chu/nhan theo co khung: 720px (dai) -> x2.4, 460px (luoi) -> x1.53. */
let tl = 1

document.querySelectorAll('[data-i18n]').forEach((el) => {
  el.textContent = t(el.getAttribute('data-i18n'))
})
document.querySelectorAll('[data-i18n-title]').forEach((el) => {
  const s = t(el.getAttribute('data-i18n-title'))
  el.title = s
  el.setAttribute('aria-label', s)
})

function showToast(msg) {
  if (toastTimer) clearTimeout(toastTimer)
  toastEl.textContent = msg
  toastEl.classList.add('show')
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show')
    toastTimer = null
  }, 2200)
}

const ICON = {
  xoa: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
}

const daiNay = () => dais[iDai] || null

/** Nap du lieu tu main: danh sach dai + dai vua quay (tu luu PNG dung 1 lan) */
async function init() {
  let data = null
  try {
    data = await window.storyboard.getData()
  } catch (err) {
    console.error('Loi khoi tao khay Storyboard:', err)
  }
  dais = (data && data.dais) || []
  const vuaQuay = data && data.moiId ? dais.findIndex((x) => x.id === data.moiId) : -1
  veDanhSach()
  await chonDai(Math.max(0, vuaQuay))
  if (data && data.tuLuu && vuaQuay >= 0) {
    if (await xuatDai(dais[vuaQuay], 'luu', true)) showToast(t('sb.daLuuTu'))
    else showToast(t('sb.loiLuu'))
  }
}

/** Nap cac khung cua MOT dai (chi dai dang xem / dang xuat, khong nap ca kho). Goi lai thi tra ket qua cu; khung nao doc hong (file dang bi khoa, o cham)
    thi lan goi sau nap lai dung khung do, duoc thi hien ra luon. */
function napDai(d) {
  if (!d.nap) {
    const can = d.khung.filter((k) => !k.imgEl)
    d.nap = Promise.all(can.map(napAnh)).then(() => {
      if (soThieu(d)) d.nap = null
      if (d.daNap && daiNay() === d && can.some((k) => k.imgEl)) { phimEl.classList.remove('doi'); vePhim(); iKhung = -1; datViTri(viTri) }
      d.daNap = true
    })
  }
  return d.nap
}
const soThieu = (d) => d.khung.filter((k) => !k.imgEl).length
function napAnh(k) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // aioshot:// tra ACAO:* -> canvas xuat khong bi taint
    img.onload = () => { k.imgEl = img; resolve() }
    img.onerror = () => { console.error('Khong nap duoc khung ' + k.url); resolve() }
    img.src = k.url
  })
}

/* ── CHU: ngay gio, giay ─────────────────────────────────────────────── */
const hai = (v) => String(v).padStart(2, '0')
const so1 = (x) => { const s = x.toFixed(1); return laVi ? s.replace('.', ',') : s }
const tenShot = (k) => 'SHOT ' + hai(k.seq)
const luc = (d) => { const x = new Date(d.taoLuc); return hai(x.getHours()) + ':' + hai(x.getMinutes()) }
function ngay(d) {
  const x = new Date(d.taoLuc), nay = new Date()
  const dau = (y) => new Date(y.getFullYear(), y.getMonth(), y.getDate()).getTime()
  const cach = Math.round((dau(nay) - dau(x)) / 86400000)
  if (cach === 0) return t('sb.homNay')
  if (cach === 1) return t('sb.homQua')
  const kieu = { day: 'numeric', month: laVi ? 'long' : 'short' }
  if (x.getFullYear() !== nay.getFullYear()) kieu.year = 'numeric'
  return new Intl.DateTimeFormat(laVi ? 'vi-VN' : 'en-US', kieu).format(x)
}

/* Anh nho ve SAN bang canvas (gap doi co hien, lam min chat luong cao). De nguyen <img> 1080 px cho trinh duyet tu thu xuong 76 px luc ve thi rang cua:
   tuyet, chu phu de thanh vun (chup that 28/12). `phuKin`: cat giua cho day o; khong thi giu ca hinh. */
function thuNho(im, w, h, phuKin) {
  const c = document.createElement('canvas'), nw = im.naturalWidth, nh = im.naturalHeight, x = c.getContext('2d')
  const tyLe = phuKin ? Math.max(w / nw, h / nh) : h / nh
  c.width = Math.max(1, phuKin ? w : Math.round(nw * tyLe)); c.height = Math.max(1, h)
  x.imageSmoothingQuality = 'high'
  x.drawImage(im, (c.width - nw * tyLe) / 2, (c.height - nh * tyLe) / 2, nw * tyLe, nh * tyLe)
  return c
}

/* ── COT CAC DAI ─────────────────────────────────────────────────────── */
let lanRay = 0
/** Nap anh dai dien tung dai mot, tu tren xuong (kho co hang chuc dai: khong nap don mot luc). Xong anh nao thay o do. */
async function napRay(ds) {
  const lan = ++lanRay
  for (const [o, url] of ds) {
    if (lan !== lanRay) return
    const im = new Image()
    im.src = url
    try { await im.decode() } catch (e) { continue }
    if (lan === lanRay) { const c = thuNho(im, 344, 194, true); o.prepend(c); requestAnimationFrame(() => c.classList.add('hien')) }
  }
}
function capNhatDem() {
  const n = dais.length
  badgeCountEl.textContent = String(n)
  trongEl.hidden = n > 0
  pcEl.classList.toggle('rong', n === 0)
  pcEl.classList.toggle('mot', n <= 1)
}
const khungGiua = (d) => d.khung[Math.floor(d.khung.length / 2)] // khung dai dien cho ca dai o cot trai
/** Go mot dai khoi danh sach: chi bo dung o cua no, khong dung lai ca cot (anh nho khong nhay) */
function goDai(d) {
  const dangXem = daiNay()
  dais = dais.filter((x) => x !== d)
  for (const o of [...rayEl.children]) if (o.dataset.id === d.id) o.remove()
  capNhatDem()
  if (dangXem && dangXem !== d) iDai = dais.indexOf(dangXem) // trong luc main xoa, nguoi dung da sang dai khac: o nguyen dai do
  else chonDai(iDai, false)
}
function veDanhSach() {
  capNhatDem()
  rayEl.textContent = ''
  lanRay++
  if (dais.length <= 1) return
  const canNap = []
  dais.forEach((d) => {
    const o = document.createElement('button')
    o.type = 'button'
    o.className = 'pc-muc'
    o.dataset.id = d.id
    o.setAttribute('aria-label', 'Storyboard ' + ngay(d) + ', ' + luc(d))
    const b = document.createElement('b'); b.textContent = luc(d)
    const e = document.createElement('em'); e.textContent = ngay(d)
    o.append(b, e)
    o.addEventListener('click', () => chonDai(dais.indexOf(d)))
    rayEl.appendChild(o)
    canNap.push([o, khungGiua(d).url])
  })
  danhDauDai()
  napRay(canNap)
}
function danhDauDai() {
  const d = daiNay()
  for (const o of rayEl.children) {
    const nay = !!d && o.dataset.id === d.id
    if (nay) { o.setAttribute('aria-current', 'true'); o.scrollIntoView({ block: 'nearest' }) } else o.removeAttribute('aria-current')
  }
}

/** Mo mot dai: nap khung, dung cuon phim, tu phat mot luot (tru khi may dat "giam chuyen dong"). */
let lanChon = 0
let choPhat = false // dai mo ra luc dang o the Video: de danh luot tu phat toi khi sang the Storyboard
async function chonDai(i, tuPhat = true) {
  const lan = ++lanChon
  dungPhat()
  choPhat = false
  // Cau hoi xoa va chu "Da chep / Da luu" la cua dai CU: go NGAY, khong doi nap xong anh (truoc: bam tiep trong luc nap la xoa nham dai)
  datXoaVeDau()
  for (const b of [bLuu, bChep]) { clearTimeout(b.hen); b.classList.remove('da-xong') }
  iDai = Math.max(0, Math.min(i, dais.length - 1))
  const d = daiNay()
  danhDauDai()
  if (!d) return
  await napDai(d)
  if (lan !== lanChon) return // da bam sang dai khac trong luc nap
  tenEl.textContent = ngay(d) + ', ' + luc(d)
  vePhim()
  iKhung = -1
  datViTri(0)
  lamLai(xemEl); lamLai(phimEl)
  clearTimeout(henVeSan)
  henVeSan = setTimeout(() => { if (daiNay() === d) chuanBiKeo(d) }, 260) // ve san de keo: chi khi da dung lai o dai nay, khong ve khi dang luot qua
  if (tuPhat && d.khung.length > 1 && !itChuyenDong.matches) { if (oTheDai()) batPhat(false); else choPhat = true }
}
let henVeSan = null
/** Cho lop .doi chay lai chuyen dong vao (go ra, ep tinh lai, gan vao) */
function lamLai(el) { el.classList.remove('doi'); void el.offsetWidth; el.classList.add('doi') }

/* ── CUON PHIM ───────────────────────────────────────────────────────── */
function vePhim() {
  const d = daiNay()
  phimEl.querySelectorAll('.pc-k').forEach((o) => o.remove())
  mocEl.textContent = ''

  const kim = phimEl.querySelector('.pc-kim')
  d.khung.forEach((k, i) => {
    const o = document.createElement('div')
    o.className = 'pc-k' + (i === d.khung.length - 1 ? ' cuoi' : '')
    o.style.setProperty('--i', String(i))
    if (k.imgEl) { // hai lop: hinh mo phu kin o (chi hien khi hinh khac dang o, xem kieuO) + hinh ro
      const mo = thuNho(k.imgEl, 0, 20, false), ro = thuNho(k.imgEl, 0, Math.round(104 * Math.max(1.5, devicePixelRatio)), false)
      mo.className = 'mo'; ro.className = 'ro'
      o.append(mo, ro)
    }
    const bo = document.createElement('button')
    bo.type = 'button'; bo.className = 'bo'; bo.innerHTML = ICON.x
    bo.title = t('sb.boShot'); bo.setAttribute('aria-label', t('sb.boShot') + ' ' + hai(k.seq))
    bo.addEventListener('pointerdown', (e) => e.stopPropagation())
    bo.addEventListener('click', (e) => { e.stopPropagation(); boKhung(d, k, o) })
    o.appendChild(bo)
    phimEl.insertBefore(o, kim)
    const m = document.createElement('span')
    m.innerHTML = '<b></b><i></i>'
    m.firstChild.textContent = tenShot(k)
    m.lastChild.textContent = t('sb.giayMoc', { a: so1((k.seq - 1) * BUOC_GIAY) })
    mocEl.appendChild(m)
  })
  phimEl.setAttribute('aria-valuemax', String(d.khung.length))
  kieuO()
}
/** Dang o phim: hinh NGANG thi o cao vua dung ti le hinh (60..104 px, khong cat hinh); hinh DOC, hoac o van qua khac dang hinh, thi hinh nam tron trong o va hai ben
    la hinh mo cua chinh no. */
function kieuO() {
  const d = daiNay(), o = phimEl.querySelector('.pc-k')
  if (!d || !o || !o.clientWidth) return
  const k = d.khung[0], ti = (k.w || 16) / (k.h || 9)
  const cao = ti < 1 ? 104 : Math.round(Math.max(60, Math.min(104, o.clientWidth / ti)))
  phimEl.style.setProperty('--cao', cao + 'px')
  const lech = ti / (o.clientWidth / o.clientHeight)
  phimEl.classList.toggle('lap', lech < 0.72 || lech > 1.6)
}

/** Bo mot khung khoi dai: hoi main truoc, duoc roi moi cho o thu lai va ve lai cuon phim.
    Bam dup vao x: cu thu hai khong duoc an (vao chinh o do, hay vao khung ke vua dich toi dung cho con tro) — khung bo la mat han. */
let khoaX = 0
async function boKhung(d, k, o) {
  if (o.dangBo || performance.now() < khoaX) return
  o.dangBo = true
  dungPhat()
  let r = null
  try { r = await window.storyboard.boKhung(d.id, k.seq) } catch (err) { console.error('Loi bo khung:', err) }
  if (!r || !r.ok) { o.dangBo = false; showToast(t('sb.loiXoa')); return }
  const vt = d.khung.indexOf(k), giuaCu = khungGiua(d)
  d.khung = d.khung.filter((x) => x !== k)
  if (!d.khung.length) { goDai(d); return } // main da xoa dai khi het khung
  if (giuaCu !== khungGiua(d)) { // anh dai dien o cot trai doi theo
    const oRay = [...rayEl.children].find((x) => x.dataset.id === d.id), g = khungGiua(d)
    if (oRay && g.imgEl) { const c = thuNho(g.imgEl, 344, 194, true), cu = oRay.querySelector('canvas'); c.className = 'hien'; if (cu) cu.replaceWith(c); else oRay.prepend(c) }
  }
  if (daiNay() !== d) return
  const moc = mocEl.children[vt]
  o.classList.add('bo-di'); if (moc) moc.classList.add('bo-di')
  await new Promise((res) => setTimeout(res, itChuyenDong.matches ? 0 : 230))
  if (daiNay() !== d) return
  phimEl.classList.remove('doi') // da nam san: khong chay lai chuyen dong vao
  vePhim()
  khoaX = performance.now() + 450
  iKhung = -1
  datViTri(Math.min(vt, d.khung.length - 1))
  chuanBiKeo(d)
}

/* ── CHIEU + KIM ─────────────────────────────────────────────────────── */
/** Dat kim o vi tri p (0 .. so khung). Khung doi thi chieu khung moi + nhuom lai nen phong. */
function datViTri(p) {
  const d = daiNay()
  if (!d) return
  const n = d.khung.length
  viTri = Math.max(0, Math.min(p, n))
  const i = Math.min(n - 1, Math.floor(viTri))
  if (i !== iKhung) hienKhung(d, i)
  phimEl.style.setProperty('--vt', String(viTri / n))
  const k = d.khung[i], a = (k.seq - 1 + Math.min(1, viTri - i)) * BUOC_GIAY, b = d.khung[n - 1].seq * BUOC_GIAY
  gioEl.lastChild.textContent = t('sb.giay', { a: so1(a), b: so1(b) })
}
function hienKhung(d, i) {
  iKhung = i
  const k = d.khung[i], im = k.imgEl
  const w = (im && im.naturalWidth) || k.w || 16, h = (im && im.naturalHeight) || k.h || 9
  if (hinhEl.width !== w || hinhEl.height !== h) { hinhEl.width = w; hinhEl.height = h; coHinh() }
  if (im) hinhCtx.drawImage(im, 0, 0, w, h); else { hinhCtx.fillStyle = '#0c0c0d'; hinhCtx.fillRect(0, 0, w, h) }
  ;[...phimEl.querySelectorAll('.pc-k')].forEach((o, j) => o.classList.toggle('nay', j === i))
  ;[...mocEl.children].forEach((o, j) => o.classList.toggle('nay', j === i))
  gioEl.firstChild.textContent = tenShot(k)
  phimEl.setAttribute('aria-valuenow', String(i + 1))
  phimEl.setAttribute('aria-valuetext', tenShot(k))
  nhuomNen(im)
}
/* Nen phong: ve khung dang chieu nho con 48 x 30 (tu mo san), hai canvas thay nhau hien. Trinh duyet chi phong to mot anh be: nhe hon filter: blur ca cua so. */
let nenDang = 0
function nhuomNen(im) {
  if (!im) return
  const c = nenEls[nenDang ^ 1], x = c.getContext('2d')
  x.filter = 'blur(3px) saturate(1.35)'
  x.drawImage(im, -4, -4, c.width + 8, c.height + 8)
  c.classList.add('hien'); nenEls[nenDang].classList.remove('hien')
  nenDang ^= 1
}
/** Khung chieu to het cho trong, giu ti le; khong phong qua 2 lan (vung quay be ma phong to nua thi vo hinh) */
function coHinh() {
  const cs = Math.min(xemEl.clientWidth / hinhEl.width, xemEl.clientHeight / hinhEl.height, 2)
  if (!(cs > 0)) return
  hinhEl.style.width = Math.round(hinhEl.width * cs) + 'px'
  hinhEl.style.height = Math.round(hinhEl.height * cs) + 'px'
}
new ResizeObserver(() => { coHinh(); kieuO() }).observe(xemEl)

function batPhat(lap) {
  const d = daiNay()
  if (!d) return
  if (viTri >= d.khung.length) viTri = 0
  phat = { tu: viTri, luc: performance.now(), lap, raf: 0 }
  datNutPhat(true)
  phat.raf = requestAnimationFrame(nhip)
}
function nhip(nay) {
  if (!phat) return
  const d = daiNay(), n = d ? d.khung.length : 0
  let p = phat.tu + Math.max(0, nay - phat.luc) / 1000 / BUOC_GIAY
  if (p >= n) {
    if (!phat.lap) { dungPhat(); datViTri(0); return }
    phat.tu = 0; phat.luc = nay; p = 0
  }
  datViTri(p)
  phat.raf = requestAnimationFrame(nhip)
}
function dungPhat() {
  if (!phat) return
  cancelAnimationFrame(phat.raf)
  phat = null
  datNutPhat(false)
}
function datNutPhat(dang) {
  pcEl.classList.toggle('dang-phat', dang)
  const s = t(dang ? 'sb.tamDung' : 'sb.phat')
  bPhat.title = s; bPhat.setAttribute('aria-label', s)
}
const batTat = () => { if (phat) dungPhat(); else batPhat(true) }
/** Sang khung ke (buoc = 1 / -1), dung o DAU khung do */
function sangKhung(buoc) {
  const d = daiNay()
  if (!d) return
  dungPhat()
  datViTri(Math.max(0, Math.min(d.khung.length - 1, iKhung + buoc)))
}

bPhat.addEventListener('click', batTat)
hinhEl.addEventListener('click', batTat)
/* Re chuot ngang cuon phim = tua (khong can bam). Dang phat ma re vao thi dung phat, theo tay nguoi dung. */
phimEl.addEventListener('pointermove', (e) => {
  const d = daiNay()
  if (!d || e.buttons || e.target.closest('.bo')) return
  const r = phimEl.getBoundingClientRect()
  dungPhat()
  datViTri(Math.max(0, Math.min(0.9999, (e.clientX - r.left - 4) / (r.width - 8))) * d.khung.length)
})

/* ── NUT: Keo · Luu PNG · Xoa · Sao chep ─────────────────────────────── */
const nut = (id) => document.getElementById(id)
const bKeo = nut('pc-keo'), bLuu = nut('pc-luu'), bChep = nut('pc-chep'), bXoa = nut('pc-xoa')
/** Bam CHUOT vao nut nao (ke ca the, dai, x) xong thi nha tieu diem: Space sau do la phat / dung, khong bam lai nut vua roi. Di bang phim Tab thi giu. */
document.addEventListener('click', (e) => { const b = e.detail && e.target.closest && e.target.closest('button'); if (b) b.blur() }, true)

/** Lam viec `viec` cho dai dang xem; xong thi chinh nut do doi chu 1,6 giay ("Da chep"), hong moi hien thong bao.
    Bam lai khi CHINH dai nay dang lam do: bo qua. Da sang dai khac ma bam: xep sau (hangDoiVe), khong nuot lenh; dai cu xong thi khong noi tren dai moi. */
const dangLam = new Set()
async function lamViec(b, viec, loi) {
  const d = daiNay()
  if (!d || dangLam.has(viec + d.id)) return
  dangLam.add(viec + d.id)
  const ok = await xuatDai(d, viec)
  dangLam.delete(viec + d.id)
  if (!ok) { showToast(t(loi)); return }
  if (soThieu(d)) showToast(t('sb.thieuKhung', { n: soThieu(d) }))
  if (daiNay() !== d) return
  b.classList.add('da-xong')
  clearTimeout(b.hen)
  b.hen = setTimeout(() => b.classList.remove('da-xong'), 1600)
}
bLuu.addEventListener('click', () => lamViec(bLuu, 'luu', 'sb.loiLuu'))
bChep.addEventListener('click', () => lamViec(bChep, 'chep', 'sb.loiChep'))
bKeo.addEventListener('click', () => showToast(t('sb.keoDai'))) // bam ma khong keo: chi cach lam

// Xoa dai = bam 2 lan (lan 1 doi chu 3 giay) — viec kho dao nguoc, nut noi hau qua trong title
let choXoa = null // { d, hen }: dang hoi xoa DAI NAO
function datXoaVeDau() { if (choXoa) clearTimeout(choXoa.hen); choXoa = null; bXoa.classList.remove('xac-nhan'); bXoa.innerHTML = ICON.xoa }
bXoa.addEventListener('click', async () => {
  const d = daiNay()
  if (!d) return
  if (!choXoa || choXoa.d !== d) {
    datXoaVeDau()
    bXoa.classList.add('xac-nhan'); bXoa.textContent = t('sb.xoaDaiXacNhan')
    choXoa = { d, hen: setTimeout(datXoaVeDau, 3000) }
    return
  }
  datXoaVeDau()
  let r = null
  try { r = await window.storyboard.xoaDai(d.id) } catch (err) { console.error('Loi xoa dai:', err) }
  if (!r || !r.ok) { showToast(t('sb.loiXoa')); return }
  goDai(d)
  showToast(t('sb.daXoaDai'))
})

/* ── KEO CA DAI (29/09) ──────────────────────────────────────────────────────
   Electron startDrag phai goi trong NHIP dragstart that (xem main pin:start-drag). Ve canvas + toBlob mat hang
   tram ms, nen VE SAN: mo dai (va re chuot vao vung chieu) -> gui byte PNG sang main giu san. dragstart chi
   gui id -> main ghi file (neu chua co) + startDrag ngay. `ver` = danh sach seq cua cac khung THAT SU co trong anh: bo 1 khung, hay doc lai
   duoc mot khung luc nay con hong, la ve lai. */
const daVe = new Map()   // id -> { ver (null = chua nap xong anh), xong: Promise<boolean> }
let hangDoiVe = Promise.resolve() // canvas + activeItems dung chung -> ve LAN LUOT
let banSan = null        // { id, ver, u8 } anh PNG vua ve san: Sao chep / Luu dung lai luon, khoi ve + nen lan nua (0,3 giay -> gan nhu tuc thi)
const verCua = (d) => d.khung.filter((k) => k.imgEl).map((k) => k.seq).join('-')

function chuanBiKeo(d) {
  const cu = daVe.get(d.id)
  if (cu && (cu.ver === null || cu.ver === verCua(d))) return cu.xong
  const muc = { ver: null, xong: null }
  daVe.set(d.id, muc)
  muc.xong = hangDoiVe = hangDoiVe.then(async () => {
    const t0 = performance.now()
    await napDai(d)
    const ver = muc.ver = verCua(d)
    activeItems = d.khung.filter((k) => k.imgEl)
    if (!activeItems.length) return false
    render()
    const { u8, icon } = await layBanNen()
    banSan = { id: d.id, ver, u8 }
    const r = await window.storyboard.chuanBiKeo(d.id, ver, u8, icon, Math.round(performance.now() - t0))
    if (r && r.boDi) for (const k of r.boDi) { if (k !== d.id) daVe.delete(k) } // main da loai cac dai nay khoi bo nho ve san
    return !!(r && r.ok)
  }).catch((err) => { console.error('Loi ve san dai de keo:', err); return false })
    .then((ok) => { if (!ok && daVe.get(d.id) === muc) daVe.delete(d.id); return ok }) // hong thi quen di: lan re chuot sau ve lai
  return muc.xong
}

function keoDai(d) {
  // Da ve xong -> then chay ngay (vi nhiem) -> main startDrag trong vai ms. Chua xong (keo ngay khi vua mo
  // dai) -> cho ve xong roi moi keo: cham nhu cach cu nhung van chay (Windows con giu chuot thi van keo duoc).
  chuanBiKeo(d).then((ok) => {
    if (!ok) { showToast(t('sb.loiKeo')); return }
    window.storyboard.keoDai(d.id, verCua(d))
    if (soThieu(d)) showToast(t('sb.thieuKhung', { n: soThieu(d) }))
  })
}

/* 29/09 anh: "click and drag CA MOT CUON tha vao phan mem" -> khung chieu, cuon phim va nut Keo deu la nguon keo CA DAI. */
for (const nguon of [hinhEl, phimEl, bKeo]) {
  nguon.draggable = true
  nguon.addEventListener('pointerenter', () => { const d = daiNay(); if (d) chuanBiKeo(d) })
  nguon.addEventListener('dragstart', (e) => {
    e.preventDefault()
    const d = daiNay()
    dungPhat()
    if (d) keoDai(d)
  })
}

/** Xuat 1 dai: ve canvas an theo "Xuat dang" roi luu / chep. Tra ve true neu xong. */
function xuatDai(d, viec, im) {
  // Chung hang doi voi ve-san-de-keo: canvas + activeItems dung chung, ve chen nhau la xuat nham dai
  const xong = hangDoiVe.then(() => xuatDaiNgay(d, viec, im))
  hangDoiVe = xong.catch(() => false)
  return xong
}
async function xuatDaiNgay(d, viec, im) {
  await napDai(d)
  activeItems = d.khung.filter((k) => k.imgEl)
  if (!activeItems.length) return false
  const ver = verCua(d)
  try {
    if (!banSan || banSan.id !== d.id || banSan.ver !== ver) { render(); banSan = { id: d.id, ver, u8: (await layBanNen()).u8 } }
    const u8 = banSan.u8
    const res = viec === 'chep' ? await window.storyboard.copy(u8) : await window.storyboard.save(u8)
    return !!(res && res.ok)
  } catch (err) {
    if (!im) console.error('Loi xuat dai (' + viec + '):', err)
    return false
  }
}

/** Bo tron goc bang path tren Canvas 2D */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Ve anh XUAT cua dai dang chon (activeItems) len canvas an */
function render() {
  if (currentLayout === 'filmstrip') {
    renderFilmstrip()
  } else {
    renderGrid()
  }
  nenSan()
}

/* [ra 28/09] toBlob chay nen (khong chan giao dien nhu toDataURL), gui BYTE thang sang main. */
let banNen = null   // Promise<{ u8, icon }> cua lan ve moi nhat
function nenSan() {
  const ve = document.createElement('canvas')
  const hIcon = 120, wIcon = Math.max(1, Math.round(canvas.width * hIcon / canvas.height))
  ve.width = Math.min(wIcon, 480); ve.height = Math.round(ve.width * canvas.height / canvas.width)
  ve.getContext('2d').drawImage(canvas, 0, 0, ve.width, ve.height)
  const icon = ve.toDataURL('image/png')
  banNen = new Promise((res, rej) => canvas.toBlob((b) => b ? b.arrayBuffer().then((ab) => res({ u8: new Uint8Array(ab), icon }), rej) : rej(new Error('toBlob rong')), 'image/png'))
}
const layBanNen = () => banNen || (nenSan(), banNen)

/** 1. Bo cuc Cinema Filmstrip (Dai ngang lien mach) */
function renderFilmstrip() {
  const gap = 16
  const pad = 24
  /* [ra 28/09] tran be ngang 16.000 px: do 40 anh 16:9 o dang dai = 51.872 px, PNG 88 MB (khong gui/mo noi).
     Vuot tran thi khung thap xuong (toi thieu 160 px), chu/nhan thu theo (tl). */
  const TRAN_W = 16000
  const tongTiLe = activeItems.reduce((a, it) => a + ((it.imgEl && it.imgEl.naturalWidth) || it.w || 16) / ((it.imgEl && it.imgEl.naturalHeight) || it.h || 9), 0)
  const frameH = Math.max(160, Math.min(720, Math.floor((TRAN_W - pad * 2 - gap * (activeItems.length - 1)) / (tongTiLe || 1))))
  tl = frameH / 300
  const infoH = showInfoBar ? Math.round(46 * tl) : 0
  const extraBottom = showInfoBar ? 12 : 0

  const frames = activeItems.map((it) => {
    const nw = (it.imgEl && it.imgEl.naturalWidth) || it.w || 16
    const nh = (it.imgEl && it.imgEl.naturalHeight) || it.h || 9
    const aspect = nw / nh
    const w = Math.round(frameH * aspect)
    return { item: it, w, h: frameH }
  })

  const sumFramesW = frames.reduce((acc, f) => acc + f.w, 0)
  const totalW = pad * 2 + sumFramesW + gap * (frames.length - 1)
  const totalH = pad * 2 + frameH + infoH + extraBottom

  canvas.width = totalW
  canvas.height = totalH

  ctx.fillStyle = '#090a0d'
  ctx.fillRect(0, 0, totalW, totalH)

  let curX = pad
  const curY = pad

  frames.forEach((f) => {
    const { item, w, h } = f

    ctx.save()
    roundRect(ctx, curX, curY, w, h, 8)
    ctx.clip()
    if (item.imgEl && item.imgEl.complete) {
      ctx.drawImage(item.imgEl, curX, curY, w, h)
    }
    ctx.restore()

    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.lineWidth = 1.5
    roundRect(ctx, curX, curY, w, h, 8)
    ctx.stroke()
    ctx.restore()

    // Nhan SHOT theo SO GOC (29/09 anh chon "Giu so goc": bo SHOT 03 thi con 01, 02, 04...)
    if (showShotBadge) {
      drawShotBadge(curX + Math.round(14 * tl), curY + Math.round(14 * tl), item.seq)
    }

    curX += w + gap
  })

  if (showInfoBar) {
    drawInfoBar(pad, totalH - pad - infoH + 8, totalW - pad * 2, infoH - 8)
  }
}

/** 2. Bo cuc Grid (Luoi 2x2, 3x2, 4x2...) */
function renderGrid() {
  const n = activeItems.length
  let cols = 3
  if (n <= 4) cols = 2
  else if (n > 6) cols = 4

  const rows = Math.ceil(n / cols)
  const cellH = 460
  tl = cellH / 300
  const gap = 16
  const pad = 24
  const infoH = showInfoBar ? Math.round(46 * tl) : 0
  const extraBottom = showInfoBar ? 12 : 0

  const cellW = Math.round(cellH * (16 / 9))

  const totalW = pad * 2 + cols * cellW + (cols - 1) * gap
  const totalH = pad * 2 + rows * cellH + (rows - 1) * gap + infoH + extraBottom

  canvas.width = totalW
  canvas.height = totalH

  ctx.fillStyle = '#090a0d'
  ctx.fillRect(0, 0, totalW, totalH)

  activeItems.forEach((item, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const curX = pad + col * (cellW + gap)
    const curY = pad + row * (cellH + gap)

    ctx.save()
    roundRect(ctx, curX, curY, cellW, cellH, 8)
    ctx.clip()

    if (item.imgEl && item.imgEl.complete) {
      const nw = item.imgEl.naturalWidth || 16
      const nh = item.imgEl.naturalHeight || 9
      const aspect = nw / nh
      let drawW = cellW
      let drawH = cellH
      let offX = curX
      let offY = curY

      if (aspect > (cellW / cellH)) {
        drawW = cellW
        drawH = Math.round(cellW / aspect)
        offY = curY + Math.round((cellH - drawH) / 2)
      } else {
        drawH = cellH
        drawW = Math.round(cellH * aspect)
        offX = curX + Math.round((cellW - drawW) / 2)
      }

      ctx.fillStyle = '#050608'
      ctx.fillRect(curX, curY, cellW, cellH)
      ctx.drawImage(item.imgEl, offX, offY, drawW, drawH)
    }

    ctx.restore()

    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.lineWidth = 1.5
    roundRect(ctx, curX, curY, cellW, cellH, 8)
    ctx.stroke()
    ctx.restore()

    if (showShotBadge) {
      drawShotBadge(curX + Math.round(14 * tl), curY + Math.round(14 * tl), item.seq)
    }
  })

  if (showInfoBar) {
    drawInfoBar(pad, totalH - pad - infoH + 8, totalW - pad * 2, infoH - 8)
  }
}

/** Ve badge SHOT 01, SHOT 02... */
function drawShotBadge(x, y, num) {
  const padH = 10 * tl
  const txt = 'SHOT ' + String(num).padStart(2, '0')

  ctx.save()
  ctx.font = 'bold ' + Math.round(13 * tl) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  const tw = ctx.measureText(txt).width
  const bw = tw + padH * 2
  const bh = Math.round(24 * tl)

  ctx.fillStyle = 'rgba(9, 10, 13, 0.88)'
  roundRect(ctx, x, y, bw, bh, 5 * tl)
  ctx.fill()

  ctx.strokeStyle = 'rgba(248, 104, 32, 0.5)'
  ctx.lineWidth = 1.2 * tl
  roundRect(ctx, x, y, bw, bh, 5 * tl)
  ctx.stroke()

  ctx.fillStyle = '#f86820'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(txt, x + padH, y + bh / 2 + 0.5)

  ctx.restore()
}

/** Ve thanh thong tin footer */
function drawInfoBar(x, y, w, h) {
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.stroke()

  ctx.fillStyle = '#8b8e9f'
  ctx.font = '500 ' + Math.round(12 * tl) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText('AiO STUDIO · STORYBOARD STRIP', x, y + h / 2)

  const d = new Date()
  const p = (v) => String(v).padStart(2, '0')
  const dateStr = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
  ctx.textAlign = 'right'
  ctx.fillText(dateStr, x + w, y + h / 2)
  ctx.restore()
}

/* ── Event Handlers ──────────────────────────────────────────────────── */

btnClose.addEventListener('click', () => window.storyboard.close())

// Phim tat: Esc dong CA cua so khay (ca 2 the). Cac phim con lai chi khi dang o the Storyboard, ap cho dai DANG XEM.
const oTheDai = () => document.body.dataset.tab === 'dai'
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    window.storyboard.close()
  } else if (!oTheDai()) {
    return
  } else if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
    e.preventDefault()
    if (!e.repeat) lamViec(bChep, 'chep', 'sb.loiChep') // giu phim: ban phim tu lap, moi lan luu la mot file moi
  } else if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
    e.preventDefault()
    if (!e.repeat) lamViec(bLuu, 'luu', 'sb.loiLuu')
  } else if (e.ctrlKey || e.metaKey || e.altKey || !daiNay()) {
    return
  } else if (e.key === ' ') {
    if (e.target.closest && e.target.closest('button')) return // dang o tren mot nut (di bang phim Tab): Space la bam nut do
    e.preventDefault()
    if (!e.repeat) batTat()
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    sangKhung(e.key === 'ArrowRight' ? 1 : -1)
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const i = iDai + (e.key === 'ArrowDown' ? 1 : -1)
    if (i >= 0 && i < dais.length) chonDai(i)
  }
})
// Doi sang the Video: dung phat (khong de kim chay sau lung the kia). Cua so mo o the Video thi luot tu phat doi toi luc sang the Storyboard.
new MutationObserver(() => {
  if (!oTheDai()) { dungPhat(); return }
  coHinh(); kieuO()
  if (choPhat) { choPhat = false; batPhat(false) }
}).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] })

init()
})()
