// Ghep nc.css + nc.js vao Website/AiO ShotSave Web/index.html, giua hai moc NC. Chay lai bao nhieu lan cung duoc.
import { readFileSync as R, writeFileSync as W } from 'node:fs'
const G = new URL('.', import.meta.url), P = new URL('../../AiO%20ShotSave%20Web/index.html', G); let s = R(P, 'utf8'); const crlf = s.includes('\r\n'); s = s.replaceAll('\r\n', '\n')
const doc = (f) => R(new URL(f, G), 'utf8').replaceAll('\r\n', '\n').trimEnd(); new Function(doc('nc.js'))
if (!s.includes('/*NC-CSS*/')) {
  const cat = (a, b, moi) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('khong thay ' + a.slice(0, 40)); s = s.slice(0, i) + moi + s.slice(j + b.length) }
  cat('    <!-- 29/09 NHAP "Rap chieu"', '</div>\n    </template>', '    <!-- 30/12: phan Nam canh thay rap 24 canh. Ban goc: Website/Nhap web ShotSave/nam-canh/. Luoi the #featGrid o tren la duong du phong khi GSAP hong. -->\n    <div id="nam" hidden></div>')
  cat('<script>\n/* ===== 29/09 NHAP "Rap chieu"', '</script>', '<script>\n/*NC-JS*/\n/*NC-JS-HET*/\n</script>')
  const k = s.indexOf('</style>\n'); s = s.slice(0, k) + '/*NC-CSS*/\n/*NC-CSS-HET*/\n' + s.slice(k)
  s = s.replaceAll(/^#features:has\(#rap[^\n]*\n/gm, '')
}
const thay = (a, b, v) => { const i = s.indexOf(a) + a.length, j = s.indexOf(b); if (i < a.length || j < i) throw new Error('moc hong ' + a); s = s.slice(0, i) + '\n' + v + '\n' + s.slice(j) }
thay('/*NC-CSS*/', '/*NC-CSS-HET*/', doc('nc.css')); thay('/*NC-JS*/', '/*NC-JS-HET*/', doc('nc.js'))
W(P, crlf ? s.replaceAll('\n', '\r\n') : s); console.log('da ghep', s.length)
