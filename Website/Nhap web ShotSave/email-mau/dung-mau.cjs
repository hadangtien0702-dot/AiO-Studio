// Dung ban xem thu cua thu cam on: lay mau that trong Website/AiO ShotSave Web/email, doi hero tinh -> GIF dong, dien du lieu MAU GIA.
const fs = require('fs'), path = require('path')
const goc = path.join(__dirname, '..', '..', 'AiO ShotSave Web', 'email')
const mau = { vi: { khach: 'khach.thu@example.com', gia: '$14.99', ngay: '16/10/2026' }, en: { khach: 'test.customer@example.com', gia: '$14.99', ngay: 'Oct 16, 2026' } }
for (const ng of ['vi', 'en']) {
  let h = fs.readFileSync(path.join(goc, 'cam-on-mua.' + ng + '.html'), 'utf8')
  h = h.split('{{asset_base}}').join('.')
  h = h.replace('./hero.png', './hero-anim.gif')
  const d = mau[ng]
  h = h.split('{{license_key}}').join('AIOSS-7K2P-9QM4-X8TD-3WNB')   // ma MAU, khong phai ma that
  h = h.split('{{customer_email}}').join(d.khach).split('{{price}}').join(d.gia).split('{{order_date}}').join(d.ngay).split('{{order_id}}').join('MAU-0001')
  h = h.split('{{download_win}}').join('#').split('{{download_mac}}').join('#')
  fs.writeFileSync(path.join(__dirname, 'cam-on-mua.' + ng + '.mau.html'), h)
  console.log(ng, h.includes('hero-anim.gif'), (h.match(/\{\{[a-z_]+\}\}/g) || []).length + ' o trong con lai')
}
