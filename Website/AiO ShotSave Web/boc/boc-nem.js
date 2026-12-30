'use strict'
/* BOC VA NEM (28/12/2026, ban 0.14.0). Anh xem 3 y tuong chay duoc roi chon: "a thay A kha la hay do em rat la creative em giup anh lam".

   Nguoi xai: khoanh vung xong, goc duoi phai cua khung he len mot mieng giay gap. Nam goc do keo = manh hinh bong khoi man, cam tren tay.
   Cam hinh len la bon HINH THANG chia ra o bon mep, dua vao cai nao thi cai do bat: XUONG = vao khay · LEN = ghim noi · TRAI = mo Canvas · PHAI = hoi AI (hinh chep san, mo trang AI da chon). Dang sang = tha tay la vao.
   Quat nhanh ve phia do cung duoc. Tha o giua man = dan lai cho cu.
   Phim mui ten (khi khong chon net nao) = nem bang ban phim. Enter / nut Xong giu nguyen nhu cu.
   Vi du doi thuong: xe mot trang tap chi co y hay, tha vao khay, dan len tuong hay dua cho nguoi ngoi canh.

   Builder: file nay CHI lo hinh va tay; viec luu anh van di duong xong() cua overlay.js, them mot tu `den`. Hinh to ve bang WebGL (luoi 40 x 28, cong theo
   hinh tru luc boc, cong theo van toc luc bay). Vong ve CHI chay khi dang boc / cam / nem, nghi thi canvas ve lai 1 x 1. Khong co WebGL tot (may khong card):
   dung lop 2D nhe (cung tay, cung duong bay, khong cong to giay).
   Cho de hong: (1) su kien di bang pointer + setPointerCapture va preventDefault o pointerdown nen KHONG sinh mousedown: khong duoc doi sang mouse*, batDauVe() se
   ve mot khung de len; (2) nem xong chi goi deps.nem() MOT lan (`daNem`); (3) goc boc nam trong vung chon nhung khong vao anh (DOM, khong phai canvas #ve);
   (4) canvas toi da TRAN_PX diem anh, khung cham thi tu ha tiep mot nac (haMuc); (5) hinh thang: nap o z 21, manh hinh z 20, long z 19 -> hinh chui VAO giua hai lop, doi z la mat.
   Do muot: moi lan boc ghi mot dong run-log "boc: ... khung, gap-max". Bai do: npm run test:bocnem. */
