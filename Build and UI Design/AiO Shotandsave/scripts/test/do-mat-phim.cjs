'use strict'
/* DO AO MOI "MAT PHIM" cua moi cua so (28/12/2026) — npm run test:matphim. Chay AN (cua so offscreen), khoang 20 giay.
   Nap that 9 cua so + 5 the nho, tieng Viet va tieng Anh, co mac dinh va co nho nhat; moi trang thai do 6 dieu (xem mat-phim-trang.js):
   thu dang an khong loi ra · chu khong bi cat · khong ra ngoai cua so · nut khong de nhau · du tuong phan · trang khong cuon ngang.
   DOI CHUNG: ba cach lam hong co y (bo co che an, chu gian rong, chu mau toi) phai bi bat.
   Can anh mau: thu muc co >= 3 file .jpg (AIO_ANH_MAU), khong co thi tu ve ba anh. */
const path = require('path'), fs = require('fs'), os = require('os')
const { spawn, spawnSync } = require('child_process')
const TAM = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-matphim-'))
let ANH = process.env.AIO_ANH_MAU
if (!ANH) {
  ANH = path.join(TAM, 'anh'); fs.mkdirSync(ANH)
  const ma = `const{app,nativeImage}=require('electron');app.whenReady().then(()=>{const fs=require('fs');for(let k=0;k<4;k++){const w=960,h=540,b=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;b[i]=(x>>2)+k*40;b[i+1]=(y>>1)+k*20;b[i+2]=200-(x>>3);b[i+3]=255}fs.writeFileSync(${JSON.stringify(ANH)}+'/m'+k+'.jpg',nativeImage.createFromBitmap(b,{width:w,height:h}).toJPEG(80))}app.exit(0)})`
  fs.writeFileSync(path.join(TAM, 've.cjs'), ma)
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  spawnSync(require('electron'), [path.join(TAM, 've.cjs')], { env, timeout: 40000 })
}
const chay = (...ts) => new Promise((xong) => {
  const p = spawn(process.execPath, [path.join(__dirname, 'chup-moi-cua-so.cjs'), path.join(TAM, 'ra'), ANH, 'do=1', 'sf=1', ...ts], { stdio: ['ignore', 'pipe', 'pipe'] })
  let ra = ''
  p.stdout.on('data', (d) => { ra += d }); p.stderr.on('data', (d) => { ra += d })
  p.on('close', () => xong({ ds: ra.split(/\r?\n/).filter((l) => l.startsWith('DO=')).map((l) => JSON.parse(l.slice(3))), loi: ra.split(/\r?\n/).filter((l) => l.startsWith('LOI')) }))
})
const coVideo = fs.readdirSync(ANH).some((f) => /\.mp4$/i.test(f)) // khong co .mp4 mau thi bo qua man Sua video (bai test:suavideoui do rieng)
let dat = 0, truot = 0
const kiem = (t, ok, ct) => { ok ? dat++ : truot++; console.log((ok ? '  DAT   ' : '  TRUOT ') + t + (ok || !ct ? '' : '\n          ' + ct)) }
const TEN = { an: 'thu dang an khong loi ra', cat: 'chu khong bi cat', ngoai: 'khong ra ngoai cua so', de: 'nut khong de len nhau', mo: 'du tuong phan', tran: 'khong cuon ngang' }

;(async () => {
  // moi tien trinh Electron mot nhom cua so, chay cung luc: ~20 giay thay vi ~2 phut
  const NHOM = ['chi=chup,ghim,khay', 'chi=caidat,lamdep,suavideo', 'chi=timanh,tailieu,nho'], viec = []
  for (const lang of ['vi', 'en']) {
    viec.push({ lang, co: 'thuong', can: 21, p: Promise.all(NHOM.map((n) => chay('lang=' + lang, n))) })
    viec.push({ lang, co: 'nho', can: 3, p: Promise.all([chay('lang=' + lang, 'co=nho', 'chi=lamdep,suavideo,timanh,tailieu')]) })
  }
  const doiChung = [['an', 'an', 'caidat'], ['chu', 'cat', 'lamdep'], ['mau', 'mo', 'caidat']].map(([hong, ma, chi]) => ({ hong, ma, p: chay('hong=' + hong, 'chi=' + chi, 'co=nho') }))
  for (const v of viec) {
    const ks = await v.p, ds = ks.flatMap((k) => k.ds), loi = ks.flatMap((k) => k.loi)
    console.log('\n== ' + v.lang.toUpperCase() + ', co ' + (v.co === 'nho' ? 'nho nhat' : 'mac dinh') + ': ' + ds.length + ' man ==')
    kiem('mo du cac cua so, khong loi', loi.length === 0 && ds.length >= v.can - (coVideo ? 0 : 1), loi.join(' | ') + ' so man ' + ds.length)
    for (const [ma, t] of Object.entries(TEN)) {
      const xau = ds.filter((d) => d.kq.loi[ma].length)
      kiem(t, ds.length > 0 && xau.length === 0, xau.map((d) => d.ten + ': ' + [...new Set(d.kq.loi[ma])].slice(0, 6).join(' · ')).join('\n          '))
    }
  }
  console.log('\n== DOI CHUNG (lam hong co y, bai do phai bat) ==')
  for (const d of doiChung) {
    const k = await d.p, n = k.ds.reduce((s, x) => s + x.kq.loi[d.ma].length + (d.ma === 'cat' ? x.kq.loi.ngoai.length + x.kq.loi.de.length : 0), 0)
    kiem('lam hong "' + d.hong + '" -> bat duoc ' + n + ' cho', n > 0)
  }
  try { fs.rmSync(TAM, { recursive: true, force: true }) } catch (e) {}
  console.log('\n' + (truot ? 'CO MUC TRUOT' : 'TAT CA DAT') + ' (' + dat + '/' + (dat + truot) + ')')
  process.exit(truot ? 1 : 0)
})()
