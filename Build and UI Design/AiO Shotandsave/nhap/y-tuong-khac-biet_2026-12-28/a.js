/* A. BOC VA NEM — cu chup la boc mot manh ra khoi man hinh, cam tren tay, nem vao cho can.
   Robot va nguoi that di CHUNG mot duong: tayXuong / tayDi / tayLen. */
(() => {
  const san = document.getElementById('sanA'), cv = document.getElementById('gl')
  const gl = cv.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false })
  const cv2 = document.getElementById('gl2'), g2 = cv2.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true })
  if (!gl || !g2) { document.getElementById('loiA').hidden = false; return }
  const CANH = [
    { id: 'n1', f: [.5, .6], r: [.355, .43, .645, .86], den: 'khay' },
    { id: 'n2', f: [.47, .5], r: [.27, .3, .68, .72], den: 'chat' },
    { id: 'n3', f: [.36, .5], r: [.21, .22, .51, .68], den: 'ghim' },
    { id: 'n4', f: [.5, .5], r: [.3, .2, .72, .78], den: 'bang' },
  ]
  const $ = (id) => document.getElementById(id)
  const lerp = (a, b, k) => a + (b - a) * k, kep = (x, a, b) => Math.max(a, Math.min(b, x))
  const em = (k) => { k = kep(k, 0, 1); return k * k * (3 - 2 * k) }, ra3 = (k) => 1 - Math.pow(1 - kep(k, 0, 1), 3), vao2 = (k) => k * k

  // ---------- WebGL ----------
  let g = gl // cap phat tren ngu canh nao
  const sh = (loai, s) => { const gl = g; const o = gl.createShader(loai); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }
  const ct = (v, f) => { const gl = g, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n) } return { p, u, a } }
  const RR = 'float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x,q.y),0.) + length(max(q,0.)) - r; }\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }\n'
  const nen = ct('attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p*2.-1., 0.9, 1.); }',
    'precision highp float; varying vec2 v; uniform vec2 S; uniform sampler2D A, B; uniform vec4 ca, cb; uniform float mix2, toi, lo, t; uniform vec4 hop; uniform float chon;\n' + RR + `
    void main(){
      vec2 px = vec2(v.x, 1.-v.y) * S;
      vec3 c = mix(texture2D(A, px*ca.xy + ca.zw).rgb, texture2D(B, px*cb.xy + cb.zw).rgb, mix2);
      vec2 g = hop.xy + hop.zw*.5; float d = rr(px - g, hop.zw*.5, 7.);
      float trong = 1. - smoothstep(-.6, .6, d);
      vec3 n = c * mix(1., .46, toi * (1. - trong*chon));
      float vig = smoothstep(1.25, .35, length((px/S-.5)*vec2(1.15,1.))); n *= mix(1., mix(.72,1.,vig), toi);
      // cho vua boc: hoc sau, den cam hat tu mep vao
      vec2 q = (px - hop.xy) / max(hop.zw, 1.);
      float sau = -d;
      float hat = exp(-max(sau,0.)/ max(min(hop.z,hop.w)*.2, 1.));
      float gio = .5 + .5*sin(px.x*.021 + t*.9) * sin(px.y*.027 - t*.7);
      vec3 lua = mix(vec3(.16,.045,.012), vec3(1.,.42,.12), clamp(hat*.95 + .34*gio*smoothstep(1.2,.0,length(q-vec2(.5,.62))), 0., 1.));
      lua += vec3(1.,.72,.42) * pow(hat, 5.) * .55;
      float bongTrong = smoothstep(26., 0., px.y - hop.y) * .75 + smoothstep(18., 0., px.x - hop.x) * .5;
      lua *= 1. - clamp(bongTrong,0.,.85); lua += (h21(px + fract(t)) - .5) * .035;
      n += vec3(1.,.4,.1) * exp(-max(d,0.)/16.) * .5 * lo * (1.-trong);
      n = mix(n, lua, trong*lo);
      n = mix(n, vec3(1.,.8,.6), lo * smoothstep(1.4, .2, abs(d)) * .55);
      gl_FragColor = vec4(n, 1.);
    }`)
  g = g2
  const VT = `attribute vec3 p; attribute vec3 n; attribute vec2 l; attribute float k; uniform vec2 S; uniform vec2 L; uniform vec2 lech; uniform float phang;
    varying vec3 vn; varying vec2 vl; varying float vk; varying vec3 vp;
    void main(){ float z = p.z*(1.-phang); float s = 1000./(1000.-z); vec2 c = S*.5; vec2 q = c + (p.xy - c)*s + lech; vn = n; vl = l; vk = k; vp = p;
      gl_Position = vec4(q.x/S.x*2.-1., 1.-q.y/S.y*2., -p.z/2400.*(1.-phang) + .2, 1.); }`
  const to = ct(VT, 'precision highp float; varying vec3 vn; varying vec2 vl; varying float vk; varying vec3 vp; uniform vec2 L, S; uniform sampler2D A; uniform vec4 uv; uniform float hien, R;\n' + RR + `
    void main(){
      float d = rr(vl, L*.5, 6.); if (d > .4) discard;
      vec3 n = normalize(vn); bool sau = n.z < 0.; if (sau) n = -n;
      vec3 den = normalize(vec3(-.45,-.62,.9)); float df = max(dot(n, den), 0.);
      vec3 mat = normalize(vec3(0.,0.,1.) + den); float sp = pow(max(dot(n, mat),0.), 46.);
      vec3 a = texture2D(A, uv.xy + (vl/L + .5)*uv.zw).rgb;
      vec3 c = a * (.42 + .78*df) + vec3(1.,.97,.92)*sp*.24;
      c += vec3(1.) * smoothstep(-1.9,-.5,d) * .34;
      if (sau) { c = mix(vec3(.93,.9,.86), a, .1) * (.36 + .72*df) + sp*.05; c += vec3(1.,.42,.12) * .16; }
      else c *= 1. - .5*smoothstep(-1.5, 0., vk/R)*step(vk, 0.);
      gl_FragColor = vec4(c, hien);
    }`)
  const bong = ct(VT, 'precision highp float; varying vec2 vl; varying vec3 vn; varying float vk; varying vec3 vp; uniform vec2 L; uniform float dam;\n' + RR + 'void main(){ if (rr(vl, L*.5, 6.) > .5) discard; gl_FragColor = vec4(0.,0.,0.,dam); }')
  const NX = 44, NY = 30, soD = (NX + 1) * (NY + 1)
  const P = new Float32Array(soD * 3), N = new Float32Array(soD * 3), Lc = new Float32Array(soD * 2), K = new Float32Array(soD)
  const ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; ix.push(a, c, b, b, c, d) }
  const buf = (d, loai) => { const gl = g, b = gl.createBuffer(); gl.bindBuffer(loai || gl.ARRAY_BUFFER, b); gl.bufferData(loai || gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); return b }
  g = gl; const bV = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); g = g2
  const bP = buf(P), bN = buf(N), bL = buf(Lc), bK = buf(K), bI = buf(new Uint16Array(ix), g2.ELEMENT_ARRAY_BUFFER)
  const tex = (img, gl) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }

  // ---------- trang thai ----------
  let W = 0, H = 0, dpr = 1, T = 0, canh = 0, truoc = 0, doi = 1
  const s = { m: 'cho', r: { x: 0, y: 0, w: 0, h: 0 }, x: 0, y: 0, vx: 0, vy: 0, bx: 0, by: 0, z: 0, c: 0, q: 0, co: 1, lo: 0, toi: 0, chon: 0, t: 0, hien: 0, den: null, neo: [0, 0], goc: [0, 0], tu: null }
  const tay = { x: 0, y: 0, vx: 0, vy: 0, giu: false }
  const DICH = { khay: { el: $('d-khay') }, chat: { el: $('d-chat') }, ghim: { el: $('d-ghim') }, bang: { el: $('d-bang') } }
  for (const k in DICH) DICH[k].mo = 0
  const vua = (c) => { const i = c.img, tl = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * tl, h = i.naturalHeight * tl; const ox = kep(c.f[0] * w - W / 2, 0, w - W), oy = kep(c.f[1] * h - H / 2, 0, h - H); c.k = { w, h, ox, oy }; c.u = [1 / w, 1 / h, ox / w, oy / h] }
  const vungCua = (c) => { const { w, h, ox, oy } = c.k, a = c.r; let x0 = a[0] * w - ox, y0 = a[1] * h - oy, x1 = a[2] * w - ox, y1 = a[3] * h - oy; x0 = Math.max(14, x0); x1 = Math.min(W - 14, x1); y0 = Math.max(40, y0); y1 = Math.min(H - 60, y1); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } }
  function doKich() {
    const r = san.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1)
    for (const x of [cv, cv2]) { x.width = Math.round(W * dpr); x.height = Math.round(H * dpr) } CANH.forEach(vua)
    for (const k in DICH) { const d = DICH[k], cu = d.el.style.transform; d.el.style.transform = 'none'; const o = d.el.querySelector('.cho').getBoundingClientRect(); d.o = { x: o.left - r.left + o.width / 2, y: o.top - r.top + o.height / 2, w: o.width, h: o.height }; d.el.style.transform = cu }
  }

  // ---------- tay (nguoi that va robot dung chung) ----------
  const khoanh = $('khoanh')
  function tayXuong(x, y) {
    tay.giu = true; tay.x = x; tay.y = y; tay.vx = tay.vy = 0
    if (s.m === 'cho') { s.m = 'chon'; s.goc = [x, y]; s.r = { x, y, w: 0, h: 0 } } else if (s.m === 'bay' && Math.abs(x - s.x) < s.r.w * .6 && Math.abs(y - s.y) < s.r.h * .6) { s.m = 'cam'; s.neo = [x - s.x, y - s.y] }
  }
  function tayDi(x, y, dt) {
    if (dt) { const k = Math.min(1, dt * 18); tay.vx = lerp(tay.vx, (x - tay.x) / dt, k); tay.vy = lerp(tay.vy, (y - tay.y) / dt, k) }
    tay.x = x; tay.y = y
    if (s.m === 'chon') s.r = { x: Math.min(x, s.goc[0]), y: Math.min(y, s.goc[1]), w: Math.abs(x - s.goc[0]), h: Math.abs(y - s.goc[1]) }
  }
  function tayLen() {
    tay.giu = false
    if (s.m === 'chon') { if (s.r.w < 44 || s.r.h < 34) { s.m = 'cho'; return } s.m = 'boc'; s.t = 0; s.x = s.r.x + s.r.w / 2; s.y = s.r.y + s.r.h / 2; s.vx = s.vy = s.bx = s.by = s.z = s.c = s.q = 0; s.co = 1; s.hien = 1 } else if (s.m === 'cam') {
      const v = Math.hypot(tay.vx, tay.vy), dx = v > 420 ? tay.vx : s.x < W * .16 ? -1 : s.x > W * .84 ? 1 : 0, dy = v > 420 ? tay.vy : s.y < H * .16 ? -1 : s.y > H * .84 ? 1 : 0
      if (!dx && !dy) { s.m = 'bay'; s.dung = [s.x, s.y]; return }
      nem(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'chat' : 'bang') : (dy > 0 ? 'khay' : 'ghim'))
    }
  }
  function nem(k) { s.den = k; s.m = 'nem'; s.t = 0; s.tu = { x: s.x, y: s.y, z: s.z, q: s.q } }
  function dapXuong() {
    s.m = 'xong'; s.t = 0; const d = DICH[s.den]; d.el.classList.remove('dap'); void d.el.offsetWidth; d.el.classList.add('dap')
  }
  const catHinh = (el) => { const c = CANH[canh], i = c.img, tl = i.naturalWidth / c.k.w, o = document.createElement('canvas'); o.width = 260; o.height = Math.round(260 * s.r.h / s.r.w); o.getContext('2d').drawImage(i, (s.r.x + c.k.ox) * tl, (s.r.y + c.k.oy) * tl, s.r.w * tl, s.r.h * tl, 0, 0, o.width, o.height); el.style.backgroundImage = 'url(' + o.toDataURL('image/jpeg', .85) + ')' }

  // ---------- buoc ----------
  const QD = [.83, .56]
  function buoc(dt) {
    T += dt; s.t += dt; doi = Math.min(1, doi + dt * 1.7)
    const px = s.x, py = s.y
    if (s.m === 'boc') {
      const a = kep(s.t / .42, 0, 1), b = kep((s.t - .36) / .42, 0, 1)
      s.c = ra3(a) * .52 * (1 - em(b)); s.z = 64 * em(b) + 26 * Math.sin(b * Math.PI); s.q = -.05 * em(b)
      if (b >= 1) { s.m = tay.giu ? 'cam' : 'bay'; s.dung = [s.x, s.y] }
    } else if (s.m === 'bay' || s.m === 'cam') {
      const tx = s.m === 'cam' ? tay.x - s.neo[0] : s.dung[0] + Math.sin(T * 1.3) * 3, ty = s.m === 'cam' ? tay.y - s.neo[1] : s.dung[1] + Math.sin(T * 1.7) * 4
      const k = s.m === 'cam' ? 420 : 60, g = s.m === 'cam' ? 30 : 11
      s.vx += ((tx - s.x) * k - s.vx * g) * dt; s.vy += ((ty - s.y) * k - s.vy * g) * dt; s.x += s.vx * dt; s.y += s.vy * dt
      s.z = lerp(s.z, s.m === 'cam' ? 120 : 64, 1 - Math.exp(-dt * 9)); s.q = lerp(s.q, kep(s.vx * .00026, -.22, .22) - .035, 1 - Math.exp(-dt * 9))
    } else if (s.m === 'nem') {
      const d = DICH[s.den], k = kep(s.t / .5, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2.6) / 2, u = s.tu, ngang = s.den === 'chat' || s.den === 'bang'
      s.x = lerp(u.x, d.o.x, ngang ? ra3(k) * .35 + e * .65 : e); s.y = lerp(u.y, d.o.y, ngang ? e : ra3(k) * .35 + e * .65) - Math.sin(k * Math.PI) * (ngang ? 34 : 0)
      const cuoi = Math.min(d.o.w / s.r.w, d.o.h / s.r.h); s.co = lerp(1, cuoi, vao2(k)); s.z = lerp(u.z, s.den === 'ghim' ? 34 : 0, em(k)) + Math.sin(k * Math.PI) * 60
      s.q = lerp(u.q, (d.el.dataset.xoay || 0) * 1, em(k)) + Math.sin(k * Math.PI) * (s.x > u.x ? .3 : -.3) * (ngang ? 1 : .5)
      if (k >= 1) { dapXuong(); catHinh(d.el.querySelector('.cho')); if (s.den !== 'ghim') { d.el.classList.add('co'); s.hien = 0 } }
    } else if (s.m === 'xong') {
      if (s.den === 'chat') { const c = 'McLaren-Honda, Goodwood 2010. Anh cần em tìm thêm góc khác không?'; $('dapA').textContent = c.slice(0, Math.round(c.length * kep((s.t - .5) / 1.1, 0, 1))) }
      const d = DICH[s.den]; if (s.den === 'ghim') { const k = Math.exp(-s.t * 6) * Math.sin(s.t * 22); s.q = .02 + k * .05; s.z = 34 + k * 16; if (s.t > 1.5) s.hien = Math.max(0, s.hien - dt * 3) }
      if (s.t > .55) s.lo = Math.max(0, s.lo - dt * 2.1)
      if (s.t > (s.den === 'chat' ? 3 : 1.9)) { d.el.classList.remove('co', 'dap'); $('dapA').textContent = ''; truoc = canh; canh = (canh + 1) % CANH.length; doi = 0; s.m = 'cho'; s.den = null; s.hien = 0; s.t = 0 }
    }
    if (dt > 0 && s.m !== 'cho') { const k = 1 - Math.exp(-dt * 13); s.bx = lerp(s.bx, (s.x - px) / dt, k); s.by = lerp(s.by, (s.y - py) / dt, k) }
    const cam = s.m === 'boc' || s.m === 'bay' || s.m === 'cam' || s.m === 'nem'
    if (cam) s.lo = Math.min(1, s.lo + dt * 9)
    s.toi = lerp(s.toi, s.m === 'cho' ? 0 : s.m === 'xong' && s.t > .5 ? .0 : 1, 1 - Math.exp(-dt * 8)); s.chon = s.m === 'chon' ? 1 : 0
    // cho nhan: ho ra khi dang cam, truot han vao khi sap don
    let nham = s.den
    if (s.m === 'cam') { const v = Math.hypot(s.vx, s.vy); if (v > 260) nham = Math.abs(s.vx) > Math.abs(s.vy) ? (s.vx > 0 ? 'chat' : 'bang') : (s.vy > 0 ? 'khay' : 'ghim') }
    for (const k in DICH) {
      const d = DICH[k], muon = (s.m === 'nem' || (s.m === 'xong' && s.t < (s.den === 'chat' ? 2.7 : 1.5))) ? (k === s.den ? 1 : 0) : (s.m === 'cam' || s.m === 'bay') ? (k === nham ? .3 : .09) : 0
      d.mo = lerp(d.mo, muon, 1 - Math.exp(-dt * (muon > .5 ? 12 : 8))); const e = d.el, a = (1 - d.mo) * 100
      e.style.transform = k === 'khay' ? `translateY(${a}%)` : k === 'chat' ? `translateX(${a}%)` : k === 'bang' ? `translateX(${-a}%)` : `translateY(${-a}%)`
      const v = $('v-' + k); v.style.opacity = (s.m === 'cam' || s.m === 'bay') ? (k === nham ? 1 : .78) : 0; v.classList.toggle('nham', k === nham)
    }
    const kh = s.m === 'chon' || (s.m === 'boc' && s.t < .12); khoanh.style.opacity = kh ? 1 : 0
    if (kh) { khoanh.style.transform = `translate(${s.r.x}px,${s.r.y}px)`; khoanh.style.width = s.r.w + 'px'; khoanh.style.height = s.r.h + 'px'; $('coKhoanh').textContent = Math.round(s.r.w * 2.6) + ' × ' + Math.round(s.r.h * 2.6) }
  }

  // ---------- luoi to anh ----------
  function luoi() {
    const w = s.r.w, h = s.r.h, co = s.co, cq = Math.cos(s.q), sq = Math.sin(s.q), qm = w / 2 * QD[0] + h / 2 * QD[1], R = Math.min(w, h) * .17 + 6, lan = qm - s.c * 2 * qm
    const v = Math.hypot(s.bx, s.by), B = kep(v * .00042, 0, .62), dx = v ? s.bx / v : 0, dy = v ? s.by / v : 0, nua = Math.abs(dx) * w / 2 + Math.abs(dy) * h / 2 || 1, kt = Math.min(w, h), noi = kep(s.z / 64, 0, 1)
    let o = 0
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, o++) {
      const u = i / NX - .5, vv = j / NY - .5; let x = u * w, y = vv * h, z = 0
      Lc[o * 2] = x; Lc[o * 2 + 1] = y
      const q = x * QD[0] + y * QD[1], t = s.c > .002 ? q - lan : -999; K[o] = t
      if (t > 0) { const th = t / R; let q2, z2; if (th < Math.PI) { q2 = lan + R * Math.sin(th); z2 = R * (1 - Math.cos(th)) } else { q2 = lan - (t - Math.PI * R); z2 = 2 * R } x += (q2 - q) * QD[0]; y += (q2 - q) * QD[1]; z += z2 }
      const lx = x * cq - y * sq, ly = x * sq + y * cq, sd = (lx * dx + ly * dy) / nua
      z += noi * (kt * .05 * (Math.sin(T * 1.5 + u * 3.1) * .5 + 1.4 * (u * u + vv * vv * .8) * 2)) + B * kt * (.62 * sd * sd - .34 * sd) + B * Math.sin(T * 21 + sd * 5) * 9 * Math.max(0, -sd)
      const keo = B * kt * .16 * Math.max(0, -sd) * Math.max(0, -sd)
      P[o * 3] = s.x + (lx - dx * keo) * co; P[o * 3 + 1] = s.y + (ly - dy * keo) * co; P[o * 3 + 2] = s.z + z * co
    }
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const at = (a, b) => (Math.min(NY, Math.max(0, b)) * (NX + 1) + Math.min(NX, Math.max(0, a))) * 3, l = at(i - 1, j), r = at(i + 1, j), t = at(i, j - 1), b = at(i, j + 1), k = (j * (NX + 1) + i) * 3
      const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[b] - P[t], by = P[b + 1] - P[t + 1], bz = P[b + 2] - P[t + 2]
      N[k] = ay * bz - az * by; N[k + 1] = az * bx - ax * bz; N[k + 2] = ax * by - ay * bx
    }
  }
  const gan = (p, b, n, d, gl) => { if (p.a[n] == null || p.a[n] < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(p.a[n]); gl.vertexAttribPointer(p.a[n], d, gl.FLOAT, false, 0, 0) }
  function ve() {
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    const a = CANH[truoc], b = CANH[canh]
    gl.useProgram(nen.p); gan(nen, bV, 'p', 2, gl)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex)
    gl.uniform1i(nen.u.A, 0); gl.uniform1i(nen.u.B, 1); gl.uniform2f(nen.u.S, W, H); gl.uniform4fv(nen.u.ca, a.u); gl.uniform4fv(nen.u.cb, b.u); gl.uniform1f(nen.u.mix2, em(doi)); gl.uniform1f(nen.u.toi, s.toi); gl.uniform1f(nen.u.lo, em(s.lo)); gl.uniform1f(nen.u.t, T); gl.uniform1f(nen.u.chon, s.chon); gl.uniform4f(nen.u.hop, s.r.x, s.r.y, s.r.w, s.r.h)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    { const gl = g2; gl.viewport(0, 0, cv2.width, cv2.height); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT) }
    if (s.hien <= 0 || s.m === 'chon' || s.m === 'cho') return
    veTam(b)
  }
  function veTam(b) {
    const gl = g2
    luoi(); for (const [bb, d] of [[bP, P], [bN, N], [bL, Lc], [bK, K]]) { gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d) }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const zt = s.z + s.c * 60
    gl.useProgram(bong.p); gan(bong, bP, 'p', 3, gl); gan(bong, bL, 'l', 2, gl); gan(bong, bN, 'n', 3, gl); gan(bong, bK, 'k', 1, gl); gl.uniform2f(bong.u.S, W, H); gl.uniform2f(bong.u.L, s.r.w, s.r.h); gl.uniform1f(bong.u.phang, 1); gl.uniform1f(bong.u.dam, .052 * s.hien)
    for (let i = 0; i < 18; i++) { const g = i * 2.4, r = Math.sqrt((i + .5) / 18) * (2 + zt * .34); gl.uniform2f(bong.u.lech, zt * .2 + 2 + Math.cos(g) * r, zt * .46 + 4 + Math.sin(g) * r); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0) }
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.useProgram(to.p); gan(to, bP, 'p', 3, gl); gan(to, bN, 'n', 3, gl); gan(to, bL, 'l', 2, gl); gan(to, bK, 'k', 1, gl)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.tex2); gl.uniform1i(to.u.A, 0); gl.uniform2f(to.u.S, W, H); gl.uniform2f(to.u.L, s.r.w, s.r.h); gl.uniform2f(to.u.lech, 0, 0); gl.uniform1f(to.u.phang, 0); gl.uniform1f(to.u.hien, s.hien); gl.uniform1f(to.u.R, Math.min(s.r.w, s.r.h) * .17 + 6)
    gl.uniform4f(to.u.uv, s.r.x * b.u[0] + b.u[2], s.r.y * b.u[1] + b.u[3], s.r.w * b.u[0], s.r.h * b.u[1])
    gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0)
  }

  // ---------- robot dien ----------
  const con = $('con'); let robot = true, ds = [], bt = 0, tu = [0, 0], coi = [0, 0]
  const lenKich = () => {
    const c = CANH[canh], r = vungCua(c), g = [r.x + r.w / 2, r.y + r.h / 2], n = c.den, dau = { khay: [0, -1], chat: [-1, 0], ghim: [0, 1], bang: [1, 0] }[n], xa = n === 'khay' || n === 'ghim' ? H * .3 : W * .3
    ds = [{ d: .75, toi: [r.x, r.y] }, { d: .12, lam: () => tayXuong(coi[0], coi[1]) }, { d: .7, toi: [r.x + r.w, r.y + r.h] }, { d: .14 }, { d: .02, lam: tayLen }, { d: .62, toi: [g[0] + 12, g[1] + 8], tre: .28 }, { d: .22 }, { d: .05, lam: () => tayXuong(coi[0], coi[1]) },
      { d: .55, toi: [g[0] + dau[0] * 34 + 26, g[1] + dau[1] * 30 - 10] }, { d: .4, toi: [g[0] + dau[0] * 46 - 10, g[1] + dau[1] * 40 + 6] }, { d: .2, toi: [g[0] - dau[0] * xa, g[1] - dau[1] * xa], nhanh: 1 }, { d: .01, lam: tayLen }, { d: n === 'chat' ? 4 : 2.9 }]
    bt = 0; tu = coi.slice()
  }
  function chayRobot(dt) {
    if (!ds.length) { if (s.m === 'cho') lenKich(); return }
    const b = ds[0]; if (!bt && b.lam) b.lam(); bt += dt
    if (b.toi) { const k = kep((bt - (b.tre || 0)) / (b.d - (b.tre || 0)), 0, 1), e = b.nhanh ? k * k : em(k); coi = [lerp(tu[0], b.toi[0], e), lerp(tu[1], b.toi[1], e)] }
    tayDi(coi[0], coi[1], dt)
    if (bt >= b.d) { ds.shift(); bt = 0; tu = coi.slice() }
  }
  const viTri = (e) => { const r = san.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  let mt = 0, nghi = 0
  const nutThu = $('thuA')
  const dungRobot = () => { robot = false; ds = []; nghi = 0; con.style.opacity = 0; san.classList.add('tay'); nutThu.textContent = 'Xem máy diễn'; $('nhacA').hidden = false }
  const vaoRobot = () => { robot = true; ds = []; bt = 0; if (s.m !== 'xong' && s.m !== 'nem') { s.m = 'cho'; s.hien = 0; s.lo = 0 } con.style.opacity = 1; san.classList.remove('tay'); nutThu.textContent = 'Anh tự thử'; $('nhacA').hidden = true }
  nutThu.addEventListener('click', () => (robot ? (dungRobot(), s.m !== 'nem' && s.m !== 'xong' && (s.m = 'cho', s.hien = 0, s.lo = 0)) : vaoRobot()))
  san.addEventListener('pointerdown', (e) => { if (robot) return; try { san.setPointerCapture(e.pointerId) } catch (x) {} mt = e.timeStamp; tayXuong(...viTri(e)); nghi = 0; $('nhacA').hidden = true })
  san.addEventListener('pointermove', (e) => { if (robot || !tay.giu) return; const d = Math.max(.004, (e.timeStamp - mt) / 1000); mt = e.timeStamp; tayDi(...viTri(e), d) })
  const nha = (e) => { if (robot || !tay.giu) return; if (e.timeStamp - mt > 90) tay.vx = tay.vy = 0; tayLen() }
  san.addEventListener('pointerup', nha); san.addEventListener('pointercancel', nha)

  let cuoi = 0
  function khung(t) {
    let dt = Math.min(.05, (t - cuoi) / 1000 || 0); cuoi = t
    while (dt > 0) { const b = Math.min(dt, 1 / 90); if (robot) chayRobot(b); buoc(b); dt -= b }
    if (robot) { con.style.transform = `translate(${coi[0]}px,${coi[1]}px)`; con.classList.toggle('nam', s.m === 'cam') }
    ve(); requestAnimationFrame(khung)
  }
  Promise.all(CANH.map((c) => { c.img = $(c.id); return c.img.decode ? c.img.decode().catch(() => {}) : null })).then(() => {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); CANH.forEach((c) => { c.tex = tex(c.img, gl); c.tex2 = tex(c.img, g2) }); doKich(); coi = [W * .8, H * .8]; new ResizeObserver(() => { doKich(); if (robot) vaoRobot() }).observe(san); requestAnimationFrame(khung)
  })
  window.__A = { s, dich: DICH, buocToi: (g) => { for (let i = 0; i < g * 90; i++) { chayRobot(1 / 90); buoc(1 / 90) } } }
})()
