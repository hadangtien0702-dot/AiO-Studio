'use strict'
/* BOC VA NEM (28/12/2026, ban 0.14.0). Anh xem 3 y tuong chay duoc roi chon: "a thay A kha la hay do em rat la creative em giup anh lam".

   Nguoi xai: khoanh vung xong, goc duoi phai cua khung he len mot mieng giay gap. Nam goc do keo = manh hinh bong khoi man, cam tren tay.
   Nem XUONG = vao khay · LEN = ghim noi · TRAI = mo Canvas · PHAI = hoi AI (hinh chep san, mo trang AI da chon). Tha nhe tay = dan lai cho cu.
   Phim mui ten (khi khong chon net nao) = nem bang ban phim. Enter / nut Xong giu nguyen nhu cu.
   Vi du doi thuong: xe mot trang tap chi co y hay, tha vao khay, dan len tuong hay dua cho nguoi ngoi canh.

   Builder: file nay CHI lo hinh va tay; viec luu anh van di duong xong() cua overlay.js, them mot tu `den`. Hinh to ve bang WebGL (luoi 40 x 28, cong theo
   hinh tru luc boc, cong theo van toc luc bay). Vong ve CHI chay khi dang boc / cam / nem, nghi thi canvas ve lai 1 x 1. Khong co WebGL tot (may khong card):
   dung lop 2D nhe (cung tay, cung duong bay, khong cong to giay).
   Cho de hong: (1) su kien di bang pointer + setPointerCapture va preventDefault o pointerdown nen KHONG sinh mousedown: khong duoc doi sang mouse*, batDauVe() se
   ve mot khung de len; (2) nem xong chi goi deps.nem() MOT lan (`daNem`); (3) goc boc nam trong vung chon nhung khong vao anh (DOM, khong phai canvas #ve);
   (4) canvas toi da TRAN_PX diem anh, khung cham thi tu ha tiep mot nac (haMuc).
   Do muot: moi lan boc ghi mot dong run-log "boc: ... khung, gap-max". Bai do: npm run test:bocnem. */
