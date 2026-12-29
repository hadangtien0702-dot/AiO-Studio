'use strict'
const { contextBridge, ipcRenderer, nativeImage } = require('electron')
const i18n = require('./i18n')

const lang = ipcRenderer.sendSync('i18n:lang') || 'vi'
contextBridge.exposeInMainWorld('i18n', { lang, t: (key) => i18n.t(lang, key) })

/* 29/12 HINH THU NHO MA VAN SAC (anh: "khi scale thi do phan giai no khong thay doi... dung mot cai thuat toan nao do"): trang giu
   anh GOC, moi lan doi co thi lay anh goc thu / phong thang toi dung so diem man bang Lanczos (nativeImage 'best'), khong thu chong
   tu ban da thu. Tra diem RGBA cho trang ve len canvas. */
let gocNet = null
contextBridge.exposeInMainWorld('pinNet', {
  co: () => !!gocNet,
  nha: () => { gocNet = null }, // tha bo nho khi tam ghim nam yen (anh 4K = 33 MB); lan doi co sau trang goi dat() lai
  dat: (url) => { try { gocNet = nativeImage.createFromDataURL(url) } catch (e) { gocNet = null } return !!gocNet && !gocNet.isEmpty() },
  ve: (w, h) => {
    if (!gocNet || gocNet.isEmpty() || !(w >= 1 && h >= 1)) return null
    const a = gocNet.resize({ width: w, height: h, quality: 'best' }), co = a.getSize(), b = a.toBitmap()
    if (co.width !== w || co.height !== h || b.length !== w * h * 4) return null
    for (let i = 0; i < b.length; i += 4) { // BGRA nhan san alpha -> RGBA thuong
      const x = b[i], m = b[i + 3]
      if (m === 255 || m === 0) { b[i] = b[i + 2]; b[i + 2] = x } else { b[i] = Math.min(255, b[i + 2] * 255 / m); b[i + 1] = Math.min(255, b[i + 1] * 255 / m); b[i + 2] = Math.min(255, x * 255 / m) }
    }
    return b
  },
})

contextBridge.exposeInMainWorld('pin', {
  /** Nhan anh da crop + padding + kich thuoc DIP. */
  onData: (cb) => ipcRenderer.on('pin:data', (_e, data) => cb(data)),
  copy: () => ipcRenderer.send('pin:copy'),
  close: () => ipcRenderer.send('pin:close'),
  /** 05/11: mo cua so Lam dep anh voi anh dang ghim (luu FILE MOI, khong ghi de). */
  lamDep: () => ipcRenderer.send('pin:lam-dep'),
  /** Keo file .png that ra app khac (Premiere/Zalo/Mess). */
  startDrag: () => ipcRenderer.send('pin:start-drag'),
  /** Da ve khung/mui ten -> ghi de file + cap nhat thumbnail khay. */
  saveEdit: (dataUrl, chep, lop, ban) => ipcRenderer.send('pin:save-edit', dataUrl, chep, lop, ban),
  /** 06/11 Lop sua: cac net da ve + anh sach cua anh nay (null neu khong co). Xoa = go ban sach khoi may. */
  lopDoc: () => ipcRenderer.invoke('pin:lop-doc'),
  lopXoa: () => ipcRenderer.invoke('pin:lop-xoa'),
  /** 06/11 Cat bo khuc giua: doi kich thuoc (DIP) cua so anh ghim. */
  doiCo: (w, h) => ipcRenderer.send('pin:doi-co', w, h),
  /** 06/11 Cong tac kieu ve tay (nho vao cau hinh). */
  datKieuTay: (bat) => ipcRenderer.send('ve:dat-tay', !!bat),
  setOpacity: (v) => ipcRenderer.send('pin:opacity', v),
  /** 29/12 To / nho: nhan he so (fx, fy = diem duoi con tro, 0..1) · ve co mac dinh · nam goc keo (gui TONG do lech). */
  coLan: (heSo, fx, fy) => ipcRenderer.send('pin:co-lan', heSo, fx, fy),
  coMacDinh: () => ipcRenderer.send('pin:co-mac-dinh'),
  coBat: (goc) => ipcRenderer.send('pin:co-bat', goc),
  coKeo: (dx, dy) => ipcRenderer.send('pin:co-keo', dx, dy),
  coXong: () => ipcRenderer.send('pin:co-xong'),
  /** Vao ve tren tam nho: cua so phong ra co that; thoat ve: tra ve co hien (w, h bo trong = giu nguyen co cu). */
  moVe: (w, h) => ipcRenderer.send('pin:mo-ve', w, h),
  dongVe: (w, h) => ipcRenderer.send('pin:dong-ve', w, h),
  sanSang: () => ipcRenderer.send('pin:san-sang'),
  onHien: (cb) => ipcRenderer.on('pin:hien', () => cb()),
  onDangCo: (cb) => ipcRenderer.on('pin:dang-co', (_e, d) => cb(d)),
  onCo: (cb) => ipcRenderer.on('pin:co', (_e, d) => cb(d)),
  onNhacCo: (cb) => ipcRenderer.on('pin:nhac-co', (_e, d) => cb(d)),
  /** 05/11 Che thong minh: doc chu CA ANH ghim kem toa do tung tu / dong (pixel anh that). */
  ocrTu: (nen) => ipcRenderer.invoke('pin:ocr-tu', typeof nen === 'string' ? nen : null),
  /* Keo: neo mot lan roi gui delta TUYET DOI (xem preload-shelf.js). */
  dragStart: () => ipcRenderer.send('pin:drag-start'),
  dragTo: (tongDx, tongDy) => ipcRenderer.send('pin:drag-to', tongDx, tongDy),
  dragEnd: () => ipcRenderer.send('pin:drag-end'),
  /** 14/09: nhat ky chan doan che do ve (anh Tien: khong ve duoc tren anh ghim, chua tai lap). */
  log: (m) => ipcRenderer.send('pin:log', String(m)),
  /** Cap nhat cau hinh khi dang mo: { lamMoKieu }. */
  onUpdateConfig: (cb) => ipcRenderer.on('pin:update-config', (_e, d) => cb(d)),
})
