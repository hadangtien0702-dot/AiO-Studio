// Ban 2 kieu Apple: the hero DEN tran mep (chu 56px, hinh dong nen den cham sat mep), cac the trang phia duoi giu nguyen.
// Doc ban .mau.html (da dien du lieu mau gia), thay khoi "the chinh", gop anh thanh 1 file xem duoc.
const fs = require('fs'), path = require('path')
const dataUri = f => 'data:image/' + path.extname(f).slice(1) + ';base64,' + fs.readFileSync(path.join(__dirname, f)).toString('base64')
for (const ng of ['vi', 'en']) {
  let h = fs.readFileSync(path.join(__dirname, 'cam-on-mua.' + ng + '.mau.html'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))
  const re = /  <!-- thẻ chính -->[\s\S]*?<\/td><\/tr>\n\n(?=  <tr><td style="height:14px)/
  const khoi = h.match(re)[0]
  const lay = (r) => (khoi.match(r) || [])[1]
  const eyebrow = lay(/<p style="margin:0 0 10px 0;font-size:14px[^>]*>([^<]+)<\/p>/)
  const h1 = lay(/<h1[^>]*>([^<]+)<\/h1>/)
  const sub = lay(/max-width:420px[^>]*>([^<]*(?:&amp;[^<]*)*)<\/p>/)
  const nutWin = lay(/text-decoration:none;">([^<]+)<\/a>\n/) || lay(/color:#ffffff;text-decoration:none;">([^<]+)<\/a>/)
  const nutMac = lay(/color:#b8501a;text-decoration:none;">([^<]+)<\/a>/)
  const alt = lay(/alt="([^"]+)"/)
  if (!eyebrow || !h1 || !sub || !nutWin || !nutMac) throw new Error(ng + ': khong tach duoc chu: ' + JSON.stringify({ eyebrow, h1, sub, nutWin, nutMac }))
  const moi =
`  <!-- thẻ hero tối (kiểu Apple) -->
  <tr><td class="the" align="center" style="background:#000000;border-radius:24px 24px 0 0;padding:52px 40px 34px 40px;">
    <p style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:#ff8a4c;">${eyebrow}</p>
    <h1 class="to" style="margin:0 0 14px 0;font-size:56px;line-height:1.05;font-weight:700;letter-spacing:-.025em;color:#f5f5f7;">${h1}</h1>
    <p style="margin:0 auto 28px auto;max-width:440px;font-size:19px;line-height:1.45;color:#a1a1a6;">${sub}</p>
    <a href="#" style="display:inline-block;background:#F86820;border-radius:980px;padding:13px 28px;font-size:17px;font-weight:700;color:#ffffff;text-decoration:none;">${nutWin}</a>
    <p style="margin:16px 0 0 0;font-size:17px;"><a href="#" style="color:#ff9a63;text-decoration:none;">${nutMac}</a></p>
  </td></tr>
  <tr><td style="background:#000000;border-radius:0 0 24px 24px;padding:0;line-height:0;font-size:0;">
    <img src="./hero-anim-dark.gif" width="600" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:0 0 24px 24px;">
  </td></tr>

`
  h = h.replace(re, moi)
  h = h.replace('.to{font-size:34px!important}', '.to{font-size:40px!important}')
  h = h.replace(/src="\.\/([a-z-]+\.(png|gif))"/g, (m, f) => 'src="' + dataUri(f) + '"')
  fs.writeFileSync(path.join(__dirname, 'xem-thu-v2-' + ng + '.html'), h)
  console.log(ng, 'ok', Math.round(h.length / 1024) + ' KB', '| chu:', h1, '|', nutWin, '|', nutMac, '| anh ngoai:', (h.match(/src="\.\//g) || []).length)
}
