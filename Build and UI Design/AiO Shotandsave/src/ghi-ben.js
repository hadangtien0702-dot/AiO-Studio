'use strict'

/* GHI BEN: file tam -> ep xuong dia (fsync) -> doi ten.
   Vi sao (06/11/2026, do tren may nha): may sap nguon 4 lan trong 2 tuan; `ban-quyen.json` thanh 325 byte TOAN SO 0, app ve dung thu.
   Chi tmp + rename thi ten file moi len dia truoc, noi dung con nam trong bo dem: mat dien la file dung co ma rong ruot.
   Dung cho file nho ma mat la dau (ban quyen, cau hinh, so video, bo cuc Canvas) va anh bi ghi de. KHONG dung cho anh moi chup:
   fsync chan luong chinh, va anh moi mat thi mat dung tam do, khong dung vao anh cu. */
function ghiBen(file, duLieu, fs = require('fs')) {
  const tam = file + '.tmp'
  const fd = fs.openSync(tam, 'w')
  try {
    try {
      fs.writeFileSync(fd, duLieu)
      fs.fsyncSync(fd)
    } finally {
      fs.closeSync(fd)
    }
    fs.renameSync(tam, file)
  } catch (e) {
    try { fs.unlinkSync(tam) } catch (e2) {} // file tam do chinh lan goi nay tao: dia day thi dung de rac lai
    throw e
  }
}

/* GHI HET mot buffer vao fd dang mo (28/12). viTri = null: noi vao cho dang dung; so: ghi tu vi tri do. `fs.writeSync` duoc phep ghi IT HON
   so byte xin ma khong nem loi: goi mot lan roi cong ca buffer vao bo dem la video / GIF thieu mot khuc o giua ma app bao xong. Khong tien
   them duoc -> nem loi. */
function ghiHet(fd, buf, viTri = null, fs = require('fs')) {
  let da = 0
  while (da < buf.length) {
    const n = fs.writeSync(fd, buf, da, buf.length - da, viTri === null ? null : viTri + da)
    if (!(n > 0)) throw Object.assign(new Error('ghi thieu: ' + da + '/' + buf.length + ' byte'), { code: 'EGHITHIEU' })
    da += n
  }
  return da
}

/* Dua file tam vao mot ten MOI, khong bao gio de len file da co (28/12). Lien ket cung tu choi ten da ton tai NGAY trong mot buoc cua he thong, khac voi
   "hoi co chua roi doi ten" (hai buoc: file khac chen vao giua la bi de). O dia khong co lien ket cung (exFAT, o mang) thi danh hoi roi doi ten. Nem loi. */
function chotTenMoi(tam, dich, fs = require('fs')) {
  const daCo = () => Object.assign(new Error('file dich da ton tai (khong de len): ' + dich), { code: 'EEXIST' })
  try { fs.linkSync(tam, dich) } catch (e) {
    if ((e && e.code === 'EEXIST') || fs.existsSync(dich)) throw daCo()
    fs.renameSync(tam, dich)
    return
  }
  try { fs.unlinkSync(tam) } catch (e) {}
}

module.exports = { ghiBen, ghiHet, chotTenMoi }
