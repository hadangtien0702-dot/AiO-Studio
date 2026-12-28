/* B. BAN SOI PHIM — khay la ban den cua nguoi lam phim: anh la phim duong ban trong khung den, den bat thi sang, kinh lup di toi dau thi to toi do. */
(() => {
  const san = document.getElementById('sanB'), cv = document.getElementById('ban'), c = cv.getContext('2d')
  const lerp = (a, b, k) => a + (b - a) * k, kep = (x, a, b) => Math.max(a, Math.min(b, x)), em = (k) => { k = kep(k, 0, 1); return k * k * (3 - 2 * k) }
  let hat = 7; const ng = () => { hat = (hat * 16807) % 2147483647; return hat / 2147483647 }
  const ANH = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => document.getElementById('s' + i))
  const GIO = ['09:12', '09:40', '10:05', '10:31', '11:18', '11:44', '12:02', '12:21']
  const CHU = 'Bradley Hand, Segoe Print, Noteworthy, Chalkboard SE, cursive'
  let W = 0, H = 0, dpr = 1, K = 3, ban = null, tam = [], sang = null, toi = null, rong = 0, cao = 0, R = 70

  const bo = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h) }
  function mieng(x, t, bat) { // mot khung phim 35 mm: vo nhua den, cua so anh, chu viet tay
    const w = rong, h = cao, le = w * .085, tw = w - le * 2, th = tw * 9 / 16, ty = -h / 2 + le * 1.05
    x.save(); x.rotate(t.q)
    x.save(); x.shadowColor = bat ? 'rgba(70,20,0,.62)' : 'rgba(0,0,0,.7)'; x.shadowBlur = 9 * K; x.shadowOffsetX = 2 * K; x.shadowOffsetY = 4 * K; bo(x, -w / 2, -h / 2, w, h, 5); const g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#2b2a2c'); g.addColorStop(.5, '#1a191b'); g.addColorStop(1, '#111012'); x.fillStyle = g; x.fill(); x.restore()
    x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = .7; bo(x, -w / 2 + .4, -h / 2 + .4, w - .8, h - .8, 4.6); x.stroke()
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.02 + t.hat[i] * .05})`; x.fillRect(-w / 2 + t.hat[i + 26] * w, -h / 2 + t.hat[i + 52] * h, .6 + t.hat[i] * 1.8, .5) }
    x.save(); bo(x, -tw / 2, ty, tw, th, 2.5); x.clip(); x.fillStyle = '#000'; x.fillRect(-tw / 2, ty, tw, th)
    if (t.img) x.drawImage(t.img, -tw / 2, ty, tw, th)
    if (bat) { x.globalCompositeOperation = 'screen'; const s = x.createLinearGradient(0, ty, 0, ty + th); s.addColorStop(0, 'rgba(255,190,130,.2)'); s.addColorStop(.5, 'rgba(255,170,100,.07)'); s.addColorStop(1, 'rgba(255,190,130,.17)'); x.fillStyle = s; x.fillRect(-tw / 2, ty, tw, th); x.globalCompositeOperation = 'source-over' } else { x.fillStyle = 'rgba(7,6,8,.83)'; x.fillRect(-tw / 2, ty, tw, th); const s = x.createLinearGradient(-tw / 2, ty, tw / 2, ty + th); s.addColorStop(.3, 'rgba(255,255,255,0)'); s.addColorStop(.46, 'rgba(210,220,255,.09)'); s.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = s; x.fillRect(-tw / 2, ty, tw, th) }
    x.restore()
    x.strokeStyle = bat ? 'rgba(255,214,170,.85)' : 'rgba(0,0,0,.8)'; x.lineWidth = bat ? .9 : 1.2; bo(x, -tw / 2, ty, tw, th, 2.5); x.stroke()
    const cy = ty + th + (h / 2 - ty - th) / 2; x.fillStyle = bat ? '#efe6d8' : '#8f8a84'; x.textBaseline = 'middle'; x.font = `600 ${w * .082}px ${CHU}`; x.fillText(t.gio, -tw / 2 + 1, cy); x.textAlign = 'right'; x.font = `600 ${w * .066}px ${CHU}`; x.fillText('#' + t.so, tw / 2 - 1, cy); x.textAlign = 'left'
    if (t.dau) { x.fillStyle = '#f86820'; x.beginPath(); x.arc(tw / 2 - w * .17, cy, w * .026, 0, 7); x.fill() }
    x.restore()
  }
  function nenBan(x, bat) {
    const m = 14; ban = { x: m, y: m, w: W - m * 2, h: H - m * 2 }
    if (bat) { const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * .7); g.addColorStop(0, 'rgba(255,120,40,.5)'); g.addColorStop(1, 'rgba(255,100,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H) }
    x.save(); bo(x, ban.x - 5, ban.y - 5, ban.w + 10, ban.h + 10, 18); const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#3a393d'); v.addColorStop(.06, '#222124'); v.addColorStop(.95, '#161517'); v.addColorStop(1, '#2a292c'); x.fillStyle = v; x.fill(); x.restore()
    x.save(); bo(x, ban.x, ban.y, ban.w, ban.h, 13); x.clip()
    if (bat) {
      const g = x.createRadialGradient(W / 2, H * .47, 20, W / 2, H * .5, Math.hypot(W, H) * .56); g.addColorStop(0, '#ffe3c0'); g.addColorStop(.38, '#fcc08a'); g.addColorStop(.72, '#ee823a'); g.addColorStop(1, '#a03f0e'); x.fillStyle = g; x.fillRect(0, 0, W, H)
      const so = Math.max(3, Math.round(H / 120)); for (let i = 0; i < so; i++) { const y = (i + .5) * H / so, b = x.createLinearGradient(0, y - H / so * .45, 0, y + H / so * .45); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(.5, 'rgba(255,248,232,.26)'); b.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = b; x.fillRect(0, y - H / so / 2, W, H / so) }
    } else { const g = x.createLinearGradient(0, 0, W * .5, H); g.addColorStop(0, '#2c2725'); g.addColorStop(.5, '#1b1817'); g.addColorStop(1, '#151313'); x.fillStyle = g; x.fillRect(0, 0, W, H) }
    hat = 91; for (let i = 0; i < 70; i++) { const X = ng() * W, Y = ng() * H, d = 2 + ng() * 11, a = ng() * 7; x.strokeStyle = bat ? `rgba(110,40,5,${.05 + ng() * .13})` : `rgba(255,255,255,${.02 + ng() * .04})`; x.lineWidth = .35 + ng() * .5; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * d * .5 + 2, Y + Math.sin(a) * d * .5, X + Math.cos(a) * d, Y + Math.sin(a) * d); x.stroke() }
    for (let i = 0; i < 160; i++) { x.fillStyle = bat ? `rgba(100,35,0,${.06 + ng() * .16})` : `rgba(255,255,255,${.03 + ng() * .05})`; x.beginPath(); x.arc(ng() * W, ng() * H, .25 + ng() * .7, 0, 7); x.fill() }
    const v2 = x.createLinearGradient(0, ban.y, 0, ban.y + 20); v2.addColorStop(0, bat ? 'rgba(80,25,0,.5)' : 'rgba(0,0,0,.6)'); v2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v2; x.fillRect(0, ban.y, W, 20); x.restore()
    x.strokeStyle = bat ? 'rgba(255,205,150,.75)' : 'rgba(255,255,255,.07)'; x.lineWidth = 1; bo(x, ban.x, ban.y, ban.w, ban.h, 13); x.stroke()
  }
  const dungLop = (bat, ds) => { const o = document.createElement('canvas'); o.width = Math.round(W * K); o.height = Math.round(H * K); const x = o.getContext('2d'); x.scale(K, K); nenBan(x, bat); x.save(); bo(x, ban.x, ban.y, ban.w, ban.h, 13); x.clip(); for (const t of ds) { x.save(); x.translate(t.x, t.y); mieng(x, t, bat); x.restore() } x.restore(); return o }
  let moi = null, hinhMoi = null
  const muon = (w0, h0, r0, k0, viec) => { const cu = [W, H, rong, cao, K, ban]; W = w0; H = h0; rong = r0; cao = r0 * .76; K = k0; const kq = viec(); [W, H, rong, cao, K, ban] = cu; return kq }
  window.BSP = { // cho canh C dung lai dung chat lieu nay
    hinh: (t, bat, w, k) => muon(0, 0, w, k, () => { const o = document.createElement('canvas'); o.width = Math.round(rong * 1.5 * K); o.height = Math.round(cao * 1.7 * K); const x = o.getContext('2d'); x.scale(K, K); x.translate(rong * .75, cao * .85); mieng(x, t, bat); return o }),
    nen: (w, h, bat, k) => muon(w, h, 0, k, () => { const o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k); const x = o.getContext('2d'); x.scale(k, k); nenBan(x, bat); return o }),
  }
  function xep() {
    const r = san.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    const cot = W > 560 ? 4 : 2, hang = 8 / cot; K = W > 560 ? 3 : 4; const ow = (W - 44) / cot, oh = (H - 44) / hang; rong = Math.min(ow * .87, oh * .87 / .76); cao = rong * .76; R = W > 560 ? 84 : 70
    hat = 23; tam = []; for (let i = 0; i < 8; i++) { const k = i % cot, h = Math.floor(i / cot); tam.push({ x: 22 + ow * (k + .5) + (ng() - .5) * ow * .05, y: 22 + oh * (h + .5) + (ng() - .5) * oh * .06, q: (ng() - .5) * .11, img: ANH[(i + 1) % 9], gio: GIO[i], so: i + 1, dau: i === 2 || i === 5, hat: Array.from({ length: 78 }, ng) }) }
    const cuoi = tam[7]; cuoi.img = ANH[0]; cuoi.dau = false; moi = cuoi
    const con = tam.slice(0, 7); sang = [dungLop(true, con), dungLop(true, tam)]; toi = [dungLop(false, con), dungLop(false, tam)]
    hinhMoi = [true, false].map((b) => { const o = document.createElement('canvas'); o.width = Math.round(rong * 1.5 * K); o.height = Math.round(cao * 1.7 * K); const x = o.getContext('2d'); x.scale(K, K); x.translate(rong * .75, cao * .85); mieng(x, moi, b); return o })
  }

  // ---------- dien ----------
  let T = 0, L = 0, lup = 0, lx = 0, ly = 0, robot = true, tx = 0, ty = 0, chuKy = 0
  const NHAY = [[0, 0], [.05, .7], [.1, .12], [.17, .85], [.22, .35], [.3, 1], [.36, .82], [.44, 1]]
  const den = (t) => { if (t <= 0) return 0; if (t >= .44) return 1; for (let i = 1; i < NHAY.length; i++) if (t < NHAY[i][0]) { const a = NHAY[i - 1], b = NHAY[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])) } return 1 }
  const DAI = 13.5
  function trangThai(t) { // t trong chu ky
    const roi = kep((t - .5) / .62, 0, 1), bat = den(t - 1.2) * (1 - em((t - 12.4) / .6)), co = em((t - 2.1) / .45) * (1 - em((t - 11.6) / .45))
    const di = [moi, tam[1], tam[2], W > 560 ? tam[5] : tam[4], W > 560 ? tam[4] : tam[6]], moc = [2.0, 4.1, 5.9, 7.7, 9.5]; let i = 0; while (i < 4 && t > moc[i + 1]) i++
    const a = di[Math.max(0, i - (t < moc[i] + .7 ? 1 : 0))], b = di[i], k = em((t - moc[i]) / .7), g = i === 0 ? 1 : k
    return { roi, bat, co, x: lerp(a.x, b.x, g) + Math.sin(t * 1.7) * 4, y: lerp(a.y, b.y, g) - cao * .1 + Math.cos(t * 1.3) * 3 }
  }
  const kinh = () => {
    const r = R * (.86 + .14 * lup), a = lup; if (a < .02) return
    c.save(); c.globalAlpha = a; c.shadowColor = L > .4 ? 'rgba(60,15,0,.6)' : 'rgba(0,0,0,.7)'; c.shadowBlur = 26 * dpr; c.shadowOffsetX = 9 * dpr; c.shadowOffsetY = 16 * dpr; c.beginPath(); c.arc(lx, ly, r + 8, 0, 7); c.fillStyle = '#101011'; c.fill(); c.restore()
    c.save(); c.globalAlpha = a; const n = 9
    for (let i = 0; i < n; i++) { // cang ra mep cang it phong: cong nhu kinh that
      const rr = r * Math.sqrt(1 - i / n * .98), M = lerp(2.35, 1.72, Math.pow(rr / r, 3)), sw = 2 * rr / M; c.save(); c.beginPath(); c.arc(lx, ly, rr, 0, 7); c.clip()
      for (const [h, al] of [[toi[daRoi ? 1 : 0], L > .97 ? 0 : 1], [sang[daRoi ? 1 : 0], L > .97 ? 1 : L]]) { if (al < .01) continue; c.globalAlpha = a * al; c.drawImage(h, (lx - sw / 2) * K, (ly - sw / 2) * K, sw * K, sw * K, lx - rr, ly - rr, rr * 2, rr * 2) } c.restore()
    }
    let g = c.createRadialGradient(lx, ly, r * .6, lx, ly, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.82, 'rgba(20,5,0,.12)'); g.addColorStop(1, 'rgba(10,2,0,.62)'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill()
    g = c.createLinearGradient(lx - r, ly - r, lx + r * .3, ly + r * .4); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.34, 'rgba(255,255,255,.05)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, r * .95, Math.PI * .98, Math.PI * 1.62); c.quadraticCurveTo(lx - r * .22, ly - r * .3, lx - r * .95, ly + r * .06); c.fill()
    g = c.createLinearGradient(lx - r, ly - r, lx + r, ly + r); g.addColorStop(0, '#77757a'); g.addColorStop(.28, '#2b2a2d'); g.addColorStop(.6, '#121113'); g.addColorStop(.85, '#3b393d'); g.addColorStop(1, '#1b1a1c'); c.strokeStyle = g; c.lineWidth = 9; c.beginPath(); c.arc(lx, ly, r + 4, 0, 7); c.stroke()
    c.strokeStyle = 'rgba(248,104,32,.95)'; c.lineWidth = 1.4; c.beginPath(); c.arc(lx, ly, r - .4, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .8; c.beginPath(); c.arc(lx, ly, r + 8, 0, 7); c.stroke(); c.restore()
  }
  let daRoi = false
  function ve(roi) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; daRoi = roi >= 1; const i = daRoi ? 1 : 0
    c.drawImage(toi[i], 0, 0, W, H); if (L > .01) { c.globalAlpha = L; c.drawImage(sang[i], 0, 0, W, H); c.globalAlpha = 1 }
    if (roi > 0 && roi < 1) { // tam moi roi xuong mat kinh, nay nhe
      const k = roi < .7 ? Math.pow(roi / .7, 2) : 1 - Math.sin((roi - .7) / .3 * Math.PI) * .035, cao0 = 1 - k, s = 1 + cao0 * .55, ox = cao0 * 60, oy = -cao0 * 190
      c.save(); bo(c, 0, 0, W, H, 0); c.clip(); c.translate(moi.x, moi.y); c.save(); c.globalAlpha = .5 * k; c.filter = `blur(${2 + cao0 * 16}px)`; c.fillStyle = '#000'; c.fillRect(-rong / 2 + 4 + cao0 * 34, -cao / 2 + 6 + cao0 * 46, rong, cao); c.restore()
      c.translate(ox, oy); c.rotate(cao0 * .5); c.scale(s, s); c.globalAlpha = Math.min(1, roi * 6); c.drawImage(hinhMoi[1], -rong * .75, -cao * .85, rong * 1.5, cao * 1.7); if (L > .01) { c.globalAlpha = L; c.drawImage(hinhMoi[0], -rong * .75, -cao * .85, rong * 1.5, cao * 1.7) } c.restore()
    }
    kinh()
  }
  const nut = document.getElementById('thuB'), nhac = document.getElementById('nhacB')
  nut.addEventListener('click', () => { robot = !robot; san.classList.toggle('tay', !robot); nut.textContent = robot ? 'Anh tự thử' : 'Xem máy diễn'; nhac.hidden = robot; if (robot) chuKy = 0; else { tx = W * .5; ty = H * .5 } })
  const di = (e) => { if (robot) return; const r = san.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; nhac.hidden = true }
  san.addEventListener('pointermove', di); san.addEventListener('pointerdown', di)
  function buoc(dt) {
    T += dt; let roi = 1
    if (robot) { chuKy = (chuKy + dt) % DAI; const s = trangThai(chuKy); roi = s.roi; L = s.bat; lup = s.co; lx = s.x; ly = s.y } else { L = lerp(L, 1, 1 - Math.exp(-dt * 9)); lup = lerp(lup, 1, 1 - Math.exp(-dt * 10)); const k = 1 - Math.exp(-dt * 16); lx = lerp(lx, tx, k); ly = lerp(ly, ty, k) }
    return roi
  }
  let cuoi = 0; const khung = (t) => { const dt = Math.min(.05, (t - cuoi) / 1000 || 0); cuoi = t; ve(buoc(dt)); requestAnimationFrame(khung) }
  Promise.all(ANH.map((i) => (i.decode ? i.decode().catch(() => {}) : null))).then(() => { xep(); new ResizeObserver(() => { if (Math.abs(san.getBoundingClientRect().width - W) > 1) xep() }).observe(san); requestAnimationFrame(khung) })
  window.__B = { dat: (t) => { chuKy = t }, }
})()
