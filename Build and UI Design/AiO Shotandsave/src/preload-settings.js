'use strict'
const { contextBridge, ipcRenderer } = require('electron')
const i18n = require('./i18n')

const lang = ipcRenderer.sendSync('i18n:lang') || 'vi'

contextBridge.exposeInMainWorld('i18n', {
  lang,
  t: (key) => i18n.t(lang, key),
})

contextBridge.exposeInMainWorld('settings', {
  /** Lay phim tat hien tai + co phai Mac + thu muc luu + ngon ngu. */
  get: () => ipcRenderer.invoke('settings:get'),
  /** Doi phim tat. Tra { ok, hotkey } — that bai giu phim cu. */
  setHotkey: (accel) => ipcRenderer.invoke('settings:set-hotkey', accel),
  /** Ve phim tat mac dinh. */
  reset: () => ipcRenderer.invoke('settings:reset'),
  /** Chon thu muc luu anh (mo hop thoai). Tra { folder, huy? }. */
  pickFolder: () => ipcRenderer.invoke('settings:pick-folder'),
  /** Mo thu muc luu anh hien tai trong Explorer. */
  openFolder: () => ipcRenderer.invoke('settings:open-folder'),
  /** Doi dinh dang/chat luong anh: { anhLoai, anhChatLuong }. */
  setAnh: (d) => ipcRenderer.invoke('settings:set-anh', d),
  /** 06/11 Tu dat ten file theo noi dung: { tuDatTen?: bool, tenMau?: string }. Tra { tuDatTen, tenMau, tenViDu }. */
  setTen: (d) => ipcRenderer.invoke('settings:set-ten', d),
  /** Doi kieu khay: 'ngang' | 'doc'. */
  setKhay: (kieu) => ipcRenderer.invoke('settings:set-khay', kieu),
  /** So anh tu dong nap vao khay: 0 | 5 | 10 | 20. */
  setKhaySoAnh: (n) => ipcRenderer.invoke('settings:set-khay-so-anh', n),
  /** So giay cho roi khay tu thu ve nut tron: 5 | 10 | 15. */
  setKhayTuThu: (n) => ipcRenderer.invoke('settings:set-khay-tu-thu', n),
  /** 29/12 Ghim len man hinh: { co?: 10..45 (% be ngang man), phia?: 'trai' | 'phai' }. */
  setGhim: (d) => ipcRenderer.invoke('settings:set-ghim', d),
  /** Quay video (05/11): { quayMic?, quayHienChuot?, quayHienPhim? } deu boolean. */
  setQuay: (d) => ipcRenderer.invoke('settings:set-quay', d),
  /** 05/11 Nut an tren thanh cong cu man chup: mang khoa nut bi an (rect, arrow, text, blur, ocr, so, but, cuon, storyboard, quay). */
  setAnNut: (ds) => ipcRenderer.invoke('settings:set-an-nut', ds),
  /** 05/11 Kinh lup khi chon vung: true | false. */
  setKinhLup: (bat) => ipcRenderer.invoke('settings:set-kinh-lup', !!bat),
  /** 28/12 Boc va nem: { bocNem?: boolean, nemAI?: 'claude' | 'chatgpt' | 'gemini' }. */
  setBocNem: (d) => ipcRenderer.invoke('settings:set-boc-nem', d),
  /** 06/11 Tu chep anh vao clipboard khi bam Xong: true | false (mac dinh true). */
  setTuChep: (bat) => ipcRenderer.invoke('settings:set-tu-chep', !!bat),
  /** 06/11 Doi phim chup lai vung ('lai') / phim mo Canvas ('canvas'); '' = tat. Tra { ok, hotkey, lyDo? }. */
  setHotkeyPhu: (loai, accel) => ipcRenderer.invoke('settings:set-hotkey-phu', loai, accel),
  /** Doi kieu lam mo: 'mosaic' (Kham o) | 'blur' (Mo min) | 'kin' (To kin, 04/10). */
  setLamMo: (kieu) => ipcRenderer.invoke('settings:set-lam-mo', kieu),
  /** Bat / tat mo cung Windows. Tra { hoTro, bat, biChan } doc lai tu Windows. */
  setMoCung: (bat) => ipcRenderer.invoke('settings:set-mo-cung', bat),
  /** Doi ngon ngu 'vi' | 'en' — main nap lai cua so de dich. */
  setLang: (l) => ipcRenderer.invoke('settings:set-lang', l),
  /** Dong cua so cai dat (frameless nen phai tu goi). */
  close: () => ipcRenderer.send('settings:close'),
  /** Keo di chuyen cua so bang thanh tieu de (16/09, thay app-region drag bi nhay). */
  dragStart: () => ipcRenderer.send('settings:drag-start'),
  dragTo: (tongDx, tongDy) => ipcRenderer.send('settings:drag-to', tongDx, tongDy),
  dragEnd: () => ipcRenderer.send('settings:drag-end'),
})

/* Ban quyen (24/09): dung thu 14 ngay + ma Polar */
contextBridge.exposeInMainWorld('banQuyen', {
  get: () => ipcRenderer.invoke('bq:get'),
  kichHoat: (ma) => ipcRenderer.invoke('bq:kich-hoat', ma),
  huy: () => ipcRenderer.invoke('bq:huy'),
  mua: () => ipcRenderer.invoke('bq:mua'),
  quanLy: () => ipcRenderer.invoke('bq:quan-ly'), // 28/12: trang khach cua Polar (xem lai ma, go may cu)
})

/* Cap nhat phan mem (05/11) */
contextBridge.exposeInMainWorld('capNhat', {
  get: () => ipcRenderer.invoke('capnhat:get'),
  kiemNgay: () => ipcRenderer.invoke('capnhat:kiem-ngay'),
  taiVe: () => ipcRenderer.invoke('capnhat:tai'),
  // 23/11: nut Cap nhat ngay (Windows, co ma) + tien do tai / cai
  capNhatNgay: () => ipcRenderer.invoke('capnhat:ngay'),
  tienDo: () => ipcRenderer.invoke('capnhat:tien-do'),
  onTienDo: (fn) => ipcRenderer.on('capnhat:tien-do', (_e, st) => fn(st)),
})
