/* C. AI VOI TAY VAO KHAY — noi mot cau trong app AI, den ban soi bat dung nhung tam can, tam phim bay sang khung chat, ghep xong tra ve khay. */
(() => {
  const san = document.getElementById('sanC'), cv = document.getElementById('banC'), c = cv.getContext('2d'), $ = (i) => document.getElementById(i)
  const lerp = (a, b, k) => a + (b - a) * k, kep = (x, a, b) => Math.max(a, Math.min(b, x)), em = (k) => { k = kep(k, 0, 1); return k * k * (3 - 2 * k) }, ra3 = (k) => 1 - Math.pow(1 - kep(k, 0, 1), 3)
  const CAU = 'Lấy 3 tấm xe đua anh chụp sáng nay, ghép thành storyboard nhé', DAP = 'Xong anh. Em xếp rộng trước, cận sau, rồi để lại một bản trong khay.'
  const AI = ['Claude', 'ChatGPT', 'Gemini'], CHON = [2, 6, 3] // thu tu shot = id anh
  let W = 0, H = 0, dpr = 1, doc = false, ban = null, tam = [], rong = 0, cao = 0, nen = null, K = 2.4, dai = null, oTra = null, luot = 0
  const bo = (X, Y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(X, Y, w, h, r) : c.rect(X, Y, w, h) }
  function xep() {
    const r = san.getBoundingClientRect(); W = r.width; H = r.height; doc = W < 560; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    ban = doc ? { x: 0, y: 0, w: W, h: Math.round(H * .46) } : { x: 0, y: 0, w: Math.round(W * .56), h: H }
    const cot = 3, hang = 3, ow = (ban.w - 40) / cot, oh = (ban.h - 40) / hang; rong = Math.min(ow * .9, oh * .9 / .76); cao = rong * .76
    nen = window.BSP.nen(ban.w, ban.h, false, K)
    const thu = [1, 2, 4, 6, 3, 8, 7, 9], gio = ['12:21', '09:12', '10:05', '11:18', '09:40', '12:02', '11:44', '08:50']; let hat = 5; const ng = () => { hat = hat * 16807 % 2147483647; return hat / 2147483647 }
    tam = thu.map((id, i) => { const x = ban.x + 20 + ow * (i % 3 + .5) + (ng() - .5) * 5, y = ban.y + 20 + oh * (Math.floor(i / 3) + .5) + (ng() - .5) * 5, t = { q: (ng() - .5) * .1, img: $('s' + id), gio: gio[i], so: i + 1, hat: Array.from({ length: 78 }, ng) }; return { id, x, y, cot: i % 3, hang: Math.floor(i / 3), toi: window.BSP.hinh(t, false, rong, K), sang: window.BSP.hinh(t, true, rong, K), img: t.img, q: t.q } })
    oTra = { x: ban.x + 20 + ow * 2.5, y: ban.y + 20 + oh * 2.5 }
    // tam storyboard 3 khung de tra ve khay
    const o = document.createElement('canvas'); o.width = 960; o.height = 540; const x = o.getContext('2d'); x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 960, 540); CHON.forEach((id, i) => { const im = $('s' + id), w = 304, h = 420, sw = im.naturalHeight * w / h; x.drawImage(im, (im.naturalWidth - sw) / 2, 0, sw, im.naturalHeight, 12 + i * 316, 60, w, h) })
    const t = { q: .03, img: o, gio: '3 shot', so: 9, dau: true, hat: Array.from({ length: 78 }, ng) }; dai = { toi: window.BSP.hinh(t, false, rong, K), sang: window.BSP.hinh(t, true, rong, K) }
  }
  const veTam = (h, x, y, s, q, a) => { if (a <= .005) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(q); c.scale(s, s); c.drawImage(h, -rong * .75, -cao * .85, rong * 1.5, cao * 1.7); c.restore() }
  const quang = (x, y, l, to) => { if (l <= .01) return; c.save(); bo(ban.x + 14, ban.y + 14, ban.w - 28, ban.h - 28, 13); c.clip(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 4, x, y, to); g.addColorStop(0, `rgba(255,196,130,${.95 * l})`); g.addColorStop(.45, `rgba(255,120,40,${.5 * l})`); g.addColorStop(1, 'rgba(255,80,10,0)'); c.fillStyle = g; c.fillRect(x - to, y - to, to * 2, to * 2); c.restore() }
  const oChat = () => { const r = san.getBoundingClientRect(); return [0, 1, 2].map((i) => { const b = $('shot' + i).getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height } }) }
  const DAI = 13.4; let t = 0, cho = [], tCuoi = 99
  function ve() {
    if (t < tCuoi) { luot++; const n = AI[(luot - 1) % 3]; document.querySelectorAll('#hangAI b').forEach((b) => b.classList.toggle('mo', b.textContent === n)) } tCuoi = t
    // chu
    const go = kep((t - .7) / 2.0, 0, 1), gui = t > 2.95, dap = kep((t - 6.6) / 1.5, 0, 1), tat = 1 - em((t - 12.7) / .5)
    $('goC').textContent = gui ? '' : CAU.slice(0, Math.round(CAU.length * go)); $('goC').classList.toggle('dang', !gui && go > 0); $('oC').scrollLeft = gui ? 0 : 9999; $('nhacC').style.display = !gui && go > 0 ? 'none' : ''
    const kg = ra3((t - 2.95) / .35); $('cauC').style.opacity = gui ? kg * tat : 0; $('cauC').style.transform = `translateY(${(1 - kg) * 22}px)`
    const kk = em((t - 4.6) / .4); $('khungC').style.opacity = kk * tat; $('dapC').textContent = DAP.slice(0, Math.round(DAP.length * dap)); $('dapC').style.opacity = tat; $('timC').style.opacity = t > 3.2 && t < 5 ? 1 : 0
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(nen, ban.x, ban.y, ban.w, ban.h)
    const quet = (t - 3.1) / 1.0, o = cho.length ? cho : (cho = oChat()), tong = Math.sin(kep((t - 8.95) / .9, 0, 1) * Math.PI) * .35
    const ds = tam.map((m) => { const k = CHON.indexOf(m.id), p = (m.cot + m.hang * .35) / 3, q = Math.exp(-Math.pow((quet * 1.35 - p - .1) * 5, 2)) * .8 * (quet > 0 && quet < 1.2 ? 1 : 0); let l = Math.max(q, tong); if (k >= 0) l = Math.max(l, em((t - 3.75 - k * .12) / .16) * (t < 5.6 ? 1 : 1 - em((t - 5.6) / .5))); const bay = k >= 0 ? kep((t - 4.75 - k * .17) / .78, 0, 1) : 0, ve = k >= 0 ? em((t - 9.4 - k * .08) / .5) : 1; return { m, k, l, bay, ve } })
    for (const d of ds) quang(d.m.x, d.m.y, d.l * (d.bay > 0 ? Math.max(.0, 1 - d.bay * 1.6) : 1) * tat, rong * .98)
    for (const d of ds) { const a = d.k < 0 ? 1 : d.bay > 0 ? d.ve * (t > 9.3 ? 1 : 0) : 1; veTam(d.m.toi, d.m.x, d.m.y, 1, 0, a); if (!(d.bay > 0 && t < 9.3)) veTam(d.m.sang, d.m.x, d.m.y, 1, 0, a * kep(d.l, 0, 1)) }
    // tay cua AI: soi sang cam tu khung chat toi tam phim
    const cau = $('cauC').getBoundingClientRect(), r0 = san.getBoundingClientRect(), gx = doc ? cau.left - r0.left + cau.width / 2 : cau.left - r0.left, gy = doc ? cau.top - r0.top : cau.top - r0.top + cau.height / 2
    for (const d of ds) if (d.k >= 0) { const v = em((t - 3.35 - d.k * .12) / .45), tr = em((t - 4.75 - d.k * .17) / .5); if (v <= 0 || tr >= 1) continue; const x1 = d.m.x + (doc ? 0 : rong * .42), y1 = d.m.y + (doc ? cao * .4 : 0), n = 26, mx = doc ? gx : lerp(gx, x1, .5), my = doc ? lerp(gy, y1, .5) : gy; const B = (k) => { const a = 1 - k; return [a * a * gx + 2 * a * k * mx + k * k * x1, a * a * gy + 2 * a * k * my + k * k * y1] }; c.save(); c.lineCap = 'round'; for (const [lw, al, co] of [[7, .16, '#ff7a2a'], [2, .95, '#ffb07a']]) { c.strokeStyle = co; c.globalAlpha = al * tat; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= n; i++) { const k = lerp(tr, v, i / n), p = B(k); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]) } c.stroke() } const e = B(v); c.globalAlpha = tat; c.fillStyle = '#fff1e2'; c.shadowColor = '#ff7a2a'; c.shadowBlur = 14 * dpr; c.beginPath(); c.arc(e[0], e[1], 3.2, 0, 7); c.fill(); c.restore() }
    // tam phim bay sang chat, roi khoi khung nhua thanh shot
    for (const d of ds) if (d.k >= 0 && d.bay > 0) {
      const b = o[d.k], e = em(d.bay), cx = b.x + b.w / 2, cy = b.y + b.h / 2, x = lerp(d.m.x, cx, e), y = lerp(d.m.y, cy, e) - Math.sin(d.bay * Math.PI) * 46, cu = b.w / (rong * .83), s = lerp(1, cu, e) * (1 + Math.sin(d.bay * Math.PI) * .22), a = 1 - em((d.bay - .78) / .22)
      if (d.bay < 1) { c.save(); c.globalAlpha = .32 * Math.sin(d.bay * Math.PI); c.filter = 'blur(9px)'; c.fillStyle = '#000'; c.fillRect(x - rong * s * .45 + 12, y - cao * s * .4 + 26, rong * s * .9, cao * s * .8); c.restore(); veTam(d.m.sang, x, y, s, Math.sin(d.bay * Math.PI) * (.16 - d.k * .12), a) }
      const h = em((d.bay - .74) / .26) * tat; if (h > 0) { c.save(); c.globalAlpha = h; bo(b.x, b.y, b.w, b.h, 6); c.clip(); const im = d.m.img, tl = Math.max(b.w / im.naturalWidth, b.h / im.naturalHeight); c.drawImage(im, cx - im.naturalWidth * tl / 2, cy - im.naturalHeight * tl / 2, im.naturalWidth * tl, im.naturalHeight * tl); c.restore() }
    }
    // ban storyboard bay ve khay
    const v = kep((t - 8.3) / .85, 0, 1); if (v > 0) { const kx = o[1].x + o[1].w / 2, ky = o[1].y + o[1].h / 2, e = em(v), x = lerp(kx, oTra.x, e), y = lerp(ky, oTra.y, e) - Math.sin(v * Math.PI) * 54, s = lerp(1.5, 1, e), hien = em(v / .2) * tat, l = v < 1 ? 1 : 1 - em((t - 10.6) / .8) * .0; if (v >= 1) quang(oTra.x, oTra.y, .9 * tat, rong); veTam(dai.toi, x, y, s, 0, hien * (l < 1 ? 1 : 0)); veTam(dai.sang, x, y, s, Math.sin(v * Math.PI) * -.18, hien) }
  }
  let cuoi = 0; const khung = (m) => { const dt = Math.min(.05, (m - cuoi) / 1000 || 0); cuoi = m; t = (t + dt) % DAI; ve(); requestAnimationFrame(khung) }
  const BD = () => { xep(); cho = []; new ResizeObserver(() => { const r = san.getBoundingClientRect(); if (Math.abs(r.width - W) > 1) { xep(); cho = [] } }).observe(san); requestAnimationFrame(khung) }
  Promise.all([...document.querySelectorAll('.kho img')].map((i) => (i.decode ? i.decode().catch(() => {}) : null))).then(BD)
})()
