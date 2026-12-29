'use strict'
/* CONG CU TU DIEN KHI DUOC CHON (29/12, ban 0.15.0). Anh: "anh muon khi cac tool khi duoc chon no co hieu ung nua nha em".
   Dung chung cho MAN CHUP (src/overlay) va ANH GHIM (src/pin); hinh dang tung man dien nam o assets/thanh-cong-cu.css, muc "CONG CU TU DIEN".

   Nguoi xai: bam (hoac bam phim so) mot cong cu thi phim noi truot tu cong cu cu sang cong cu moi, va icon tu lam dung viec cua no: khung tu ve minh, mui ten phong di,
   kinh kham roi tung o, ghim roi xuong cam, but nguech ngoac, keo cat hai nhat... Khong can doc chu cung biet minh vua chon cai gi.
   Vi du doi thuong: cam cay but len la ngoi but nhich mot cai, cam cai keo la hai luoi keo khep lai.

   Builder: nut that KHONG bi doi co hay doi cho (bai do dem tung diem anh cua nut, va chuot dang nam tren no). Chi co: (1) mot phim gia `.phim-truot` chay ben duoi cac nut,
   xong tu an; (2) lop `dien` tren nut de CSS cho icon dien, tu go sau 0,9 giay. Loi hay may tat hieu ung thi thanh cong cu ve dung nhu cu. */
;(function (g) {
  const giam = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } }
  const hien = (e) => !!(e && e.offsetParent !== null || e && e.getClientRects().length) // thanh dang an thi khong dien
  const hen = new WeakMap(), luc = new WeakMap()
  let luot = 0 // su kien cancel cua WAAPI toi MUON (sau khi luot moi da bat dau): moi luot truot chi duoc don dep neu no van la luot moi nhat

  /** Icon cua mot nut tu dien. */
  function dien(nut) {
    if (!nut || giam() || !hien(nut)) return
    clearTimeout(hen.get(nut)); nut.classList.remove('dien'); void nut.offsetWidth // go roi gan lai: bam lien tay thi dien lai tu dau
    nut.classList.add('dien'); luc.set(nut, performance.now())
    hen.set(nut, setTimeout(() => nut.classList.remove('dien'), 900))
  }

  /** Phim noi truot tu nut cu sang nut moi, toi noi thi loe mot vong cam. */
  function truot(thanh, cu, moi) {
    let p = thanh.querySelector(':scope > .phim-truot')
    if (!p) { p = document.createElement('i'); p.className = 'phim-truot'; p.setAttribute('aria-hidden', 'true'); p.hidden = true; thanh.appendChild(p) }
    if (!p.animate) return
    const toi = ++luot, conToi = () => toi === luot
    for (const a of p.getAnimations()) a.cancel()
    for (const n of thanh.querySelectorAll('.cong-cu.den')) n.classList.remove('den')
    const t = thanh.getBoundingClientRect(), k = t.width / thanh.offsetWidth || 1 // anh ghim nho: ca thanh bi thu lai
    const cho = (n) => { const r = n.getBoundingClientRect(); return [(r.left - t.left) / k, (r.top - t.top) / k] }
    const b = cho(moi), a = cu && hien(cu) ? cho(cu) : b, xa = Math.hypot(b[0] - a[0], b[1] - a[1]), ms = Math.min(260, 150 + xa * .28)
    const d = (x, y, sx, sy) => `translate(${x}px,${y}px) scale(${sx},${sy})`
    p.hidden = false; moi.classList.add('den')
    const het = () => { if (conToi()) { p.hidden = true; moi.classList.remove('den') } }
    p.classList.remove('loe')
    const di = xa < 1
      ? p.animate([{ transform: d(b[0], b[1], .8, .8) }, { transform: d(b[0], b[1], 1.05, 1.05), offset: .6 }, { transform: d(b[0], b[1], 1, 1) }], { duration: 170, easing: 'ease-out' })
      : p.animate([{ transform: d(a[0], a[1], 1, 1) }, { transform: d(lerp(a[0], b[0], .55), lerp(a[1], b[1], .55), 1 + Math.min(.5, xa / 420), .9), offset: .4 }, { transform: d(b[0], b[1], 1, 1) }], { duration: ms, easing: 'cubic-bezier(.3, .75, .25, 1)' })
    di.onfinish = () => {
      if (!conToi()) return
      moi.classList.remove('den'); p.classList.add('loe')
      const v = p.animate([{ transform: d(b[0], b[1], 1, 1), opacity: .9 }, { transform: d(b[0], b[1], 1.42, 1.42), opacity: 0 }], { duration: 300, easing: 'ease-out' })
      v.onfinish = v.oncancel = () => { if (conToi()) { p.classList.remove('loe'); p.hidden = true } }
    }
    di.oncancel = het
  }
  const lerp = (x, y, k) => x + (y - x) * k

  /** Goi sau khi doi cong cu. cu / moi = nut truoc va nut dang chon. */
  function chon(thanh, cu, moi) {
    if (!moi || giam() || !hien(moi)) return
    if (cu !== moi) truot(thanh, cu, moi)
    dien(moi)
  }
  /** Cac nut bam la lam ngay (hoan tac, doc chu, quay...) va nut dang chon duoc bam lai: icon cung dien mot cai. */
  function gan(thanh) {
    thanh.addEventListener('click', (e) => {
      const n = e.target.closest && e.target.closest('.cong-cu')
      if (n && !n.disabled && performance.now() - (luc.get(n) || -1e9) > 80) dien(n)
    })
  }
  g.CongCuDien = { chon, dien, gan }
})(window)
