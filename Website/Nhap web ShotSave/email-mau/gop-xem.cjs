// Gop thu mau + anh thanh MOT file HTML tu chua (anh nhung base64) de mo la xem duoc, hinh dong chay that.
const fs = require('fs'), path = require('path')
for (const ng of ['vi', 'en']) {
  let h = fs.readFileSync(path.join(__dirname, 'cam-on-mua.' + ng + '.mau.html'), 'utf8')
  h = h.replace(/src="\.\/([a-z-]+\.(png|gif))"/g, (m, f, ext) => 'src="data:image/' + ext + ';base64,' + fs.readFileSync(path.join(__dirname, f)).toString('base64') + '"')
  fs.writeFileSync(path.join(__dirname, 'xem-thu-' + ng + '.html'), h)
  console.log(ng, Math.round(h.length / 1024) + ' KB', 'con anh ngoai:', (h.match(/src="\.\//g) || []).length)
}
