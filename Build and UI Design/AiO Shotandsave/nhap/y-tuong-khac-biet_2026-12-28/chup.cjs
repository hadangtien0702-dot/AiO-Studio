'use strict'
/* chup lien khung ban dung y tuong, cua so offscreen. node chup.cjs <ra> <rong> <fps> <giay> <id san> [batdau] */
const path = require('path'), fs = require('fs')
const EL = 'D:/Production/AiO Studio/Build and UI Design/AiO Shotandsave/node_modules/electron'
if (!process.versions.electron) {
  const env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE
  const r = require('child_process').spawnSync(require(EL), [__filename, ...process.argv.slice(2)], { env, stdio: 'inherit', timeout: 170000 }); process.exit(r.status || 0)
}
process.stdout.on('error', () => {})
const { app, BrowserWindow } = require('electron')
process.on('uncaughtException', (e) => { console.log('LOI ' + e.stack); app.exit(1) })
const [RA, RONG, FPS, GIAY, SAN, BD] = process.argv.slice(2).filter((x) => !x.startsWith('--'))
app.setPath('userData', path.join(app.getPath('temp'), 'aio-yt-' + process.pid))
app.whenReady().then(async () => {
  fs.mkdirSync(RA, { recursive: true })
  const w = new BrowserWindow({ width: +RONG, height: 1300, show: false, frame: false, backgroundColor: '#0b0b0c', webPreferences: { offscreen: true, backgroundThrottling: false } })
  w.webContents.setFrameRate(60)
  w.webContents.on('console-message', (e, l, m) => console.log('[trang] ' + (m || e.message)))
  await w.loadFile(path.join(__dirname, 'xem.html')); await w.webContents.insertCSS(':root{--font-sans:Inter,system-ui;--foreground:#f5f5f7;--muted-foreground:#a1a1aa}body{padding:0}')
  await new Promise((r) => setTimeout(r, 900))
  await w.webContents.executeJavaScript(`document.getElementById('${SAN}').scrollIntoView({block:'start'})`); await new Promise((r) => setTimeout(r, 200))
  const hop = await w.webContents.executeJavaScript(`(()=>{const r=document.getElementById('${SAN}').getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}})()`)
  await new Promise((r) => setTimeout(r, (+BD || 0) * 1000))
  const t0 = Date.now(); let n = 0; const moc = []
  while (Date.now() - t0 < +GIAY * 1000) {
    const den = t0 + n * 1000 / +FPS, d = den - Date.now(); if (d > 0) await new Promise((r) => setTimeout(r, d))
    const i = await w.webContents.capturePage(hop); fs.writeFileSync(path.join(RA, String(n).padStart(4, '0') + '.jpg'), i.toJPEG(88)); moc.push(Date.now() - t0); n++
  }
  console.log(n + ' khung, ' + JSON.stringify(hop)); app.exit(0)
})
