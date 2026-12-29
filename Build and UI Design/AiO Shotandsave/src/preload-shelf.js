'use strict'
const { contextBridge, ipcRenderer } = require('electron')
const i18n = require('./i18n')

const lang = ipcRenderer.sendSync('i18n:lang') || 'vi'
contextBridge.exposeInMainWorld('i18n', {
  lang,
  t: (key) => i18n.t(lang, key),
  hotkey: ipcRenderer.sendSync('hotkey:display') || '', // phim tat da dinh dang de hien
  khayKieu: ipcRenderer.sendSync('khay:kieu') || 'ngang', // 'ngang' | 'doc'
})

contextBridge.exposeInMainWorld('shelf', {
  onAdd: (cb) => ipcRenderer.on('shelf:add', (_e, item) => cb(item)),
  /** 05/11: bao main da ve xong o anh; main chua nghe thay thi gui lai. */
  daThem: (id) => ipcRenderer.send('shelf:da-them', id),
  onRemove: (cb) => ipcRenderer.on('shelf:removed', (_e, id) => cb(id)),
  onClear: (cb) => ipcRenderer.on('shelf:cleared', () => cb()),
  /** Anh ghim vua duoc VE them -> lam moi thumbnail cua dung o do. */
  onUpdate: (cb) => ipcRenderer.on('shelf:update', (_e, item) => cb(item)),

  /** Ghim lai mot anh trong khay len man hinh. */
  /** o = o anh trong cua so khay (DIP): tam hinh bay tu do len cho ghim. */
  pin: (id, o) => ipcRenderer.send('shelf:pin', id, o || null),
  /** Keo file .png that ra app khac (Premiere/Zalo/Mess). */
  startDrag: (id) => ipcRenderer.send('shelf:start-drag', id),
  /** Bo khoi khay (file tren dia GIU NGUYEN). */
  remove: (id) => ipcRenderer.send('shelf:remove', id),
  clear: () => ipcRenderer.send('shelf:clear'),
  openFolder: () => ipcRenderer.send('shelf:open-folder'),
  openStoryboard: () => ipcRenderer.send('shelf:open-storyboard'),
  chupNgay: () => ipcRenderer.send('chup-ngay'), // 06/11: nut "Chup ngay" o trang trong cua khay
  openVideo: () => ipcRenderer.send('shelf:open-video'), // 01/10 khay video
  openTaiLieu: () => ipcRenderer.send('shelf:open-tai-lieu'), // 06/11 xuat tai lieu tung buoc
  hide: () => ipcRenderer.send('shelf:hide'),

  /* Keo: neo mot lan roi gui delta TUYET DOI tu luc bat dau — khong gui delta
     tung buoc, vi cong don sai so lam khay phinh ra (vap 24/08). */
  dragStart: () => ipcRenderer.send('shelf:drag-start'),
  dragTo: (tongDx, tongDy) => ipcRenderer.send('shelf:drag-to', tongDx, tongDy),
  dragEnd: () => ipcRenderer.send('shelf:drag-end'),

  savePos: () => ipcRenderer.send('shelf:save-pos'),

  /* Doi co bang tay nam goc tren-trai (14/09): cung luat delta TUYET DOI. */
  resizeStart: (goc) => ipcRenderer.send('shelf:resize-start', goc || 'tl'),
  resizeTo: (tongDx, tongDy) => ipcRenderer.send('shelf:resize-to', tongDx, tongDy),
  resizeEnd: () => ipcRenderer.send('shelf:resize-end'),
})
