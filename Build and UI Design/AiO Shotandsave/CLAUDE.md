# AiO Shot & Save — chup vung chon + ghim sticky, cho he thong AiO Studio

App desktop nho: bam phim tat -> chon vung -> anh "dan dinh" (sticky) noi len
tren moi cua so, de vua nhin tham chieu vua (sau nay) keo-tha vao Premiere /
Zalo / Messenger.

## ☠️ VI SAO KHONG LAM CEP PANEL nhu 7 panel kia

7 panel AiO song BEN TRONG Premiere (CSXS + host/*.jsx), bi nhot trong sandbox:
- KHONG chup duoc toan man hinh.
- KHONG keo-tha file ra app ngoai (Zalo/Mess).

Cai tool nay can dung o tang HE DIEU HANH. Nen no la app Electron doc lap, KHONG
co extension ID / cong debug CEP. Dung chung: design-system (tokens.css, i18n,
luat tai nguyen) va thuong hieu AiO.

## Stack

☠️ **10/09 ANH TIEN CHOT LAI: BO BAN TAURI, anh tu xoa thu muc `AiO Shotandsave
Tauri/`. ELECTRON (thu muc nay) LA BAN DUY NHAT, HET DONG BANG** — sua loi va
them tinh nang deu lam o day. Doan duoi giu lai de biet VI SAO tung dinh doi:

~~ANH TIEN CHOT 31/08 22:30: cong nghe di theo la TAURI 2 (Rust + webview,
mot ma nguon Win + Mac).~~ Electron duoi day tung DONG BANG o
0.4.2 (31/08 -> 10/09). Ly do dinh doi: the loai app chup man
(theo chuot tung ms + capture nang + da man DPI) danh thang vao diem yeu
2-tien-trinh cua Electron — ca chuoi loi giat/rung/nhay 0.3.9→0.4.2 la mot
benh kien truc; cac app cung nganh (Lightshot, ShareX, Flameshot, CleanShot)
deu native 1 tien trinh. Truoc khi port full PHAI SPIKE do 4 diem (xem
PROGRESS muc TRANG THAI). UI HTML/CSS/tokens + 3 luat keo-chon + so loi +
harness mang theo nguyen.

- Electron **43.4.1 ghim cung** trong package.json (10/09 — truoc la `latest`:
  `npm install` co the nhay major Chromium, app chup man nhay nhat cho do).
  Nang ban = doi so co y + chay `npm test` + `npm run test:khay`. JavaScript
  thuan (CommonJS), khong bundler.
- ☠️ **MAY MOI PHAI `npm install` TRUOC.** `node_modules/` bi gitignore nen
  `git pull` khong bao gio mang Electron ve — keo code ve bam chay la chet
  ngay buoc dau, trong nhu tool hong. Da vap that o may cong ty 25/08.

```
npm install    # chi lan dau tren moi may
npm start
```

☠️ **Chay .ps1 phai them `-ExecutionPolicy Bypass`** (Windows mac dinh chan
chay script, bao "running scripts is disabled"). Vap that o may cong ty 25/08:
```
powershell -ExecutionPolicy Bypass -File scripts\cai-loi-tat.ps1        # cai loi tat
powershell -ExecutionPolicy Bypass -File scripts\cai-loi-tat.ps1 -Go    # go loi tat
```
- Giao dien: HTML/CSS/JS thuan + `assets/tokens.css` (copy tu
  `../design-system/tokens.css`). Font Inter tai `assets/fonts/Inter.woff2`.

## Cau truc

```
src/
  main.js            App, tray, phim tat, dieu phoi chup, tao cua so, IPC.
  i18n.js            Tu dien VI/EN + t(lang,key). main require; preload nap lang
                     SYNC (ipcRenderer.sendSync 'i18n:lang') -> window.i18n.t().
  kho.js             Luu anh (thuMucAnh doc config, DOI DUOC; mac dinh ban cai =
                     %LOCALAPPDATA%/shotandsave, file shotandsave-<gio>.ext — so loi #11) + cau-hinh.json
                     + duongDanKeoAnToan(): keo-tha qua hard link .keo khi duong dan co ky tu la (0.4.17).
  preload-overlay.js Cau IPC cho overlay (-> window.overlay) + i18n.
  preload-pin.js     Cau IPC cho cua so ghim (-> window.pin) + i18n.
  preload-shelf.js   Cau IPC cho khay (-> window.shelf) + i18n + hotkey display.
  preload-settings.js Cau IPC cho Cai dat (-> window.settings) + i18n.
  overlay/           Man chon vung: MOI man mot overlay, anh dong bang + fade.
  pin/               Cua so ghim sticky: anh + thanh cong cu + keo di chuyen.
  shelf/             Khay anh: thumbnail + keo-tha ra app khac + tay nam DOI CO o CA 4 GOC (0.5.1 `.grip-goc`,
                     goc doi dien dung yen; #grip = goc tren-trai giu id cho harness); anh DOC (h>w) co class
                     `doc-anh` hien cao toi 340px khong cat (0.5.3) (0.4.12: san = co mac dinh, tran 60% man chua khay, luu khayCo.{ngang,doc};
                     #list la LUOI o co dinh: ngang cao len = them HANG, doc rong ra = them COT —
                     anh Tien: "xem nhieu anh hon, KHONG phong anh").
  settings/          Man Cai dat (frameless, logo AiO, card): doi phim tat, doi
                     thu muc luu, toggle ngon ngu VI/EN.
  luong-chup.js      Cua so AN giu luong chup chay san (0.5.0) + bo QUAY VIDEO (0.8.0). luong/ = trang cua no.
  khay-thu.js        01/10 KHAY ANH TU THU VE NUT TRON O GOC: dieu phoi 3 cua so (khay · nut tron src/nut · san dien
                     src/dien) + hen gio tu thu. Doc dau file truoc khi dung vao. preload-nut.js, preload-dien.js.
  kho-video.js       So ghi cac doan quay video (0.8.0).
  khay-muc.js        04/10 MOT MUC cua khay anh: chi giu anh NHO + kich thuoc, anh goc doc lai tu file khi bam ghim
                     (truoc: giu NativeImage cua moi lan chup = ~32 MB/anh tren man 4K, so loi #19).
  quyen-man-hinh.js  04/10 macOS: thieu quyen Ghi man hinh -> hop thoai + nut mo trang quyen (so loi #20). Windows: bo qua.
  khay/              01/10 13:59 CUA SO KHAY GOP (ban xem truoc, anh chua chot): MOT cua so, 2 the Storyboard | Video.
                     index.html + khay.js (doi the) + khay.css. Noi dung tung the van do storyboard/storyboard.js va
                     video/video.js dung (ca hai boc trong ham, nap chung 1 trang). preload-khay.js = i18n +
                     require preload-storyboard.js + preload-video.js (2 file nay la PHAN, khong dung rieng).
                     main.js: moKhay('dai' | 'video'). KHONG con storyboard/index.html, video/index.html.
                     Bay: thanh tieu de la vung keo cua so -> cum the phai `-webkit-app-region: no-drag`; hai file
                     danh sach chung trang nen id phai rieng (#dem-dai / #dem-video, #trong-dai / #trong-video).
  dem/               Thuoc dem quay 3 giay (index.html), net vien (vien.html), dong ho + nut Dung quay video
                     (quay.html + preload-dem.js).
assets/              tokens.css, fonts/Inter.woff2, tray.png, app.ico (AiO logo).
```

## Luong chup (main.js)

☠️ **0.5.0 (15/09): LUONG CHUP CHAY SAN + OVERLAY TAO SAN — doc `src/luong-chup.js` truoc.**
Bam phim -> `startCapture` -> `kickGrab`: neu `luong.sanSang()` thi lay khung tu luong
(0.5.2: JPEG NHANH nua do phan giai ve truoc ~30-60 ms -> `phatFrozen(...,nhanh)` URL `.../nhanh.jpg`;
JPEG day du ~120-200 ms -> `capNhatFrozenDayDu`; raw BGRA ve sau ~250-350 ms -> `rawStore` + `rec.image`),
KHONG thi roi ve `grabDisplaysList()` (getSources, sàn ~400 ms) — log `nguon=luong|grab`.
`openOverlays` dung `poolWins` (tao + nap san sau boot 1,5 s va sau moi `closeOverlay` 0,4 s)
-> overlay hien 12-35 ms sau phim (do 15/09). Doi chung: `AIO_LUONG=0` (grab cu),
`AIO_POOL=0` (tao overlay moi), `AIO_LUONG_FPS=n`, `AIO_USERDATA=<dir>` (chay song song ban
cai de do), `AIO_SELFTEST_TRE=ms` (selftest doi luong san sang). Cac buoc 1-5 duoi day la
duong DU PHONG, van dung khi luong chua san sang.
☠️ **SUA 13/11 (da do, so loi #32): "raw BGRA" cua duong luong KHONG phai diem anh man hinh nguyen goc.** Khung cua luong la
video I420 (BT.601, dai gioi han): chi 14,9 % diem giong het `getSources`, mau phang lech 1-2 don vi, mep chu mau nhoe sac.
Moi cau "file luu van lossless" trong file nay chi dung cho duong `grab` (Mac, hoac luong chua san sang); tren Windows
anh luu la PNG khong nen cua mot khung DA lech mau. Hut mau da di duong rieng (`aioshot://that`); anh luu CHUA sua.

1. Phim tat (mac dinh `CommandOrControl+Shift+S` = Ctrl tren Win / ⌘ tren Mac;
   DOI DUOC qua man Cai dat, luu vao `cau-hinh.json`) / bam tray -> `startCapture()`.
2. ☠️ **0.4.15 (14/09) DAO LAI: GRAB TRUOC, overlay SAU** (`GRAB_TRUOC`, mac dinh 1).
   Do that: cua so trong suot phu len video (YouTube Shorts, lop MPO) **>=0,5s la WGC
   tra vung video DEN (sang 0)**, <=0,2s con hinh. Che do cu (overlay hien ~165ms ->
   grab) khoanh khac chup roi ~600ms sau khi phu -> anh chup video den (anh Tien bao
   14/09). Nay `startCapture` goi `kickGrab()` roi moi `openOverlays()`: chup xong
   +515ms, overlay hien +594ms KEM frozen san (kieu Lightshot). Doi lai overlay hien
   muon hon ~0,4s — la gia cua viec video khong den. `AIO_GRAB_TRUOC=0` = che do cu
   (chi de doi chung, DUNG bat lai cho nguoi dung). ☠️ KHONG dung 1 cua so vat ngang ca man hinh ao: may 4K + man phu
   DPI 150% no khong phu het.
3. `kickGrab()` (goi SAU khi overlay hien + lop mo toi xong: `GRAB_TRE_MS` = **200ms**
   tu 0.4.9 — 40ms cu lam fade #dim dung hinh 1s, do `do-mo-dan.mjs` 14/09) chup
   TUNG man qua `desktopCapturer` (device px), gui anh dong bang -> renderer dat
   lam nen (`overlay:frozen`, freeze view) + luu full-res de cat.
   ☠️ Anh di qua protocol `aioshot://` (buffer o main, `frozenStore`), IPC CHI
   mang URL (0.4.1, may nha 31/08). **0.4.13 (14/09): frozen la JPEG q92 CHI DE
   NHIN** — toPNG 4K = 642ms SYNC tren luong chinh (do that; ghi chu cu "~250ms,
   chay nen" SAI), grab 1.240 -> 465ms. Anh co shape / vat 2 man: renderer xin
   cat DUNG VUNG tu NativeImage goc (`rawStore`) qua `aioshot://raw/<key>/x_y_w_h.png`
   luc Xong (PNG, 960x630 = 36ms) -> file luu van lossless. Harness `npm run
   test:raw`. DUNG doi lai PNG toan man. ☠️ getSources co SAN ~370ms (chup 1x1 cung
   vay, 1 hay 2 lenh nhu nhau) + grab-tre 200ms + fade 100ms = den video ~0,75s la
   GIOI HAN; anh chot 14/09 KHONG lam mo-dun chup native/Tauri — dung de xuat lai. man 5K2K ra base64 ~5,7MB, gui
   chuoi do qua IPC la renderer DANG KEO nghen mot nhip = giat. Canvas ghep
   can anh CORS sach -> protocol tra ACAO:* + Image crossOrigin=anonymous;
   dan nen bang CHINH the <img> da decode, KHONG CSS background (cache key
   no-CORS khac -> decode lan 2).
   ☠️ PHAI dan frozen lam nen (dao quyet dinh 25/08, chot lai 31/08): video
   phan cung (YouTube) nhin xuyen cua so trong suot ra MANG DEN (lop MPO),
   chi anh WGC moi co hinh — khong dan la nguoi dung khoanh vung tren mang
   den. Chi dan anh cua CHINH man do (own) thi khong lech/taskbar-2-lan.
4. Renderer: keo chon vung (toa do toan cuc qua `origin`; khung chon guong sang
   man kia qua 'overlay:sel'). Vung GON 1 man -> thanh cong cu ve (khung/mui ten,
   7 mau). Vung VAT NGANG 2 man -> `confirmComposite` ghep tu anh dong bang cac
   man (dung sf tung man) -> `{dataUrl}` luu thang, KHONG co buoc ve. Xong:
   co shape -> canvas GHEP gui `{dataUrl}`; khong shape -> gui `{rect}`.
5. `handleConfirm()`: `{dataUrl}` thi dung thang; `{rect}` thi cat anh goc full-res
   (net). -> luu file -> `shelfAdd()` (khay tu hien). ☠️ 25/08: chup xong CHI vao
   khay, KHONG bung pin. Ghim chi khi bam thumbnail (`shelf:pin`).

## Verify — KHONG tin "build sach"

☠️ **Bai kiem MOI phai chay duoc tren CA Windows lan Mac (07/10).** 4 bai viet 06/10 tren Windows (`butve`, `nutkhay`,
`chupcuon`, `xuatgif`) goi thang `node_modules/electron/dist/electron` -> tren Mac ma thoat `null`, bao TRUOT du app
khong sai (Mac: `dist/Electron.app/Contents/MacOS/Electron`). Goi Electron bang `require('electron')` (tra dung duong dan
moi he dieu hanh, nhu `do-so-buoc.mjs`), dung ghep duong dan tay. Cong cu ngoai (`ffprobe`): Windows lay `bin/win64/*.exe`
cua panel, Mac lay `~/Library/Application Support/AiO-Studio/bin/mac/`. Bai nao truot trong 0 giay = nghi BAI KIEM truoc.
**Do cham o dau luc chup:** dong `grab-xong` trong run-log co `(cho · ve · nen)`, `raw-xong` co `(doc · doi · gui · anh)` (ms).

Windows che den (mask) app la khi chup bang cong cu ngoai, nen dung co
`--selftest`: app tu chup -> tu chon vung giua -> tu ghim -> `capturePage()` luu
`.selftest/*.png` (app tu chup chinh no, vuot mask) -> tu thoat.

```
npm start -- --selftest --dev
```

Roi doc `.selftest/selftest-overlay.png` + `selftest-pin.png` de kiem mat.

**`npm test`** (10/09) = chinh selftest tren nhung TU CHAM bang ma thoat (5 dieu
kien, xem dau `scripts/test/selftest.mjs`), don dich danh file test. Chay tai
MAY THAT — KHONG dua len CI headless (do gia). Doi chung: `AIO_TEST_GRAB_LOI=all
npm test` phai TRUOT. **`npm run test:co-khay [doc|ngang]`** (14/09) = keo to/kep san-tran/luu
config/them hang-cot/net, 8 phep — dung vao co khay thi chay (dat `AIO_TEST_ANH_DIR`
tro thu muc BAN SAO anh lon de phep NET co nghia). **`npm run test:mo-dan [ms]`** = quay lop mo
sau phim tat (grab-tre). **`npm run test:khay [ngang]`** = do MUOT cuon khay bang
CDP screencast (chuan DAT: gap p95 <= 40ms, 0 buoc nhay >60px; so 10/09: doc
p95 30ms, ngang 29ms). Dung vao shelf.js cuon/wheel thi chay lai.

Ep duong LOI (10/09): `AIO_TEST_GRAB_LOI=all` (0 man -> phai thay `LOI grab:
0/N` + overlay dong, 0 anh; selftest se treo toi timeout — binh thuong) hoac
`AIO_TEST_GRAB_LOI=<displayId>` (man do bi loai, man kia van ra anh,
`layers=N-1`). Ep loi LUU: sua `.selftest/userData/cau-hinh.json`
`thuMucAnh` tro o khong ton tai -> phai thay `LOI luu anh` + van qua buoc
ghim/khay. Xong nho tra config va xoa DICH DANH file anh test sinh ra.

☠️ **Selftest duong dep 1 man KHONG DU** (anh Tien day 26/08 sau 3 loi lot luoi).
Truoc khi bao xong PHAI them: (a) do TI LE SANG anh luu vs vung man goc (~1.0;
0.58 = dinh lop mo); (b) keo vat 2 man tu CA HAI phia, anh phai chua du 2 man;
(c) moi luot chup ra DUNG 1 file; (d) doc `.run-log.txt` (nhat ky chay luon bat)
doi chieu tung buoc. Overlay PHAI co `setContentProtection(true)` — khong thi
grab (chay sau khi overlay hien) nuong lop mo vao anh.

## QUY TAC ANH TIEN CHOT 10/09 — doc truoc khi nhan bao cao review / de xuat refactor

> Rut tu buoi 10/09: mot bao cao review (AI khac) dua 2 muc "uu tien". Do that
> thi muc 1 SAI o ket luan (nhung lo ra loi that khac), muc 2 dung so nhung
> khong dang lam. Anh dan: *"nho note vao brain cua du an cac quy tac nay"*.

**1. Bao cao review (nguoi hay AI) la GIA THUYET, khong phai ket luan — DO
truoc khi tin, DO truoc khi sua.**
- Ca that: bao cao noi *"luuAnh tra null -> path.basename(null) -> main vang"*.
  Doc code thi dung tung buoc. Chay thu Electron 43 thi **main KHONG vang**:
  `handleConfirm` la async goi khong `await` -> TypeError thanh unhandled
  rejection, Electron chi in canh bao, tien trinh song tiep (do: song sau 3s,
  exit 0). Nhung hau qua THAT con te hon cai bao cao noi: **anh mat im lang**
  — khong vao khay, khong log, khong bao.
- Cach do re nhat: dung app Electron toi gian ~10 dong lap lai dung kich ban,
  hoac ep config ve trang thai hong (`thuMucAnh = Q:\khong-ton-tai`) roi chay
  `--selftest` doc run-log. Mat 2 phut, khoi sua nham huong.
- ☠️ Bay ky thuat di kem: **ham async goi khong `await` thi loi nem ben trong
  KHONG bao gio len `uncaughtException`** — handler o dau main.js mu voi no,
  `.selftest/errors.txt` cung khong ghi. Duong nao co the that bai (ghi file,
  encode, IPC) thi phai tra ket qua ro (null/false) va **ben goi phai kiem**,
  dung tin "khong thay loi".
- Luat cu van ap: "chi bao khi THAT BAI" (anh, 25/08) — that bai ma im lang
  la loi nang hon ca crash, vi nguoi dung tuong da xong.

**2. KHONG tach file / refactor vi "file lon". Chi tach khi (a) co tinh nang
moi can cho o, hoac (b) do duoc do dinh cheo cao.**
- Ca that: de xuat tach `main.js` 1.238 dong thanh 4 module. Do: 36 ham,
  **32/36 chi cham DUNG MOT vung trang thai**, 4 ham cham cheo deu o keo-chon
  + ghim (ban chat phai cheo). File lon nhung KHONG roi. Tach = doi kien truc
  tren ban anh da cham DAT 31/08, loi ich nguoi dung = 0, rui ro hoi quy that
  (so loi #8: 3 lan hoi quy/ngay o keo-chon — do 2 nguon ve da nhau, tach
  file khong doi duoc).
- Truoc khi gat mot de xuat refactor, do 3 so: **so ham cham >=2 vung trang
  thai / tong so ham**, **ham dai nhat**, **so bien trang thai dung chung**.
  Ti le cheo thap thi tu choi, ghi so vao PROGRESS de lan sau khoi do lai.
- Neu van muon gon: cat khoi IT DINH NHAT truoc (Settings, Hotkey — moi khoi
  1 vung, ~150 dong), KHONG dung keo-chon/frozen. Kiem bang selftest + harness
  settings.
- Nguyen tac chung cua anh: **"dung truoc khi ban"** — thu anh khong nhin
  thay tren man hinh thi khong xep truoc thu anh nhin thay.

**3. Sua xong thi hoi "con ai di qua dung cho nay?" — nhung CHI sua noi anh
dang dung.** 10/09 em va cung loi sang ban Tauri, anh chan ngay: *"anh khong
dung ban Tauri"* roi *"anh se xoa"*. Ban khong dung = khong sua, va cap nhat
tai lieu cho khop ngay trong buoi (CLAUDE.md repo muc 2/3/5/8/9 da sua).

## ☠️☠️ SO LOI TAI DIEN — DOC TRUOC KHI SUA / THEM TINH NANG (anh Tien chot 31/08)

> Anh Tien: *"em phai luu lai cac loi da lam, da bi sua va bi lai de lan sau
> khong bi nua... moi lan anh sua thay them tinh nang khong it thi nhieu no se
> bi cac loi do lai"*. Tong hop tu TOAN BO PROGRESS.md (24/08 -> 31/08).
> **Luat: truoc khi dung vao vung nao, doc dong tuong ung. Sua xong chay muc
> "Kiem hoi quy" ben duoi roi moi bao xong.**

| # | Loi (da bi may lan) | Goc DA DO (khong phai doan) | Chot chan dang gac |
|---|---|---|---|
| 1 | **Double taskbar / anh dan lech** (25/08, TAI DIEN 31/08) | Windows KEP cua so non-resizable vao workArea ngay luc tao: xin 1440 duoc 1392 (hut 48px taskbar) -> anh nen doc | `setBounds(b)` sau khi tao + ve nen theo kich thuoc man that (anh/sf) + app TU DO moi lan mo, hut la ghi `CANH BAO overlay HUT` vao run-log |
| 2 | **Vet sang/toi chia doi man thu 2** (25/08 x2) | box-shadow spread 100vmax "duc lo" chi phu 100vmax tu mep -> hut giua man 4K | CAM box-shadow duc lo; guong = 4 TAM MO rieng (#guong gT/gB/gL/gR) |
| 3 | **"Sua roi van thay cu"** (26/08, TAI DIEN 27/08) | Anh Tien chay BAN CAI (loi tat Desktop tro `AppData\Local\Programs\`), sua ma nguon khong toi do | **01/10 anh chot: dang lam / dang test thi NAP THANG vao app dang cai, khong tao bo cai** -> sua xong = `node scripts/cai-tai-cho.mjs` + doc dong `boot vX.Y.Z` trong run-log THAT (script doc qua `\\localhost\C$`, vi `%APPDATA%` trong container cua Claude la ban ao cu). ☠️ Nap tai cho thi `ProductVersion` cua .exe KHONG doi -> dung do no. **Mac (04/10):** `node scripts/cai-tai-cho-mac.mjs` — chi doi `app.asar` trong `/Applications/AiO Shot & Save.app`, KHONG thay ca `.app`, KHONG ky lai -> CDHash giu nguyen nen quyen Ghi man hinh CON (do 16:26: `LUONG: san sang` 2 giay sau boot). Thay ca `.app` la anh phai bat lai quyen (da xay ra 2 lan 04/10). Chi khi anh bao "test xong het" moi `npm run dist` + cai de + push + web (AGENTS.md muc 5) |
| 4 | **Xoa nham file cua anh khi don test** (24/08 loc theo gio, TAI DIEN 26/08 glob `AiO-...-1*`) | Gio / mau ten / duoi file la thuoc tinh KHONG phan biet chu so huu | Luc TAO file test ghi TEN vao danh sach; don = xoa DICH DANH tung ten trong danh sach do. CAM glob/loc-gio |
| 5 | **Version lech** (2 dot push ten 0.3.2/0.3.3 ma package.json khong bump) | Quen bump; khong co gi nhac | Bump package.json + sua dong 12 TOOL_VERSION_TRACKER trong CUNG commit |
| 6 | **Selftest/kiem XANH GIA** (24/08 loi bi nuot; 26/08 xanh nho RACE grab-nhanh-hon-dim; 26/08 selftest 1 man khong du — anh Tien day thang) | Selftest thoat som nuot hop thoai loi; phep kiem xanh ma khong hieu vi sao xanh | uncaughtException ghi `.selftest/errors.txt`; checklist 4 diem o muc Verify (ti le sang / vat 2 man 2 phia / dem file / doc run-log); mot phep kiem chua tung DO thi chua tin |
| 7 | **Dan quyet dinh cu bi dao ma khong do lai nguyen nhan** (31/08 — chinh la #1 quay lai) | So cu chi ghi TRIEU CHUNG ("dan la lech") khong ghi nguyen nhan da do -> phien sau DOAN | Ghi bay = ghi kem NGUYEN NHAN DA DO + con so; dao quyet dinh cu = TAI LAP nguyen nhan bang so do truoc (brain: `bay-dao-quyet-dinh-cu-khong-do-lai.md`) |
| 8 | **Ve khung khi keo — HOI QUY 3 LAN TRONG 1 NGAY 31/08** (giat drop-fps -> rung 2 nguon -> te le -> nhay khi vat man) | Vung nay co HAI nguon ve (mousemove local + main sel-rect 16ms) tren NHIEU man/DPI — moi lan chinh mot nguon la ho nguon kia. Chuot ra khoi man chu la mousemove NGUNG (khong pointer capture) | Luat hien hanh (0.3.17): local vua ve <50ms thi main NHUONG; local im thi main TIEP QUAN (`lanVeLocal`). ☠️ Dung vao onSelRect/mousemove ma khong chay `test-keo-vat-man.js` (3 giai doan) + `test-overlay-drag.js` la se hoi quy lan 4 |
| 10 | **Khung/chu ve tren ANH GHIM lech xa chuot** (26/08 co san, anh bao 10/09 khi them cong cu chu) | Canvas `#ve` chi co `position:absolute; inset:0` — canvas la REPLACED element, `inset:0` KHONG keo theo khung, lay kich thuoc THUOC TINH dip*DPR -> man 150% to gap 1,5 lan, do lech 101px | `width:100%;height:100%` CSS + JS dat `style.width/height` = DIP. Harness `npm run test:khung -- <ban sao>` (lech phai <=3px). Luat: canvas do phan giai that PHAI dat CA thuoc tinh (device px) LAN style (DIP) |
| 11 | **CAI DE = MAT ANH nguoi dung** (14/09: 2 anh anh chup sang do bien mat sau `Setup-0.4.5 /S`, khong vao thung rac) | NSIS one-click xoa sach `$INSTDIR` truoc khi chep ban moi; mac dinh cu `thuMucAnh` = `<thu muc exe>/Anh chup` nam ngay trong do (chon 24/08 vi cam Pictures/OneDrive) | 0.4.6: mac dinh ban dong goi ngoai INSTDIR; **0.4.16: `%LOCALAPPDATA%/AiOShotSave/AnhChup`** — ten cu `AiO Shot & Save` co '&' lam keo-tha vao Chrome/Lark/Teams/Zalo/Messenger ra FILE RONG (Chrome: size=0, lastMod=gio tha; do 14/09 bang 3 cua so tha thu, doi ten thu muc la du byte). Luat: **KHONG BAO GIO ghi du lieu nguoi dung vao thu muc cai; duong dan mac dinh KHONG '&' KHONG dau cach; doi thu muc mac dinh = do lai KEO-THA vao Chrome that**. 0.4.17: moi duong keo di qua `kho.duongDanKeoAnToan()` — thu muc nguoi dung co ky tu la thi keo qua hard link `.keo`; truoc moi lan cai de PHAI chup danh sach `Anh chup` va so lai sau cai. Harness ghi de anh chi chay tren BAN SAO — va ban sao do KHONG phai ban luu du phong (14/09 mat ban goc anh 2 vi the) |
| 15 | **Video quay "SAI VOICE": tieng lech hinh** (0.8.0, anh bao 01/10) | Hinh di qua nhieu khau hon tieng (chup man -> luong -> canvas -> bo ghi) nen toi bo ghi TRE hon: tieng di TRUOC hinh 110-123 ms (vung 600x210) va 152-205 ms (vung 2400x1350) — do bang bang chop + bip 3 kHz. `captureTime` cua khung KHONG dung de tu do duoc (bao 4 ms). ☠️ Thuoc dau tien do bip bang bien do: may dang phat am thanh khac la bat hut (2-5 / 9) -> loc dung tan so | `src/luong/luong.js`: tieng qua WebAudio DelayNode, tre = 105 + 12 x trieu-diem-anh ms; lay khung thang tu luong (MediaStreamTrackProcessor). **`npm run test:dongbotieng`** (hien bang dem + PHAT bip ra loa ~35 s — hoi anh truoc): lech giua -40..+80 ms, doi chung khong lam tre phai <= -80 ms. ☠️ Muc tre can tren 1 may (4K 60 Hz, RTX 4060 Ti); doi may / doi duong lay khung / doi co tran video thi DO LAI |
| 16 | **SO VIDEO hong / quay loi ma IM LANG -> video bien khoi khay** (ECC soat 02/10, chua tung xay ra tren may anh: 6 luot quay, 0 loi) | `kho-video.js` `doc()` tra `[]` cho MOI loi doc so, ham ghi ghi de tu danh sach rong do (cung kieu `cau-hinh.json` tra `{}`); khong ai nhin lai file `*.mp4.tam` cua luot quay bi tat giua chung; loi luc quay chi ghi log; doi ngon ngu nap lai ca cua so quay an. Doi chung: ban cu 3 video -> so hong -> quay them 1 doan -> con 1 video | `docSo()` 3 truong hop (khong doc duoc = CAM ghi de; hong = cat `danh-sach.hong-<gio>.json`); `doiChieu()` dung lai so tu file tren dia (luc mo app + moi lan mo Khay video); `khoiPhucTam()` doi ten file quay do; `chotQuay()` tra ro kieu hong + `baoVideo()` thong bao; so co `loi` -> khay hien "Bi ngat"; `duocNapLai()` khong nap lai `src/luong|dem|dien`. **`npm run test:khovideo` 76 muc (chay an)**. Luat: ham DOC du lieu nguoi dung phai phan biet "chua co" voi "khong doc duoc"; ham GHI khong bao gio ghi de len thu no vua doc that bai |
| 17 | **KHACH DA TRA TIEN MAT MA / cai dat ve mac dinh ma IM LANG** (ECC soat 04/10 tren Mac; chua tung thay tren may anh) | Cung kieu voi #16 o HAI file con lai: `banquyen.js napTrangThai` + `main.js` `doc()` tra `null` cho MOI loi doc -> coi la lan chay dau roi ghi de (do: doc hong 1 lan la mat `key` + `activationId`); `kho.js docCauHinh` tra `{}` cho moi loi, `ghiCauHinh` ghi de tu `{}` (do: file co BOM -> keo khay 1 lan con moi `viTriKhay`). Them: `kiemTra` coi MOI tra loi la cua may chu la "may bi go" (do: 403 HTML / 407 / 401 / 400 / 200 khong phai JSON deu xoa ma, 5/5 ca) | `banquyen.js`: `doc()` 3 nghia (object / `null` = chua co / NEM LOI = khong doc duoc), ban `ram` + `choGhi`, `taoKhoFile` (bo BOM, cat `ban-quyen.hong-<gio>.json`); chi `404 + JSON loi cua Polar` moi go ma, con lai `tra-loi-la` = giu. `kho.js`: `docCauHinhThat` 3 trang thai + `nhoCauHinh` + `noiNhatKy`. **`npm run test:banquyen` 71 muc · `npm run test:cauhinh` 22 muc (ca hai chay an, khong can Electron)**; ban cu truot 33 + 15 muc. Luat: them file du lieu nguoi dung MOI thi ham doc phai co du 3 nghia ngay tu dau; sua loi kieu nay o mot file thi grep cac file JSON khac trong `userData` |
| 18 | **KEO ANH VAO PREMIERE, MO LAI APP LA MEDIA OFFLINE** (ECC soat 04/10; anh chot huong A "giu file tam lai") | `donKeoAnToan()` XOA SACH `.keo` moi lan mo app, ma duong dan co dau cach / dau tieng Viet / `&` thi MOI lan keo deu di qua `.keo`. Dinh: nguoi dung Windows ten co dau cach / co dau (thu muc anh mac dinh nam trong `%LOCALAPPDATA%`) va **ca may Mac cua anh** (`~/Library/Application Support/AiO Shot & Save/shotandsave`). Do: `Nguyen Van A` va `Tiến` mat file sau khi mo lai app, `DRT-G21` con | `kho.js`: so `.keo/.goc.json`, luc mo app chi bo lien ket khi anh goc da xoa han (file khong con + thu muc con + `nlink` 1), khong ro thi GIU; trung ten -> hau to. **`npm run test:keo` 22 muc (chay an)**, ban cu truot 8. Luat: thu muc TAM ma app khac co the dang tro toi thi khong duoc don theo kieu "xoa sach luc mo app" |
| 19 | **TIEN TRINH CHINH PHINH RAM (1.168 MB sau 21 gio, 01/10)** | Khay giu `image.crop()` cua moi lan chup; manh cat dung chung vung nho voi CA khung man hinh -> moi anh trong khay ghim ~32 MB (man 4K). Do Electron 43.4.1: nen 71 MB, giu 20 manh cat 800x500 = 705 MB, chi giu anh nho = 75 MB | `src/khay-muc.js`: muc khay chi giu anh nho + kich thuoc; bam ghim thi `anhMucKhay()` doc lai tu file (khong doc duoc -> bo muc + thong bao). **`npm run test:khayram` 12 muc (Electron an, co doi chung kieu cu)**. Luat: KHONG giu `NativeImage` cat tu khung man hinh lau hon luot chup; can giu thi giu ban da ma hoa / anh nho |
| 20 | **MAC: BAM CHUP CHI THAY OVERLAY CHOP ROI MAT** (anh bao 04/10: 35 lan bam deu `Failed to get sources`) | macOS chua cap quyen "Screen & System Audio Recording" cho BAN DANG CHAY. App ky ad-hoc: moi ban dung la mot danh tinh moi; dong "AiO Shot & Save" dang BAT trong danh sach la cua ban cu, bat / tat cong tac KHONG lam macOS nhan ban moi (phai go dong do roi them lai, hoac `tccutil reset ScreenCapture com.aiostudio.shotandsave`). `Notification` bao loi khong hien tren may anh. Them: 2 ban `.app` cung ma dinh danh tren dia -> anh mo nham ban cu | `src/quyen-man-hinh.js`: hop thoai that + nut mo trang quyen, chan truoc khi mo overlay neu quyen `denied`. **`npm run test:quyen` 28 muc**. Ban cu cat trong `ban-cai-truoc` PHAI doi duoi `.app-cu`. Claude KHONG duoc tu chay `tccutil` / bat quyen: dua lenh cho anh. Sau MOI lan cai ban moi tren Mac: nhac anh bat lai quyen, roi doc run-log xem con `Failed to get sources` khong. Goc lau dai (chua lam): ky bang mot chung chi co dinh |
| 21 | **WINDOWS: KHAY THU VE NUT TRON, BAM KHONG MO RA; khay anh cung khong nhan cu bam** (anh bao 08/10, ban 0.9.1 vua nap 08:45; ban 06/10 bam van mo) | Mac them `backgroundThrottling: false` cho cua so nut tron + san dien (`khay-thu.js`) va cua so khay (`main.js ensureShelf`) de het giat tren Mac (04/10). Tren Windows, cua so trong suot hien bang `showInactive()` ma tat ham ve thi KHONG nhan cu bam nao: cua so van hien, van tren cung, `WindowFromPoint` van tra dung no. Do 08/10 bang 2 cua so that canh nhau, cung bo tuy chon, bam chuot gia lap dung tam: tat ham 0/2 cu bam, mac dinh 2/2 (ca kieu khong nhan focus cua nut lan kieu nhan focus cua khay). Run-log ban loi 08:45-09:51: 9 lan thu ve, 0 lan `khay bung (bam nut)`, 0 thao tac tren khay anh. ☠️ `test:khaynut` (offscreen) van 30/30: no goi thang ham, khong co chuot that. Overlay chup cung tat ham ve tu lau ma van nhan chuot (hien bang cach khac): chua tim hieu vi sao | `backgroundThrottling: false` cho nut / san dien / khay CHI tren macOS (`KHONG_HAM`, `process.platform !== 'darwin'`). **`npm run test:bamnut`** (☠️ HIEN 2 o vuong + cuop con tro ~10 giay, hoi anh truoc; `AIO_NHAN_FOCUS=1` = kieu cua so khay). Luat: **doi tuy chon cua mot cua so NOI (nut, khay, san dien) thi phai do CU BAM THAT tren Windows, bai an khong thay; va ban sua lam cho MOT he dieu hanh thi rao bang `process.platform` ngay tu dau, chua do tren he kia thi chua bat** |
| 22 | **MAC: MO APP O DESKTOP NAO THI SANG DESKTOP KHAC KHONG THAY** (anh bao 12/10, may 7 desktop) | macOS gan cua so vao DUNG MOT desktop (Space) luc no hien, tru khi cua so khai "di theo moi desktop"; ca `src/` khong co lenh `setVisibleOnAllWorkspaces` nao. Do 12/10 bang may chu cua so cua macOS: nut tron, khay anh, san dien moi cai o 1/7 desktop | `main.js moiDesktop()` + `khay-thu.js taoCuaSo` (chi macOS): khay anh, nut tron, san dien, anh ghim, cua so Khay, vien quay, nut Dung. **`swift scripts/test/do-moi-desktop-mac.swift`** (chi doc; `--doi-chung` phai ra 7 va 1). Luat: **them cua so NOI moi thi goi `moiDesktop()` ngay sau khi tao** (1 lan, khong goi giua chuyen dong; luon kem `skipTransformProcessType: true`, thieu la Dock + cua so chop). Overlay chup CHUA ap (so loi #8): muon ap phai chay du harness keo-chon |
| 23 | **CANVAS: Ctrl + MOT nac lan chuot phong 3,3 lan** (em tu bat 12/10 bang bai thu dung, truoc khi anh mo Canvas) | Cong thuc `exp(-deltaY * 0,01)` chi hop voi chum hai ngon tren ban di chuot (nhieu su kien delta nho); chuot co nac gui MOT su kien delta 100-120. Do bang `sendInputEvent` tren app that: 0,873 -> 2,899. Bai `test:canvasapp` tu ban su kien con tro trong trang nen khong thay | Delta tu 50 tro len hoac `deltaMode` theo dong = moi nac 15% (`src/canvas/canvas.js`, khoi wheel). Dung vao phong to / cuon cua Canvas -> chay `npm run thu:canvas -- 17`, muc `lan` phai ra khoang 0,87 -> 1,00 |
| 24 | **CANVAS: GO CHU BI CAT SAU CHU DAU, hoac chu khong duoc chot** (12/10, bat duoc nho chay cua so CO TIEU DIEM THAT: `AIO_THU_HIEN=1`) | Cua so mat tieu diem he dieu hanh lam o chu nhan `blur` -> chot som (luu "Y" thay vi ca cau). Nguoc lai cua so AN khong phat `blur` nen chu khong chot. Bai do an KHONG thay loi nay | `blur` chi chot khi `document.hasFocus()`; chot TUONG MINH (`X.chotSua`) o Esc va khi bam ra ngoai. `npm run test:canvasfigjam` chay ca che do an lan `AIO_THU_HIEN=1`. Luat: o go chu / su kien focus, blur phai do voi cua so co tieu diem that |
| 25 | **CANVAS: MO LAI APP KHONG THAY GHI CHU / MUI TEN** (12/10) | Du lieu tu main ve truoc khi `canvas-vat.js` (script nap tuan tu) kip chay -> `veVat` chua co, khong ai ve lai | Nap lan dau doi `DOMContentLoaded`; bang tra `X.mV / mS / mN` dung lai moi lan ve. Pha 2 cua `test:canvasfigjam` mo lai app tren CUNG userData |
| 26 | **"0" LA FALSY: lua chon KHONG THU quay ve 5 giay** (12/10) | Chuoi `x \|\| 5` coi 0 la "chua dat" (hien thi + luu) | So sanh ro rang (`=== 0`), `giayHopLe` giu 0. `test:khaynut` co muc giay = 0 -> khay van mo 6,5 giay |
| 28 | **CHUP NHIEU THI ANH KHONG VAO KHAY** (anh bao 05/11, MacBook cong ty; Windows 306 luot 0 mat; GOC TREN MAC CHUA XAC NHAN, chua doc run-log Mac) | Doc ma ra 5 lo mat anh im lang tren Mac: man chup ket o cho khong thay lam chet phim chup · getSources hong mot lan la mat luot · `handleConfirm` async nuot loi · lenh gui sang trang khay khong ai xac nhan · Notification khong hien tren Mac | `src/chup-chac.js` + **`npm run test:chupchac`** (an, 17 muc, 1000 anh mot nhip, doi chung rot lenh). Bao loi tren Mac qua `baoNguoiDung` (hop thoai), dung them `new Notification` cho loi mat anh. Doi chieu: moi `luu ...` trong run-log phai co `khay them #id` ngay sau |
| 27 | **MAC: CHAM TIM "Currently Sharing" TU HIEN** (12/10, anh: "app khac khong co nhu vay") | Luong `getDisplayMedia` 5 fps giu san o nen (0.5.0, de bam phim co khung ngay) la mot phien chia se man hinh: macOS hien bang + cham tim suot luc app chay. Windows khong co chi bao nen luc do khong ai thay | `CHAY_SAN` trong `src/luong-chup.js`: Mac KHONG khoi dong luong luc boot / khong tu bat lai; chup anh di grab (~230-380 ms); QUAY VIDEO tu mo cua so luong va dong khi xong. `AIO_LUONG=1` ep chay san de doi chung. Muon nhanh hon ma khong cham tim: chuong trinh native ScreenCaptureKit chay san (do 160 ms/lan, khong cham tim giua cac lan) — chua lam, can anh gat (luat khong native 14/09) |
| 29 | **ANH LUU RA THIEU NEN / MAT NET CHE** (Codex soat 05/11, chua thay tren may anh) | `xong()` ghep net ve len nen; nen chua ve thi luu anh chi co net. Ban va dau "cat thuong" lai lam mat net Che: `rect` di duong main khong co net | Khong co nen sau 3 giay -> `{ khongCoNen: true }` -> main bo luot + bao. Luat: **duong du phong cua anh co net ve khong duoc bo net im lang, net Che la bao mat**; viec dang cho (timer, anh dang nap) phai huy khi chon lai (`theXong`). `npm run test:sausoat` 59 muc, co doi chung ma cu |
| 30 | **SAP NGUON LAM FILE THANH TOAN SO 0, KHACH MAT MA** (do that 06/11 may nha: 4 lan sap tu 25/10, `ban-quyen.json` 325 byte so 0, cat ngay 28/10, app ve dung thu) | tmp + rename khong fsync: ten file len dia truoc, noi dung con trong bo dem | `src/ghi-ben.js` dung cho ban quyen, cau hinh, so video, bo cuc Canvas; `ghiDeAnh` fsync; ban quyen them `.bak`. `test:sausoat`. Luat: **file nho ma mat la dau thi ghi qua ghiBen; kiem du lieu that truoc khi tin bai do** |
| 31 | **CAC NHANH DAT RIENG, GOP LAI SAI** (06/11: 7 agent deu xanh, Codex soat ban gop ra 17 diem; Ctrl+C sau khi cat chep ca phan da cat, doi ten lam mat lop sua, nut Tai lieu lam khay 252 px het cho) | Moi agent do tren nhanh cua minh nen khong thay cho hai tinh nang cham nhau | Sau khi gop nhieu nhanh PHAI chay ca bo bai + soat doc lap truoc khi nap. `test:saugop`, `test:saugop2` |
| 32 | **HUT MAU RA SAI MA MAU; ANH LUU TREN WINDOWS CUNG LECH MAU 1-2 DON VI** (anh bao 12/11: "tinh nang pick mau dang loi, pick mau chua dung") | Tu 0.5.0 (15/09) anh "raw" cua luot chup tren Windows la KHUNG VIDEO cua luong chay san (getDisplayMedia -> `<video>` -> canvas). Do 12/11 (Electron 43.4.1 / Chromium 150, man 2560x1440, 3,67 trieu diem dung yen, khong hien cua so nao): khung la **I420, BT.601, dai gioi han**; so voi `getSources` chi **14,9 % diem giong het**, mau phang lech 1-2 don vi (nen VS Code `#21252B` doc ra `#1F252A` o 98 % so diem), mep chu mau lech toi 97, mau xam dung. `getSources` = chup GDI doc lap 99,99-100 % nen no la chuan. `VideoFrame.copyTo({format:'RGBA'})` lech y nhu vay. Co Chromium `WebRtcAllowWgcUsingTexture` (mot agent tim ra tu ma nhanh main) thu 2 kieu: van I420, KHONG doi gi. Run-log may anh 07/11 -> 12/11: 196 luot chup deu `nguon=luong`, tuc 155 anh da luu deu di qua duong nay. ☠️ Lot luoi 5 tuan vi `test:hutmau` phuc vu `aioshot://raw` bang anh NGUYEN VEN (108/108 dat): dich vu gia dung hon dich vu that | HUT MAU (da sua 13/11): `src/hut-that.js` (main chup MOT anh `getSources` cua man do khi nguoi dung mo Hut mau, giu cho ca luot chup, phuc vu `aioshot://that/...bin`, BGRA tho) + `src/overlay/hut-ghep.js` (ghep theo o 8x8 thang luoi cua ca khung: o cung noi dung lay diem nguyen goc; o da doi, video, con tro giu mau cua luong va kinh hien `≈ #MA`). Nguong (do sang tung diem <= 8, trung binh sac cua o <= 5) lay tu 51.244 o dung yen do that: nhan 99,85 %. Tren khung that: 14,9 % -> 95,2 % diem dung, phan con lai danh dau gan dung. Trang chup nap RONG RA toi luoi 8 (o cut o mep vung bi tu choi oan, bai do bat duoc o man 125 %). **`npm run test:hutthat` 37 muc + `npm run test:hutmau` 124 muc** (ca hai chay an; raw gia nay la I420 gia lap `scripts/test/gia-lap-i420.cjs`, da doi chieu 14/14 mau do tren man that; doi chung `luong` = bo anh nguyen goc thi phai truot). **ANH LUU RA VAN DI QUA KHUNG I420: CHUA SUA, cho anh chot** (dung vung keo-chon so loi #8 #9, xem PROGRESS 13/11). Luat: **dich vu gia trong bai do phai SAI GIONG dich vu that; "PNG lossless" chi noi ve buoc nen, khong noi ve nguon; getSources khoa luong chinh 0,1-0,4 giay nen chi goi khi nguoi dung mo Hut mau, khong goi luc bam phim chup** |
| 33 | **PHIM CHUP BAM KHONG AN: boot `dang-ky=FAIL`** (4/7 lan boot tu 04/11, so ghi "app khac giu, chua tim ai giu") | DA DO 13/11 tren may nha: **Lightshot dat CUNG phim Shift+`** (registry `HKCU\Software\SkillBrains\Lightshot`: `Hotkey_main_mod` 4 = Shift, `Hotkey_main_vk` 192 = phim `). Hai app cung xin mot phim toan he thong, app nao mo truoc thi duoc, nen luc OK luc FAIL. Ban cu thu lai 2 phut roi bo cuoc: thoat app kia xong van phai mo lai AiO | 0.11.1: het 2 phut thu nhanh (24 lan x 5 giay) thi thu THUA moi 30 giay cho toi khi duoc, chi ghi log khi doi trang thai; thong bao `app.phimBiGiu` luc boot giu nguyen. Luat: **phim "luc an luc khong" -> liet ke app chup man hinh / bo go dang chay va doc cau hinh phim cua chung TRUOC khi sua ma; khong tu tat app cua anh** |
| 34 | **CHU SAN PHAM BI KHOA CHUP TREN MAY MINH** (12/11: het dung thu sau khi file ban quyen thanh so 0 vi sap nguon, so loi #30; run-log 08:53 + 09:06 `capture: KHOA`) | May nha khong con ma trong `ban-quyen.json`; dung thu tinh lai tu 28/10 nen het 11/11 | **BAN CHU** (13/11, anh: "cai ban moi tren may anh ban ko can key"): `node scripts/cai-tai-cho.mjs --ban-chu` ghi dau van tay cua MAY DANG NGOI vao package.json BEN TRONG ban dong goi (`extraMetadata.aioBanChu`); `src/ban-chu.js` + `BAN_CHU` trong main.js chi bo khoa chup khi dau van tay trung may dang chay (chep sang may khac van hoi ma). Repo + `npm run dist` + quy trinh GitHub KHONG co truong do: **`npm run test:banchu` 15 muc**. ☠️ Sau khi nap `--ban-chu`, `dist/win-unpacked` la ban chu: phat hanh phai `npm run dist` lai tu dau, KHONG chep thu muc do. Nap lan sau tren may anh nho them `--ban-chu`, khong thi app lai hoi ma |
| 35 | **DOAN QUAY DAU TIEN SAU KHI MO APP DUNG HINH 0,8 toi 1,3 GIAY** (em tu bat 28/12 khi chay bai do tren ma goc: `xuatgif`, `thoatquay` luc dat luc truot) | Bo nen H.264 cua card can khoang 1 giay de khoi dong lan dau trong moi tien trinh; MediaRecorder giu khung lai roi bo, file van dem du thoi luong. Do may nha 28/12: 3/3 luot tu dung dung hinh 0,8 toi 1,3 giay o giay dau, duong quay that cua app 1,29 giay. Cac doan anh quay 13/11 khong bi | `src/luong/luong.js hamNong()`: truoc luot quay dau tien, bo nen chay thu mot doan nho (tran 6 giay); doi lai luot quay dau vao tre them 0,7 toi 1 giay. **`npm run test:moquay` 7 muc**; sau khi ham nong 6/6 luot khong dung hinh. Bai do nao tu quay video thi goi `scripts/test/ham-nong.js` truoc, khong thi luc dat luc truot. CHUA do: may khac, Mac. Vung quay be hon khoang 32x32 px: may nay khong quay duoc (20x14 hong, 32x32 va 200x24 duoc), chua sua |
| 36 | **DAI STORYBOARD / BUOC TAI LIEU / BAN NOI KEO THA MAT IM LANG KHI FILE DANG BI KHOA HOAC DIA DAY** (soat 28/12, chua thay tren may anh) | Cung goc voi #16, #17, #30: ham doc tra rong cho moi loi roi ham ghi de len; ghi thang vao ten that nen dia day de lai file cut | `ghi-ben.js`: `ghiHet` (ghi toi khi het byte), `chotTenMoi` (dat ten that bang lien ket cung, KHONG BAO GIO de len file da co). `kho-dai.js`: so dai hong thi dung lai tu `khung-*.jpg`, dang bi khoa thi khong dong toi. `tai-lieu-main.js`: buoc thieu anh van giu, nhap hong cat sang `nhap.cat-*.json`, xuat Markdown thay ca bo hoac khong thay gi. `kho.js`: nho ban noi tao luc file bi khoa, ghi so sau. **`npm run test:soat2812` 111 muc, moi muc co doi chung tren ma cu**. Luat: ten file moi = lay ten trong roi chot bang `chotTenMoi`, dung `existsSync` roi ghi la co khe cho hai viec trung ten |
| 37 | **DOI MA BAN QUYEN: GO MA MOI SAI MOT CHU LA MAT LUON MA DANG DUNG TOT** (soat 28/12, chua khach nao bao) | `kichHoatTrong` tra cho cua ma cu TRUOC roi moi xin ma moi: ma moi sai hoac rot mang giua chung thi khach khong con ma nao, het dung thu la khoa chup | Xin ma moi truoc, ghi trang thai moi xuong dia, ghi duoc roi moi tra ma cu (`choTra` + `traChoCu`); tra khong duoc thi cat lai, lan hoi Polar sau tra tiep. Muc trong `test:soat2812`. Luat: doi mot thu dang dung tot = thu moi phai nam chac roi moi bo thu cu |
| 38 | **NAP FILE CSS CHUNG VAO MOT CUA SO CU LAM THU DANG AN LOI RA** (em tu bat 28/12 khi dem bo nut sang Cai dat: ba nut "Huy" hien het) | Lop chung khai `display` (`.nut{display:inline-flex}`) de len `[hidden]` cua trinh duyet; cua so cu dua vao `[hidden]` ma khong co luat rieng. Cung ho voi "CSS de len co che AN" 31/08 | Dau `assets/bo-nut.css` co danh sach `.nut[hidden], ... { display: none !important }`, them lop co display thi them ten vao do. **`npm run test:matphim`** muc 1 quet moi `[hidden]` cua 21 man, co doi chung. Luat: dem mot file CSS chung sang cua so moi thi chup TRUOC / SAU bang `scripts/test/chup-moi-cua-so.cjs` roi nhin bang mat, dung chi doc CSS |
| 39 | **KHACH KET MA KHI MAY CU HONG / MAT** (em tu ra 28/12, chua khach nao bao) | 07/11 doi "1 ma = 2 may" thanh "1 ma = 1 may" nhung cau loi va man Cai dat van chi co mot duong: bam Huy tren may cu | `TRANG_KHACH` trong main.js + kenh `bq:quan-ly`: dong "Mat ma hoac doi may?", nut "Go may cu", nut "Quan ly ma". **`npm run test:doimay` 42 muc**. Luat: doi mot con so kinh doanh (so may, gia, han) thi di lai MOI nhanh loi cua no, hoi "khach khong con thu minh bao ho dung thi sao?" |
| 40 | **ANH LUU THIEU O CHE DANG KEO DO; O CHE LECH KHOI CHU** (soat doc lap 28/12, co san tu truoc, chua thay tren may anh) | (a) `xong()` chi lay `shapes`; net dang giu chuot nam o `veStart` + ban xem truoc, nen giu chuot ma bam Enter (hay phim nem) la anh luu thieu no. (b) Duong du phong `roiVeJpeg` cat anh nen theo DPR trong khi anh nen co the con la ban NHANH nua do phan giai (0.5.2) -> nen lech, o Che nam sai cho | `chotNetDo()` o dau `xong()` va luc boc; quy doi theo `naturalWidth / own.w`. **`npm run test:bocnem`** phan "soat" (doi chung `netdo`, `nuaanh`). Luat: MOI duong dua anh ra ngoai phai chot net dang ve do truoc; cat anh nen thi quy doi theo co THAT cua anh, khong theo DPR |
| 43 | **HINH TRONG CUA SO GHIM NHOE O CO LE** (em tu bat 29/12 khi mo anh chup ra nhin, truoc khi nap) | `#frame` can giua bang `left:50%` + `translate(-50%,-50%)`: be rong le (563) thi nua diem anh, ca lop hinh bi noi suy. Co chan (512) khong bi nen bai do mot co thi khong thay | Can giua bang `inset:0; margin:auto`, khong `translate` theo phan tram cho thu gi can sac. `test:ghim` do net o nhieu co (muc NET), so voi Lanczos tu viet |
| 42 | **VUNG THA CHOP TAT KHI NGUOI DUNG NHICH TAY** (anh bao 29/12 sau khi dung that 0.14.0; bai do 201 muc khong thay) | Vung nhan day 44 DIP, moi khung tinh lai tu dau, khong nho dang bat hay khong. Bai do chi thu "toi noi roi tha", khong thu "toi noi, nhich ra, roi tha" | Vung keo tha nao cung phai co TRE: nguong ra xa hon nguong vao (`batTui`, 1,35 lan). Bai do keo tha phai co canh nhich nguoc lai va canh di lung tung roi tha (`test:bocnem` phan "bat") |
| 41 | **BAI DO TRUOT MA THOAT MA 0** (28/12: `test:lamdep` truot 2 muc tu 0.13.0 ma chuoi lenh van coi la dat) | Bai Electron huy het cua so roi moi `app.exit(1)`; Electron mac dinh het cua so la tu thoat ma 0, toi truoc | Moi bai do co cua so: `app.on('window-all-closed', () => {})` ngay dau. Chay ca loat thi doc dong TONG, dung chi doc ma thoat |
| 14 | **Video quay GIUT "nhu thieu fps"** (0.8.0, anh bao 01/10 sau khi xem lai trong Khay video) | File ghi 30 khung/giay nhung HINH THAT chi doi 5 lan/giay: luong chay san cua cung man xin toi da 5 khung/giay va Chromium chia CHUNG mot bo chup cho moi luong cua cung man -> luong quay 30 fps mo them van chi nhan 5 hinh/giay; 25 khung con lai moi giay la khung lap. Do: bang dem tren man 60 Hz so chi nhay moi 12 lan ve; 3 file that cua anh hinh doi moi 6 khung (53-56 lan/file), 13 % khung co hinh moi. ☠️ Lot luoi vi bai do chi DEM khung/giay (29-30 nen bao dat) va md5 tung khung dem THIEU khung lap (bo nen H.264 tinh chinh dan nen khung lap khong giong het tung bit: bao 2,5-10 % trong khi that la 87 %) | `src/luong/luong.js`: luc quay NANG luong chay san cua man do len 30 khung/giay (applyConstraints), quay xong ha ve 5; ve theo khung that (MediaStreamTrackProcessor, du phong requestVideoFrameCallback) + `captureStream(60)` de bo ghi tu bat khung (☠️ KHONG `captureStream(0)` + `requestFrame()`: 2 / ~35 luot moi lan goi ra HAI khung), man dung yen thi giu nhip 30 bang hen gio. **`npm run test:nhipquay`** (hien bang dem 400x140 ~30 s — hoi anh truoc): cach mac dinh >= 85 % dung nhip, lap <= 3 %, rot <= 1 %; DOI CHUNG cach cu phai bi bat. Luat: **do video = doc NOI DUNG tung khung (bang dem / muc khac biet giua 2 khung), khong dem so khung; dung vao luong-chup / luong.js thi chay lai bai nay** |
| 13 | **Vien quay Storyboard LOT VAO ANH** (0.7.4, anh chup 29/09 08:09: 3/6 khung dinh cam 31 px canh tren + trai) | Windows KHONG cho cua so mong hon ~30 px (do 29/09 man 150%, 7 cau hinh: mac dinh 301x31, thickFrame false 300x38, transparent 300x38, minWidth/minHeight 1, setMinimumSize(1,1), type toolbar 4x300 nhung 300x38) va tra cua so TO THEM 1 px phai/duoi (40 -> 41). Thanh 3 px xin o mep vung phinh 31 px LAN VAO vung | 0.7.6: `src/vien-quay.js` — moi canh 1 cua so >= 40 px cach vung 2 px (KE) + `setShape` giu net 2 px + `setContentProtection`; sau khi hien do `getBounds`, cham vung thi huy + run-log `CANH BAO vien`. `npm run test:vienquay` (2006 vung, ep 40 px + 1 px, doi chung hinh cu phai truot). Luat: ~~cua so phu nho KHONG BAO GIO xin co < 40 px~~ **SUA 01/10: co toi thieu tinh theo DIEM ANH THAT (~57-58 px), khong theo DIP: 150% -> 38 DIP, 125% -> 46 DIP (run-log 12:56: xin cao 40 duoc 46, canh tren bi huy, doan anh quay mat 1 canh vien), 100% -> ~58 DIP (suy ra, chua do). Cua so phu nho xin >= 64 DIP** (`DAI = 64`; bai do ep 58 + doi chung so do that man 125%). ☠️ **SUA 29/09 09:18: setShape tren cua so DAC van ve phan ngoai hinh mau TRANG** (do tren nen #202020: ca dai 40 px ra f3f3f3, anh thay "vien trang"; setShape sau khi hien cung vay) -> vien = cua so TRONG SUOT, thickFrame false, net ve bang HTML `src/dem/vien.html`; anh cham "qua dep". Van nam NGOAI vung (video phan cung qua vien: chua do) |
| 12 | **Test bung cua so len man anh DANG LAM** (24/08 khay thu 2; 15/09 selftest + video spike + exe dong goi chay lan 2 -> `second-instance` cua ban cai BUNG overlay; anh: "bật overlay xong để đó hả em") | selftest/harness = chup THAT tren man that; exe cung ten chay lan 2 thua lock -> ban cai nhan second-instance = startCapture | Anh dang ngoi may thi KHONG chay selftest/exe thu — xin gio truoc; `AIO_USERDATA` cho ban dong goi; run-log ghi `boot: da co ban khac dang chay` |
| 9 | **"DAT o cong ty, may NHA van y chang"** (31/08 toi — chuoi keo-chon vua cham DAT buoi trua; sau 0.4.1 con "keo va GIU giat 15xx/1405") | HAI goc cung mot kich ban bam-chuot-khi-grab-dang-chay: (a) base64 ~5,7MB qua IPC do vao renderer DANG keo (6/6 luot drag-start dinh 20-40ms sau grab-xong); (b) main nhan drag-start MUON ~880ms moi hoi con tro lay NEO — tay da keo 100-150px -> neo main LECH neo local -> giu yen tay la 2 nguon nhap nhay 2 so khac nhau, vung LUU cung lech | 0.4.1: anh di `aioshot://`, IPC chi mang URL. 0.4.2: neo = DIEM MOUSEDOWN renderer gui kem drag-start; con tro TRONG man chu thi main khong ve man chu (local la nguon duy nhat), ra ngoai (vat man) main moi ve. Run-log ghi `keo gap-max` + `con tro luc main nhan da troi Xpx` — "muot" phai la SO tu may man LON nhat. Duong frozen/neo dung vao PHAI chay du 4 harness (drag · keo-vat-man · frozen-storm · composite) |

**Bay 1-lan nhung se can lai khi them tinh nang** (deu da co chot trong code —
DUNG go):
- **GHIM XEP HANG O GOC MAN + TO NHO GIU NET + KHUNG XEM TRUOC (0.16.0, 29/12; anh dat hang bang giong: "tuy chinh cai kich thuoc pin... do phan giai no khong thay doi", "trong setting anh muon co mot cai preview pin kich thuoc", "mac dinh o goc phai... goc trai", "cai khay tu dong gap lai thanh mot cai icon", "xep o duoi duoi duoi").**
  Nguoi xai: ghim mot tam (nem len tu man chup, hoac bam anh trong khay) la no bay ve goc tren ben phai, tam sau nam ngay duoi tam truoc. Lan chuot tren tam ghim, nam goc, hoac phim + / - de to nho; phim 0 ve co mac dinh. Dong mot tam thi cac tam duoi don len; keo ra cho khac thi roi hang, tha gan hang thi vao lai.
  Nem len thi khay tu gap ve nut tron. Cai dat > "Ghim len man hinh": co mac dinh (10 toi 45 % be ngang man), ben trai / phai, man hinh nho xem truoc. Ve tren tam nho thi no phong ra co that, xong tu thu ve. Vi du doi thuong: may to giay ghi chu dan mot cot o mep man hinh, go mot to thi cac to duoi xich len.
  Builder: `src/xep-ghim.js` = phep tinh co + cho, dung CHUNG cho main, man chup (hinh bay toi dung cho) va khung xem truoc · `src/ghim-xep.js` = giu hang, dich cua so, doi co, ve · `main.js ghimAnh()` = MOI duong ghim anh di qua day (dung goi thang createPinWindow) · `pin.js veSac()` ve lai anh goc bang Lanczos (`pinNet` trong preload) dung so diem man.
  `khay-thu.js` them `veNut()` (gap ve nut du dang de "Khong thu") va `bay()` (hinh bay tu o trong khay). Cau hinh: `ghimCo`, `ghimPhia`.
  ☠️ Cho de hong: (1) `rec.image` va file KHONG BAO GIO doi co; canvas `#net` chi de nhin, khong dem luu. (2) `rec.dipW` = co HIEN, `rec.dangVe` = co luc VE; `lop.dipW` gui kem luc luu la co ve, dung lay lam co hien. (3) Nem len giu man chup toi khi cua so ghim hien roi moi dong (tran 1,2 giay); file luu SAU khi ghim, nen cho nao can duong dan phai `await rec.choFile`. (4) Trong pin.js da co san ham `veNet` (net ve): dat ten moi phai grep truoc. (5) Hai tam ghim CUNG file: moi `pin:data` mang so ban anh `ban` (tinh theo FILE, `banFile`), trang gui lai luc luu; tam khac da ghi ban moi hon thi KHONG ghi (tam sau ghi de la mat net Che). Luu cua cung file xep hang (`hangLuuPin`); dang ghi thi chep dung `rec.anhCho`, khong keo file, khong doi ten file, `pin:lop-doc` doi ghi xong. (6) Man Cai dat phai nam TREN tam ghim (keo co len to la tam ghim che mat chinh thanh truot).
  MVP (so): `npm run test:ghim` 89/89, ~58 giay, an: chay CHINH main.js + moi trang that voi cua so offscreen (`ghim-main.cjs`, dung lai duoc cho tinh nang khac) o man 100 % va 150 %, kem mot ban co y lam hong 6 cho. CHUA: chuot that cua Windows, do muot tren man that, hai man, Mac.
- **BON HINH THANG BAT HINH (0.15.0, 29/12; phan mep man cua BOC VA NEM ngay duoi, doc cai nay truoc).** Anh dung that roi che: "keo vao 1 xiu la mat hieu ung vao o do nguoi dung se kho chiu la cho do no dang nhan khong", roi ve tay hinh thang o bon mep.
  Nguoi xai: cam hinh len la bon hinh thang tho ra; lai gan cai nao cai do vuon ra don; vao trong thi no sang cam, ghi "Tha vao khay", hinh thu nho chui vao; keo nguoc ra mot chut van sang; keo ra giua moi tat. Vi du doi thuong: nguoi kia da chia tay ra do thi khong rut lai vi minh khung nua giay.
  Builder: `boc-nem.js` `kichTui` (co theo man: sau 28 % cao / 22 % rong) · `trongTui` · `batTui` (tre RA = 1,35) · `veThang` ve svg MOT lan moi co man, sau do chi transform · nap z 21, hinh z 20, long z 19.
  ☠️ LUAT: vung nhin thay = vung nhan, dang sang = tha la vao dung do. Doi nguong nao cung phai chay lai phan "bat" cua `test:bocnem` (co ngau nhien `AIO_HAT=<so>`, chay tren ma cu `AIO_GOC=<thu muc>`, doi chung `buongsom`, `vunghep`, `mep`).
  Cho de hong (0.15.1): "dang sang" la thu tren KHUNG VUA VE (`tay.hien`), khong phai so moi tinh; moi cho goi `cachMep` deu phai dua `tui.ghim.lech` (Mac tru thanh menu), quen mot ben la dung yen cung bi bat.
- **CONG CU TU DIEN KHI DUOC CHON (0.15.0, 29/12; anh: "anh muon khi cac tool khi duoc chon no co hieu ung nua nha em").** `assets/cong-cu-dien.js` + muc cung ten trong `assets/thanh-cong-cu.css`, chung cho man chup va anh ghim. Them cong cu moi: them mot khoi `.dien[data-tool="..."] > svg`.
  Khong duoc doi co / doi cho nut that (bai cu do tung diem anh), chi cho icon va phim gia chuyen dong. `npm run test:congcudien` 25 muc. ☠️ Su kien `cancel` cua WAAPI toi MUON, sau khi luot moi da bat dau: ham don dep phai kiem minh con la luot moi nhat (`conToi`).
- **CANVAS: DANG CHON = CANH CUA CHINH VAT SANG LEN (0.15.0, 29/12; anh: "cho no cung nam voi object luon di em dung co tao vien nua").** Khong bao gio ve them khung / outline nam NGOAI vat. Bien `--net`, `--quang` trong `src/canvas/index.html`; loai vat moi phai co luat `.chon` rieng + nut doi co nam tren canh. Bai: hai muc cuoi pha 1 cua `test:canvasfigjam`.
- **BOC VA NEM (0.14.0, 28/12; anh xem 3 y tuong chay duoc roi chon: "a thay A kha la hay do em rat la creative em giup anh lam va kiem tra do muot ma khi su dung ap").**
  Nguoi xai: khoanh vung xong, goc duoi phai cua khung he mot mieng giay gap. Nam goc do keo = manh hinh bong khoi man, cam tren tay, de lai lo sang cam. Nem XUONG = vao khay · LEN = ghim noi dung cho vua bay toi ·
  TRAI = mo Canvas, nhay toi tam do · PHAI = chep hinh san roi mo trang Claude / ChatGPT / Gemini (chon trong Cai dat), nguoi dung tu Ctrl+V. Tha nhe = dan lai. Phim mui ten = nem bang phim. Enter / Xong / Ctrl+C y nhu cu.
  Nem di dau anh cung da luu + vao khay truoc. App KHONG gui hinh di dau. Vi du doi thuong: xe mot trang tap chi, tha vao khay, dan len tuong hay dua cho nguoi ngoi canh.
  TREN WEB (30/12): section `#peel` cua trang ban chay chinh file nay trong iframe. Sua `boc-nem.js`, `boc-nem.css`, `xep-ghim.js`, `phim.css` thi chay `node "Website/Nhap web ShotSave/boc-nem/chep.mjs"` (them `kiem` de chi so).
  Builder: `src/overlay/boc-nem.js` (hinh + tay; WebGL luoi 40x28, may khong card thi lop 2D) + `boc-nem.css`; overlay.js chi dua vung / hinh va noi vao `xong(copy, nem)`; main.js `denNoiNem()` chay SAU luu + vao khay; Canvas nhan `canvas:toi-tam` (ten file).
  Cho de hong: (1) pointer + preventDefault, KHONG doi sang mouse* (batDauVe se ve mot khung de len); (2) Chromium gop nhieu lan chuot nhich thanh mot pointermove: phai doc getCoalescedEvents(); (3) nhan o mep con sang (130 ms sau cu quat) thi tha ra phai di
  toi do; tha cham sat mep chi tinh khi tay da di VE mep do >= 40; (4) nen vung chon, texture, lenh ve lam san luc ranh (`lamSan`, `dienThu`), bo di la lan nam dau khung 50-67 ms; (5) mat chuot / mat tieu diem -> dan lai.
  MVP (so): `npm run test:bocnem` (an, ~70 giay, 201 muc, 11 ban co y lam hong) · `npm run test:bocnemthat` (☠️ man that ~50 giay, tu dung neu may vua co nguoi dung; `gpu=yeu` ep chip do hoa yeu; doc khung THAT len man tu vet PipelineReporter).
  28/12 may nha 2560x1440 60 Hz, 5 lan nem: RTX 3060 501 khung / 1 khung cham (33 ms); Intel UHD 770 501 khung / 4 khung cham luc may ranh, 733 / 15 luc phien khac dang render. CHUA: chuot THAT cua Windows (hop hoi mat khau dang mo, Windows chan chuot gia lap; do bang chuot cua Chromium), man 125 / 150 % that, hai man, Mac, anh chua dung.
- **CANVAS KIEU FIGJAM / MIRO (12/10 toi; anh: "mirro - figjam co gi lam tuong tu di em", roi "lam het roi kiem tra").** Nguoi xai: thanh cong cu doc ben trai
  (V chon · H keo bang / giu Space · N ghi chu dan · T chu · R O D hinh · A mui ten · P but · L da quang · K the link), chon nhieu (khoanh, Shift, Cmd+A), thanh ngu
  canh tren phan chon (mau, can hang, chia deu, xep gon, len / xuong, khoa, nhan doi, xoa, PNG / PDF), Cmd+Z / Shift+Cmd+Z, Cmd+C / V / D, Cmd+L, dan + tha anh / link
  tu ngoai, keo tam ra app khac (nut goc tam hoac giu Alt), tim (Cmd+F), "Moi nhat", ban do nho, xoa khung (bam hai lan, chi khi thu muc chi con ban noi).
  **Space tren tam dang chon = XEM NHANH**: Mac mo Quick Look THAT (`BrowserWindow.previewFile`) + phim Left / Right toan he thong CHI trong luc no mo (tu nha khi
  Canvas lay lai tieu diem / app mat tieu diem / 2 phut; `qlBatDau / qlTat` o main.js); noi khac / dai Storyboard: lop phong to trong Canvas co mui ten.
  Builder: thu KHONG phai anh (`vat noi net z khoa`) chi nam trong `canvas/bo-cuc.json` (`canvas-kho.js luuVat`), khong tao file. Trang = 3 file dung chung `window.CVX`:
  `canvas.js` loi · `canvas-vat.js` · `canvas-tien.js`; moi thao tac co lich su qua `X.chup() / X.day(truoc, sau)`; khoa: `o: v: c: s: f:`. Thanh ngu canh
  (`capNhatNgu`) tu chon cho khong cham thanh cong cu / ban do / nut tron / o tim. Bai do: `test:canvas` (42), `test:canvasapp` (14), `test:canvasfigjam` (chuot / phim
  that cua Chromium, 2 pha + che do `AIO_THU_HIEN=1` cua so co tieu diem). CHUA: Quick Look that + phim toan he thong chua bam tren man that, Windows chua chay, OCR thu vien.
- **CANVAS Y TUONG (0.10.0, 12/10; anh: "canvas giong Miro - mot canvas tong hop y tuong", "group o canvas, folder se group theo va dat ten y chang").**
  Nguoi xai: menu khay he thong -> "Mo Canvas y tuong": bang tu do bay moi anh / video / dai Storyboard; khung co tai thu muc mau = thu muc con cung ten
  trong thu muc anh; tha tam vao khung la no co mat trong thu muc; sua trong Finder thi lan mo sau bang doi theo. Vi du doi thuong: cai ban lam viec trai
  day anh in, moi xap anh co mot bia ho so ghi ten, va tu ho so ngoai doi tu sap theo dung nhu vay.
  Builder: THU MUC la su that ve "tam nao thuoc khung nao" (`canvas-kho.js dongBo`), so `canvas/bo-cuc.json` chi giu vi tri + mau. ANH GOC KHONG BAO GIO
  bi chuyen / xoa: vao khung = ban noi (hard link), ra khung = bo ban noi CHI khi cung ma file voi anh goc. Them thao tac moi tren thu muc thi giu dung
  luat do va them muc vao `test:canvas` (co doi chung). Trang chi ve trang thai main tra ve; sau moi thao tac doi thu muc thi lay trang thai moi.
  Dung vao cach xep (`dongBo` muc 3) -> chay lai khoi "800 anh" cua `test:canvas`: bo 6 anh KHONG thay loi khung de nhau.
  Xong ban dau = `npm run test:canvas` 30 muc + `npm run test:canvasapp` 14 muc (app that, cua so an). CHUA dat: anh chua dung that; Windows chua chay;
  chua theo doi thu muc tuc thoi; chua co ghi chu dan, xoa khung, keo ra app khac; 778 anh o may cong ty chua do.
  TREN WEB (12/10, anh: "canvas la phan rieng", "tao cho no mot section moi"): Canvas co SECTION RIENG `#canvas` trong `Website/AiO ShotSave Web/index.html`,
  KHONG nam trong rap 17 tinh nang. Bang tren web la ban thu nho chay duoc (khach keo tam vao khung, sua ten khung, cua so "Thu muc anh" doi theo), dang
  chep tu `src/canvas/index.html`. Doi dang / hanh vi Canvas trong app thi sua ca section do. Web chi ve anh + video (dai Storyboard vao khung chua vao
  thu muc). Chua bo cai nao co Canvas trong khi web da gioi thieu. Nhat ky: `PROGRESS.md` goc repo, muc [web] 12/10 14:59.
- **TRANG STORYBOARD "PHONG CHIEU" + BO NUT MOI (28/12, ban 0.12.0; anh: "cai trang storyboard a thi anh thay cai UI no hoi bi xau va no bi cu roi", "cai nut nay no chua co duoc dep lam").**
  Nguoi xai: mo ra la dai moi nhat hien to o giua va tu phat mot luot; ban dieu khien duoi hinh; cuon phim 6 khung co kim chay, re chuot de tua. Vi du doi thuong: phong chieu nho o studio, bam la xem, ung thi keo cuon phim ra gui.
  Builder: `src/khay/index.html` (khung) · `src/khay/phong-chieu.css` (bo cuc) · `src/storyboard/storyboard.js` (dieu khien) · `assets/bo-nut.css` (nut). Phan ve anh dai xuat ra khong doi mot dong. Bo nut chi nap o `src/khay`; cua so khac muon dung thi nap CHINH file do sau `chuan-canvas.css`, khong chep so.
  Cho de hong: doi dai / xoa dai / sang the Video phai dung phat va huy hen gio cua dai cu; chep va luu lay anh ve san cua DUNG dai dang xem; dai chi con 1 khung; so SHOT goc giu nguyen sau khi bo khung; mot dai duy nhat thi an cot trai.
  MVP (so): `npm run test:storyboardui` (an, cua so offscreen, chuot / phim that cua Chromium): 5 co cua so x 2 ngon ngu khong tran, khong cat chu; hinh chieu dung khung kim dang chi (doc ma tren diem anh); tuong phan >= 4,5:1 ke ca khung trang toat; the Video 28 be rong x 2 ngon ngu x 3 trang thai. CHUA dat: anh chua dung tren app that, keo that ra app khac, ti le 125 / 150 %, Mac.
  Chuan cu (07/12, mau B "the noi") van dung cho Cai dat, Step by step, khay noi. Anh CHUA chon giua A (phong chieu, dang lam) va B; doi sang B thi giu nut va du lieu, chi doi bo cuc.
- **CHUAN GIAO DIEN HIEN HANH = "MAT PHIM" (28/12, ban 0.13.0), ap cho MOI cua so. Muc "CHUAN CANVAS" ngay duoi la lich su: con dung phan bo cuc thanh tren 72 va icon, chat lieu nut / the da thay.**
  Bon file, nap theo thu tu: `assets/tokens.css` (mau chu, cam, font) -> `assets/phim.css` (bien `--phim-*`, `--cam-*`, `--ranh-*`, `--the-*`, `--ban-*`, `--do-*`) -> `assets/chuan-canvas.css` (thanh tren 72) -> `assets/bo-nut.css` (.nut, .nut.chinh, .chon-nhom, .o-cv, .o-mau, .keycap, .truot, .hieu, .dong) -> file rieng cua cua so.
  Cua so TRONG SUOT (khay, ghim, dong ho, the lan dau) KHONG nap chuan-canvas.css (no to nen body); chi lay bien tu phim.css. Man chup + anh ghim dung chung `assets/thanh-cong-cu.css`.
  Luat nhin: phim noi = bam duoc · ranh lom = cho chon / cho go · phim noi trong ranh = dang chon · MOT phim cam moi man · vach den cam = cong cu dang dung · thu nguy hiem chi do khi re chuot. Khong vien, khong o long o.
  Sua mau / bong: CHI sua phim.css. Sua xong chay `npm run test:matphim` (~10 giay) va chup lai bang `scripts/test/chup-moi-cua-so.cjs`.
- **CHUAN GIAO DIEN = CANVAS (anh chot 07/12: "dong bo voi lai UI canvas - lay canvas lam chuan", "toan bo he thong anh can dung mot bo Icon").**
  Truoc 07/12 chuan la man Cai dat (anh chot 28/09). MOT nguon so: `assets/chuan-canvas.css` (nen #0c0c0d · thanh tren 72 = 2 khoi noi 40 / bo 12 ·
  the noi `.the-noi` bo 18 nen #171717 vien trong suot · `.cum-nut` = hang xep nut cao 40 KHONG khung, nut vien thuoc 32 / bo 16 trang 8 %, chu 500 13,
  icon 16 + chu cach 7 · nut chinh `.nut.chinh.tron` 36 / bo 18, 700 13 · o nhap `.o-cv` 40 / bo 12). Than cua so theo MAU B tu 20:07 (xem duoi).
  Nap SAU khuon cu, TRUOC file rieng cua cua so. DA CHUYEN (07/12): `src/khay` (Storyboard / Video), `src/tai-lieu`
  (Step by step), `src/settings` (Cai dat, mau B). CHUA: overlay, ghim, Tim anh, Lam dep, Sua video, the lan dau (van khuon Cai dat cu; `storyboard.css` giu nguyen vi
  sua-video dung chung + `test:storyboard` khoa). Cua so moi / cua so sua lai: nap file chung, KHONG chep so sang file rieng.
  KHAY NOI `src/shelf` da chuyen 07/12 12:26, la THANG GON: KHONG nap file chung (file do to nen body, khay can trong suot); nen dac #171717, khong
  bong, thanh 36 (cao hon la mat hang anh o co 380x128 anh khoa), nut 26 bo 8, icon 15, the bo 18, o anh bo 10; khay <= 330 px rong giu so do gon cu.
  ☠️ 07/12 19:25 anh che "phan UI cua he thong app em lam xau qua": chep SO cua Canvas (bo goc, chieu cao) CHUA du. Thu lam Canvas dep la it thu, MOT
  lop be mat (khong o long o), nut khong vien, chu thuong 500 (chi tieu de dam), mot mau cam cho trang thai dang bat.
  ANH CHON MAU B "THE NOI" (07/12 19:4x, "B em") = ngon ngu chung cho than cua so: the #171717 bo 18 KHONG vien KHONG bong tren nen #0c0c0d · cum lua chon =
  vien thuoc khong vien nen #0c0c0d, o 28 bo 14, o dang chon trang 14 % · nut phu = vien thuoc 32 bo 16 khong vien, nen trang 8 %, chu 500 12.5 · nut chinh
  cam 36 bo 18, 700 13 · Bat / Tat = CONG TAC 44x26 (bat = cam) lam bang CSS `:has` tren cum `.chon-nhom.nho` co dung 2 o, JS khong doi · nhan 13.5 / 500,
  goi y 12 / 400, ten nhom 12 / 600 khong chu hoa · duong ke giua hang trang 6 %. Thanh tren van la 2 khoi noi cua Canvas (co vien, co bong).
  Cai dat DA chuyen (19:57): `src/settings/settings.css` la khuon the noi, nap sau `chuan-canvas.css`. Khuon Cai dat CU dong bang o `assets/khuon-cu.css`:
  Step by step nap no lam nen mong, `test:storyboard` so 7 khoi cua `storyboard.css` (sua-video con dung) voi no. KHONG sua file do de doi giao dien; xoa khi
  tai-lieu + sua-video chuyen xong. ☠️ `settings.js` ghi de `className = 'msg…'` cua dong bao: luat CSS cho dong bao / duong ke phai khop theo cau truc
  (`.hang + .msg`), khong theo lop `.hang-msg`. Mau cu de so: `nhap/ui-chuan-canvas_2026-12-07/settings-3-ban.png`.
  Icon: MASTER.md LUAT 02 (luoi 24, net 1.9, dau tron), 106/119 icon da dung net (13 ngoai le co y: net day cua dau x nho, icon to dac). Mot khai niem mot
  hinh: tra icon da co trong app truoc khi ve cai moi. Nut co icon: chu nam trong `<span class="chu">` (dich() ghi textContent se xoa icon neu dat
  data-i18n tren nut). Moc an chu / xuong hang cua hang tieu de lay tu SO DO (ghi trong `khay.css`), khong doan. Logo: Canvas ve khac 11 cua so kia, CHO anh chot.
- **NUT TRON KEO DUOC (12/10 macOS · 07/12 them Windows; sua dong nay 07/12: truoc ghi "chi macOS").** Windows do bang chuot that:
  `npm run test:keonut` 6/6 (☠️ cuop con tro ~5 giay; goi PowerShell bang `spawn`, KHONG `spawnSync`: no chan luong chinh, su kien don lai roi toi
  trang cung luc = thuoc sai). Tat: `AIO_KEO_NUT=0`. Windows CHUA do: man ti le 125 / 150 %, man hinh thu hai. Nguoi xai: giu chuot tren nut tron roi keo, tha ra nut nam lai cho do va nho qua cac lan mo app; bam khong
  keo van mo khay. Builder: vi tri luu dang ti le `viTriNut { rx, ry }` trong `cau-hinh.json`; MOI cho tinh o nut phai goi `oTronNut(wa, viTri())` (thu,
  bung, damBaoNut) — them cho moi ma quen `viTri()` la khay bay ve goc cu trong khi nut nam cho khac. Keo = cong TONG do lech vao o luc bat dau, khong
  doc lai `getBounds` giua chung. Xong = `npm run test:khaynut` 5 muc KEO dat + `AIO_KEO_NUT=0` phai truot. CHUA dat: chua keo sang man hinh khac; macOS chua co so do
  voi chuot that (Windows da co, xem dau muc).
- ☠️ **KHAY BUNG RA MA "BI AN O DUOI" KHI DANG DUNG PREMIERE (02/10, sua lai 13:30 — ban ghi 11:5x SAI nguyen nhan):** run-log
  luc co Premiere: trang khay `an 1` 5/5 lan (Chromium bao cua so bi che), man trap 12-13 khung roi "bup" ra; khong co Premiere:
  `an 0` 10/10. Em TUONG Chromium tinh nham, tat `CalculateNativeWinOcclusion` -> log dep (`an 0`, du 24 khung, 8/8 lan) ma anh
  van thay khay khuat: **Chromium bao DUNG, khay nam DUOI cua so cua Premiere that**; tat co che do chi bit mat cai bao.
  Goc (suy tu bang chung: nut tron anh van thay + bam duoc, khay thi khong): `khay-thu.js` hien nut / san dien bang
  `showInactive()` + `moveTop()`, con khay chi `showInactive()` = hien lai dung cho cu trong thu tu tren-duoi. Chot:
  `hien(khay, true)` (khang dinh lai noi tren cung + `moveTop()`), va DE NGUYEN co che tinh bi che de `an` con noi that.
  13:43 anh xac nhan *"thay roi em"*; run-log luc do: 2/2 lan `an 0` (co che tinh bi che dang BAT), 24-25 khung. Bai do van
  KHONG tai hien duoc loi (cua so thuong khong che noi khay, 8/8 lan) -> cua so nao cua Premiere che khay: chua biet.
  Luat rut ra: **so do noi "trang ve du khung" KHONG noi duoc "nguoi dung nhin thay"**. Cua so noi "luc thay luc khong" ->
  kiem cua so nao nam tai tam no (WindowFromPoint, `theo-doi-khay.ps1` trong so 02/10) TRUOC khi dung toi Chromium; va moi cho
  `showInactive()` mot cua so noi deu phai di kem `moveTop()`.
- ☠️ **MAC: SO KHUNG DU MA MAT VAN THAY "KHUNG" LUC BUNG KHAY (04/10):** sau khi tat `backgroundThrottling`, run-log 4/4 lan
  24-25 khung, ho max 17-18 ms, anh van: *"kha muot nhung van khung"*. Bo dem rAF chi thay nhip cua TRANG, khong thay luc nao
  cua so len man. Goc (suy tu ma, KHONG do duoc tren man hinh; anh xac nhan bang mat 17:02 *"muot hon roi, okie"*): lenh cua
  so roi vao GIUA chuyen dong: `showInactive` + `moveTop` cua khay dung luc ong kinh toi noi, `hide` cua san dien luc man trap
  moi mo ~70%. Sua `khay-thu.js` `HIEN_SOM` (chi macOS): cua so khay len man tu DAU luot bung voi noi dung tang hinh
  (`body.an`, kem `pointer-events: none`), san dien an SAU khi man trap xong. So doi theo (1 mau sau sua, 4 mau truoc):
  `noi +3..+9/+16..+17` -> `+1/+2`; `main` 33-47 ms -> 11 ms; so khung giu 24-27. Dong run-log co `| som N` = da di duong moi.
  Luat: **KHONG goi show / hide / moveTop cua so nao trong luc mot chuyen dong dang chay; cua so can cho chuyen dong thi dua
  len man TRUOC (tang hinh), an SAU.** Windows chua ap (anh thay muot san); muon ap thi phai do lai tren Windows.
  Va: so khung dep ma anh van che thi DOC LAI THU TU LENH CUA SO quanh chuyen dong truoc khi di tim thuoc moi.
- ☠️ **DOC CHU (phim 5, 29/09):** Windows KHONG co bo doc tieng Viet (bang FOD Microsoft: vi-vn khong co goi OCR) ->
  app tieng Viet dung Tesseract (`src/ocr.js`). tesseract.js 5.1.1 co 3 bay CHI lo trong Electron / ban dong goi:
  langPath -> fetch loi; langs {code,data} -> Init loi; getCore luon nap core DAY DU (khong phai -lstm). Duong dung:
  cachePath=assets/ocr + cacheMethod 'readOnly' + asarUnpack node_modules. Doi gi o day PHAI do lai bang
  `"dist/win-unpacked/AiO Shot & Save.exe" --thu-ocr <anh> <ra.json>` (khong cua so, khong danh thuc ban dang chay).
  Chay electron tu shell cua Claude: bo `ELECTRON_RUN_AS_NODE` (VS Code dat =1 -> electron chay nhu Node tran).
  ☠️ NGON NGU GIAO DIEN ≠ NGON NGU NOI DUNG: ban dau chon bo doc theo ngon ngu app -> anh de app tieng Anh, doc chat
  tieng Viet -> 2 lan bam 5 deu ra bo doc Windows, mat dau ~20%. Nay Windows LUON Tesseract (sai 0,2-0,7%, ~1-1,5 s).
- `getSources` CHAN main ~0,5-1,5s: khong grab truoc khi overlay hien; UI theo
  chuot phai ve LOCAL trong renderer, khong cho main phat (0.3.9 "drop fps").
- Video MPO (YouTube) nhin xuyen cua so trong suot ra DEN -> PHAI dan frozen
  (0.3.10) + fade 160ms + decode truoc (0.3.11 "giut mot cai").
- `webContents.id` doc sau 'closed' = crash — cache `wcId` ngay luc tao.
- app.asar CHI DOC — log/anh cua ban dong goi phai ra userData / canh exe.
- Config: ghi ATOMIC (tmp+rename, 0.3.8); ~~doc fail tra {} IM LANG — file BOM
  tung lam JSON.parse chet, moi cai dat ve mac dinh khong ai biet.~~ **04/10 da co chot (so loi #17):** bo BOM, file hong
  cat sang `cau-hinh.hong-<gio>.json`, khong doc duoc thi dung ban trong RAM va KHONG ghi de, moi that bai co dong run-log.
- Hieu ung CSS lan RONG hon le cua so trong suot bi CHAT CANH ("khung vien
  xau" 26/08): luat `offset+blur <= PIN_PAD`.
- Keo cua so tren DPI le: gui delta TUYET DOI tu diem neo, cam cong don
  getPosition/setPosition (khay phinh 24/08).
- desktopCapturer MOT thumbnailSize chung UPSCALE man nho — goi RIENG tung man
  voi size native; moi phep cat/ghep do kich thuoc anh THAT roi quy doi.
- Accelerator backtick la `` Alt+` `` literal; bo ghi phim doc `e.code`.
- ☠️ **CSS de len co che AN phan tu** (bay "te le" 31/08): `#id{display:flex}`
  DE LEN `[hidden]` (id-specificity > UA) -> `el.hidden=true` vo tac dung;
  `animation:...both` giu opacity khung cuoi DE LEN `.hidden{opacity:0}`.
  Toggle .hidden/[hidden] ma khong an -> DO computed display/opacity, dung tin
  la da an. Sua: `#id[hidden]{display:none!important}` / fill `backwards`.
- ☠️ **KHONG xoa `vk_swiftshader.dll` / `vulkan-1.dll`** de giam dung luong:
  la bo render PHAN MEM du phong cho may YEU / khong GPU (gpucheck xac nhan
  app roi ve software rendering van OK nho no) — bo la may khach man den.
  `afterPack.js` chi xoa locale thua + dxcompiler/dxil (WebGPU, app khong dung).
- ☠️ **Dung luong Electron co SAN ~84 MB** (.exe Chromium 225 MB unpacked):
  cat locale+WebGPU shader la het phan an toan. Muon nhe nhu Lightshot (~5 MB)
  phai VIET LAI bang Tauri — quyet dinh lon, hoi anh Tien truoc.

**Bay THUOC DO ve GPU/hieu nang** (dinh 31/08 khi tim lag keo — deu la thuoc
hong, khong phai san pham hong):
- `getGPUFeatureStatus()` query QUA SOM (ngay app.ready) bao `disabled_software`
  GIA — GPU process chua init. Phai co CUA SO hien + cho ~3s roi moi query.
  May nay THAT ra la RTX 4060 Ti, gpu_compositing ENABLED.
- `requestAnimationFrame` cadence bi VSYNC khoa 60fps -> MU voi lag compositor.
  Con so 16.7ms phang li = thuoc hong, khong phai muot. Do lag ghep man that
  bang **CDP Page.screencast** (dem khung day ra man), khong bang rAF.
- Anh nen test PHANG (mau don) giau chi phi ghep — dung anh chi tiet + full-res.
- ☠️ Run-log truoc 0.4.1 ghi gio UTC (toISOString) — lech -7h so voi ten file
  anh, doc log tuong "chup tu trua" trong khi vua chup xong (suyt lac duong
  31/08 toi). Da sua sang gio dia phuong; doc log cu thi +7h.
- ☠️ Selftest khi BAN CAI dang chay: khoa single-instance lam selftest TU THOAT
  exit 0 (xanh gia) va BUNG overlay chup tren man nguoi dung (second-instance
  -> startCapture). Da chan: --selftest/--selftest-drag cach ly userData vao
  `.selftest/userData`.

**Kiem hoi quy truoc khi bao xong** (sau MOI lan sua/them tinh nang):
1. `npm start -- --selftest --dev` + doc `.selftest/` (muc Verify: 4 diem).
2. 3 harness scratchpad neu dung vung do: khay (wheel) · settings (hotkey) ·
   overlay (freeze/drag) — mo ta trong PROGRESS 28-31/08.
3. Dong goi + cai de + do ProductVersion tien trinh + doc run-log: dong boot
   OK va KHONG co dong `CANH BAO`.
4. Ra soat bang tren: thay doi cua minh co dung vao dong nao khong.

## Da lam

KEO-THA ra app khac (`webContents.startDrag`, 25/08): keo anh GHIM hoac
thumbnail KHAY -> tha file .png that vao Premiere / Zalo / Mess / Explorer...
~~Tren cua so ghim: keo ANH = tha ra app, keo THANH TREN (#bar) = di chuyen cua so~~
**DOI 0.5.8 (27/09, Gemini lam, anh yeu cau):** keo ANH ghim = DI CHUYEN cua so; tha file ra app = keo nut
`#drag-file` tren thanh cong cu, hoac GIU Alt + keo anh. Khay anh van keo thumbnail = tha ra app nhu cu.
(dragstart chiem cho keo-di-chuyen nen phai tach). Da do that: file roi dung vao
Explorer, xuyen ca 2 man hinh. **14/09 (0.4.16, thu muc khong '&'):** Premiere (len
timeline) · Photoshop (Smart Object) · Claude desktop · Messenger · Lark · Teams web ·
Zalo web · Chrome · FigJam/Figma — anh Tien tu keo, deu nhan du file.

VE SHAPE khi chup (25/08): chon vung xong hien thanh cong cu -> ve KHUNG VUONG /
MUI TEN / CHU (10/09; 0.4.5 14/09 chu co HOP NEN toi bo goc, bo vien chu) (canvas device-res) -> Enter/Xong. **Phim 1/2/3** = khung /
mui ten / chu (so nho tren nut). CHU: bam vao anh -> o go -> Enter chot,
Shift+Enter xuong dong, Esc bo o go. Tren ANH GHIM: KHONG con nut but chi
(anh bo 10/09) — bam 1/2/3 la vao thang che do ve; **0.4.8 (14/09): RE CHUOT len anh
-> hien 3 nut khung/mui ten/chu (nhu #bar), bam nut = vao ve** (anh: "bam chuot chon vao
thi khong duoc" — 4 ngay khong co duong vao bang chuot). Harness: `npm run test:chu
-- <thu muc BAN SAO anh>` (15 buoc, ghi de file nen PHAI la ban sao) va
`npm run test:khung -- <ban sao>` (dinh vi khung, lech <=3px — so loi #10). Co shape thi renderer ghep gui dataURL;
khong shape thi main cat full-res. Ctrl+Z hoan tac, Esc huy.

HIEN TUC THI (25/08): overlay cua so TRONG SUOT hien NGAY (~165ms), grab chay NEN
sau khi overlay hien (getSources CHAN luong chinh nen KHONG duoc grab truoc khi
hien). Frozen den sau -> freeze view.
☠️ KEO CHON PHAI VE LOCAL (31/08): man CHU ve khung NGAY trong mousemove cua
chinh no (clientX — DIP man do, dung cho diem tren chinh man do); main van
theo doi chuot 16ms nhung CHI lo nhan phys + guong man kia + chot vung luc
tha. Truoc do khung CHI ve khi main phat sel-rect -> main ban getSources ~1s
ngay luc mo overlay (dung luc nguoi dung keo) la khung DUNG HINH — anh Tien
ta "giat nhu game drop fps". Cau "clientX chi dung khi 2 man cung scale" chi
ap cho toa do XUYEN man, khong ap cho ve tren chinh man minh.

MAN CAI DAT PHIM TAT (25/08): mo tu tray -> "Doi phim…" -> nhan to hop -> LUU
NGAY. ☠️ 31/08 BO nut "Luu": anh Tien nhan to hop, thay keycaps moi hien len
-> dong cua so tuong xong, nhung phim chi nam trong bien pending cua renderer
-> restart may thay "phim tu doi" (thuc ra chua tung luu). Nhan to hop hop le
la setHotkey ngay. Kem 31/08: ghiCauHinh ghi ATOMIC (tmp+rename — file nay ghi
moi lan keo khay, sap giua chung la JSON hong -> MOI cai dat ve mac dinh);
run-log ghi dong "boot ... dang-ky=OK/FAIL"; phim bi app khac giu luc boot thi
bao Notification (truoc do chet im lang).
Bo ghi dung `e.code` (vi tri phim), khong dung `e.key` (doi theo Shift). Luu vao
`cau-hinh.json`, nap luc khoi dong. Doi that bai (app khac giu phim) thi giu phim
cu. ☠️ Accelerator backtick la `Alt+\`` (literal), KHONG phai 'Alt+Backquote'.

DONG GOI BO CAI (26/08): `npm run dist` -> electron-builder/NSIS mot-cu-bam,
per-user, ra `dist/AiO-Shot-and-Save-Setup-<ver>.exe` (~99MB, KHONG len git —
`*.exe` ignored; ban phat hanh nam o `Release/AiO Shotandsave/win/` (chi ban moi nhat)).
☠️ 2 bay da vap: (1) RUN_LOG trong app.asar CHI DOC -> ban dong goi phai ghi
vao userData (da lam trong ghiLog); (2) bo cai NSIS TU DE loi tat Desktop cung
ten -> sau khi cai, loi tat tro BAN CAI chu khong phai ban nguon.

DOC CHU TRONG ANH (0.7.9, 29/09 — anh test "kha la tot roi"):
- Nguoi xai: khoanh vung -> phim **5** (hoac nut "Lay chu" tren thanh cong cu) -> bang canh vung hien cac dong chu ->
  **Sao chep** (Enter) chep het roi dong man chup; boi den 1 doan + Ctrl+C = chep doan do; Esc dong bang, ve tiep.
  Vi du doi thuong: dang xem video co phu de / tin nhan khach, muon lay chu de dan vao Premiere hay Zalo ma khong go lai.
- Builder: `src/ocr.js`. Windows LUON Tesseract (tesseract.js 5.1.1 + assets/ocr vie/eng, luong phu, giu san 10 phut),
  nen toi thi `daoNeuNenToi()` truoc; nut tren bang doi sang bo doc Windows (PowerShell giu san, 0,03 s, KHONG co tieng
  Viet). Mac: Apple Vision qua osascript. Bay tesseract.js trong Electron: xem "Bay 1-lan" o tren.
- MVP (so): doan chuan 1.226 ky tu nen toi, 100/125/150%: Tesseract sai 0,2-0,7%, 1,2-1,5 s; Windows sai ~20%. Anh bam
  that 16:07: 1261x668 -> 18 dong 2,1 s (lan dau, gom nap), 909x76 -> 0,13 s. CHUA: Mac, may khong SIMD, anh chup nhieu
  nhieu/chu rat nho (~7 px), ngon ngu khac Viet/Anh (Tesseract chi co vie+eng -> bam nut doi sang bo doc Windows).

QUAY VIDEO VUNG MAN HINH (0.8.0, 01/10 — anh chot trong bang hoi: bam Dung · nut bat tieng may · khay rieng · MP4 truoc):
- Nguoi xai: khoanh vung -> bam nut may quay tren thanh cong cu (hoac phim **R**) -> vien cam + dong ho dem len + nut
  **Dung** hien NGOAI vung -> bam Dung (hoac bam lai phim tat chup / bam bieu tuong khay he thong) -> file MP4 vao thu muc
  anh, **Khay video** mo ra. **Quay LUON co tieng dang phat tren may, khong co nut loa** (anh chot 01/10 10:4x sau khi
  quay 2 luot dau khong tieng vi khong de y nut loa). Trong khay, moi video co 2 nut **Co tieng / Khong tieng**: chon
  ben nao thi ban do duoc phat va duoc keo tha ra ngoai (lan dau chon Khong tieng app tao file `...-khong-tieng.mp4`
  canh ban goc, `src/mp4-bo-tieng.js`: doi ten hop tieng thanh `free`, khong nen lai hinh, 90 MB = 27 ms).
  Tran 5 phut tu dung. Khay video: bam vao video = phat/dung · keo CA HANG tha vao Premiere / Zalo · Mo thu muc ·
  Xoa (vao Thung rac, bam 2 lan, nut ghi ro dung luong). Mo khay: nut may quay tren Khay anh, hoac menu khay he thong.
  Vi du doi thuong: dang xem mot doan chuyen canh tren YouTube / mot loi tren timeline, khoanh lai va gui khach 8 giay
  chuyen dong thay vi 6 tam anh tinh.
- Builder: bo quay nam trong cua so luong AN (`src/luong-chup.js batDauQuay/dungQuay` + `src/luong/luong.js`): mo THEM
  mot luong getDisplayMedia 30 fps (luong 5 fps chay san giu nguyen), cat vung -> canvas (ve bang setInterval, cua so an
  thi rAF dung) -> `canvas.captureStream` -> MediaRecorder `video/mp4;codecs=avc1...(,mp4a.40.2)`. KHONG can FFmpeg.
  Khuc MP4 ve toi dau main ghi NOI vao file `.tam` toi do (`main.js batDauGhiHinh/ketThucGhiHinh`), xong doi ten.
  So video `src/kho-video.js` (userData/video/danh-sach.json: id, file, ms, co, tieng); file that nam o thu muc anh,
  ten `shotandsave-video-*.mp4` (khay anh thuong chi nap png/jpg nen khong lan). Khay `src/video/` dung CHUNG
  `storyboard.css`. Dong ho `src/dem/quay.html` + `preload-dem.js`. Vien = `moVienQuay(display, rect, 'video')`.
  ☠️ Cho de hong: (1) file ra la MP4 PHAN MANH (moof/mdat), khuc ve ~1-3 s/lan; (2) co video phai CHAN, tran
  2560x1440 (to hon thi thu nho); (3) tieng may chi Windows ('loopback'), phai xin `channelCount: 2` + tat
  echoCancellation/noiseSuppression/autoGainControl, khong thi ra MONO da xu ly; (3b) hang dau cua the video: 4 dieu
  khien PHAI cung cao 26 px (o pill cao 20 + dem 2x2 + vien 2), dong thong tin KHONG lap thoi luong (da co nhan tren
  khung), cua so <= 760 px dong thong tin xuong hang rieng; `.dai-meta` nam o storyboard.css, sua la doi CA HAI khay
  (01/10 13:08, do 14 luot 560-860 px x VI/EN); (4) `[hidden]` tren `.cong-cu` bi
  `display:flex` de -> co luat `.cong-cu[hidden]`; (5) dang quay ma man hinh doi / may ngu day: hoan khoi dong lai luong.
- MVP (so, 01/10 may cong ty RTX 4060 Ti, man 4K 150%, 60 Hz): **`npm run test:nhipquay` = thuoc CHINH cua do muot**
  (quay bang dem chay tren man, doc so tren tung khung): 91-94 % khung dung nhip, 0-3 khung lap / ~175, 0 khung rot;
  doi chung cach cu: 0 % dung nhip, 137/164 khung lap. ☠️ So "28,5-29,6 khung/giay" ghi o day truoc 11:10 la DEM so
  khung trong file, khong phai so HINH MOI — luc do hinh that chi 5 lan/giay (so loi #14).
  `npm run test:quayvideo` (bo quay, an): 6 luot DAT, vung le 21x15 -> 32x22, ca man 4K -> 2560x1440, tieng AAC 2 kenh
  48 kHz. `npm run test:botieng`: ban khong tieng 0 duong tieng, hinh giong ban goc tung diem anh. `npm run test:quayapp` (duong
  that, HIEN len man ~6 s — hoi anh truoc): vien cam 0,0% lot vao video (co doi chung), dong ho dem 0:02, bam Dung ->
  1 file dung thu muc, khay phat duoc, xoa vao Thung rac, tu dung khi het tran. `npm run test:khovideo`: so + day noi.
  CHUA DAT / CHUA DO: anh chua bam tren app that (R tren overlay that, keo tha vao Premiere/Zalo) · Premiere co nhan MP4
  phan manh khong (file mau `.selftest/thu-quay/`) · video tang toc phan cung (YouTube) co den khong · may yeu / khong
  co bo nen H.264 (roi ve webm) · Mac · vung vat 2 man khong co nut Quay · GIF (lam sau).

KHAY TU THU VE NUT TRON (01/10 16:07 — anh chot kieu chuyen dong trong bang hoi, CHUA dung tren man that):
- Nguoi xai: khay anh khong dung toi 5 giay (Cai dat chon 5s / 10s / 15s) thi tu thu ve MOT NUT TRON o goc duoi-phai man
  hinh: tung tam anh bay vao nut, nut dem len roi hien tam moi nhat + so anh. Bam nut tron -> ong kinh luot ve cho khay cu,
  man trap bung ra kem mot nhay sang. Chup anh moi luc dang la nut -> khay tu bung ra. Nut "–" tren khay = thu ngay; re chuot
  vao nut tron hien dau x = an han (mo lai tu bieu tuong khay he thong hoac lan chup sau). Keo khay di dau cung duoc: nut
  luon ve goc, mo ra khay ve dung cho cu. Vi du doi thuong: khay la cai ngan keo; khong dung thi no tu dong lai thanh mot
  cai num o goc ban, go vao num la ngan keo truot ra dung cho cu.
- Builder: `src/khay-thu.js` (trang thai mo / thu / an; `thu()`, `bung()`, `hienThang()`, hoi con tro 0,4 giay mot lan).
  Khay anh chi them 3 ham trong shelf.js (`__khayThongTin`, `__khayAn`, `__khayBung`) + `#chop`. Chuyen dong chay tren SAN
  DIEN (`src/dien`, cua so trong suot phu workArea, bam xuyen qua, chi hien < 1 giay): thu ve dung anh `capturePage` cua
  cua so khay lam bong + cat o anh tu chinh anh do. NUT (`src/nut`) cua so 80x80, vong tron 52. Cho de hong: (1) cua so
  nut < 64 px la Windows ep to (so loi #13); (2) bong cua nut > 14 px la bi chat canh; (3) trang dang AN thi rAF /
  `finished` khong toi -> moi cho doi phai dua voi hen gio; (4) an cua so truoc khi ve khung trong = lan hien sau lo hinh
  cu (lenh `don` cua san dien, `__khayAn` cua khay); (5) san dien phu video > 0,5 giay la video den trong anh chup ->
  `banKhac()` + `khayThu.huy()` luc bat dau chup; (6) che do tu kiem phai tat tu thu (`tuDong`).
- MVP (so): `npm run test:khaynut` 30/30 (offscreen): thu ve 0,86-1,06 giay, xuat hien 0,90 giay, tu thu sau 5 giay, 5
  doi chung. CHUA DAT: chua ai xem tren man that (thu tu chong cua so, do muot, man 125%, nhay hinh luc doi ban ve <->
  cua so that) · RAM 2 tien trinh moi chua do · `test:khay` / `test:co-khay` chua chay lai · Mac chua thu · kieu C chua lam.

DANH SO BUOC 1-2-3 (02/10 14:44, phim 6 — da nap vao app dang cai, anh CHUA bam thu):
- Nguoi xai: khoanh vung (hoac mo anh ghim) -> phim **6** hoac nut hinh tron co so 1 -> bam len anh ra huy hieu tron 1, bam
  tiep ra 2, 3, 4...; con giu chuot thi keo chinh cho. Doi mau bang bang mau; V chon de keo / Delete xoa; Ctrl+Z bo so cuoi.
  Xoa mot so o giua thi cac so con lai tu don lai lien nhau. Vi du doi thuong: gui khach mot tam anh timeline co danh
  "1 doi mau, 2 cat ngan, 3 doi nhac" thay vi viet mot doan mo ta vi tri.
- Builder: net ve `{ type: 'so', x, y (TAM, DIP), n, color }` trong `overlay.js` va `pin.js`. 4 ham `veSo`, `danhSoLai`,
  `kepTamSo`, `chuTrenMau` phai GIONG HET nhau o hai file (bai do so tung ky tu) — sua mot ben la sua ca hai. So khong luu
  co dinh: `danhSoLai()` dem lai theo thu tu trong `shapes` moi lan `redraw`. Cho de hong: (1) net co toa do TAM (`x, y`)
  nhu cong cu Chu, khong phai `x1..y2` -> moi cho dich / keo net phai xet `type === 'text' || type === 'so'`; (2) `veSo`
  doi `textAlign` nen phai `save / restore`, khong thi cong cu Chu ve lech; (3) bong do khong theo he so phong cua canvas
  -> nhan them `getTransform().a`; (4) phim 5 la Doc chu, dung lay lai; (5) su kien chuot la so nguyen con mep canvas anh
  ghim o man 125% la so le -> huy hieu co the lech 1 px so voi cho bam (co san voi moi cong cu).
- MVP (so): `npm run test:sobuoc` 72/72 chay an o 100 / 125 / 150% (doc diem anh: mau huy hieu, net chu tung so khac nhau,
  chu lech tam <= 0,5 px, xoa so giua don lai, keo co khung huy hieu dung yen, anh ghim luu 900x600 dung cho) + doi chung
  lam hong 2 ham phai bi bat. CHUA DAT: anh chua bam tren app that · chuot that chua do · huy hieu co dinh 26 px (anh 4K
  co the nho) · vao ve lai anh ghim thi dem lai tu 1 · DA len web 06/10 (the + canh trong rap, commit a75c8f6) · Mac chua thu.

CHUP CUON TRANG DAI (06/10, phim 9 — da nap vao app dang cai; chay duoc tren man that 12:42: 1178x4103, noi 13 lan; 3 ban sua
trong ngay sau khi anh dung that: chi mot cot cuon 11:31 · anh ghim cao hon man mat nut tat 12:44 · vung co video 13:02, ban cuoi
CHUA co luot that):
- Nguoi xai: khoanh vung noi dung dang cuon (KHONG gom thanh co dinh o day) -> phim **9** hoac nut trang-co-mui-ten -> quanh
  vung hien vien cam + nut **Xong** -> tu lan chuot cuon trang xuong, khong can nhanh -> bam Xong (hoac bam lai phim tat chup)
  -> mot anh dai vao khay. Vi du doi thuong: chup ca mot doan chat dai voi khach, hay ca bang thong so xuat file, thanh MOT
  tam anh thay vi 5 tam roi rac.
- Builder: `src/chup-cuon.js` = `taoBoGhep(w, h)` (nhan khung BGRA, tra 'dau' | 'dung' | 'them' | 'lui' | 'lac' | 'day';
  khong phu thuoc Electron) + `chayPhien()` (vong lap lay khung toi khi Xong / het gio / cham tran). `main.js chupCuon()`:
  vien + nut tu `moVienQuay(..., 'cuon')`, khung tu `layKhungVung()` (luong chup chay san, JPEG, 5 khung / giay) ->
  `toBitmap()`; anh cuoi `nativeImage.createFromBitmap` -> `kho.luuAnh` + `shelfAdd`. Cho de hong: (1) 3 nguong trong bo
  ghep (`NGUONG`, `CO_NOI_DUNG`, `KHAC_DAI`) da tung sai theo ca hai chieu, doi la chay `npm run test:chupcuon`; (2) "chon chi
  phi nho nhat" va "uu tien troi it" phai la HAI luot; (3) 'lac' thi KHONG cap nhat khung moc; (4) khong cua so nao duoc de
  len vung (vien + nut nam ngoai, deu setContentProtection); (5) nut Xong dung chung kenh `quay:dung` voi quay video;
  (6) do troi chi tinh tren cac DAI COT DANG CHUYEN DONG (ca that 11:28: vung co 2 khung canh nhau, chi mot cot cuon -> so ca
  be ngang thi luon ra "dung yen"); (7) vung co VIDEO / hoat hinh lon (ca that 12:53, bai Facebook, video ~75 % chieu cao: 82
  khung, 79 'lac'): cach trung binh khong khop thi roi xuong duong "BEN" `timLechBen()` — xet tung bang 32 px, cho phep DUNG
  MOT khoi lien nhau khong khop; ☠️ noi long dieu kien cua duong nay la noi bua trang khac (muc [12] cua bai do bat duoc);
  (7b) thanh menu DINH + video cung trong vung (ca that 13:03) = hai khoi khong khop -> hang khop khi khong troi bi bo ra khi
  xet do lech khac 0; ☠️ vong tim chi so moi 2 hang nen phai SOI KY tung hang quanh do lech da chon (muc [13]: thieu 2 hang);
  (8) anh cuon cao hon man: `createPinWindow` thu nho kich thuoc HIEN cho vua vung lam viec, khong thi Windows kep cua so va
  thanh nut tat nam ngoai man; (9) (ECC 06/10 14:59) `chayPhien` bo qua khung KHAC CO voi khung dau (doi do phan giai giua
  phien = doc sai be rong); da co anh ma 50 lan lien khong co khung -> dung voi `lyDo: 'mat-nguon'`, van luu phan da ghep +
  thong bao `cuon.matNguon`; chup cuon nem loi thi PHAI co thong bao (truoc chi ghi log). Doc phien hong: dong
  `chup-cuon ... ben=N chuoi=...` trong run-log (d dung · T them · u lui · L lac, dau `'` = khung phai dung duong ben).
- MVP (so): `npm run test:chupcuon` 38/38 (trang gia co dap an: cuon het 5200 px ra dung 5200 px, lech 1,19 / kenh; co that
  2400x1300 mat 15 ms / khung, ca xau nhat 34-47 ms; duong anh JPEG that cua Electron ke ca ca video). Man that 12:42:
  1178x4103 trong 6,2 giay, 0 lac; 13:03 (bai Facebook co video, ban 13:02): 1293x2233, 19 khung cuoi 'lac'. CHUA DAT: ban
  13:10 (thanh dinh + video) chua co luot that · video chiem HET vung khoanh van 'lac', va da 'lac' ma cuon tiep thi phan sau
  khong duoc noi ·
  video di vao tu duoi luc dang cuon bi ghep tu nhieu thoi diem · thanh co dinh o day vung · khoang trang phang cao hon vung ·
  cuon ngang · da 'lac' thi tren man chua co loi nhac "cuon nguoc lai" · cach "nguoi dung tu cuon" la em chon, anh chua
  duyet · Mac chua thu · DA len web 06/10 (the + canh trong rap, commit a75c8f6).

BUT VE TAY + BUT DA QUANG (06/10, phim 7 / 8 — da nap vao app dang cai, anh CHUA bam thu):
- Nguoi xai: khoanh vung (hoac mo anh ghim) -> phim **7** (but) hoac **8** (da quang) -> giu chuot keo de ve; giu Shift ra
  duong thang (gach chan mot dong chu); bam roi tha la mot cham. Doi mau bang bang mau; V chon de keo / Delete; Ctrl+Z bo net
  cuoi. Vi du doi thuong: khoanh tay mot cho bi lech tren khung hinh, to vang dong phu de sai, roi gui khach.
- Builder: shape `{ type: 'but' | 'daquang', pts: [x0, y0, ...] (DIP cuc bo), color }` trong `overlay.js` va `pin.js`. Hang
  `NET` + 6 ham (`doDayNet`, `veNet`, `hopNet`, `cachNet`, `dichNet`, `themDiemNet`) phai GIONG HET hai file (bai do so tung
  ky tu). Cho de hong: (1) shape co `pts` KHONG co `x1..y2` hay `x, y` -> moi cho dich / keo shape phai xet `s.pts` TRUOC;
  (2) `shapeBanDau = { ...shape }` chi chep nong, phai `pts.slice()` khong thi keo la cong don; (3) net phai ve bang MOT lenh
  stroke, ve tung doan thi cho de nhau cua da quang bi dam; (4) net lam tron goc nen khong cham dung diem gap khuc.
- MVP (so): `npm run test:butve` 65/65 chay an o 100 / 125 / 150 % (doc diem anh tren canvas + anh xuat, co doi chung).
  CHUA DAT: anh chua bam tren app that · chuot that / bang ve chua do · do day co dinh · da quang tren nen toi kem noi ·
  DA len web 06/10 (the + canh trong rap, commit a75c8f6) · Mac chua thu.

THANH CONG CU MOI (04/11, da nap, anh chua dung): nut 40 px, icon 20 px; mot cham mau bam xo bang mau; but + da quang gop mot nut re chuot xo menu (phim 7, 8 giu); Lam lai canh Hoan tac (Ctrl+Y, Ctrl+Shift+Z); vung kin man thi thanh nam giua, sat day ben trong. Cho de hong: doi khung thi phai dich ca `redoStack`; anh ghim thanh nam trong `#frame` nen menu bi gioi han trong khung, `vuaThanh()` thu nho thanh khi anh nho. Bai: `npm run test:thanhcu` 151 muc (an).

MO CUNG WINDOWS (04/11, da nap vao app dang cai, chua khoi dong lai may de xem):
- Nguoi xai: mo may la app da nam o khay he thong, phim tat chup dung duoc ngay. Mac dinh Bat; Cai dat > Ung dung > Mo cung Windows de tat. Vi du doi thuong: nhu Zalo, bat may la co san, khong phai nho mo truoc khi can chup.
- Builder: `src/mo-cung-may.js`. Dong Run mang ten AppUserModelID `com.aiostudio.shotandsave`. Cho de hong: (1) truyen `name` vao setLoginItemSettings thi doc lai luon false; (2) `executableWillLaunchAtLogin` luon false, nguoi dung tat trong Task Manager phai doc `StartupApproved\Run` (byte dau le = tat); (3) luc boot khong ghi lai khi da co dong, ghi lai la de len lua chon cua nguoi dung; (4) chi ban dong goi, khong thi Windows mo electron.exe tran; che do do va `AIO_USERDATA` bo qua.
- MVP (so): `npm run test:mocungmay` 30/30. CHUA DAT: chua khoi dong lai may that · go app con de lai dong Run · Mac chua bat (ky ad-hoc, chua do).

XUAT GIF TU KHAY VIDEO (06/10, anh chon trong bang hoi; da nap vao app dang cai, anh CHUA bam thu):
- Nguoi xai: mo Khay video -> o moi video co cum **Co tieng | Khong tieng | GIF** (video khong tieng: **Video | GIF**) -> bam
  **GIF**: o do chay "GIF 42%" vai giay roi sang len -> keo ca hang tha vao Zalo / Messenger / thu muc la ra file GIF (tu chay
  trong khung chat, khong phai bam mo nhu MP4). Bam lai "Co tieng" la quay ve video; file GIF giu lai, bam GIF lan sau khong
  phai cho. Doan dai hon 60 giay: o GIF mo, re chuot thay ly do. Vi du doi thuong: quay 8 giay loi nhay hinh tren timeline,
  bam GIF, tha vao khung chat voi khach: khach thay ngay chuyen dong ma khong phai tai file.
- Builder: `src/xuat-gif.js` (main, 1 viec moi luc, ghi qua `.gif.tam` roi doi ten) tao cua so AN `src/gif/` (`gif.js` + thu
  vien `gifenc.js` MIT) voi `preload-gif.js` (chi doc dung file video cua viec). `gif.js` TU TACH hop MP4 phan manh
  (moov/avcC, moof/tfhd/tfdt/trun) -> WebCodecs VideoDecoder giai ma mot luot, HAI luot: luot 1 lay mau mau -> MOT bang mau
  chung; luot 2 moi 100 ms mot hinh, chi ghi diem da doi (cho con lai trong suot, giu hinh cu). Kenh `video:chon-gif`,
  `video:gif-tien-do` trong `main.js`; so video co `chonGif`, `fileGif`; `fileDangChon()` quyet dinh file duoc keo.
  Cho de hong: (1) bang mau RIENG tung khung = hinh loang lo du so do dep (da thu, bo; xem dau `gif.js`); (2) gifenc doc ca
  vung nho goc -> phai dua mang dung kich thuoc; che do `auto` + `reset()` ghi lai dau file; (3) tinh thoi gian tu MOC, khong
  cong don; `Math.max(0, floor(...))` khong thi thua khung; (4) o trong suot KHONG duoc nam trong bang dung de doi mau (diem
  den thanh trong suot); (5) file chi la MP4 H.264 do app quay; (6) them file vao `src/` thi doc muc luc `app.asar` sau khi nap;
  (7) (ECC 06/10 14:59) GIF mat vai giay nen nguoi dung kip lam viec khac giua chung: `gifDangTao` / `gifBoChon` trong
  `main.js`. GIF xong phai kiem lai so + file goc (video da bi xoa thi go GIF vua tao); nguoi dung da bam lai "Co tieng" thi
  GIF xong CHI ghi `fileGif`, khong gianh lai lua chon; `video:xoa` dua ban dan xuat (khong tieng, GIF) vao Thung rac TRUOC,
  ban goc SAU; `khoiPhucVideoDo()` go `shotandsave-video-*.gif.tam` cu hon 1 phut. 4 duong nay CHUA co bai kiem tu dong.
- MVP (so): `npm run test:xuatgif` 58/58 (chay an, doc lai NOI DUNG tung khung bang bo giai ma cua Chromium, 2 doi chung).
  Video that cua anh: 17,4 giay -> 2,0 MB trong 3,8 giay; 9,6 giay noi dung video -> 6,6 MB trong 2,5 giay. CHUA DAT: anh
  chua dung; keo vao Zalo / Messenger chua do; nen chuyen mau min co bac mau; 10 hinh/giay + 800 px + tran 60 giay chua duoc
  anh duyet; Mac + may khong GPU chua do; DA len web 06/10 (the + canh trong rap, commit a75c8f6).

## Chua lam (xem PROGRESS.md)

Cai thu MAY SACH (khong Node/nguon) truoc khi phat ra ngoai · ky so (SmartScreen Windows; mac = Apple
Developer 99 USD/nam, hien ky ad-hoc qua `scripts/afterSign.js`) · tat luong chup khi may ranh lau (CPU nam nen
~10-12 % mot loi) · cong cu ve them (but, che mo) neu anh Tien can. Ban mac dung qua GitHub Actions
(`.github/workflows/shotandsave-mac.yml`, Windows khong build duoc mac).

## Ke hoach tinh nang: Multi-Shot Storyboard Strip (Dai phan canh dien anh)

> Xem chi tiet toan bo roadmap tinh nang sang tao tai file [ROADMAP.md](ROADMAP.md).
Chot voi anh Tien toi 27/09: phat trien tinh nang ghep nhieu anh chup thanh dai phan canh / contact sheet cho editor.

### 1. Nhu cau
- Editor dung Premiere/AE/DaVinci chup 3-10 khung hinh tren timeline de gui dao dien, khach hang hoac team duyet.
- Thay vi gui 10 file le hoac mo Photoshop cat dan 15 phut, tool cho phep 1-click ghep thanh 1 tam anh storyboard dien anh duy nhat.

### 2. Giao dien & Luong thao tac
- Nut `#storyboard` tren thanh tieu de khay anh (`#bar`, canh nut mo thu muc `#folder`), phom icon Lucide film/layout inline SVG.
- Phim tat: `S` khi dang mo cua so khay.
- Dau vao: Lay toan bo anh dang mo trong khay (theo thu tu `#1`, `#2`... da danh so o 0.6.2) hoac cho phep multi-select.
- 3 Che do bo cuc (Layout Templates):
  (1) Cinema Filmstrip: Xep ngang cac khung hinh tren dai nen toi `#090a0d`, ngan cach boi vach 1px, nhan `SHOT 01`, `SHOT 02`...
  (2) Storyboard Grid: Tu dong tinh cot/hang (2x2, 3x2, 4x2) tuy theo so luong shot, bo goc radius 8px theo style Studio Console.
  (3) Director Contact Sheet: Header banner co Logo AiO, ten phan canh, ngay gio; duoi moi o anh co vung ghi chu revision note.
- Xuat: `Ctrl+C` copy clipboard, `Ctrl+S` luu file vao thu muc anh (tu dong nap lai vao khay), hoac keo tha file vao Premiere Pro.

### 3. Kien truc & File can thiep (28/09)
- `src/shelf/index.html` & `shelf.css`: Nut `#storyboard`, style tooltip, hieu ung hover theo token `--accent` (#f86820).
  [Sua 28/09 Claude: ban dau ghi `--acc` — token do KHONG co trong tokens.css, la token tu khai rieng cua storyboard.css cu.]
- `src/shelf/shelf.js`: Bat su kien click / phim `S`, thu thap danh sach anh.
- Module ghep anh `src/storyboard/`: Dung HTML5 Canvas 2D (khong can thu vien ngoai nang ne), render tai ty le goc 1:1.
- `src/i18n.js`: Bo tu dien VI/EN cho tieu de va cac nut thao tac storyboard.
- `src/main.js`: IPC handler mo modal/cua so xem truoc hoac luu file anh ghep.


### 4. TRANG THAI THAT 28/09 (ban 0.7.4) — thay cho ke hoach tren
Nguoi xai:
- **Ghep tu khay:** nut Storyboard tren khay anh -> cua so ghep MOI anh dang co trong khay, chon Dai cuon phim / Luoi,
  bam x tren tung shot de bo, Sao chep / Luu PNG / keo tha. Nhan SHOT luon hien, KHONG co dai ngay gio (anh bo 28/09).
- **Quay 3 giay (anh chot 28/09):** khoanh vung -> bam S (hoac nut "Storyboard Strip" o goc khung) -> Xong/Enter ->
  vien cam + dem 3-2-1 quanh vung -> 6 khung (0,5 s/khung) -> cua so ghep mo dang dai va TU LUU dai (dai vao khay,
  6 khung le KHONG vao khay). Vi du doi thuong: dang xem mot canh video, khoanh vung la duoc ngay 1 dai phan canh
  3 giay de gui dao dien.
Builder:
- overlay.js `xong()` + `isStoryboardMode` -> `{rect, storyboard:true}` -> main.js `quay3Giay` (cho 350 ms) ->
  `layKhungVung` = `luong.catVung` (renderer luong cat DUNG vung, JPEG) / du phong `grabDisplaysList` -> `daiQuay` ->
  `storyboard:get-data` tra `{boCuc:'filmstrip', tuLuu}` (tuLuu chi lan dau). Mo tu khay -> `daiQuay = null`.
- ☠️ Vien quanh vung la 4 cua so thanh DAC ngoai vung, khong cua so trong suot nao phu vung (video den).
- Giao dien cua so ghep chep khuon man Cai dat (xem AGENTS.md muc 5). Nut ben Cai dat dang hien font Arial (button
  khong ke thua font) -> cua so ghep giu y het; doi sang Inter thi doi CA HAI man cung luc (cho anh quyet).
MVP ("xong" = so nao):
- DAT (trinh duyet, 28/09): cat vung dung co + dung cho (DIP 200 -> 300 px o sf 1.5), 6 khung khac nhau, nhip 0..2,51 s,
  16-31 ms/lan; cua so ghep khop man Cai dat 9/9 thanh phan; 2 ngon ngu x 5 kho 0 tran.
- CHUA DAT: chua chay tren app that (vien/dong ho tren man 150%/125%, khung dau, video co den khong) · vung vat 2 man
  khong ho tro (di duong chup thuong) · anh chua dung tren viec that.