;(function (g) {
  const CHIEU = { khay: [0, 1], ghim: [0, -1], canvas: [-1, 0], ai: [1, 0] }
  const kep = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k
  const em = (k) => { k = kep(k, 0, 1); return k * k * (3 - 2 * k) }, ra3 = (k) => 1 - Math.pow(1 - kep(k, 0, 1), 3)
  const TRAN_PX = 3.7e6      // 2560 x 1440: to hon thi thu nho lop ve, manh hinh dang bay khong can net hon
  const NEM_V = 750          // DIP / giay: tay di nhanh hon muc nay luc tha = nem
  const MEP = 44             // tha sat mep man trong khoang nay = nem ve mep do
  const NHO_NHAT = 44        // vung be hon thi khong co goc giay (phim mui ten van nem duoc)
  const TG_NEM = 0.3, TG_VE = 0.24
  const GIU_HUONG = 130      // ms: quat xong moi nha nut cham mot nhip van la nem. Nhan o mep con sang chung nao thi tha ra di toi do chung ay

  /** Huong nem tu van toc tay va cho con tro dang dung (x0, y0 = cho bat dau nam). Ham thuan, bai do goi thang. Tra 'khay' | 'ghim' | 'canvas' | 'ai' | null.
      Tha cham sat mep chi tinh khi tay DA DI VE phia mep do: vung chon nam sat mep thi goc giay von da o canh mep, nhich nhe roi tha khong phai la nem. */
  function huongNem(vx, vy, x, y, W, H, x0, y0) {
    if (Math.hypot(vx, vy) >= NEM_V && Math.hypot(x - x0, y - y0) >= 40) return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'ai' : 'canvas') : (vy > 0 ? 'khay' : 'ghim')
    const m = [[H - y, 'khay', y - y0], [y, 'ghim', y0 - y], [x, 'canvas', x0 - x], [W - x, 'ai', x - x0]].filter((a) => a[0] <= MEP && a[2] >= 40).sort((a, b) => a[0] - b[0])[0]
    return m ? m[1] : null
  }

  const VS = `attribute vec3 p; attribute vec3 n; attribute vec2 l; attribute float k; uniform vec2 S; varying vec3 vn; varying vec2 vl; varying float vk;
    void main(){ float s = 1000. / (1000. - min(p.z, 700.)); vec2 c = S * .5; vec2 q = c + (p.xy - c) * s; vn = n; vl = l; vk = k; gl_Position = vec4(q.x / S.x * 2. - 1., 1. - q.y / S.y * 2., .2 - p.z / 2400., 1.); }`
  const RR = 'float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }\n'
  const FS = 'precision highp float; varying vec3 vn; varying vec2 vl; varying float vk; uniform vec2 L; uniform sampler2D A; uniform float hien, R, px;\n' + RR + `
    void main(){ float d = rr(vl, L * .5, 5.); float a = 1. - smoothstep(-px, px * .4, d); if (a <= .01) discard;
      vec3 n = normalize(vn); bool sau = n.z < 0.; if (sau) n = -n;
      vec3 den = normalize(vec3(-.45, -.62, .9)); float df = max(dot(n, den), 0.);
      float sp = pow(max(dot(n, normalize(vec3(0., 0., 1.) + den)), 0.), 46.);
      vec3 h = texture2D(A, vl / L + .5).rgb;
      vec3 c = h * (.42 + .71 * df) + vec3(1., .97, .92) * sp * .2; c += vec3(1.) * smoothstep(-1.9, -.5, d) * .3;
      if (sau) c = mix(vec3(.93, .9, .86), h, .1) * (.36 + .72 * df) + vec3(1., .42, .12) * .16;
      else c *= 1. - .5 * smoothstep(-1.5, 0., vk / R) * step(vk, 0.);
      gl_FragColor = vec4(c, 1.) * (a * hien); }`
  // bong: MOT hinh chu nhat, do mo tinh thang bang cong thuc (khong ve nhieu lop chong nhau -> nhe voi may yeu)
  const VB = 'attribute vec2 e; uniform vec4 o; uniform vec2 S; varying vec2 v; void main(){ v = (e - .5) * o.zw; vec2 q = o.xy + v; gl_Position = vec4(q.x / S.x * 2. - 1., 1. - q.y / S.y * 2., .9, 1.); }'
  const FB = 'precision highp float; varying vec2 v; uniform vec2 L; uniform float mo, dam, q;\n' + RR + `
    void main(){ float c = cos(q), s = sin(q); vec2 p = vec2(v.x * c + v.y * s, -v.x * s + v.y * c); float d = rr(p, L * .5, 6. + mo * .5); float a = dam * (1. - smoothstep(-mo, mo, d)); gl_FragColor = vec4(0., 0., 0., a); }`

  function tao(deps) {
    const $ = (i) => document.getElementById(i)
    const goc = $('boc-goc'), ho = $('boc-ho'), cv = $('boc-gl'), choEl = $('boc-cho')
    if (!goc || !ho || !cv || !choEl) return null
    const vach = {}; for (const e of choEl.querySelectorAll('[data-den]')) vach[e.dataset.den] = e
    let bat = true, tenAI = 'Claude', denKhay = null, vungLam = null // vungLam: man tru thanh tac vu / thanh menu, toa do cuc bo
    let giam = false // may dat "giam chuyen dong": to giay phang, bay ngan
    let gl = null, may = null, khongGL = false, lop2d = null, hinh = null // hinh: canvas mat to giay cua luot dang boc
    let daNap = null, henSan = 0 // daNap: canvas dang nam san trong texture
    let chay = 0, cuoi = 0, daNem = false, henCuu = 0
    const s = { m: 'an', x: 0, y: 0, vx: 0, vy: 0, bx: 0, by: 0, z: 0, c: 0, q: 0, co: 1, hien: 1, t: 0, T: 0, w: 1, h: 1, x0: 0, y0: 0, neoX: 0, neoY: 0, tu: null, den: null, cho: null, dx: .83, dy: .56, banPhim: false }
    const tay = { x: 0, y: 0, x0: 0, y0: 0, vx: 0, vy: 0, giu: false, t: 0, ds: [], id: 0, huong: null, hLuc: 0 }
    const do_ = { n: 0, max: 0, tong: 0, bat: 0, muc: 1, cpu: 0, cpuMax: 0 } // cpu: thoi gian tinh + goi ve cua mot khung (ms)

    // ---------- WebGL ----------
    function dungMay() {
      if (may || khongGL) return !!may
      try {
        gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' })
        if (!gl) throw new Error('khong co WebGL')
        const sh = (l, m) => { const o = gl.createShader(l); gl.shaderSource(o, m); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); return o }
        const ct = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p)); return p }
        const lay = (p, us, as) => { const o = { p, u: {}, a: {} }; for (const n of us) o.u[n] = gl.getUniformLocation(p, n); for (const n of as) o.a[n] = gl.getAttribLocation(p, n); return o }
        const NX = 40, NY = 28, soD = (NX + 1) * (NY + 1), ix = new Uint16Array(NX * NY * 6)
        for (let j = 0, o = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1; ix[o++] = a; ix[o++] = c; ix[o++] = b; ix[o++] = b; ix[o++] = c; ix[o++] = c + 1 }
        const buf = (n, loai, d) => { const b = gl.createBuffer(); gl.bindBuffer(loai, b); gl.bufferData(loai, d || n * 4, d ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); return b }
        may = {
          to: lay(ct(VS, FS), ['S', 'L', 'A', 'hien', 'R', 'px'], ['p', 'n', 'l', 'k']), bong: lay(ct(VB, FB), ['o', 'S', 'L', 'mo', 'dam', 'q'], ['e']),
          NX, NY, so: ix.length, P: new Float32Array(soD * 3), N: new Float32Array(soD * 3), Lc: new Float32Array(soD * 2), K: new Float32Array(soD),
          bP: buf(soD * 3, gl.ARRAY_BUFFER), bN: buf(soD * 3, gl.ARRAY_BUFFER), bL: buf(soD * 2, gl.ARRAY_BUFFER), bK: buf(soD, gl.ARRAY_BUFFER), bI: buf(0, gl.ELEMENT_ARRAY_BUFFER, ix), bE: buf(0, gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])),
          tex: gl.createTexture(),
        }
        gl.bindTexture(gl.TEXTURE_2D, may.tex)
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 40]))
        cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); may = null; daNap = null; khongGL = true; cv.hidden = true; if (chay && hinh) dung2D(hinh); deps.log('boc: mat WebGL -> lop 2D') })
      } catch (e) { may = null; khongGL = true; deps.log('boc: ' + e.message + ' -> lop 2D') }
      return !!may
    }
    function coCanvas() {
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(TRAN_PX / (W * H))) * do_.muc
      const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k))
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    }
    function luoi() {
      const { NX, NY, P, N, Lc, K } = may, w = s.w, h = s.h, co = s.co, cq = Math.cos(s.q), sq = Math.sin(s.q)
      const qm = w / 2 * s.dx + h / 2 * s.dy, kt = Math.min(w, h, 640), R = (kt * .17 + 6) * (.3 + .7 * Math.min(1, s.c / .3)), lan = qm - s.c * 2 * qm
      const v = Math.hypot(s.bx, s.by), B = giam ? 0 : kep(v * .00034, 0, .6), dx = v ? s.bx / v : 0, dy = v ? s.by / v : 0, nua = Math.abs(dx) * w / 2 + Math.abs(dy) * h / 2 || 1, noi = giam ? 0 : kep(s.z / 64, 0, 1), piR = Math.PI * R
      let o = 0
      for (let j = 0; j <= NY; j++) {
        const vv = j / NY - .5, y0 = vv * h
        for (let i = 0; i <= NX; i++, o++) {
          const u = i / NX - .5, x0 = u * w; let x = x0, y = y0, z = 0
          Lc[o * 2] = x0; Lc[o * 2 + 1] = y0
          const p = x * s.dx + y * s.dy, t = s.c > .001 ? p - lan : -9999; K[o] = t
          if (t > 0) { let p2; if (t < piR) { const th = t / R; p2 = lan + R * Math.sin(th); z = R * (1 - Math.cos(th)) } else { p2 = lan - (t - piR); z = 2 * R } x += (p2 - p) * s.dx; y += (p2 - p) * s.dy }
          const lx = x * cq - y * sq, ly = x * sq + y * cq, sd = (lx * dx + ly * dy) / nua, sau = sd < 0 ? -sd : 0
          z += noi * kt * .05 * (Math.sin(s.T * 1.5 + u * 3.1) * .4 + 2.6 * (u * u + vv * vv * .8)) + B * kt * (.62 * sd * sd - .34 * sd) + B * Math.sin(s.T * 21 + sd * 5) * 9 * sau
          const keo = B * kt * .16 * sau * sau
          P[o * 3] = s.x + (lx - dx * keo) * co; P[o * 3 + 1] = s.y + (ly - dy * keo) * co; P[o * 3 + 2] = s.z + z * co
        }
      }
      const ng = NX + 1
      for (let j = 0, k = 0; j <= NY; j++) {
        const jt = (j ? j - 1 : 0) * ng, jb = (j < NY ? j + 1 : NY) * ng, jj = j * ng
        for (let i = 0; i <= NX; i++, k += 3) {
          const l = (jj + (i ? i - 1 : 0)) * 3, r = (jj + (i < NX ? i + 1 : NX)) * 3, t = (jt + i) * 3, b = (jb + i) * 3
          const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[b] - P[t], by = P[b + 1] - P[t + 1], bz = P[b + 2] - P[t + 2]
          N[k] = ay * bz - az * by; N[k + 1] = az * bx - ax * bz; N[k + 2] = ax * by - ay * bx
        }
      }
      return R
    }
    function veGL() {
      const W = innerWidth, H = innerHeight, R = luoi(), m = may
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST)
      const zt = s.z * s.co + s.c * 40
      if (zt > .5) {
        const mo = 5 + zt * .42, w = s.w * s.co, h = s.h * s.co, le = mo * 2 + 8, r = Math.hypot(w, h) * Math.min(1, Math.abs(s.q)) * .6
        gl.useProgram(m.bong.p); gl.bindBuffer(gl.ARRAY_BUFFER, m.bE); gl.enableVertexAttribArray(m.bong.a.e); gl.vertexAttribPointer(m.bong.a.e, 2, gl.FLOAT, false, 0, 0)
        gl.uniform4f(m.bong.u.o, s.x + zt * .2 + 2, s.y + zt * .46 + 4, w + le * 2 + r, h + le * 2 + r); gl.uniform2f(m.bong.u.S, W, H); gl.uniform2f(m.bong.u.L, w, h); gl.uniform1f(m.bong.u.mo, mo); gl.uniform1f(m.bong.u.q, s.q); gl.uniform1f(m.bong.u.dam, .5 * s.hien * Math.min(1, zt / 22))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(m.bong.a.e)
      }
      gl.enable(gl.DEPTH_TEST); gl.useProgram(m.to.p)
      for (const [b, d, n, c] of [[m.bP, m.P, 'p', 3], [m.bN, m.N, 'n', 3], [m.bL, m.Lc, 'l', 2], [m.bK, m.K, 'k', 1]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.enableVertexAttribArray(m.to.a[n]); gl.vertexAttribPointer(m.to.a[n], c, gl.FLOAT, false, 0, 0) }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.bI); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(m.to.u.A, 0)
      gl.uniform2f(m.to.u.S, W, H); gl.uniform2f(m.to.u.L, s.w, s.h); gl.uniform1f(m.to.u.hien, s.hien); gl.uniform1f(m.to.u.R, R); gl.uniform1f(m.to.u.px, 1.2 * W / cv.width / Math.max(.2, s.co))
      gl.drawElements(gl.TRIANGLES, m.so, gl.UNSIGNED_SHORT, 0)
    }
    /** Ve thu mot lan vao lop 1 x 1 luc trang ranh: trinh dieu khien do hoa dich shader + nap thu mot hinh truoc, lan boc dau khong khung. */
    function hamNong() {
      try {
        const o = document.createElement('canvas'); o.width = o.height = 8; o.getContext('2d').fillRect(0, 0, 8, 8)
        gl.bindTexture(gl.TEXTURE_2D, may.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o); daNap = null
        Object.assign(s, { w: 64, h: 64, x: 32, y: 32, z: 20, c: .2, co: 1, hien: 1, q: 0 }); veGL(); gl.flush()
      } catch (e) { deps.log('boc: ham nong loi ' + e.message) }
    }
    function ve2D() {
      const k = s.co * (1 + s.z / 900)
      lop2d.style.opacity = s.hien
      lop2d.style.transform = `translate(${s.x - s.w / 2}px,${s.y - s.h / 2}px) rotate(${s.q}rad) scale(${k})`
    }

    // ---------- bat dau / ket thuc mot lan boc ----------
    function napTex(h) {
      if (daNap === h) return
      gl.bindTexture(gl.TEXTURE_2D, may.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, h); daNap = h
    }
    /** Lam san luc trang ranh, sau moi lan vung chon dung lai: may ve, nen vung chon, texture. Tay nam goc giay la co ngay, khong khung nhip dau. */
    function lamSan() {
      clearTimeout(henSan)
      henSan = setTimeout(() => (g.requestIdleCallback || setTimeout)(() => {
        if (s.m !== 'nghi' || goc.hidden) return
        try { if (!may && dungMay()) hamNong(); const h = deps.hinh(); if (h && may) { napTex(h); dienThu() } } catch (e) { hetThu(); deps.log('boc: lam san loi ' + e.message) }
      }), 90)
    }
    /* Dien thu mot khung TANG HINH luc trang ranh (lop ve co that, lo cam, nhan dang sang). Lan dau trong moi lan mo app, card phai dich lenh ve + cap vung nho:
       do 28/12 tren man that, tay vua nam goc giay la mat 50 toi 67 ms; dien thu truoc thi khung do khong con. Xong thu lop ve ve 1 x 1 ngay, khong giu vung nho. */
    let dangThu = false, daThu = false
    function dienThu() {
      if (dangThu || daThu || s.m !== 'nghi') return
      const r = deps.vung(); dangThu = daThu = true
      coCanvas(); Object.assign(s, { w: r.w, h: r.h, x: r.x + r.w / 2, y: r.y + r.h / 2, z: 40, c: .2, co: 1, hien: 0, q: 0 }); cv.hidden = false; veGL()
      ho.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;animation:none;opacity:.004`; ho.hidden = false
      xepCho(r); for (const k in vach) vach[k].className = 'boc-vach nham'; choEl.style.cssText = 'animation:none;opacity:.004'; choEl.hidden = false
      requestAnimationFrame(() => requestAnimationFrame(hetThu))
    }
    function hetThu() {
      if (!dangThu) return
      dangThu = false; cv.hidden = true; cv.width = cv.height = 1
      ho.hidden = true; ho.style.cssText = ''; choEl.hidden = true; choEl.style.cssText = ''; for (const k in vach) vach[k].className = 'boc-vach'
    }
    function dung2D(h) {
      if (lop2d) lop2d.remove()
      lop2d = h; h.id = 'boc-2d'; h.style.width = s.w + 'px'; h.style.height = s.h + 'px'; document.body.appendChild(h)
    }
    function lenHinh() { // chup vung chon (anh dong bang + net ve) thanh mat to giay
      const h = hinh = deps.hinh(); if (!h) return false
      if (dungMay()) {
        coCanvas(); napTex(h); cv.hidden = false
      } else dung2D(h)
      return true
    }
    function vao(banPhim) {
      if (s.m !== 'nghi' || daNem || !deps.duoc()) return false
      hetThu(); deps.batDau() // chot chu dang go / net dang ve do TRUOC khi lay hinh: to giay va anh luu phai giong nhau
      try { giam = matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { giam = false }
      const r = deps.vung(); s.w = r.w; s.h = r.h; s.x0 = s.x = r.x + r.w / 2; s.y0 = s.y = r.y + r.h / 2
      Object.assign(s, { vx: 0, vy: 0, bx: 0, by: 0, z: 0, q: 0, co: 1, hien: 1, t: 0, dx: .83, dy: .56, den: null, cho: null, banPhim: !!banPhim }); s.c = cGoc()
      if (!lenHinh()) return false
      tay.vx = tay.vy = 0; tay.x0 = tay.x = s.x; tay.y0 = tay.y = s.y
      s.m = 'boc'
      ho.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; ho.hidden = false
      document.body.classList.add('dang-boc'); xepCho(r); choEl.hidden = false
      Object.assign(do_, { n: 0, max: 0, tong: 0, bat: 0, cpu: 0, cpuMax: 0 }); cuoi = 0
      if (!chay) chay = requestAnimationFrame(khung)
      return true
    }
    const cGoc = () => { const g_ = coGoc(), qm = s.w * .83 + s.h * .56; return kep(g_ * .95 / qm, .004, .2) }
    const coGoc = () => { const r = deps.vung(); return Math.round(kep(Math.min(r.w, r.h) * .16, 20, 32)) }
    function xepCho(r) { // vach va nhan nam thang hang voi manh hinh, khong bat mat di xa
      const W = innerWidth, H = innerHeight, cx = kep(r.x + r.w / 2, 120, W - 120), cy = kep(r.y + r.h / 2, 90, H - 90)
      vach.khay.style.left = vach.ghim.style.left = cx + 'px'; vach.canvas.style.top = vach.ai.style.top = cy + 'px'
      const n = vach.ai.querySelector('span'), i = document.createElement('i'); i.textContent = deps.chu('overlay.bocDan').replace('{phim}', /Mac/i.test(navigator.platform) ? '⌘V' : 'Ctrl+V')
      n.textContent = deps.chu('overlay.bocAI').replace('{ai}', tenAI); n.appendChild(i) // noi truoc viec phai lam tiep: tren Mac thong bao he thong co khi khong hien
    }
    function don(giuLo) { // cat lop ve, tra man chup ve nhu cu
      if (chay) { cancelAnimationFrame(chay); chay = 0 }
      cv.hidden = true; if (cv.width > 1) { cv.width = 1; cv.height = 1 }
      if (lop2d) { lop2d.remove(); lop2d = null }
      hinh = null
      choEl.hidden = true; for (const k in vach) vach[k].className = 'boc-vach'
      if (!giuLo) { ho.hidden = true; document.body.classList.remove('dang-boc') } // nem xong thi GIU lo sang toi luc man chup dong: net Che dang an, lo mo di som la chu can che hien lai
      if (do_.n > 2) deps.log('boc: ' + (s.den ? 'nem ' + s.den : 'dan lai') + ', ' + do_.n + ' khung / ' + Math.round(do_.tong) + 'ms, gap-max=' + Math.round(do_.max) + 'ms, cham>25ms: ' + do_.bat + ', cpu ' + (do_.cpu / do_.n).toFixed(1) + '/' + do_.cpuMax.toFixed(1) + 'ms, ve ' + (may ? cv0() : '2D') + (s.banPhim ? ', phim' : ''))
      do_.n = 0
    }
    let coCuoi = ''; const cv0 = () => coCuoi
    function dungHan() { clearTimeout(henCuu); don(false); tay.giu = false; daNem = false }

    function nem(den) {
      if (daNem || (s.m !== 'boc' && s.m !== 'cam')) return
      const W = innerWidth, H = innerHeight, L = vungLam || { x: 0, y: 0, w: W, h: H }; s.den = den; s.m = 'nem'; s.t = 0; tay.giu = false; s.tu = { x: s.x, y: s.y, z: s.z, q: s.q, c: s.c }
      if (den === 'khay') { const d = denKhay || { x: s.x, y: H + 40 }; s.cho = { x: d.x, y: d.y, co: kep(110 / s.w, .06, .5), q: .1 } }
      else if (den === 'ghim') { const k = Math.min(1, Math.max(Math.min(L.w * .36 / s.w, L.h * .5 / s.h), 24 / Math.min(s.w, s.h))), w = s.w * k, h = s.h * k; s.cho = { x: kep(s.x + kep(tay.vx, -1500, 1500) * .1, L.x + w / 2 + 24, L.x + L.w - w / 2 - 24), y: L.y + 28 + h / 2, co: k, q: 0 } }
      else s.cho = { x: den === 'ai' ? W + s.w * .2 : -s.w * .2, y: s.y - 30, co: .5, q: den === 'ai' ? .28 : -.28 }
      for (const k in vach) vach[k].className = 'boc-vach' + (k === den ? ' nham trung' : '')
    }
    function xongNem() {
      if (daNem) return; daNem = true; s.m = 'xong'; const c = s.cho, den = s.den
      coCuoi = cv.width + 'x' + cv.height; don(true)
      henCuu = setTimeout(() => { deps.log('boc: qua 6 giay chua dong man chup -> tra lai'); dungHan(); s.m = 'nghi'; datCho() }, 6000)
      deps.nem(den, den === 'ghim' ? { x: c.x - s.w * c.co / 2, y: c.y - s.h * c.co / 2, w: s.w * c.co, h: s.h * c.co } : null)
    }
    function danLai() { if (s.m !== 'boc' && s.m !== 'cam') return; s.m = 've'; s.t = 0; tay.giu = false; s.tu = { x: s.x, y: s.y, z: s.z, q: s.q, c: s.c }; for (const k in vach) vach[k].className = 'boc-vach' }

    // ---------- mot nhip ----------
    function buoc(dt) {
      s.T += dt; s.t += dt; const px = s.x, py = s.y
      const di = Math.hypot(tay.x - tay.x0, tay.y - tay.y0), kt = Math.min(s.w, s.h), tgNem = giam ? .12 : TG_NEM, tgVe = giam ? .06 : TG_VE
      if (s.m === 'boc') {
        if (s.banPhim) { s.c = lerp(cGoc(), .5, ra3(s.t / .2)); if (s.t >= .2) { s.m = 'cam'; s.t = 0 } } else {
          // goc giay di theo tay: goc di quang d thi phan cuon t = (d + pi.R) / 2
          let g0 = Math.atan2(-(tay.y - tay.y0), -(tay.x - tay.x0)); if (di < 14 || g0 < -.6 || g0 > 2.17) g0 = .59; g0 = kep(g0, .2, 1.37)
          const k = 1 - Math.exp(-dt * 10), gx = lerp(s.dx, Math.cos(g0), k), gy = lerp(s.dy, Math.sin(g0), k), l = Math.hypot(gx, gy); s.dx = gx / l; s.dy = gy / l
          const qm = s.w * s.dx + s.h * s.dy, R = kt * .17 + 6, muon = kep(Math.max(cGoc(), (di + Math.PI * R * Math.min(1, di / 60)) / 2 / qm), 0, .62)
          s.c = lerp(s.c, muon, 1 - Math.exp(-dt * 30))
          if (di > Math.max(46, Math.min(170, kt * .34))) { s.m = 'cam'; s.t = 0; s.neoX = tay.x - s.x; s.neoY = tay.y - s.y }
        }
        s.z = lerp(s.z, 6, 1 - Math.exp(-dt * 12))
      }
      if (s.m === 'cam') {
        s.c = Math.max(0, s.c - dt * (s.c * 9 + .25))
        if (!s.banPhim) { // tay nam gan giua to giay hon mot chut, de giay khong treo o goc
          const k = 1 - Math.exp(-dt * 7); s.neoX = lerp(s.neoX, kep(s.neoX, -110, 110), k); s.neoY = lerp(s.neoY, kep(s.neoY, -80, 80), k)
          s.vx += ((tay.x - s.neoX - s.x) * 520 - s.vx * 36) * dt; s.vy += ((tay.y - s.neoY - s.y) * 520 - s.vy * 36) * dt; s.x += s.vx * dt; s.y += s.vy * dt
        } else if (s.t > .07) nem(s.banPhim_ || 'khay')
        s.z = lerp(s.z, 110, 1 - Math.exp(-dt * 9)); s.q = lerp(s.q, kep(s.vx * .0002, -.2, .2) - .03, 1 - Math.exp(-dt * 9))
      }
      if (s.m === 'nem') {
        const k = kep(s.t / tgNem, 0, 1), u = s.tu, c = s.cho, e = k * k * (1.6 - .6 * k), f = ra3(k), ngang = s.den === 'ai' || s.den === 'canvas'
        if (s.den === 'ghim') { s.x = lerp(u.x, c.x, f); s.y = lerp(u.y, c.y, f); s.co = lerp(1, c.co, f); s.z = lerp(u.z, 10, f) + Math.sin(k * Math.PI) * 30 } else { s.x = lerp(u.x, c.x, ngang ? e : f * .5 + e * .5); s.y = lerp(u.y, c.y, ngang ? f : e); s.co = lerp(1, c.co, e); s.z = lerp(u.z, 20, k) + Math.sin(k * Math.PI) * 50; s.hien = 1 - em((k - .72) / .28) }
        s.c = u.c * (1 - ra3(k * 2)); s.q = lerp(u.q, c.q, em(k))
        if (k >= 1) { xongNem(); return }
      } else if (s.m === 've') {
        const k = kep(s.t / tgVe, 0, 1), f = ra3(k), u = s.tu; s.x = lerp(u.x, s.x0, f); s.y = lerp(u.y, s.y0, f); s.z = lerp(u.z, 0, em(k)); s.q = lerp(u.q, 0, f); s.c = lerp(u.c, cGoc(), f)
        if (k >= 1) { coCuoi = cv.width + 'x' + cv.height; s.den = null; dungHan(); s.m = 'nghi'; datCho(); return }
      }
      if (dt > 0) { const k = 1 - Math.exp(-dt * 14); s.bx = lerp(s.bx, (s.x - px) / dt, k); s.by = lerp(s.by, (s.y - py) / dt, k) }
      if (s.m === 've') { s.bx *= .8; s.by *= .8 }
      if (giam) s.c = s.q = 0
      if (s.m === 'cam' && !s.banPhim) { const n = huong(performance.now()); for (const k in vach) vach[k].classList.toggle('nham', k === n) }
    }
    function khung(t) {
      chay = 0; const t0 = performance.now()
      if (cuoi) {
        const g_ = t - cuoi; do_.n++; do_.tong += g_; if (g_ > do_.max) do_.max = g_; if (g_ > 25) do_.bat++
        // may cham: 6 khung lien tren 25 ms thi ha mot nac do net lop ve (chi hinh dang bay, khong dung toi anh luu)
        if (do_.bat >= 6 && do_.muc > .45 && may) { do_.muc *= .7; do_.bat = 0; coCanvas(); deps.log('boc: khung cham, ha lop ve con ' + cv.width + 'x' + cv.height) }
      }
      let dt = cuoi ? Math.min(.05, (t - cuoi) / 1000) : 1 / 60; cuoi = t
      if (tay.giu && t - tay.t > 90) { tay.vx *= .6; tay.vy *= .6 } // tay dung lai thi khong con la nem
      while (dt > 0 && s.m !== 'nghi' && s.m !== 'xong' && s.m !== 'an') { const b = Math.min(dt, 1 / 100); buoc(b); dt -= b }
      if (s.m === 'nghi' || s.m === 'xong' || s.m === 'an') return
      try { if (may) veGL(); else if (lop2d) ve2D() } catch (e) { deps.log('boc: loi ve ' + e.message); may = null; khongGL = true; cv.hidden = true; if (hinh) dung2D(hinh) }
      coCuoi = cv.width + 'x' + cv.height
      const c_ = performance.now() - t0; do_.cpu += c_; if (c_ > do_.cpuMax) do_.cpuMax = c_
      chay = requestAnimationFrame(khung)
    }

    // ---------- tay ----------
    /* Van toc tinh tren 80 ms cuoi: mot su kien le khong lam thanh cu nem. ☠️ May cham thi Chromium GOP nhieu lan chuot nhich thanh MOT pointermove moi khung:
       chi doc diem cuoi la mat gan het duong di, cu nem that bi doc thanh dung tay (bai do bat duoc luc CPU cham 6 lan). Phai doc getCoalescedEvents(). */
    function doTay(e) {
      const gop = e.getCoalescedEvents ? e.getCoalescedEvents() : []
      for (const q of gop.length ? gop : [e]) tay.ds.push([q.timeStamp, q.clientX, q.clientY])
      const c = tay.ds[tay.ds.length - 1], t = c[0]; tay.x = c[1]; tay.y = c[2]; tay.t = performance.now()
      while (tay.ds.length > 2 && t - tay.ds[0][0] > 80) tay.ds.shift()
      const a = tay.ds[0], d = (t - a[0]) / 1000; if (d > .004) { tay.vx = (tay.x - a[1]) / d; tay.vy = (tay.y - a[2]) / d }
      const h = huongNem(tay.vx, tay.vy, tay.x, tay.y, innerWidth, innerHeight, tay.x0, tay.y0); if (h) { tay.huong = h; tay.hLuc = t }
      else if (tay.huong && tay.vx * CHIEU[tay.huong][0] + tay.vy * CHIEU[tay.huong][1] < -60) tay.huong = null // tay da keo nguoc lai: doi y, khong nem nua
    }
    /** Huong dang nham tai thoi diem `luc` (cung goc gio voi su kien chuot): theo tay ngay luc nay, hoac cu quat vua xong chua qua GIU_HUONG. */
    const huong = (luc) => huongNem(tay.vx, tay.vy, tay.x, tay.y, innerWidth, innerHeight, tay.x0, tay.y0) || (tay.huong && luc - tay.hLuc <= GIU_HUONG ? tay.huong : null)
    goc.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault(); e.stopPropagation()
      if (!vao(false)) return
      Object.assign(tay, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, vx: 0, vy: 0, giu: true, t: performance.now(), ds: [[e.timeStamp, e.clientX, e.clientY]], id: e.pointerId, huong: null, hLuc: 0 })
      try { goc.setPointerCapture(e.pointerId) } catch (err) {}
    })
    goc.addEventListener('pointermove', (e) => { if (!tay.giu || e.pointerId !== tay.id) return; doTay(e) })
    const tha = (e) => {
      if (!tay.giu || e.pointerId !== tay.id) return
      doTay(e); const a = tay.ds[tay.ds.length - 1], b = tay.ds[0]; if (a[0] - b[0] > 140) tay.vx = tay.vy = 0 // giu yen roi moi tha
      const h = e.type === 'pointercancel' ? null : huong(e.timeStamp)
      tay.giu = false; if (h) nem(h); else danLai()
    }
    goc.addEventListener('pointerup', tha); goc.addEventListener('pointercancel', tha)
    /* Mat quyen giu chuot / cua so mat tieu diem giua luc cam: co khi khong co pointerup nao toi nua -> dan lai, khong de manh hinh ket tren tay. (Tha binh thuong: tay.giu da tat truoc.) */
    const roi = () => { if (tay.giu) { deps.log('boc: mat chuot giua chung -> dan lai'); danLai() } }
    goc.addEventListener('lostpointercapture', roi); g.addEventListener('blur', roi)
    for (const k of ['mousedown', 'mouseup', 'click', 'dblclick']) goc.addEventListener(k, (e) => { e.stopPropagation(); e.preventDefault() })

    // ---------- goc giay luc nghi ----------
    function datCho() {
      const r = deps.vung(), duoc = bat && s.m !== 'an' && deps.duoc() && Math.min(r.w, r.h) >= NHO_NHAT
      if (s.m !== 'nghi') { goc.hidden = true; return }
      if (duoc) { const g_ = coGoc(); goc.style.cssText = `left:${r.x + r.w - g_}px;top:${r.y + r.h - g_}px;width:${g_}px;height:${g_}px` }
      goc.hidden = !duoc
      if (duoc) lamSan()
    }
    return {
      cauHinh(d) { if (typeof d.bocNem === 'boolean') bat = d.bocNem; if (d.nemAI && d.nemAI.ten) tenAI = d.nemAI.ten; if ('denKhay' in d) denKhay = d.denKhay || null; if ('vungLam' in d) vungLam = d.vungLam || null; datCho() },
      /** Vao che do ve: goc giay hien, dung san may ve luc trang ranh (khong lam cham phim chup). */
      hien() { if (s.m === 'an') { s.m = 'nghi'; daNem = false } datCho() },
      /** Bo vung chon / luot chup moi. */
      an() { hetThu(); dungHan(); clearTimeout(henSan); s.m = 'an'; goc.hidden = true; daNap = null; if (deps.bo) deps.bo() },
      capNhat: datCho,
      ban: () => s.m !== 'nghi' && s.m !== 'an',
      dangBat: () => bat,
      /** Nem bang phim mui ten. Tra true neu da nhan viec. */
      nemPhim(den) { if (!bat || !vao(true)) return false; s.banPhim_ = den; return true },
      danLai,
      _s: s, _tay: tay, _do: do_, _huongNem: huongNem, _may: () => (may ? 'webgl' : khongGL ? '2d' : 'chua'), _chay: () => chay, _gl: () => gl, _hinh: () => hinh, _daThu: () => daThu && !dangThu,
    }
  }
  const api = { tao, huongNem, NEM_V, MEP }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  g.BocNem = api
})(typeof window !== 'undefined' ? window : globalThis)
