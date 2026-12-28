/* Bo do chay TRONG trang (nap boi chup-moi-cua-so.cjs do=1, cham boi do-mat-phim.cjs). Tra ve danh sach loi cua cua so dang mo. */
(() => {
  const W = innerWidth, H = innerHeight, loi = { an: [], cat: [], ngoai: [], de: [], mo: [], tran: [] }
  const ten = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().split(/\s+/).join('.') : '')) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 24) + '"' : '')
  const thay = (e) => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  // 1. co [hidden] ma van ve ra (so loi "CSS de len co che AN")
  for (const e of document.querySelectorAll('[hidden]')) if (getComputedStyle(e).display !== 'none' && e.id !== 'mau-hang') loi.an.push(ten(e))
  // vung cuon: phan tu nam ngoai khung nhin cua to tien cuon duoc thi khong tinh la "ngoai cua so"
  const trongCuon = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowY + s.overflowX) && p !== document.body && p !== document.documentElement) return p } return null }
  const so = (c) => { const m = c.match(/[\d.]+/g).map(Number); if (/^color\(srgb/.test(c)) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] === undefined ? 1 : m[3]]; return [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]] }
  const lum = (r) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4) }; return 0.2126 * f(r[0]) + 0.7152 * f(r[1]) + 0.0722 * f(r[2]) }
  const tron = (tren, duoi) => [0, 1, 2].map((i) => tren[i] * tren[3] + duoi[i] * (1 - tren[3])).concat(1)
  const nenCua = (e) => { const ds = []; for (let p = e; p; p = p.parentElement) { const c = so(getComputedStyle(p).backgroundColor); if (c[3] > 0) { ds.push(c); if (c[3] >= 0.99) break } } let n = [16, 16, 17, 1]; for (const c of ds.reverse()) n = tron(c, n); return n }
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('svg') || /^(SCRIPT|STYLE|OPTION)$/.test(e.tagName)) continue
    const nut = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!nut.length || !thay(e)) continue
    const s = getComputedStyle(e); if (parseFloat(s.fontSize) < 1) continue // cong tac Bat / Tat: chu an co y
    const rg = document.createRange(); rg.setStartBefore(nut[0]); rg.setEndAfter(nut[nut.length - 1])
    const t = rg.getBoundingClientRect(), b = e.getBoundingClientRect(), cuon = trongCuon(e)
    // 2. chu bi cat / tran khoi hop cua chinh no (cho phep dau ba cham co chu y)
    if (s.textOverflow !== 'ellipsis' && s.display !== 'inline' && !/-webkit-box/.test(s.display) && (t.right > b.right + 1 || t.left < b.left - 1)) loi.cat.push(ten(e) + ' du ' + Math.round(Math.max(t.right - b.right, b.left - t.left)) + ' px')
    // 3. chu nam ngoai cua so
    if (t.right > W + 1 || t.left < -1 || (!cuon && (t.bottom > H + 1 || t.top < -1))) loi.ngoai.push(ten(e))
    // 4. tuong phan: >= 4,5; chu dam >= 13 px tren phim cam: >= 3 (luat accent-on); thu dang tat (disabled / hang mo) khong tinh
    let mo = 1; for (let p = e; p; p = p.parentElement) mo *= Number(getComputedStyle(p).opacity)
    if (mo > 0.95 && !e.closest(':disabled') && !e.closest('#shot, .item, .the .anh, .thu-buoc')) {
      const n = nenCua(e), c = tron(so(s.color), n), a = lum(c), d = lum(n), tp = (Math.max(a, d) + 0.05) / (Math.min(a, d) + 0.05)
      const cam = n[0] > 200 && n[1] < 130 && n[2] < 80, nguong = cam && Number(s.fontWeight) >= 700 && parseFloat(s.fontSize) >= 13 ? 3 : 4.5
      if (tp < nguong - 0.02) loi.mo.push(ten(e) + ' ' + tp.toFixed(2) + ':1')
    }
  }
  // 5. hai nut de len nhau (chi tinh nut dang thay, khong tinh nut nam trong nhau va cong tac)
  const ns = [...document.querySelectorAll('button, input[type="range"], input[type="text"]')].filter((e) => thay(e) && !e.closest('.chon-nhom.nho') && !e.closest('.menu-xo, #mau-pop, .grip-goc') && !e.matches('.tay, .rm, .bo, .sel-opt-chip'))
  const rs = ns.map((e) => e.getBoundingClientRect())
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) {
    const x = Math.min(rs[i].right, rs[j].right) - Math.max(rs[i].left, rs[j].left), y = Math.min(rs[i].bottom, rs[j].bottom) - Math.max(rs[i].top, rs[j].top)
    if (x > 1 && y > 1 && !ns[i].contains(ns[j]) && !ns[j].contains(ns[i]) && trongCuon(ns[i]) === trongCuon(ns[j])) loi.de.push(ten(ns[i]) + ' x ' + ten(ns[j]) + ' ' + Math.round(x) + 'x' + Math.round(y))
  }
  // 6. ca trang khong cuon ngang
  if (document.documentElement.scrollWidth > W + 1) loi.tran.push('trang rong ' + document.documentElement.scrollWidth + ' > ' + W)
  // 7. cum tu 3 o tro len khong duoc to cam ca cum (loi that 28/12: "Tu thu khay ve goc sau")
  for (const g of document.querySelectorAll('.chon-nhom')) if (g.querySelectorAll('.chon-nut').length > 2) { const c = so(getComputedStyle(g).backgroundColor); if (c[3] > 0.5 && c[0] > 180 && c[1] < 140) loi.mo.push('cum ' + (g.id || '?') + ' bi to cam') }
  return { loi, soChu: document.body.innerText.trim().length, soNut: ns.length }
})()
