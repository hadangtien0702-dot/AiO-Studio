const fs = require('fs')
let h = fs.readFileSync('hero-anim.html', 'utf8')
if (!h.includes('#dark')) {
  h = h.replace('render(0);\n</script>', "if (location.hash === '#dark') {\n  $('s').style.background = '#000';\n  $('frame').style.boxShadow = 'none';\n}\nrender(0);\n</script>")
  fs.writeFileSync('hero-anim.html', h)
}
const shots = []
for (let k = 0; k < 63; k++) {
  const t = +(k / 12.5).toFixed(3)
  shots.push({ out: 'd-' + String(k).padStart(2, '0') + '.png', w: 560, h: 340, dpr: 1.705, js: 'render(' + t + ')', wait: 30, clip: '#s' })
}
fs.writeFileSync('shots-dark.json', JSON.stringify(shots))
console.log('ok', h.includes("#dark"))