;(function (g) {
  const CHIEU = { khay: [0, 1], ghim: [0, -1], canvas: [-1, 0], ai: [1, 0] }
  const kep = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k
  const em = (k) => { k = kep(k, 0, 1); return k * k * (3 - 2 * k) }, ra3 = (k) => 1 - Math.pow(1 - kep(k, 0, 1), 3)
  const TRAN_PX = 3.7e6      // 2560 x 1440: to hon thi thu nho lop ve, manh hinh dang bay khong can net hon
  const NEM_V = 750          // DIP / giay: tay di nhanh hon muc nay luc tha = nem
  const NHO_NHAT = 44        // vung be hon thi khong co goc giay (phim mui ten van nem duoc)
  const TG_NEM = 0.3, TG_VE = 0.24
  const GIU_HUONG = 130      // ms: quat xong moi nha nut cham mot nhip van la nem. Nhan o mep con sang chung nao thi tha ra di toi do chung ay

  /** Cu QUAT: huong tu van toc tay (x0, y0 = cho bat dau nam). Ham thuan. Tra 'khay' | 'ghim' | 'canvas' | 'ai' | null. */
  function huongNem(vx, vy, x, y, x0, y0) {
    if (Math.hypot(vx, vy) < NEM_V || Math.hypot(x - x0, y - y0) < 40) return null
    return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'ai' : 'canvas') : (vy > 0 ? 'khay' : 'ghim')
  }

  /* ── VUNG BAT HINH (29/12, anh: "khi nguoi dung cam tam anh drag vao cac phia thi minh co 1 vung chia ra bat lay ... keo vao 1 xiu la mat hieu ung vao o do nguoi dung se kho chiu
     la cho do no dang nhan khong", roi anh ve tay: bon HINH THANG to, day rong nam o mep man, mui hep chia vao giua).
     Truoc do vung nhan chi day 44 diem va tinh lai moi khung: nhich ra mot chut la tat den. Nay: cam hinh len la bon hinh thang tho ra; tay lai gan cai nao thi cai do vuon toi `F`;
     tay vao trong hinh thang la no BAT: den sang, hinh thu nho chui vao; keo ra qua 1,35 lan F moi buong.
     ☠️ LUAT: vung nhin thay = vung nhan; vung nao dang sang thi tha tay la vao dung vung do, khong co ngoai le. */
  const RA = 1.35, GAN = 1.8 // buong khi tay ra xa hon RA x F; bat dau vuon toi khi tay vao gan hon GAN x F
  /** Co hinh thang theo man. d = khay va ghim (nam doc theo be ngang), n = Canvas va AI. F = sau het co, day / mui = be rong o mep / o dau, nghi / mo = nap tho ra luc cho / luc bat. */
  function kichTui(W, H) {
    const mot = (het, sau) => { const F = Math.round(sau), day = Math.round(Math.min(het * 0.48, F * 2.7)); return { F, day, mui: Math.round(day * 0.5), nghi: Math.round(F * 0.42), mo: Math.round(F * 0.56), giua: het / 2, het } }
    return { d: mot(W, kep(H * 0.28, 170, 400)), n: mot(H, kep(W * 0.22, 200, 440)) }
  }
  const coTui = (k, kt) => (CHIEU[k][0] ? kt.n : kt.d)
  const cachMep = (x, y, W, H, tren) => ({ khay: H - y, ghim: y - (tren || 0), canvas: x, ai: W - x }) // tren: Mac, hinh thang Ghim thoi xuong duoi thanh menu bay nhieu
  /** Tay da THAT SU di ve mep k chua (tinh tu cho xa mep do nhat). Vung chon nam sat mep thi goc giay von da o canh mep, nhich nhe khong phai la dua vao. */
  const daToi = (k, d, xa) => xa[k] - d[k] >= kep(xa[k] * 0.5, 16, 40)
  /** Diem (x, y) co nam trong hinh thang k khong. Sat mep man thi ca be dai cua mep deu nhan: hinh thang truot toi cho tay. */
  function trongTui(k, x, y, W, H, kt, tren) {
    const c = coTui(k, kt), d = cachMep(x, y, W, H, tren)[k], u = Math.abs((CHIEU[k][0] ? y : x) - c.giua)
    return d <= c.F * 0.4 || (d <= c.F && u <= lerp(c.day, c.mui, Math.max(0, d / c.F)) / 2 + 16)
  }
  /** Vung nao dang bat hinh. xa = xa nhat tung cach 4 mep, dang = vung dang bat. Ham thuan, bai do goi thang. */
  function batTui(x, y, W, H, xa, dang, tren) {
    const kt = kichTui(W, H), d = cachMep(x, y, W, H, tren), ti = (k) => d[k] / coTui(k, kt).F
    if (dang && ti(dang) > RA) dang = null
    let tot = null
    for (const k in d) if (daToi(k, d, xa) && trongTui(k, x, y, W, H, kt, tren) && (tot === null || ti(k) < ti(tot))) tot = k
    if (!dang || tot === null || tot === dang) return dang || tot
    // o goc man hai vung cung nhan: tay con trong do sau cua vung dang sang thi giu nguyen, chi nhuong khi tay da ap han vao mep kia; ra khoi do sau thi nhuong ngay
    return ti(dang) <= 1 && ti(tot) > ti(dang) - 0.4 ? dang : tot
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
    const goc = $('boc-goc'), ho = $('boc-ho'), cv = $('boc-gl'), choEl = $('boc-cho'), lungEl = $('boc-lung')
    if (!goc || !ho || !cv || !choEl || !lungEl) return null
    // moi vung hai lop: nap (truoc manh hinh) va long (sau manh hinh). mo 0..1 co nay; an 0..1 = rut khoi man; doc = vi tri doc theo mep; c = kich thuoc (kichTui)
    const tui = {}; for (const e of choEl.querySelectorAll('[data-den]')) { const k = e.dataset.den; tui[k] = { nap: e, long: lungEl.querySelector('[data-den="' + k + '"]'), ng: CHIEU[k][0] !== 0, mo: 0, v: 0, an: 1, doc: 0, lech: 0, sang: false, a: '', b: '', c: null } }
    let bat = true, tenAI = 'Claude', vungLam = null, hangGhim = null, henTui = 0 // vungLam: man tru thanh tac vu / thanh menu, toa do cuc bo
    let giam = false // may dat "giam chuyen dong": to giay phang, bay ngan
    let gl = null, may = null, khongGL = false, lop2d = null, hinh = null // hinh: canvas mat to giay cua luot dang boc
    let daNap = null, henSan = 0 // daNap: canvas dang nam san trong texture
    let chay = 0, cuoi = 0, daNem = false, henCuu = 0
    const s = { m: 'an', x: 0, y: 0, vx: 0, vy: 0, bx: 0, by: 0, z: 0, c: 0, q: 0, co: 1, hien: 1, t: 0, T: 0, w: 1, h: 1, x0: 0, y0: 0, neoX: 0, neoY: 0, tu: null, den: null, cho: null, dx: .83, dy: .56, banPhim: false, tg: TG_NEM }
    const tay = { x: 0, y: 0, x0: 0, y0: 0, vx: 0, vy: 0, giu: false, t: 0, ds: [], id: 0, huong: null, hLuc: 0, tui: null, hien: null, xa: null } // tui: dang bat hinh; hien: vung bat dang SANG tren khung vua ve; xa: xa nhat tung cach 4 mep
    const do_ = { n: 0, max: 0, tong: 0, bat: 0, muc: 1, cpu: 0, cpuMax: 0, tui: [] } // cpu: thoi gian tinh + goi ve cua mot khung (ms); tui: cac tui da bat / da buong trong luot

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
      xepCho(); for (const k in tui) { Object.assign(tui[k], { mo: 1, an: 0 }); sangTui(k, true) } datTui()
      choEl.style.opacity = lungEl.style.opacity = '.004'; choEl.hidden = lungEl.hidden = false
      requestAnimationFrame(() => requestAnimationFrame(hetThu))
    }
    function hetThu() {
      if (!dangThu) return
      dangThu = false; cv.hidden = true; cv.width = cv.height = 1
      ho.hidden = true; ho.style.cssText = ''; anTui()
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
      Object.assign(s, { vx: 0, vy: 0, bx: 0, by: 0, z: 0, q: 0, co: 1, hien: 1, t: 0, dx: .83, dy: .56, den: null, cho: null, neoX: 0, neoY: 0, banPhim: !!banPhim, banPhim_: null }); s.c = cGoc()
      if (!lenHinh()) return false
      tay.vx = tay.vy = 0; tay.x0 = tay.x = s.x; tay.y0 = tay.y = s.y; tay.tui = tay.huong = tay.hien = null; tay.xa = cachMep(s.x, s.y, innerWidth, innerHeight)
      s.m = 'boc'
      ho.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; ho.hidden = false
      document.body.classList.add('dang-boc'); anTui(); xepCho(); datTui(); choEl.hidden = lungEl.hidden = false
      Object.assign(do_, { n: 0, max: 0, tong: 0, bat: 0, cpu: 0, cpuMax: 0, tui: [] }); cuoi = 0
      if (!chay) chay = requestAnimationFrame(khung)
      return true
    }
    const cGoc = () => { const g_ = coGoc(), qm = s.w * .83 + s.h * .56; return kep(g_ * .95 / qm, .004, .2) }
    const coGoc = () => { const r = deps.vung(); return Math.round(kep(Math.min(r.w, r.h) * .16, 20, 32)) }
    // ---------- bon hinh thang o 4 mep ----------
    let kt = null, coVe = '' // kt = kichTui cua man nay; coVe: da ve hinh cho co man nao
    /** Net hinh thang bo goc o dau, trong khung [day x (sau + DU)]. Truc a doc theo mep, truc d tu mep vao trong (am = nam ngoai man, de luc nay khong ho mep). */
    const DU = 90
    function netThang(k, day, sau, mui, lui) {
      const n = (a, d) => { const e = sau + DU; return k === 'khay' ? [a, sau - d] : k === 'ghim' ? [a, d + DU] : k === 'canvas' ? [d + DU, a] : [e - DU - d, a] }
      const s_ = lui || 0, m = day / 2, r = Math.min(30, sau * .22), dx = (day - mui) / 2, L = Math.hypot(dx, sau), ux = dx / L * r, ud = sau / L * r // r: doan bo goc
      const P = (a, d) => n(a, d).map((v) => v.toFixed(1)).join(' ')
      const trai = m - day / 2 + s_, phai = m + day / 2 - s_, mt = m - mui / 2 + s_ * .7, mp = m + mui / 2 - s_ * .7, dau = sau - s_
      return `M${P(trai, -DU)}L${P(trai, 0)}L${P(mt - ux, dau - ud)}Q${P(mt, dau)} ${P(mt + r, dau)}L${P(mp - r, dau)}Q${P(mp, dau)} ${P(mp + ux, dau - ud)}L${P(phai, 0)}L${P(phai, -DU)}`
    }
    /** Ve hinh mot lan cho moi co man (luc dien thu, trang dang ranh). Sau do chi con transform. */
    function veThang() {
      const W = innerWidth, H = innerHeight; if (coVe === W + 'x' + H) return
      coVe = W + 'x' + H; kt = kichTui(W, H)
      for (const k in tui) {
        const t = tui[k], c = t.c = coTui(k, kt), rong = (day, sau) => (t.ng ? [sau + DU, day] : [day, sau + DU])
        const muiNap = Math.round(lerp(c.day, c.mui, c.mo / c.F)) + 14, doc = { khay: 'x1="0" y1="0" x2="0" y2="1"', ghim: 'x1="0" y1="1" x2="0" y2="0"', canvas: 'x1="1" y1="0" x2="0" y2="0"', ai: 'x1="0" y1="0" x2="1" y2="0"' }[k]
        const ve = (el, loai, day, sau, mui) => {
          const [w, h] = rong(day, sau), d = netThang(k, day, sau, mui), id = 'boc-' + loai + '-' + k
          el.style.width = w + 'px'; el.style.height = h + 'px'
          let sv = el.querySelector(':scope > svg.hinh'); if (!sv) { sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'hinh'); el.prepend(sv) }
          sv.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
          sv.innerHTML = `<defs><linearGradient id="${id}" ${doc}><stop class="m1"/><stop class="m2" offset=".55"/><stop class="m3" offset="1"/></linearGradient><linearGradient id="${id}-s" ${doc}><stop class="s1"/><stop class="s2" offset=".55"/><stop class="s3" offset="1"/></linearGradient></defs>`
            + `<path class="bong" d="${d}"/><path class="nen" d="${d}" style="fill:url(#${id})"/><g class="sang"><path class="quang" d="${d}"/><path d="${d}" style="fill:url(#${id}-s)"/></g><path class="vien" d="${d}"/>` + (loai === 'nap' ? `<path class="chi" d="${netThang(k, day, sau, mui, 11)}"/>` : '')
        }
        ve(t.nap, 'nap', c.day + 14, c.mo, muiNap); ve(t.long, 'long', c.day, c.F, c.mui)
        t.nap.style.setProperty('--nghi', c.nghi + 'px'); t.nap.style.setProperty('--mo', c.mo + 'px')
      }
    }
    /** Hinh thang dung o dau doc theo mep: giua mep; tay lech ra ngoai dau hinh thang thi truot theo vua du. */
    const docTheo = (c, a) => { const l = a - c.giua, tu_ = c.mui * .3; return kep(c.giua + Math.sign(l) * Math.max(0, Math.abs(l) - tu_), c.mui / 2 + 10, c.het - c.mui / 2 - 10) }
    function xepCho() {
      const mac = /Mac/i.test(navigator.platform)
      veThang(); for (const k in tui) tui[k].doc = tui[k].c.giua
      tui.ghim.lech = mac && vungLam ? kep(vungLam.y, 0, 60) : 0 // Mac: thanh menu + tai tho nam tren cung, chu phai thoi xuong duoi no
      const dan = deps.chu('overlay.bocDan').replace('{phim}', mac ? '⌘V' : 'Ctrl+V')
      for (const [lop, khoa] of [['nghi', 'overlay.bocAI'], ['bat', 'overlay.thaAI']]) { // noi truoc viec phai lam tiep: tren Mac thong bao he thong co khi khong hien
        const n = tui.ai.nap.querySelector('.hang.' + lop + ' span'), i = document.createElement('i'); i.textContent = dan
        n.textContent = deps.chu(khoa).replace('{ai}', tenAI); n.appendChild(i)
      }
    }
    function sangTui(k, co) { const t = tui[k]; if (t.sang === co) return; t.sang = co; t.nap.classList.toggle('nham', co); t.long.classList.toggle('nham', co) }
    /** Dua so (mo, an, doc) ra man. Chi dung transform: khong ve lai hinh, khong xep lai trang. */
    function datTui() {
      const D = devicePixelRatio || 1, tron = (v) => Math.round(v * D) / D
      for (const k in tui) {
        const t = tui[k], c = t.c, [cx, cy] = CHIEU[k], ra = lerp(lerp(c.nghi, c.mo, t.mo) + t.lech, -30, t.an), sau = ra + (c.F - c.mo) * t.mo * (1 - t.an), d = t.doc - c.day / 2
        const a = `translate3d(${tron(cx ? -cx * ra : d - 7)}px,${tron(cy ? -cy * ra : d - 7)}px,0)`, b = `translate3d(${tron(cx ? -cx * sau : d)}px,${tron(cy ? -cy * sau : d)}px,0)`
        if (t.a !== a) t.nap.style.transform = t.a = a
        if (t.b !== b) t.long.style.transform = t.b = b
      }
    }
    /** Cat het. truot = hinh thang dang ngam hinh rut khoi man bang transition cua CSS (vong ve da dung), roi moi an. */
    function anTui(truot) {
      clearTimeout(henTui); choEl.style.opacity = lungEl.style.opacity = ''
      choEl.classList.toggle('thu', !!truot); lungEl.classList.toggle('thu', !!truot)
      for (const k in tui) { const t = tui[k]; Object.assign(t, { mo: 0, v: 0, an: 1 }); if (!truot) sangTui(k, false) }
      if (truot) { datTui(); henTui = setTimeout(() => anTui(), 170) } else choEl.hidden = lungEl.hidden = true
    }
    /** Hinh thu nho bao nhieu thi vua dau hinh thang. */
    const vuaTui = (k) => { const t = tui[k], c = t.c; return Math.min(1, c.mui * .84 / (t.ng ? s.h : s.w), c.F * .74 / (t.ng ? s.w : s.h)) }
    /** Tam manh hinh khi nam trong mieng hinh thang k; a = cho tay dang muon no nam, doc theo mep. */
    function giuaTui(k, a) {
      const t = tui[k], c = t.c, nua = (t.ng ? s.w : s.h) * s.co / 2, d = c.mo + t.lech + nua - Math.min(nua * .8, c.F * .3), du = Math.max(0, (c.mui - (t.ng ? s.h : s.w) * s.co) / 2), doc = kep(a, t.doc - du, t.doc + du)
      return { x: k === 'canvas' ? d : k === 'ai' ? innerWidth - d : doc, y: k === 'ghim' ? d : k === 'khay' ? innerHeight - d : doc }
    }
    function buocTui(dt) {
      const camTay = s.m === 'boc' || s.m === 'cam', bay = s.m === 'nem', kn = bay ? s.t / s.tg : 0, buong = bay && s.den === 'ghim' && kn > .25 // ghim: hinh bay ra cho ghim, hinh thang rut di ngay
      let la = null, mo = 0, sang = null
      if (bay) { la = sang = s.den; mo = buong ? 0 : 1 } else if (camTay && s.banPhim) { la = sang = s.banPhim_; mo = 1 } else if (camTay) {
        la = sang = huong(performance.now()); mo = tay.tui ? 1 : .6
        if (!la && s.m === 'cam') { // tay dang lai gan mot mep: hinh thang o do vuon ra don
          const d = cachMep(tay.x, tay.y, innerWidth, innerHeight, tui.ghim.lech), ti = (k) => d[k] / tui[k].c.F
          for (const k in d) if (ti(k) <= GAN && daToi(k, d, tay.xa) && (la === null || ti(k) < ti(la))) la = k
          if (la) mo = .6 * em((GAN - ti(la)) / (GAN - 1))
        }
      }
      const motMinh = bay || (sang && (s.banPhim || tay.tui === sang)), ka = 1 - Math.exp(-dt * 16), kd = giam ? 1 : 1 - Math.exp(-dt * 20)
      for (const k in tui) {
        const t = tui[k], co = k === la, dich = co ? mo : 0
        if (giam) { t.mo = dich; t.v = 0 } else { t.v += ((dich - t.mo) * 520 - t.v * 27) * dt; t.mo += t.v * dt }
        t.an = lerp(t.an, s.m === 've' || buong || (motMinh && !co) ? 1 : 0, ka)
        // dang vuon ra don thi cung truot dan ve phia tay: toi luc bat, hinh thang da nam ngay duoi tay (ca khi tay di sat mep, lech xa giua mep)
        const theo = co && !s.banPhim ? docTheo(t.c, bay ? (t.ng ? s.cho.y : s.cho.x) : t.ng ? tay.y - s.neoY * s.co : tay.x - s.neoX * s.co) : t.c.giua
        t.doc = lerp(t.doc, bay || tay.tui === k ? theo : lerp(t.c.giua, theo, Math.min(1, mo / .6)), kd)
        sangTui(k, k === sang)
      }
    }
    function don(giuLo) { // cat lop ve, tra man chup ve nhu cu
      if (chay) { cancelAnimationFrame(chay); chay = 0 }
      if (!(giuLo && s.den === 'ghim')) { // nem len ghim: GIU hinh nam dung cho toi khi cua so ghim that hien roi man chup moi dong
        cv.hidden = true; if (cv.width > 1) { cv.width = 1; cv.height = 1 }
        if (lop2d) { lop2d.remove(); lop2d = null }
      }
      hinh = null
      anTui(giuLo && s.den !== 'ghim' && !giam)
      if (!giuLo) { ho.hidden = true; document.body.classList.remove('dang-boc') } // nem xong thi GIU lo sang toi luc man chup dong: net Che dang an, lo mo di som la chu can che hien lai
      if (do_.n > 2) deps.log('boc: ' + (s.den ? 'nem ' + s.den : 'dan lai') + ', ' + do_.n + ' khung / ' + Math.round(do_.tong) + 'ms, gap-max=' + Math.round(do_.max) + 'ms, cham>25ms: ' + do_.bat + ', cpu ' + (do_.cpu / do_.n).toFixed(1) + '/' + do_.cpuMax.toFixed(1) + 'ms, ve ' + (may ? cv0() : '2D') + (s.banPhim ? ', phim' : '') + (do_.tui.length ? ', tui ' + do_.tui.slice(0, 12).join(' ') : ''))
      do_.n = 0
    }
    let coCuoi = ''; const cv0 = () => coCuoi
    function dungHan() { clearTimeout(henCuu); don(false); tay.giu = false; daNem = false }

    /** 29/12: cho + co cua so ghim that se hien (cung phep tinh voi main, src/xep-ghim.js) -> hinh bay toi dung do, cua so hien ra khong nhay. */
    function choGhim(L) {
      const X = window.XepGhim, G = hangGhim; if (!X || !G) return null
      const wa = { x: L.x, y: L.y, width: L.w, height: L.h }, c = X.coGhim(s.w, s.h, wa, G.co), p = X.xepCot([...(G.ds || []), c], wa, G.phia, G.tranh).pop()
      return { x: p.x, y: p.y, w: c.w, h: c.h }
    }
    function nem(den) {
      if (daNem || (s.m !== 'boc' && s.m !== 'cam')) return
      const W = innerWidth, H = innerHeight, L = vungLam || { x: 0, y: 0, w: W, h: H }, t = tui[den], trong = tay.tui === den && !s.banPhim // trong: hinh dang nam san trong mieng tui
      s.den = den; s.m = 'nem'; s.t = 0; s.tg = giam ? .12 : trong && den !== 'ghim' ? .2 : TG_NEM; tay.giu = false; s.tu = { x: s.x, y: s.y, z: s.z, q: s.q, c: s.c, co: s.co }
      const o = den === 'ghim' && choGhim(L)
      if (o) s.cho = { x: o.x + o.w / 2, y: o.y + o.h / 2, co: o.w / s.w, q: 0 }
      else if (den === 'ghim') { const k = Math.min(1, Math.max(Math.min(L.w * .36 / s.w, L.h * .5 / s.h), 24 / Math.min(s.w, s.h))), w = s.w * k, h = s.h * k; s.cho = { x: kep(s.x + kep(tay.vx, -1500, 1500) * .1, L.x + w / 2 + 24, L.x + L.w - w / 2 - 24), y: L.y + 28 + h / 2, co: k, q: 0 } }
      else { // chui han vao tui: qua mieng, khuat sau nap, ra khoi mep man
        const co = vuaTui(den), a = trong ? 0 : .06, doc = kep(t.ng ? s.y + kep(tay.vy, -1500, 1500) * a : s.x + kep(tay.vx, -1500, 1500) * a, 40, t.c.het - 40), xa = (t.ng ? s.w : s.h) * co / 2 + 18
        s.cho = { x: den === 'ai' ? W + xa : den === 'canvas' ? -xa : doc, y: den === 'khay' ? H + xa : doc, co, q: 0 }
      }
    }
    function xongNem() {
      if (daNem) return; daNem = true; s.m = 'xong'; const c = s.cho, den = s.den
      if (den === 'ghim') { try { if (may) veGL(); else if (lop2d) ve2D() } catch (e) { deps.log('boc: loi ve khung cuoi ' + e.message) } } // khung cuoi nam DUNG cho ghim (truoc: dung o khung ap chot)
      coCuoi = cv.width + 'x' + cv.height; don(true)
      henCuu = setTimeout(() => { deps.log('boc: qua 6 giay chua dong man chup -> tra lai'); dungHan(); s.m = 'nghi'; datCho() }, 6000)
      deps.nem(den, den === 'ghim' ? { x: c.x - s.w * c.co / 2, y: c.y - s.h * c.co / 2, w: s.w * c.co, h: s.h * c.co } : null)
    }
    function danLai() { if (s.m !== 'boc' && s.m !== 'cam') return; s.m = 've'; s.t = 0; tay.giu = false; tay.tui = tay.hien = null; s.tu = { x: s.x, y: s.y, z: s.z, q: s.q, c: s.c, co: s.co } }

    // ---------- mot nhip ----------
    function buoc(dt) {
      s.T += dt; s.t += dt; const px = s.x, py = s.y
      const di = Math.hypot(tay.x - tay.x0, tay.y - tay.y0), kt = Math.min(s.w, s.h), tgVe = giam ? .06 : TG_VE
      if (s.m === 'boc') {
        if (s.banPhim) { s.c = lerp(cGoc(), .5, ra3(s.t / .2)); if (s.t >= .2) { s.m = 'cam'; s.t = 0 } } else {
          // goc giay di theo tay: goc di quang d thi phan cuon t = (d + pi.R) / 2
          let g0 = Math.atan2(-(tay.y - tay.y0), -(tay.x - tay.x0)); if (di < 14 || g0 < -.6 || g0 > 2.17) g0 = .59; g0 = kep(g0, .2, 1.37)
          const k = 1 - Math.exp(-dt * 10), gx = lerp(s.dx, Math.cos(g0), k), gy = lerp(s.dy, Math.sin(g0), k), l = Math.hypot(gx, gy); s.dx = gx / l; s.dy = gy / l
          const qm = s.w * s.dx + s.h * s.dy, R = kt * .17 + 6, muon = kep(Math.max(cGoc(), (di + Math.PI * R * Math.min(1, di / 60)) / 2 / qm), 0, .62)
          s.c = lerp(s.c, muon, 1 - Math.exp(-dt * 30))
          if (tay.tui || di > Math.max(46, Math.min(170, kt * .34))) { s.m = 'cam'; s.t = 0; s.neoX = tay.x - s.x; s.neoY = tay.y - s.y }
        }
        s.z = lerp(s.z, 6, 1 - Math.exp(-dt * 12))
      }
      if (s.m === 'cam') {
        s.c = Math.max(0, s.c - dt * (s.c * 9 + .25))
        if (!s.banPhim) { // tay nam gan giua to giay hon mot chut, de giay khong treo o goc
          const k = 1 - Math.exp(-dt * 7); s.neoX = lerp(s.neoX, kep(s.neoX, -110, 110), k); s.neoY = lerp(s.neoY, kep(s.neoY, -80, 80), k)
          s.co = lerp(s.co, tay.tui ? vuaTui(tay.tui) : 1, 1 - Math.exp(-dt * 17))
          let mx = tay.x - s.neoX * s.co, my = tay.y - s.neoY * s.co
          if (tay.tui) { const o = giuaTui(tay.tui, tui[tay.tui].ng ? my : mx); mx = lerp(o.x, mx, .28); my = lerp(o.y, my, .28) } // hut hinh vao mieng, van nhich theo tay
          s.vx += ((mx - s.x) * 520 - s.vx * 36) * dt; s.vy += ((my - s.y) * 520 - s.vy * 36) * dt; s.x += s.vx * dt; s.y += s.vy * dt
        } else if (s.t > .07) nem(s.banPhim_ || 'khay')
        s.z = lerp(s.z, tay.tui ? 14 : 110, 1 - Math.exp(-dt * (tay.tui ? 17 : 9))); s.q = lerp(s.q, kep(s.vx * .0002, -.2, .2) - .03, 1 - Math.exp(-dt * 9))
      }
      if (s.m === 'nem') {
        const k = kep(s.t / s.tg, 0, 1), u = s.tu, c = s.cho, f = ra3(k)
        if (s.den === 'ghim') { s.x = lerp(u.x, c.x, f); s.y = lerp(u.y, c.y, f); s.co = lerp(u.co, c.co, f); s.z = lerp(u.z, 0, f) + Math.sin(k * Math.PI) * 30 } else {
          const sau = f * .35 + k * k * (1.6 - .6 * k) * .65, nhanh = ra3(k * 1.6), ng = tui[s.den].ng // thu nho va vao thang hang truoc, chui xuong sau: hinh khong bao gio rong hon mieng tui
          s.x = lerp(u.x, c.x, ng ? sau : nhanh); s.y = lerp(u.y, c.y, ng ? nhanh : sau); s.co = lerp(u.co, c.co, nhanh); s.z = lerp(u.z, 6, nhanh)
        }
        s.c = u.c * (1 - ra3(k * 2)); s.q = lerp(u.q, c.q, em(k))
        if (k >= 1) { xongNem(); return }
      } else if (s.m === 've') {
        const k = kep(s.t / tgVe, 0, 1), f = ra3(k), u = s.tu; s.x = lerp(u.x, s.x0, f); s.y = lerp(u.y, s.y0, f); s.z = lerp(u.z, 0, em(k)); s.q = lerp(u.q, 0, f); s.c = lerp(u.c, cGoc(), f); s.co = lerp(u.co, 1, f)
        if (k >= 1) { coCuoi = cv.width + 'x' + cv.height; s.den = null; dungHan(); s.m = 'nghi'; datCho(); return }
      }
      if (dt > 0) { const k = 1 - Math.exp(-dt * 14); s.bx = lerp(s.bx, (s.x - px) / dt, k); s.by = lerp(s.by, (s.y - py) / dt, k) }
      if (s.m === 've') { s.bx *= .8; s.by *= .8 }
      if (giam) s.c = s.q = 0
      buocTui(dt)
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
      datTui(); tay.hien = tay.tui && tui[tay.tui].sang ? tay.tui : null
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
      const W = innerWidth, H = innerHeight
      for (const q of gop.length ? gop : [e]) { tay.ds.push([q.timeStamp, q.clientX, q.clientY]); const d = cachMep(q.clientX, q.clientY, W, H, tui.ghim.lech); for (const k in d) if (d[k] > tay.xa[k]) tay.xa[k] = d[k] }
      const c = tay.ds[tay.ds.length - 1], t = c[0]; tay.x = c[1]; tay.y = c[2]; tay.t = performance.now()
      while (tay.ds.length > 2 && t - tay.ds[0][0] > 80) tay.ds.shift()
      const a = tay.ds[0], d = (t - a[0]) / 1000; if (d > .004) { tay.vx = (tay.x - a[1]) / d; tay.vy = (tay.y - a[2]) / d }
      const b = batTui(tay.x, tay.y, W, H, tay.xa, tay.tui, tui.ghim.lech); if (b !== tay.tui) { tay.tui = b; do_.tui.push(b || 'buong') }
      const h = huongNem(tay.vx, tay.vy, tay.x, tay.y, tay.x0, tay.y0); if (h) { tay.huong = h; tay.hLuc = t }
      else if (tay.huong && tay.vx * CHIEU[tay.huong][0] + tay.vy * CHIEU[tay.huong][1] < -60) tay.huong = null // tay da keo nguoc lai: doi y, khong nem nua
    }
    /** Noi se nhan neu tha tay tai thoi diem `luc` (cung goc gio voi su kien chuot): tui dang bat, roi moi toi cu quat (dang quat hoac vua xong chua qua GIU_HUONG). */
    const huong = (luc) => tay.tui || huongNem(tay.vx, tay.vy, tay.x, tay.y, tay.x0, tay.y0) || (tay.huong && luc - tay.hLuc <= GIU_HUONG ? tay.huong : null)
    goc.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.preventDefault(); e.stopPropagation()
      if (!vao(false)) return
      Object.assign(tay, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, vx: 0, vy: 0, giu: true, t: performance.now(), ds: [[e.timeStamp, e.clientX, e.clientY]], id: e.pointerId, huong: null, hLuc: 0, tui: null, hien: null, xa: cachMep(e.clientX, e.clientY, innerWidth, innerHeight, tui.ghim.lech) }) // cung cach tinh voi doTay: Mac tru thanh menu, quen tru mot ben la dung yen cung bi coi la da di len
      try { goc.setPointerCapture(e.pointerId) } catch (err) {}
    })
    goc.addEventListener('pointermove', (e) => { if (!tay.giu || e.pointerId !== tay.id) return; doTay(e) })
    const tha = (e) => {
      if (!tay.giu || e.pointerId !== tay.id) return
      doTay(e); const a = tay.ds[tay.ds.length - 1], b = tay.ds[0]; if (a[0] - b[0] > 140) tay.vx = tay.vy = 0 // giu yen roi moi tha
      const h = e.type === 'pointercancel' ? null : tay.hien || huong(e.timeStamp) // giua hai khung hinh tay co the da chay ra: mat van thay vung do sang thi phai vao vung do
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
      cauHinh(d) { if (typeof d.bocNem === 'boolean') bat = d.bocNem; if (d.nemAI && d.nemAI.ten) tenAI = d.nemAI.ten; if ('ghim' in d) hangGhim = d.ghim || null; if ('vungLam' in d) vungLam = d.vungLam || null; datCho() },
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
      _s: s, _tay: tay, _do: do_, _tui: tui, _kich: () => kichTui(innerWidth, innerHeight), _may: () => (may ? 'webgl' : khongGL ? '2d' : 'chua'), _chay: () => chay, _gl: () => gl, _hinh: () => hinh, _daThu: () => daThu && !dangThu,
    }
  }
  const api = { tao, huongNem, batTui, trongTui, kichTui, cachMep, NEM_V, RA }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  g.BocNem = api
})(typeof window !== 'undefined' ? window : globalThis)
