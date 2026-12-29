'use strict'
/* Do BOC VA NEM tren MAN THAT, CHUOT THAT, APP THAT (0.14.0, 28/12/2026) — chay: npm run test:bocnemthat
   ☠️ BAT MAN CHUP LEN MAN HINH + CUOP CHUOT khoang 50 giay (so loi #12). Tu dung neu may vua co nguoi dung (nghi < 5 phut) hoac con tro bi nhich.
   Lam gi: mot cua so hinh dong phu kin man (khong chup trung man hinh cua nguoi dung) -> mo app tu ma nguon voi userData + thu muc anh RIENG -> bam phim tat that
   -> khoanh vung -> nam goc giay -> nem du 4 huong, dan lai, Enter nhu cu -> doi chieu run-log, file tren dia, cua so ghim / Canvas that.
   Do muot: (1) nhip khung cua trang (dong "boc:" trong run-log); (2) khung THAT day ra man: vet cua bo ghep hinh Chromium (PipelineReporter), rAF khong thay duoc.
   Windows dang mo hop hoi mat khau / Windows Hello thi no CHAN moi chuot, phim gia lap (gap that 28/12): bai do tu doi sang chuot cua Chromium (Input.dispatchMouseEvent),
   vung chon mo bang lenh --chup-lai-vung. Khi do van la app that, man that, card that; rieng doan khoanh vung bang tay KHONG duoc do.
   Tuy chon: gpu=yeu (ep Chromium ve bang chip do hoa yeu cua may, neu co) · goc=<thu muc ma khac> · chi=khay,ghim · giu=<thu muc> (chup man chup luc dang cam)
             · ep=1 (bo qua chot nghi 5 phut) · anh=<thu muc jpg> (nen la hinh that thay vi hinh ve) · AI khong mo trinh duyet (AIO_THU_KHONG_MO=1), tru khi moai=1. */
const path = require('path'), fs = require('fs'), os = require('os')
const ROOT = path.resolve(__dirname, '..', '..')

