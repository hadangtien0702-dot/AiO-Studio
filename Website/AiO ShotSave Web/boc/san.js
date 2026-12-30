'use strict'
/* San khau "boc va nem" tren web (30/12/2026). Tay, hinh giay, bon hinh thang: DUNG ma cua app (boc-nem.js). File nay chi lo thu quanh no:
   tam hinh dang mo tren "man hinh", vung da khoanh, va cho mieng hinh toi: khay · cot ghim · Canvas · AI.
   Tu dien bang chuot gia tren CHINH goc giay (cung duong ma nhu khach keo); khach cham vao la dung, de yen 14 giay moi dien tiep. */
;(function () {
  const $ = (i) => document.getElementById(i), W = () => innerWidth, H = () => innerHeight, D = Math.min(devicePixelRatio || 1, 2)
  const CHU = {
    en: { khay: 'Shelf', khung: 'Next film', goi: 'Try it: grab the paper corner', 'overlay.bocKhay': 'Shelf', 'overlay.bocGhim': 'Pin', 'overlay.bocCanvas': 'Canvas', 'overlay.bocAI': 'Ask {ai}', 'overlay.thaKhay': 'Drop on shelf', 'overlay.thaGhim': 'Drop to pin', 'overlay.thaCanvas': 'Drop in Canvas', 'overlay.thaAI': 'Drop to ask {ai}', 'overlay.bocDan': 'then {phim}', dong: 'Close pin', phim: 'Peel and throw. Down arrow or Enter: shelf. Up: pin. Left: Canvas. Right: ask AI', daChep: 'Picture copied, just paste it', vd: 'Example' },
    vi: { khay: 'Khay', khung: 'Phim sắp quay', goi: 'Thử đi: nắm góc giấy kéo ra', 'overlay.bocKhay': 'Khay', 'overlay.bocGhim': 'Ghim', 'overlay.bocCanvas': 'Canvas', 'overlay.bocAI': 'Hỏi {ai}', 'overlay.thaKhay': 'Thả vào khay', 'overlay.thaGhim': 'Thả để ghim', 'overlay.thaCanvas': 'Thả vào Canvas', 'overlay.thaAI': 'Thả để hỏi {ai}', 'overlay.bocDan': 'rồi {phim}', dong: 'Đóng ảnh ghim', phim: 'Bóc và ném. Mũi tên xuống hoặc Enter: khay. Lên: ghim. Trái: Canvas. Phải: hỏi AI', daChep: 'Hình đã chép sẵn, chỉ cần dán', vd: 'Minh hoạ' },
  }
  let ng = 'en'; try { ng = parent.document.documentElement.lang === 'vi' ? 'vi' : 'en' } catch (e) {}
  const chu = (k) => CHU[ng][k] || ''
  /* r = vung khoanh (ngang) · d = vung khoanh tren man dung, theo ti le cua HINH; f = tam hinh khi cat cho vua man */
  const CANH = [
    { anh: 'nha.jpg', r: [.34, .27, .34, .46], d: [.22, .3, .56, .3], f: [.5, .5], hoi: { en: 'Why does this frame feel so calm?', vi: 'Sao khung này nhìn yên bình vậy?' }, dap: { en: 'One warm light in a cold blue frame, lots of empty space, and a subject sitting dead center.', vi: 'Một nguồn sáng ấm giữa khung xanh lạnh, chừa nhiều khoảng trống, chủ thể nằm ngay giữa.' } },
    { anh: 'poster.jpg', r: [.35, .16, .3, .54], d: [.23, .28, .54, .34], f: [.5, .5], hoi: { en: 'Which colors make this poster?', vi: 'Poster này dùng những màu gì?' }, dap: { en: 'Burnt orange, cream and deep teal, with one small red accent.', vi: 'Cam cháy, kem và xanh cổ vịt đậm, thêm một chấm đỏ nhỏ.' } },
    { anh: 'chan-dung.jpg', r: [.33, .2, .36, .5], d: [.22, .3, .56, .3], f: [.5, .45], hoi: { en: 'How was this portrait lit?', vi: 'Chân dung này đánh sáng thế nào?' }, dap: { en: 'One hard, warm light low from the side. No fill, so half the face falls into shadow.', vi: 'Một đèn gắt, ấm, đặt thấp bên hông. Không đánh bù nên nửa mặt chìm vào tối.' } },
  ]
  const HINH = CANH.map((c) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = c.anh }))
  let nay = 0, hinhNay = null, vung = { x: 0, y: 0, w: 10, h: 10 }, san = false, lop = 0, dem = 4, mieng = null, henDon = 0, luotDien = 0
  const mini = [] // hinh nho trong khay, moi nhat dung dau
  const giam = matchMedia('(prefers-reduced-motion: reduce)').matches

  // ---------- man hinh dang mo ----------
  function phu(i, f) { const k = Math.max(W() / i.naturalWidth, H() / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; return { k, x: Math.min(0, Math.max(W() - w, W() / 2 - w * f[0])), y: Math.min(0, Math.max(H() - h, H() / 2 - h * f[1])), w, h } }
  function veNen() {
    const c = $(lop ? 'nen-b' : 'nen-a'), x = c.getContext('2d'), o = phu(hinhNay, CANH[nay].f)
    c.width = W() * D; c.height = H() * D; x.imageSmoothingQuality = 'high'; x.drawImage(hinhNay, o.x * D, o.y * D, o.w * D, o.h * D)
    c.classList.add('hien'); $(lop ? 'nen-a' : 'nen-b').classList.remove('hien')
  }
  function datVung() {
    const m = CANH[nay][W() < 760 ? 'd' : 'r'], v = vung = { x: Math.round(W() * m[0]), y: Math.round(H() * m[1]), w: Math.round(W() * m[2]), h: Math.round(H() * m[3]) }
    const dat = (e, x, y, w, h) => { e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px` }, t = $('toi').children
    dat(t[0], 0, 0, W(), v.y); dat(t[1], 0, v.y + v.h, W(), H() - v.y - v.h); dat(t[2], 0, v.y, v.x, v.h); dat(t[3], v.x + v.w, v.y, W() - v.x - v.w, v.h); dat($('sel'), v.x, v.y, v.w, v.h)
    $('sz').textContent = Math.round(v.w * 1.5) + ' × ' + Math.round(v.h * 1.5)
    $('toolbar').style.left = v.x + v.w / 2 + 'px'; $('toolbar').style.top = v.y + v.h + 12 + 'px'
    const g = $('goi'); g.style.left = Math.min(W() - g.offsetWidth - 14, v.x + v.w - 40) + 'px'; g.style.top = v.y + v.h + 78 + 'px'
  }
  function catVung(rong) { const c = document.createElement('canvas'), k = rong ? rong / vung.w : D, o = phu(hinhNay, CANH[nay].f); c.width = Math.round(vung.w * k); c.height = Math.round(vung.h * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(hinhNay, (o.x - vung.x) * k, (o.y - vung.y) * k, o.w * k, o.h * k); return c }
  async function moCanh(i, lan = 0) {
    const h = await HINH[i]; if (!h) return lan < CANH.length ? moCanh((i + 1) % CANH.length, lan + 1) : undefined // ca ba hinh deu hong: san dung yen nen toi, khong goi vong mai
    nay = i; hinhNay = h; lop = 1 - lop; veNen(); datVung(); mieng = null
    await cho(giam ? 0 : 420); document.body.classList.remove('doi'); san = true; B.hien()
  }

  // ---------- anh ghim: cot o goc phai, cung phep tinh voi app ----------
  const X = window.XepGhim, ghim = []
  const wa = () => ({ x: 0, y: 0, width: W(), height: H() }), tranh = () => [{ x: W() - 78, y: H() - 78, w: 78, h: 78 }]
  const coMoi = () => (W() < 760 ? 30 : 20)
  function xep() { const p = X.xepCot(ghim, wa(), 'phai', tranh()); ghim.forEach((g, i) => { g.x = p[i].x; g.y = p[i].y; veGhim(g) }); baoHang() }
  const veGhim = (g) => { g.el.style.width = g.w + 'px'; g.el.style.height = g.h + 'px'; g.el.style.transform = `translate(${g.x}px,${g.y}px)` }
  const baoHang = () => B.cauHinh({ ghim: { co: coMoi(), phia: 'phai', ds: ghim.map((g) => ({ w: g.w, h: g.h })), tranh: tranh() } })
  function boGhim(g) { const i = ghim.indexOf(g); if (i < 0) return; ghim.splice(i, 1); g.el.style.opacity = 0; setTimeout(() => g.el.remove(), 260); xep() }
  function doiCo(g, k) { const c = X.coTuTay(g.nw, g.nh, { width: W() * .62, height: H() * .8 }, k); g.k = c.k; g.w = c.w; g.h = c.h; g.el.classList.add('co'); clearTimeout(g.t); g.t = setTimeout(() => g.el.classList.remove('co'), 900); xep() }
  function themGhim(c, o) {
    const el = document.createElement('div'), n = document.createElement('button'), g = { el, nw: vung.w, nh: vung.h, w: o.w, h: o.h, x: o.x, y: o.y, k: o.w / vung.w }
    el.className = 'g moi'; n.type = 'button'; n.setAttribute('aria-label', chu('dong')); n.innerHTML = '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>'
    n.onclick = () => { cham(); boGhim(g) }; el.append(c, n); $('ghim').append(el); ghim.push(g); veGhim(g)
    el.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); if (e.isTrusted) cham(); doiCo(g, g.k * Math.exp(-Math.sign(e.deltaY) * Math.min(.14, Math.abs(e.deltaY) * .0016))) }, { passive: false })
    requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove('moi'); if (ghim.length > 3) boGhim(ghim[0]) }))
    baoHang()
  }

  // ---------- noi hinh toi ----------
  const cho = (ms) => new Promise((r) => setTimeout(r, ms))
  function vaoKhay(url) { mini.unshift(url); mini.length = Math.min(mini.length, 5); dem++; $('k-dem').textContent = $('nut-so').textContent = dem }
  function veKhay(coMoi_) { $('k-ds').replaceChildren(...mini.map((u, i) => { const e = document.createElement('i'); e.style.backgroundImage = `url(${u})`; if (!i && coMoi_) e.className = 'moi'; return e })); $('nut-mat').style.backgroundImage = `url(${mini[0]})` }
  let aiNay = null
  const chuAI = () => { const h = document.querySelector('.a-hoi span'); if (aiNay && h) { h.textContent = aiNay.hoi[ng]; document.querySelector('.a-dap').textContent = aiNay.dap[ng] } }
  async function toi(den, o) {
    const luot = ++luotDien, to = catVung(), url = catVung(260).toDataURL('image/jpeg', .86); mieng = url; san = false
    vaoKhay(url) // nhu app: nem di dau hinh cung da nam trong khay truoc
    document.body.classList.add('doi', 'xong-goi'); $('boc-goc').classList.remove('moi-goi')
    if (den === 'ghim') { themGhim(to, o); B.an(); veKhay(); nhayNut(); await cho(giam ? 900 : 1300) }
    else if (den === 'khay') {
      veKhay(true); B.an(); $('khay').classList.remove('gap'); $('khay').classList.add('hien'); await cho(2100)
      $('khay').classList.add('gap'); $('khay').classList.remove('hien'); await cho(430); nhayNut(); await cho(200)
    } else if (den === 'canvas') {
      document.querySelector('.b-tam.moi i').style.backgroundImage = `url(${url})`; veKhay(); document.body.classList.add('co-bang'); $('bang').classList.add('hien'); B.an(); await cho(2700); $('bang').classList.remove('hien'); await cho(350); document.body.classList.remove('co-bang')
    } else {
      const c = CANH[nay], p = $('ai'), h = p.querySelector('.a-hinh'), go = p.querySelector('.a-go'), hoi = p.querySelector('.a-hoi'), dap = p.querySelector('.a-dap'), k = $('a-phim')
      h.className = 'a-hinh'; h.style.backgroundImage = `url(${url})`; go.textContent = ''; hoi.className = 'a-hoi'; dap.className = 'a-dap'; hoi.replaceChildren(Object.assign(document.createElement('i'), { style: `background-image:url(${url})` }), document.createElement('span')); aiNay = c; chuAI(); k.textContent = /Mac/i.test(navigator.platform) ? '⌘V' : 'Ctrl+V'
      veKhay(); document.body.classList.add('co-bang'); p.classList.add('hien'); B.an(); await cho(1300)
      k.classList.add('bam'); h.classList.add('hien'); await cho(350); k.classList.remove('bam')
      for (let i = 1; i <= c.hoi[ng].length; i++) { go.textContent = c.hoi[ng].slice(0, i); await cho(giam ? 0 : 26) }
      await cho(380); go.textContent = ''; h.className = 'a-hinh'; hoi.classList.add('hien'); await cho(620); dap.classList.add('hien'); await cho(2900)
      p.classList.remove('hien'); await cho(350); document.body.classList.remove('co-bang')
    }
    if (luot === luotDien) moCanh((nay + 1) % CANH.length)
  }
  function nhayNut() { const n = $('nut'); n.classList.remove('nhay'); void n.offsetWidth; n.classList.add('nhay') }

  const B = window.BocNem.tao({ vung: () => vung, duoc: () => san, hinh: () => (hinhNay ? catVung() : null), batDau() {}, nem: (den, o) => toi(den, o), chu, log() {} })
  B.cauHinh({ nemAI: { ten: 'Claude' } })

  // ---------- tu dien ----------
  let chamLuc = -1e9, thay = false, dien = false, bo = false
  let giaGiu = false // chuot gia dang cam manh hinh
  function boGia() { if (!giaGiu) return false; giaGiu = false; bo = true; $('tro').classList.remove('giu'); B.an(); if (san) B.hien(); return true }
  const cham = () => { chamLuc = performance.now(); bo = true; document.body.classList.add('xong-goi'); $('boc-goc').classList.remove('moi-goi'); $('tro').classList.remove('hien') }
  addEventListener('pointerdown', (e) => {
    if (!e.isTrusted) return
    cham(); if (!boGia()) return
    // luc chuot gia dang cam thi goc giay an, nen cu cham that roi vao nen: trong vung goc giay thi trao thang cho no (setPointerCapture nhan pointerId that)
    const g = $('boc-goc'), p = vung.x + vung.w, d = vung.y + vung.h, q = { left: p - 32, right: p, top: d - 32, bottom: d }, le = e.pointerType === 'mouse' ? 10 : 34 // khong do bang getBoundingClientRect: goc giay dang he ra tu co 0
    if (!g.hidden && e.button === 0 && e.clientX > q.left - le && e.clientX < q.right + 6 && e.clientY > q.top - le && e.clientY < q.bottom + 6) { e.preventDefault(); e.stopPropagation(); g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false, cancelable: true, clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, button: 0, buttons: 1, pointerType: e.pointerType })) }
  }, true); addEventListener('pointermove', (e) => { if (e.isTrusted && e.buttons) chamLuc = performance.now() }, true)
  addEventListener('keydown', (e) => { const d = { ArrowDown: 'khay', ArrowUp: 'ghim', ArrowLeft: 'canvas', ArrowRight: 'ai' }[e.key]; const phim = d || (e.target === $('boc-goc') && (e.key === 'Enter' || e.key === ' ') ? 'khay' : ''); if (phim && san && !(e.target.closest && e.target.closest('.g'))) { e.preventDefault(); cham(); boGia(); B.nemPhim(phim) } })
  const tro = $('tro'); let tx = 0, ty = 0
  const datTro = (x, y) => { tx = x; ty = y; tro.style.transform = `translate(${x}px,${y}px)` }
  function di(x, y, ms, moi) { // chuot gia: duong hoi cong, nhanh roi cham; moi khung goi `moi` de ban su kien
    return new Promise((xong) => { const x0 = tx, y0 = ty, t0 = performance.now(), cx = (x0 + x) / 2 + (y - y0) * .12, cy = (y0 + y) / 2 - (x - x0) * .12
      const b = (t) => { if (bo) return xong(false); const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; datTro((1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x, (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y); if (moi) moi(); k < 1 ? requestAnimationFrame(b) : xong(true) }
      requestAnimationFrame(b) })
  }
  const ban = (loai) => $('boc-goc').dispatchEvent(new PointerEvent(loai, { bubbles: true, cancelable: true, clientX: tx, clientY: ty, pointerId: 991, button: 0, buttons: loai === 'pointerup' ? 0 : 1, pointerType: 'mouse' }))
  const THU_TU = ['ghim', 'khay', 'ghim', 'canvas', 'ghim', 'ai', 'lan']; let buoc = 0
  const doi = async (dk, tran) => { const t = performance.now(); while (!dk()) { if (bo || !thay || performance.now() - t > tran) return false; await cho(60) } return true }
  async function motLuot() {
    const v = THU_TU[buoc % THU_TU.length]
    if (!(await doi(() => san && !$('boc-goc').hidden, 9000))) return
    if (!tro.classList.contains('hien')) { datTro(W() * .5, H() * .96); tro.classList.add('hien') }
    if (v === 'lan') { // lan chuot tren mot tam ghim: to len, cac tam duoi tu xich
      buoc++; const g = ghim[0]; if (!g) return
      if (!(await di(g.x + g.w * .5, g.y + g.h * .55, 800))) return
      for (const d of [-1, -1, -1, -1, 1, 1, 1, 1]) { if (bo) return; g.el.dispatchEvent(new WheelEvent('wheel', { deltaY: d * 100, bubbles: true, cancelable: true })); await cho(d < 0 ? 170 : 130) }
      return cho(400)
    }
    const g = $('boc-goc').getBoundingClientRect(); if (!(await di(g.left + g.width * .55, g.top + g.height * .55, 750))) return
    await cho(160); if (bo) return
    tro.classList.add('giu'); ban('pointerdown'); giaGiu = true
    const giua = { x: vung.x + vung.w * .5, y: vung.y + vung.h * .5 }, dich = { ghim: [W() * .52, H() * .07], khay: [W() * .5, H() * .94], canvas: [W() * .05, H() * .52], ai: [W() * .95, H() * .5] }[v]
    let duoc = await di(giua.x + 30, giua.y + 10, 620, () => ban('pointermove')); if (duoc) duoc = await di(dich[0], dich[1], 760, () => ban('pointermove'))
    if (duoc) { for (let i = 0; i < 16 && !bo; i++) { ban('pointermove'); await cho(16) } }
    if (bo) { boGia(); return }
    giaGiu = false; ban('pointerup'); tro.classList.remove('giu'); buoc++; await cho(500)
  }
  async function chayMai() {
    if (dien || giam) return; dien = true
    while (thay && !document.hidden) { if (performance.now() - chamLuc < 14000) { await cho(400); continue } bo = false; await motLuot(); await cho(300) }
    tro.classList.remove('hien', 'giu'); dien = false
  }
  new IntersectionObserver((e) => { thay = e[e.length - 1].isIntersecting; if (thay) chayMai() }, { threshold: .35 }).observe(document.documentElement)
  document.addEventListener('visibilitychange', () => { if (document.hidden) boGia(); if (thay && !document.hidden) chayMai() })

  // ---------- ngon ngu, doi co ----------
  function dich() { chuAI(); document.documentElement.lang = ng; for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = chu(e.dataset.i18n); for (const e of document.querySelectorAll('[data-c]')) e.textContent = chu(e.dataset.c); $('boc-goc').title = ''; $('boc-goc').setAttribute('aria-label', chu('phim')); if (hinhNay) datVung() }
  addEventListener('message', (e) => { if (e.source === parent && e.data && e.data.ssLang) { ng = e.data.ssLang === 'vi' ? 'vi' : 'en'; dich() } })
  let hc = 0, coCu = ''
  addEventListener('resize', () => { clearTimeout(hc); hc = setTimeout(() => { const c = W() + 'x' + H(); if (!hinhNay || c === coCu) return; coCu = c; const dangCam = B.ban() && san; if (dangCam) { giaGiu = false; bo = true; B.an() } veNen(); datVung(); if (dangCam) B.hien(); for (const g of ghim) { const n = X.coGhim(g.nw, g.nh, wa(), coMoi()); g.w = n.w; g.h = n.h; g.k = n.w / g.nw } xep(); if (san) B.capNhat() }, 160) })
  dich(); document.body.classList.add('doi')
  Promise.all(HINH).then((h) => { coCu = W() + 'x' + H()
    for (const [i, k] of [[1, .42], [2, .4], [0, .42], [2, .62]]) if (h[i]) { const c = document.createElement('canvas'); c.width = 260; c.height = 163; const s = h[i].naturalWidth * .34; c.getContext('2d').drawImage(h[i], (h[i].naturalWidth - s) * k, h[i].naturalHeight * .25, s, s * .627, 0, 0, 260, 163); mini.push(c.toDataURL('image/jpeg', .84)) }
    veKhay(); const o = document.querySelectorAll('.b-tam i'); o[0].style.backgroundImage = `url(${mini[1]})`; o[1].style.backgroundImage = `url(${mini[2]})`
    baoHang(); $('boc-goc').classList.add('moi-goi'); moCanh(0); try { parent.postMessage({ ssBocSan: true }, location.origin) } catch (e) {} })
  window.ssBoc = { B, ghim, nay: () => nay, dem: () => dem, san: () => san, buoc: () => buoc, vung: () => vung, epDien: () => { thay = true; chayMai() } } // chi de do
})()
