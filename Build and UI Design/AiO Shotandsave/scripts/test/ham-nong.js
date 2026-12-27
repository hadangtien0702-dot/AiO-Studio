'use strict'
/* Dung chung cho cac trang tu QUAY video mau (28/12/2026): cho bo nen H.264 cua card khoi dong xong roi moi quay that. Khong co buoc nay thi video mau quay
   dau tien thieu ~1 giay khung o dau (do 28/12 tren may nha), bai do bao truot oan. App lam cung viec nay trong src/luong/luong.js (hamNong). */
window.hamNongThu = async () => {
  const mime = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.64001f'].find((t) => MediaRecorder.isTypeSupported(t))
  if (!mime) return
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180
  const cx = cv.getContext('2d'), st = cv.captureStream(30)
  const rec = new MediaRecorder(st, { mimeType: mime })
  let iv = null
  await new Promise((r) => {
    rec.ondataavailable = (e) => { if (e.data && e.data.size) r() }
    rec.onerror = () => r()
    setTimeout(r, 8000)
    rec.start(50)
    let n = 0
    iv = setInterval(() => { cx.fillStyle = n++ & 1 ? '#fff' : '#000'; cx.fillRect(0, 0, 8, 8) }, 16)
  })
  clearInterval(iv)
  if (rec.state !== 'inactive') rec.stop()
  st.getTracks().forEach((t) => t.stop())
}
