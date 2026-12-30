const { chromium } = require('C:/Users/hadan/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core')
const U = process.argv[2] || 'http://127.0.0.1:8138/index.html'
let dat = 0, hong = 0; const t = (n, ok, ct) => { if (ok) dat++; else { hong++; console.log('HONG', n, JSON.stringify(ct)) } }
;(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const mot = async ([w, h, ng, nen, giam]) => {
    const ten = [w, ng, nen, giam ? 'giam' : ''].join('-'), c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: nen, reducedMotion: giam ? 'reduce' : 'no-preference', locale: ng === 'vi' ? 'vi-VN' : 'en-US', hasTouch: w < 700, isMobile: w < 700 }), g = await c.newPage(), loi = []
    g.on('pageerror', (e) => loi.push(String(e).slice(0, 200))); g.on('console', (m) => { if (m.type() === 'error') loi.push(m.text().slice(0, 200)) }); g.on('requestfailed', (r) => loi.push('rot ' + r.url().slice(0, 120)))
    await g.goto(U); await g.waitForTimeout(1200)
    t(ten + ' iframe chua nap luc mo trang', !(await g.$('#bnSan iframe')) || w < 700)
    for (const id of ['why', 'peel', 'features', 'shelf', 'resize', 'canvas', 'settings', 'pricing', 'faq']) {
      await g.evaluate((x) => { const e = document.getElementById(x); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 64, behavior: 'instant' }) }, id); await g.waitForTimeout(id === 'peel' ? 2600 : id === 'settings' ? 1800 : 700)
      const tr = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth); t(ten + ' ' + id + ' khong tran ngang', tr <= 0, tr)
      if (id === 'peel') {
        const f = g.frames().find((x) => x.url().includes('/boc/')); t(ten + ' iframe nap', !!f); if (!f) continue
        const o = await f.evaluate(() => ({ san: !!window.ssBoc, ng: document.documentElement.lang, w: innerWidth, h: innerHeight, chu: document.querySelector('[data-i18n="overlay.bocKhay"]').textContent })); t(ten + ' dung ngon ngu', o.ng === ng && o.san, o)
        const k = await g.evaluate(() => { const s = document.getElementById('bnSan'), r = s.getBoundingClientRect(), i = s.firstElementChild.getBoundingClientRect(); return [r.width - i.width, r.height - i.height].map(Math.round) }); t(ten + ' iframe phu kin khung', Math.abs(k[0]) <= 1 && Math.abs(k[1]) <= 1, k)
        await g.screenshot({ path: `${__dirname}/t-peel-${ten}.png` })
      }
      if (id === 'settings') {
        const cat = await g.evaluate(() => [...document.querySelectorAll('#stWin .st-nhan,#stWin .st-seg i,#stWin .st-nut,#stWin .st-nhom-ten,#stWin .st-hieu b')].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1) && getComputedStyle(e).display !== 'inline').map((e) => e.textContent)); t(ten + ' Cai dat: chu khong cat', !cat.length, cat)
        const ra = await g.evaluate(() => { const W = document.getElementById('stWin').getBoundingClientRect(); return [...document.querySelectorAll('#stWin .st-hang > *, #stWin .st-phai > *')].filter((e) => e.offsetParent).map((e) => [e.className, Math.round(e.getBoundingClientRect().right - W.right)]).filter((x) => x[1] > -6) }); t(ten + ' Cai dat: khong gi thoi ra ngoai cua so', !ra.length, ra)
        await g.locator('#stVisual').screenshot({ path: `${__dirname}/t-set-${ten}.png` })
      }
    }
    if (w === 1366 && !giam) { // doi ngon ngu: iframe doi theo
      const kh = ng === 'vi' ? 'en' : 'vi'; await g.evaluate((l) => document.querySelector(`.lang button[data-lang=${l}]`).click(), kh); await g.waitForTimeout(300); const f = g.frames().find((x) => x.url().includes('/boc/')); t(ten + ' doi ngon ngu thi san khau doi theo', await f.evaluate(() => document.documentElement.lang) === kh)
      const sot = await g.evaluate(() => [...document.querySelectorAll('[data-i],[data-i-html]')].filter((e) => !e.textContent.trim()).map((e) => e.dataset.i || e.dataset.iHtml)); t(ten + ' khong khoa chu rong', !sot.length, sot)
    }
    t(ten + ' 0 loi', !loi.length, [...new Set(loi)]); await c.close()
  }
  await Promise.all([[1366, 768, 'vi', 'light'], [1366, 768, 'en', 'dark'], [1920, 1000, 'en', 'light'], [768, 1024, 'vi', 'light'], [390, 844, 'vi', 'light'], [320, 640, 'en', 'dark'], [1024, 700, 'en', 'light', true]].map((x) => mot(x).catch((e) => { hong++; console.log('VO', x.join('-'), String(e).slice(0, 300)) })))
  await b.close(); console.log('dat', dat, 'hong', hong)
})()