if (process.versions.electron) { // ── cua so nen: hinh dong lien tuc phu kin man, thay cho man hinh cua nguoi dung
  const { app, BrowserWindow } = require('electron')
  app.setPath('userData', path.join(app.getPath('temp'), 'aio-nen-' + process.pid))
  const dir = (process.argv.find((x) => x.startsWith('anh=')) || '').slice(4)
  const ds = dir ? fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f)).slice(0, 8).map((f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64')) : []
  app.whenReady().then(async () => {
    const w = new BrowserWindow({ fullscreen: true, frame: false, alwaysOnTop: true, skipTaskbar: true, backgroundColor: '#101216', focusable: false })
    w.setAlwaysOnTop(true, 'floating')
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;overflow:hidden;background:#101216"><canvas id="c" style="width:100vw;height:100vh;display:block"></canvas><script>
      const c=document.getElementById('c');c.width=innerWidth;c.height=innerHeight;const x=c.getContext('2d');const A=[];for(const s of window.__ds||[]){const i=new Image();i.src=s;A.push(i)}
      let n=0;function v(t){n++;const W=c.width,H=c.height,im=A.length&&A[Math.floor(t/2600)%A.length];if(im&&im.complete&&im.naturalWidth){const k=Math.max(W/im.naturalWidth,H/im.naturalHeight)*(1.04+.03*Math.sin(t/1700));x.drawImage(im,(W-im.naturalWidth*k)/2,(H-im.naturalHeight*k)/2,im.naturalWidth*k,im.naturalHeight*k)}else{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'hsl('+(t/40%360)+' 55% 34%)');g.addColorStop(1,'hsl('+((t/40+130)%360)+' 60% 22%)');x.fillStyle=g;x.fillRect(0,0,W,H);for(let i=0;i<60;i++){x.fillStyle='hsl('+((i*37+t/20)%360)+' 70% 60% / .5)';x.beginPath();x.arc((Math.sin(t/900+i)*.5+.5)*W,(Math.cos(t/1100+i*1.7)*.5+.5)*H,18+i%7*9,0,7);x.fill()}}
      x.fillStyle='#fff';x.font='700 44px Segoe UI';x.fillText('Đang chạy bài đo, xong tự tắt  '+n,60,90);requestAnimationFrame(v)}requestAnimationFrame(v)</script>`
    const f = path.join(app.getPath('temp'), 'aio-nen-' + process.pid + '.html'); fs.writeFileSync(f, html.replace('<script>', '<script>window.__ds=' + JSON.stringify(ds) + ';'))
    await w.loadFile(f); fs.unlinkSync(f); console.log('NEN-XONG')
  })
  setTimeout(() => app.exit(0), 110000)
  return
}

const o = Object.fromEntries(process.argv.slice(2).filter((x) => /^\w+=/.test(x)).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]))
const GOC = o.goc ? path.resolve(o.goc) : ROOT, { spawn } = require('child_process')
const cho = (ms) => new Promise((r) => setTimeout(r, ms))
let dat = 0, truot = 0; const kiem = (ten, ok, ct) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + ten + (ct == null || ct === '' ? '' : ' (' + ct + ')')) }
const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-bocthat-')), UD = path.join(TAM, 'ud'), ANH = path.join(TAM, 'anh'); fs.mkdirSync(UD); fs.mkdirSync(ANH)
fs.writeFileSync(path.join(UD, 'cau-hinh.json'), JSON.stringify({ thuMucAnh: ANH, hotkey: 'Control+Alt+Shift+F9', lang: 'vi', lanDauDaHien: true, tuChepXong: false, nemAI: 'claude', khayTuThu: 0, vungCuoi: { x: 614, y: 288, w: 973, h: 634 } }))
const con = []; let tayMay = null, thoat = false
const env = Object.assign({}, process.env, { AIO_USERDATA: UD, AIO_THU_KHONG_MO: o.moai === '1' ? '' : '1' }); delete env.ELECTRON_RUN_AS_NODE
const NK = path.join(GOC, '.run-log.txt'); let nkTu = 0
const nk = () => { try { return fs.readFileSync(NK, 'utf8').slice(nkTu) } catch (e) { return '' } }
const don = async () => { if (thoat) return; thoat = true; try { tayMay && tayMay.stdin.write('u\nq\n') } catch (e) {} for (const p of con) { try { process.platform === 'win32' ? spawn('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }) : p.kill() } catch (e) {} } await cho(900); for (const d of [TAM, ...con.map((p) => path.join(os.tmpdir(), 'aio-nen-' + p.pid))]) { try { fs.rmSync(d, { recursive: true, force: true }) } catch (e) {} } }
const hong = async (m) => { console.log('DUNG: ' + m); await don(); process.exit(2) }
setTimeout(() => hong('qua 105 giay'), 105000).unref()
process.on('SIGINT', () => hong('Ctrl+C'))

// ── tay may ──
let doiTay = null, chuotTrang = false // true: chuot cua Chromium (Windows chan chuot gia lap)
function lenh(s) { return new Promise((res) => { doiTay = res; tayMay.stdin.write(s + '\n') }) }
async function tay(s) { const r = await lenh(s); if (r === 'bi-nhich') await hong('con tro bi nhich, co nguoi dang dung may'); return r }
/** Tay tren trang man chup, toa do DIP cua trang. q = { c, m }. */
const T = {
  async bam(q, xuong, x, y) { if (!chuotTrang) return tay(xuong ? 'd' : 'u'); await q.c.goi('Input.dispatchMouseEvent', { type: xuong ? 'mousePressed' : 'mouseReleased', x, y, button: 'left', buttons: xuong ? 1 : 0, clickCount: 1 }); q.giu = xuong },
  async di(q, x0, y0, x1, y1, ms) {
    if (!chuotTrang) { const p = (x, y) => Math.round((q.m.sx + x) * q.m.d) + ' ' + Math.round((q.m.sy + y) * q.m.d); return tay(`p ${p(x0, y0)} ${p(x1, y1)} ${ms}`) }
    const t0 = performance.now(); let hen = 0
    for (;;) { const t = performance.now() - t0, k = ms <= 0 ? 1 : Math.min(1, t / ms); q.c.goi('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, button: q.giu ? 'left' : 'none', buttons: q.giu ? 1 : 0 }); if (k >= 1) return; hen = t + 8; while (performance.now() - t0 < hen) await new Promise(setImmediate) }
  },
  async phim(q, ma, ten) { if (!chuotTrang) return tay('k ' + ma); for (const type of ['keyDown', 'keyUp']) await Promise.race([q.c.goi('Input.dispatchKeyEvent', { type, key: ten, code: ten, windowsVirtualKeyCode: ma }), cho(300)]) }, // Enter / Esc dong man chup: trang co the dong truoc khi kip tra loi
}
// ── noi vao trang cua app qua cong go loi ──
const CONG = 9377; let soLenh = 0
const trang = async (mau) => { try { return (await (await fetch('http://127.0.0.1:' + CONG + '/json')).json()).filter((t) => t.type === 'page' && mau.test(t.url)) } catch (e) { return [] } }
function noi(ws) { return new Promise((res, rej) => { const k = new WebSocket(ws), doi = new Map(), nghe = []; k.onopen = () => res({ goi: (method, params) => new Promise((r2) => { const id = ++soLenh; doi.set(id, r2); k.send(JSON.stringify({ id, method, params })) }), nghe: (f) => nghe.push(f), dong: () => k.close() }); k.onerror = () => rej(new Error('khong noi duoc')); k.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && doi.has(m.id)) { doi.get(m.id)(m.result || m.error); doi.delete(m.id) } else nghe.forEach((f) => f(m)) } }) }
const hoi = async (c, s) => { const r = await c.goi('Runtime.evaluate', { expression: s, returnByValue: true, awaitPromise: true }); return r && r.result ? r.result.value : undefined }
const doi = async (f, ms, nhip) => { const t = Date.now(); for (;;) { const v = await f(); if (v || Date.now() - t > ms) return v; await cho(nhip || 25) } }

/** Khung that day ra man: PipelineReporter = tu luc bat dau mot khung toi luc card hien khung do. Doc theo hai moc boc-dau / boc-cuoi cua tung man chup. */
function docVet(v) {
  const dau = v.filter((e) => e.name === 'boc-dau').sort((a, b) => a.ts - b.ts), cuoi = v.filter((e) => e.name === 'boc-cuoi'), het = new Map()
  const khoa = (e) => e.pid + '|' + (e.id2 && e.id2.local), pr = v.filter((e) => e.name === 'PipelineReporter')
  for (const e of pr) if (e.ph === 'e') het.set(khoa(e), (het.get(khoa(e)) || []).concat(e.ts))
  return dau.map((d) => {
    const c = cuoi.find((x) => x.pid === d.pid && x.ts > d.ts), t1 = c ? c.ts : d.ts + 1900000
    const len = [...new Set(pr.filter((e) => e.ph === 'b' && e.pid === d.pid && e.ts >= d.ts && e.ts <= t1 && /PRESENTED/.test((e.args.frame_reporter || {}).state)).map((e) => (het.get(khoa(e)) || []).find((t) => t >= e.ts)).filter(Boolean))].sort((a, b) => a - b)
    const ho = len.slice(1).map((t, i) => [(t - len[i]) / 1000, (t - d.ts) / 1e6]), xep = ho.map((h) => h[0]).sort((a, b) => b - a)
    return { khung: len.length, ms: Math.round((t1 - d.ts) / 1000), giua: (xep[xep.length >> 1] || 0).toFixed(1), lon: xep.slice(0, 3).map(Math.round), cham: xep.filter((x) => x > 25).length, cho: ho.filter((h) => h[0] > 25).slice(0, 8).map((h) => h[1].toFixed(2)) }
  })
}

;(async () => {
  // 1. tay may + chot co nguoi dang dung may
  tayMay = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'chuot-that.ps1')], { stdio: ['pipe', 'pipe', 'inherit'] })
  let dem = ''; await new Promise((res) => { tayMay.stdout.on('data', (d) => { dem += d; let i; while ((i = dem.indexOf('\n')) >= 0) { const l = dem.slice(0, i).trim(); dem = dem.slice(i + 1); if (l === 'san-sang') res(); else if (doiTay) { const f = doiTay; doiTay = null; f(l) } } }) })
  const [, nghi, cx, cy] = (await lenh('i')).split(' ').map(Number); console.log('may nghi ' + nghi + ' giay')
  if (nghi < 300 && o.ep !== '1') return hong('may vua co nguoi dung ' + nghi + ' giay truoc')
  await lenh(`m ${cx + 4} ${cy}`); await cho(60); const [, , x2] = (await lenh('i')).split(' ').map(Number); chuotTrang = o.tay === 'trang' || x2 !== cx + 4; await lenh(`m ${cx} ${cy}`)
  console.log('chuot: ' + (chuotTrang ? 'cua Chromium (Windows dang chan chuot gia lap)' : 'that cua Windows'))
  // 2. nen + app
  const nen = spawn(require('electron'), [__filename, ...(o.anh ? ['anh=' + o.anh] : [])], { env: (() => { const e = Object.assign({}, process.env); delete e.ELECTRON_RUN_AS_NODE; return e })(), stdio: ['ignore', 'pipe', 'ignore'] }); con.push(nen)
  await new Promise((r) => { nen.stdout.on('data', (d) => { if (/NEN-XONG/.test(d)) r() }); setTimeout(r, 6000) })
  try { nkTu = fs.statSync(NK).size } catch (e) { nkTu = 0 }
  const app = spawn(require('electron'), [GOC, '--remote-debugging-port=' + CONG, '--remote-allow-origins=*', ...(o.gpu === 'yeu' ? ['--force_low_power_gpu'] : [])], { env, stdio: 'ignore' }); con.push(app)
  if (!(await doi(() => /LUONG: san sang/.test(nk()), 15000))) return hong('app khong san sang: ' + nk().slice(-600))
  console.log('  ' + (/boot v[^\n]*/.exec(nk()) || [''])[0]); await cho(2600) // cho tao san man chup
  const goc = await (await fetch('http://127.0.0.1:' + CONG + '/json/version')).json(), trinh = await noi(goc.webSocketDebuggerUrl)
  const vet = []; trinh.nghe((m) => { if (m.method === 'Tracing.dataCollected') vet.push(...m.params.value) })
  if (o.vet !== '0') await trinh.goi('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordContinuously', includedCategories: ['cc', 'benchmark', 'viz', 'blink.user_timing'] } })
  const soAnh = () => fs.readdirSync(ANH).filter((f) => /\.(jpe?g|png)$/i.test(f)).length
  const CHON = o.chi ? o.chi.split(',') : ['khay', 'ghim', 'canvas', 'ai', 'bat', 'danlai', 'enter', 'phim']
  const tiLe = {}; let gpu = ''

  async function moChup() { // bam phim tat that, khoanh vung bang chuot that, doi vao che do ve
    const tu = nk().length
    if (chuotTrang) spawn(require('electron'), [GOC, '--chup-lai-vung'], { env, stdio: 'ignore' }); else await tay('k 17 18 16 120')
    if (!(await doi(() => /grab-xong|overlay hien/.test(nk().slice(tu)), 4000))) await hong('bam phim tat khong mo man chup')
    await cho(420)
    let c = null // card yeu: lan chup dau mat 0,4 giay moi co anh nen -> hoi lai toi khi co
    for (let l = 0; l < 25 && !c; l++) { for (const x of await trang(/overlay\/index\.html/)) { const k = await noi(x.webSocketDebuggerUrl); if (await hoi(k, 'typeof layersReady !== "undefined" && layersReady')) { c = k; break } k.dong() } if (!c) await cho(120) }
    if (!c) await hong('khong thay trang man chup')
    const m = await hoi(c, '({ sx: screenX, sy: screenY, w: innerWidth, h: innerHeight, d: devicePixelRatio })'); tiLe.v = m
    const q = { c, m, tu, giu: false }
    if (!chuotTrang) { const a = [m.w * .24, m.h * .2], b = [m.w * .62, m.h * .64]; await T.di(q, ...a, ...a, 0); await cho(60); await T.bam(q, true); await T.di(q, ...a, ...b, 260); await cho(40); await T.bam(q, false) }
    if (!(await doi(() => hoi(c, 'mode === "annotate"'), 2500))) await hong('khoanh vung xong khong vao che do ve')
    await doi(() => hoi(c, '!document.getElementById("boc-goc") || !document.getElementById("boc-goc").hidden'), 1500); await cho(620)
    return q
  }
  async function camGoc(q) { // nam goc giay, keo ra giua, dung mot chut
    const g = await hoi(q.c, '(() => { const r = document.getElementById("boc-goc").getBoundingClientRect(); return { x: r.left + r.width * .42, y: r.top + r.height * .42 } })()')
    const a = [g.x, g.y], b = [q.m.w * .5, q.m.h * .52], v = [b[0] + 120, b[1] - 40]
    await hoi(q.c, '(() => { const x0 = xong; xong = function (...a) { performance.mark("boc-cuoi"); return x0(...a) }; performance.mark("boc-dau") })()') // hai moc de doc vet bo ghep hinh
    await T.di(q, a[0] + 60, a[1] + 40, ...a, 140); await T.bam(q, true, ...a); await T.di(q, ...a, ...b, 420); await T.di(q, ...b, ...v, 320); await T.di(q, ...v, ...b, 320)
    return b
  }
  for (const v of CHON) {
    const truoc = soAnh(), q = await moChup(), log = () => nk().slice(q.tu)
    if (!gpu) gpu = await hoi(q.c, '(() => { const g = document.createElement("canvas").getContext("webgl"); if (!g) return "khong WebGL"; const e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?" })()')
    if (v === 'enter') { await T.phim(q, 13, 'Enter'); const ok = await doi(() => /khay them/.test(log()), 4000); await cho(200); kiem('Enter nhu cu: luu dung 1 anh, vao khay, khong nem di dau', ok && soAnh() === truoc + 1 && !/nem ->/.test(log())); q.c.dong(); continue }
    if (v === 'phim') { await T.phim(q, 40, 'ArrowDown'); const ok = await doi(() => /nem -> khay/.test(log()), 4000); await cho(200); kiem('Phim mui ten xuong: vao khay', ok && soAnh() === truoc + 1); q.c.dong(); continue }
    const b = await camGoc(q)
    if (o.giu) { fs.mkdirSync(o.giu, { recursive: true }); const s = await q.c.goi('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); if (s && s.data) fs.writeFileSync(path.join(o.giu, 'cam-' + v + '.jpg'), Buffer.from(s.data, 'base64')) }
    if (v === 'danlai') { await cho(200); await T.bam(q, false, ...b); const ok = await doi(() => hoi(q.c, 'bocNem._s.m === "nghi"'), 2000); await cho(150); const net = await hoi(q.c, 'shapes.length'); kiem('Tha tay nhe: dan lai, khong net thua, khong luu', ok && net === 0 && soAnh() === truoc, (/boc: [^\n]*/.exec(log()) || [''])[0]); await T.phim(q, 27, 'Escape'); await cho(500); q.c.dong(); continue }
    if (v === 'bat') { // 29/12: di cham qua ca bon hinh thang, vung nao cung phai bat, roi tha vao khay
      const kt = await hoi(q.c, 'JSON.stringify(BocNem.kichTui(innerWidth, innerHeight))').then(JSON.parse), W = q.m.w, H = q.m.h, da = []; let a = b
      for (const [k, p] of [['ghim', [W / 2, kt.d.F * .6]], ['ai', [W - kt.n.F * .6, H / 2]], ['canvas', [kt.n.F * .6, H / 2]], ['khay', [W / 2, H - kt.d.F * .6]]]) { await T.di(q, ...a, W / 2, H / 2, 260); await T.di(q, W / 2, H / 2, ...p, 320); await cho(180); da.push((await hoi(q.c, 'bocNem._tay.tui')) === k); if (o.giu) { const s = await q.c.goi('Page.captureScreenshot', { format: 'jpeg', quality: 86 }); if (s && s.data) fs.writeFileSync(path.join(o.giu, 'bat-' + k + '.jpg'), Buffer.from(s.data, 'base64')) } a = p }
      await T.bam(q, false, ...a); const ok = await doi(() => log().includes('nem -> khay'), 5000, 15); await cho(600); kiem('Dua cham qua ca bon hinh thang: cai nao cung bat, tha o khay thi vao khay', da.every(Boolean) && ok && soAnh() === truoc + 1, da.join(' ')); console.log('        ' + (/boc: nem[^\n]*/.exec(log()) || ['khong co dong boc'])[0]); q.c.dong(); continue
    }
    const [dx, dy] = { khay: [0, 1], ghim: [0, -1], canvas: [-1, 0], ai: [1, 0] }[v], e = [b[0] + dx * 420, b[1] + dy * 330]
    await T.di(q, ...b, ...e, 130); const t = Date.now(); await T.bam(q, false, ...e)
    const ok = await doi(() => log().includes('nem -> ' + v), 5000, 15), mat = Date.now() - t; await cho(v === 'canvas' ? 1500 : 700)
    kiem('Nem ' + v + ': luu dung 1 anh, vao khay, toi dung noi', ok && soAnh() === truoc + 1 && /khay them/.test(log()) && !/LOI/.test(log()), 'tu luc tha tay toi luc xong ' + mat + ' ms')
    console.log('        ' + (/boc: nem[^\n]*/.exec(log()) || ['khong co dong boc'])[0])
    if (v === 'ghim') { const [w] = await trang(/pin\/index\.html/); const k = w && await noi(w.webSocketDebuggerUrl), r = k && await hoi(k, '({ x: screenX, y: screenY, w: outerWidth, h: outerHeight })'); kiem('Nem ghim: co cua so ghim that, nam o nua tren man', r && r.y < q.m.h * .3 && r.x >= 0 && r.x + r.w <= q.m.w + 4, r && [r.x, r.y, r.w, r.h].join(' ')); if (k) { await hoi(k, 'window.pin && window.pin.close && window.pin.close()'); k.dong() } }
    if (v === 'canvas') { const [w] = await trang(/canvas\/index\.html/); const k = w && await noi(w.webSocketDebuggerUrl), r = k && await doi(() => hoi(k, 'window.__cv && window.__cv.X.sel.size === 1 && [...window.__cv.X.sel][0]'), 3000), moiNhat = fs.readdirSync(ANH).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort().pop(); kiem('Nem Canvas: Canvas mo ra, chon dung tam vua nem', r === 'o:' + moiNhat, r); if (k) { await hoi(k, 'location.reload()'); await cho(300); const lai = await doi(() => hoi(k, 'window.__cv && window.__cv.X.mucs.length ? 1 + window.__cv.X.sel.size : 0'), 3000); await cho(300); kiem('Nap lai trang Canvas (vd doi ngon ngu): khong nhay ve tam da nem nua', lai && (await hoi(k, 'window.__cv.X.sel.size')) === 0); await hoi(k, 'window.close()'); k.dong() } }
    if (v === 'ai') kiem('Nem AI: ' + (o.moai === '1' ? 'mo trang AI' : 'toi buoc mo trang (bai do khong mo trinh duyet)'), o.moai === '1' ? !/khong mo duoc/.test(log()) : /\[thu\] khong mo https:\/\/claude\.ai/.test(log()))
    q.c.dong()
  }
  kiem('Run-log khong co dong LOI nao', !/LOI/.test(nk()), (/[^\n]*LOI[^\n]*/.exec(nk()) || [''])[0].slice(0, 160))
  // 3. khung that day ra man
  if (o.vet !== '0') {
    const xong = new Promise((r) => trinh.nghe((m) => { if (m.method === 'Tracing.tracingComplete') r() })); await trinh.goi('Tracing.end'); await Promise.race([xong, cho(9000)])
    if (o.giu) { fs.mkdirSync(o.giu, { recursive: true }); fs.writeFileSync(path.join(o.giu, 'vet.json'), JSON.stringify(vet)) }
    const ten = CHON.filter((v) => !/enter|phim/.test(v)), kq = docVet(vet)
    console.log('  Khung THAT len man (tu luc re toi goc giay toi luc man chup dong):')
    kq.forEach((r, i) => console.log('  [do] ' + (ten[i] || '?').padEnd(7) + r.khung + ' khung / ' + r.ms + ' ms · giua ' + r.giua + ' · lon nhat ' + r.lon.join(' ') + ' ms · cham ' + r.cham + (r.cho.length ? ' · o giay ' + r.cho.join(' ') : '')))
    kiem('Hinh ra man deu: moi lan nem duoi 8 % khung cham hon 25 ms, khong khung nao qua 100 ms', kq.length === ten.length && kq.every((r) => r.khung > 60 && r.cham / r.khung < .08 && r.lon[0] <= 100), kq.map((r) => r.cham + '/' + r.khung).join(' '))
  }
  console.log('  [do] do hoa: ' + gpu + ' · man ' + tiLe.v.w + 'x' + tiLe.v.h + ' ti le ' + tiLe.v.d)
  console.log('  [do] mo man chup: ' + [...nk().matchAll(/grab-xong (\d+)ms/g)].map((m) => m[1]).join(' ') + ' ms')
  await tay(`m ${cx} ${cy}`); await don(); console.log('\nTONG: ' + dat + ' dat, ' + truot + ' truot'); process.exit(truot ? 1 : 0)
})().catch((e) => hong(e.stack))
