'use strict'
/* 29/12 XEP ANH GHIM: MOT cho tinh co va cho nam, dung chung cho main (src/ghim-xep.js), man chup (hinh bay toi dung cho cua
   so se hien) va khung xem truoc trong Cai dat. Khong dung toi Electron / DOM.
   Luat (anh chot 29/12): ghim mac dinh nam goc tren ben PHAI (doi duoc sang trai), tam sau xep NGAY DUOI tam truoc; het cho
   thi sang cot ke ben trong. Co mac dinh = be rong tinh theo phan tram be ngang man; hinh nho hon thi giu co that, khong
   phong to; chi thu / phong deu hai chieu, khong bao gio cat hay bop. Moi so la DIP. */
;(function (g) {
  const LE = 16, KHE = 12            // cach mep man · cach nhau
  const CO_MIN = 10, CO_MAX = 45, CO_MAC_DINH = 20
  const CAO_TOI_DA = .6              // hinh dai (chup cuon) khong chiem qua 60 % chieu cao man luc moi ghim
  const CANH_NHO = 24, DAI_NHO = 96  // san khi nguoi dung tu thu nho: canh ngan / canh dai
  const kep = (v, a, b) => Math.max(a, Math.min(b, v))

  const coHopLe = (v) => (typeof v === 'number' && Number.isFinite(v) ? kep(Math.round(v), CO_MIN, CO_MAX) : CO_MAC_DINH)
  const phiaHopLe = (v) => (v === 'trai' ? 'trai' : 'phai')

  /** Co luc moi ghim. nw, nh = co that cua hinh (DIP), wa = vung lam viec cua man, pt = phan tram be ngang man. */
  function coGhim(nw, nh, wa, pt) {
    nw = Math.max(1, nw); nh = Math.max(1, nh)
    const k = Math.min(1, wa.width * coHopLe(pt) / 100 / nw, wa.height * CAO_TOI_DA / nh)
    const k2 = Math.min(1, Math.max(k, CANH_NHO / Math.min(nw, nh))) // dai mong (1240x44): canh ngan van phai nhin thay
    const k3 = Math.min(k2, (wa.width - LE * 2) / nw, (wa.height - LE * 2) / nh)
    return { w: Math.max(1, Math.round(nw * k3)), h: Math.max(1, Math.round(nh * k3)) }
  }

  /** Kep he so phong khi nguoi dung tu keo / lan chuot. Tra { w, h, k } theo co that nw x nh; gan 100 % thi hit vao dung 100 %. */
  function coTuTay(nw, nh, wa, k, hit) {
    const min = Math.min(1, Math.max(DAI_NHO / Math.max(nw, nh), CANH_NHO / Math.min(nw, nh)))
    const max = Math.min((wa.width - LE * 2) / nw, (wa.height - LE * 2) / nh)
    k = kep(k, Math.min(min, max), max)
    if (hit && Math.abs(k - 1) < .04 && max >= 1) k = 1
    return { w: Math.max(1, Math.round(nw * k)), h: Math.max(1, Math.round(nh * k)), k }
  }

  const cham = (a, b, le) => a.x < b.x + b.w + le && a.x + a.w + le > b.x && a.y < b.y + b.h + le && a.y + a.h + le > b.y

  /** ds = [{w, h}] tu tren xuong; tra [{x, y}] goc tren-trai cua tung hinh. tranh = [{x, y, w, h}] cho khong duoc de len
      (khay anh dang mo, nut tron). */
  function xepCot(ds, wa, phia, tranh) {
    const trai = phiaHopLe(phia) === 'trai', dinh = wa.y + LE, day = wa.y + wa.height - LE
    tranh = tranh || []
    let xa = LE, y = dinh, rong = 0, tran = 0
    return ds.map((d) => {
      for (let lan = 0; lan < 60; lan++) {
        const x = trai ? wa.x + xa : wa.x + wa.width - xa - d.w
        const lot = x >= wa.x + LE - 1 && x + d.w <= wa.x + wa.width - LE + 1
        if (!lot && !(xa === LE && !rong)) break
        let yy = y
        for (let v = 0; v < 8; v++) {
          const o = tranh.find((t) => cham({ x, y: yy, w: d.w, h: d.h }, t, KHE - 1))
          if (!o) break
          yy = o.y + o.h + KHE
        }
        if (yy + d.h <= day + .5 || (!rong && xa === LE && d.h > day - dinh - 60)) {
          if (yy + d.h > day + .5) yy = dinh // tam cao gan bang man: nam dinh cot dau, chiu de len nut
          y = yy + d.h + KHE; rong = Math.max(rong, d.w)
          return { x: Math.round(x), y: Math.round(yy) }
        }
        // het cot (hoac cot trong ma vuong vat can): sang cot ke ben trong
        const vuong = rong ? 0 : Math.max(0, ...tranh.filter((t) => cham({ x, y: dinh, w: d.w, h: day - dinh }, t, KHE - 1))
          .map((t) => (trai ? t.x + t.w - wa.x : wa.x + wa.width - t.x)))
        xa = rong ? xa + rong + KHE : Math.max(xa + 40, vuong + KHE)
        y = dinh; rong = 0
      }
      // het ca man: xep chong nghieng dan xuong o cot dau, moi tam lo mep ra de bam duoc
      const n = (tran++ % 10) * 26
      return { x: Math.round(trai ? Math.max(wa.x + LE, Math.min(wa.x + LE + n, wa.x + wa.width - LE - d.w)) : Math.max(wa.x + LE, wa.x + wa.width - LE - d.w - n)), y: Math.round(Math.min(dinh + n, Math.max(dinh, day - d.h))) }
    })
  }

  const xuat = { LE, KHE, CO_MIN, CO_MAX, CO_MAC_DINH, coHopLe, phiaHopLe, coGhim, coTuTay, xepCot }
  if (typeof module !== 'undefined' && module.exports) module.exports = xuat
  else g.XepGhim = xuat
})(typeof window !== 'undefined' ? window : globalThis)
