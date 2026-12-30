// San khau "boc va nem" tren web dung DUNG ma cua app. App sua mot trong bon file nay thi chay lai:
//   node "Website/Nhap web ShotSave/boc-nem/chep.mjs"        chep sang web
//   node "Website/Nhap web ShotSave/boc-nem/chep.mjs" kiem   chi so, lech thi ma thoat 1
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const G = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), APP = join(G, 'Build and UI Design', 'AiO Shotandsave'), WEB = join(G, 'Website', 'AiO ShotSave Web', 'boc')
const kiem = process.argv[2] === 'kiem', lf = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
let lech = 0
for (const [a, b] of [['src/overlay/boc-nem.js', 'boc-nem.js'], ['src/overlay/boc-nem.css', 'boc-nem.css'], ['src/xep-ghim.js', 'xep-ghim.js'], ['assets/phim.css', 'phim.css']]) {
  const n = lf(join(APP, a)); let c = ''; try { c = lf(join(WEB, b)) } catch { /* chua co */ }
  if (n === c) { console.log('khop  ' + b); continue }
  lech++; if (kiem) console.log('LECH  ' + b); else { writeFileSync(join(WEB, b), n); console.log('chep  ' + b) }
}
process.exit(kiem && lech ? 1 : 0)
