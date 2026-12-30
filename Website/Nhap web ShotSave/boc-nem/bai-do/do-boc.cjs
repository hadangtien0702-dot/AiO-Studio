const { chromium } = require('C:/Users/hadan/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core')
const RA = __dirname, U = 'http://127.0.0.1:8138/boc/index.html'
let dat = 0, hong = 0; const t = (n, ok, ct) => { if (ok) dat++; else { hong++; console.log('HONG', n, JSON.stringify(ct)) } }
;(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const mot = async (ten, w, h, giam) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: giam ? 'reduce' : 'no-preference', locale: 'en-US' }), g = await c.newPage(), loi = []
    g.on('pageerror', (e) => loi.push(String(e).slice(0, 200))); await g.goto(U); await g.waitForFunction(() => window.ssBoc && ssBoc.san(), null, { timeout: 9000 }); await g.waitForTimeout(500)
    const goc = async () => { const r = await g.locator('#boc-goc').boundingBox(); return [r.x + r.width * .6, r.y + r.height * .6] }
    const nem = async (x, y, shot) => { await g.waitForFunction(() => ssBoc.san() && !document.getElementById('boc-goc').hidden, null, { timeout: 12000 }); await g.waitForTimeout(350); const [a, d] = await goc(); await g.mouse.move(a, d); await g.mouse.down(); await g.mouse.move(w * .5, h * .5, { steps: 14 }); await g.waitForTimeout(260); if (shot) await g.screenshot({ path: `${RA}/boc-${ten}-cam.png` }); await g.mouse.move(x, y, { steps: 18 }); await g.waitForTimeout(260); if (shot) await g.screenshot({ path: `${RA}/boc-${ten}-bat.png` }); await g.mouse.up() }
    // cham vao de tat tu dien
    await g.mouse.click(5, 5)
    if (ten === 'to') await g.screenshot({ path: `${RA}/boc-${ten}-0.png` })
    const may = await g.evaluate(() => ssBoc.B._may()); console.log(ten, 've bang', may)
    const d0 = await g.evaluate(() => ssBoc.dem())
    await nem(w * .5, h * .05, true); await g.waitForTimeout(700); t(ten + ' len = ghim', await g.evaluate(() => ssBoc.ghim.length) === 1)
    await nem(w * .5, h * .05); await g.waitForTimeout(900)
    const o = await g.evaluate(() => ssBoc.ghim.map((x) => { const r = x.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round) }))
    t(ten + ' hai tam xep cot, sat goc phai', o.length === 2 && Math.abs(o[0][2] - (w - 16)) <= 1 && o[1][1] === o[0][3] + 12, o)
    await g.mouse.move((o[0][0] + o[0][2]) / 2, (o[0][1] + o[0][3]) / 2); for (let i = 0; i < 4; i++) { await g.mouse.wheel(0, -100); await g.waitForTimeout(60) } await g.waitForTimeout(500)
    const p = await g.evaluate(() => ssBoc.ghim.map((x) => { const r = x.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round) }))
    t(ten + ' lan chuot = to len, tam duoi xich theo', p[0][3] - p[0][1] > o[0][3] - o[0][1] && (p[1][1] === p[0][3] + 12 || p[1][2] === p[0][0] - 12), [o, p]); await g.screenshot({ path: `${RA}/boc-${ten}-ghim.png` })
    await nem(w * .5, h * .96); await g.waitForTimeout(1100); t(ten + ' xuong = khay hien, dem tang', await g.evaluate(() => document.getElementById('khay').classList.contains('hien')) && await g.evaluate(() => ssBoc.dem()) === d0 + 3); await g.screenshot({ path: `${RA}/boc-${ten}-khay.png` })
    await nem(w * .04, h * .5); await g.waitForTimeout(1300); t(ten + ' trai = Canvas', await g.evaluate(() => document.getElementById('bang').classList.contains('hien'))); await g.screenshot({ path: `${RA}/boc-${ten}-canvas.png` })
    await nem(w * .96, h * .5); await g.waitForTimeout(giam ? 2400 : 3600); t(ten + ' phai = AI', await g.evaluate(() => document.getElementById('ai').classList.contains('hien'))); await g.screenshot({ path: `${RA}/boc-${ten}-ai.png` })
    // tha giua man = dan lai
    await g.waitForFunction(() => ssBoc.san(), null, { timeout: 12000 }); await g.waitForTimeout(400); const n0 = await g.evaluate(() => ssBoc.dem()); const [a, d] = await goc(); await g.mouse.move(a, d); await g.mouse.down(); await g.mouse.move(w * .5, h * .5, { steps: 12 }); await g.waitForTimeout(300); await g.mouse.up(); await g.waitForTimeout(700)
    t(ten + ' tha giua man = dan lai', await g.evaluate(() => ssBoc.san() && !document.getElementById('boc-goc').hidden) && n0 === await g.evaluate(() => ssBoc.dem()))
    await g.keyboard.press('ArrowDown'); await g.waitForTimeout(1200); t(ten + ' phim mui ten', await g.evaluate(() => ssBoc.dem()) === n0 + 1)
    t(ten + ' 0 loi', !loi.length, loi); await c.close()
  }
  const tuDien = async () => { const c = await b.newContext({ viewport: { width: 1120, height: 640 }, reducedMotion: 'no-preference' }), g = await c.newPage(), loi = []; g.on('pageerror', (e) => loi.push(String(e).slice(0, 200))); await g.goto(U)
    const thay = new Set(), t0 = Date.now(); while (Date.now() - t0 < 48000) { for (const k of await g.evaluate(() => [ssBoc.ghim.length && 'ghim', document.querySelector('#khay.hien') && 'khay', document.querySelector('#bang.hien') && 'canvas', document.querySelector('#ai.hien') && 'ai', 'b' + ssBoc.buoc()].filter(Boolean))) thay.add(k); if (thay.has('ai') && thay.has('b7')) break; await g.waitForTimeout(250) }
    t('tu dien di du bon noi + lan chuot', ['ghim', 'khay', 'canvas', 'ai', 'b7'].every((k) => thay.has(k)) && !loi.length, [[...thay], loi]); await c.close() }
  await Promise.all([mot('to', 1120, 640), mot('nho', 640, 820), mot('giam', 1000, 600, true), tuDien()].map((p) => p.catch((e) => { hong++; console.log('VO', String(e).slice(0, 500)) })))
  await b.close(); console.log('dat', dat, 'hong', hong)
})()
