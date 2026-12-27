# python tron.py <ma,...|all> : tron nhac + tieng theo su kien trong out/tho/<ma>.json, ghep vao hinh -> out/xong/<ten>.mp4 (-14 LUFS)
import json, os, re, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
G = os.path.dirname(os.path.abspath(__file__)).replace("\\", "/"); SR = 48000
K = "D:/Production/Highend Video/AiO Shot and Save - Quang cao 30s/05_Asset/"
N = json.load(open(G + "/nhac.json")); BAI = {b["b"]: b["cu"] for b in N}
PP, HG, BM, HL, GP, RP, CL, NR, GR, TU, SF = [b["b"] for b in N]
# moi video mot doan nhac rieng (bai, thu tu cu nen); khong doan nao dung 2 lan, 2 video lien nhau khong cung bai
CHIA = {"01": (NR, 0, 2), "02": (TU, 3, 2), "03": (HG, 0, 2), "04": (BM, 2, 0), "05": (GP, 0, 1), "06": (PP, 3, 2), "07": (RP, 1, 2), "08": (CL, 2, 0), "09": (TU, 0, 1), "10": (GR, 2, 0),
        "11": (HG, 1, 3), "12": (SF, 0, 1), "13": (NR, 1, 3), "14": (HL, 3, 0), "15": (BM, 1, 3), "16": (PP, 0, 1), "17": (CL, 3, 1), "18": (RP, 0, 3), "19": (HL, 2, 1), "20": (GP, 1, 0)}
TEN = {"01": "01_SnippingTool_Shelf", "02": "02_SnippingTool_Pin-on-top", "03": "03_SnippingTool_Storyboard-strip", "04": "04_SnippingTool_Scrolling-capture", "05": "05_SnippingTool_GIF-60s", "06": "06_SnippingTool_Color-picker", "07": "07_SnippingTool_Redact-cards-links",
       "08": "08_SnippingTool_Step-numbers", "09": "09_Lightshot_Drag-not-upload", "10": "10_Lightshot_No-account", "11": "11_Lightshot_Screen-recording", "12": "12_Lightshot_Copy-text", "13": "13_Lightshot_Blur-first", "14": "14_Lightshot_Editable-marks",
       "15": "15_CleanShot_Runs-on-Windows", "16": "16_CleanShot_Pay-once", "17": "17_CleanShot_Find-by-word", "18": "18_CleanShot_Step-guide", "19": "19_CleanShot_Idea-board", "20": "20_All_Four-apps-table"}
A = K + "sfx_artlist/"
F = {k: A + v for k, v in {
  "sub": "Flaviu Ciocan  This Is Cinema  Sub Impact.wav", "sub2": "Alex Cummings - Extreme Force - Wide Cinematic Sub Bass Impact.wav", "gio": "Artlist Studios  Braamagog  Strong Airy Impact.wav", "vang": "Artlist Studios  Designed Motion  Bright Echoing Impact.wav",
  "riser": "Artlist - Tonal Rise - Reverse Breath Riser.wav", "w1": "Artlist Studios - Balanced Transitions - Air Slice Whoosh.wav", "w2": "DeanKR  Graphical Essence  Fast Whoosh.wav", "w3": "Krotos  Cinematic Transitions  Short Digital Whoosh.wav", "w4": "Airborne Sound - Power Accents - Fast Sweeping Whoosh Right to Left.wav",
  "s1": "Martin Scaglia  Swoosh  Thin Airy Fast Short.wav", "s2": "Cinemear - Petite Transitions - Cloth Whoosh Waving Airy.wav", "s3": "Martin Scaglia - Swoosh - Airy Whoosh Short and Fast .wav", "s4": "TeaSound  Transition  Short Swish.wav", "s5": "Selkor Studio - Prime Transitions  - Fast Airy Whoosh Low Pitch.wav",
  "c1": "Ni Sound  Modern UI  Perfect Click.wav", "c2": "SoundCrib  Bright UI  Tonal Click.wav", "c3": "SoundCrib - Bright Ui - Thin Pluck Button Click.wav", "c4": "Sound Response - Solid Ui - Organic Click Resonant Bouncy.wav", "c5": "Eytan Krief  Slick UI  Digital Click.wav", "c6": "Eytan Krief  Slick UI  Subtle Metal Click.wav",
  "m1": "Miguel Ramirez  Analog UI  Mouse Click.wav", "ok": "Eytan Krief  Slick UI  Approval Click.wav", "tin": "Just Sound Effects - Smartphone UI - Text Message Notification .wav"}.items()}
def doc(f, af=None, ss=None, t=None):
    c = ["ffmpeg", "-v", "error"] + (["-ss", str(ss)] if ss is not None else []) + (["-t", str(t)] if t else []) + ["-i", f] + (["-af", af] if af else []) + ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
CACHE = {}
def tieng(k, nua=0.0):
    q = (k, round(nua, 2))
    if q not in CACHE:
        x = doc(F[k])
        if nua:  # doi cao do bang lay mau lai (tieng ngan, doi nhe)
            r = 2 ** (nua / 12); i = np.arange(0, len(x) - 1, r); a = i.astype(int); x = x[a] + (x[a + 1] - x[a]) * (i - a)[:, None]
        CACHE[q] = (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
    return CACHE[q]
def db(v): return 10 ** (v / 20)
NC = [0, 2, 4, 7, 9, 12]
def lam(ma):
    J = json.load(open(f"{G}/out/tho/{ma}.json")); D = J["dai"]; n = int(D * SR); so = int(ma); mc = J["moc"]
    ra = np.zeros((n, 2), np.float32); sfx = np.zeros((n, 2), np.float32)
    bai, cu = CHIA[ma][:2]; t0 = BAI[bai][cu]["t"] - mc["hit"]; le = max(0, -t0); m = doc(K + f"nhac/{bai}.mp3", ss=max(0, t0), t=D + .5)
    a = int(le * SR); z = min(n - a, len(m)); ra[a:a + z] = m[:z]
    if J.get("hit2"):   # doan 2 cua bai: cu drop manh roi dung cu chem thu hai
        c2 = BAI[bai][CHIA[ma][2]]["t"]; m2 = doc(K + f"nhac/{bai}.mp3", ss=c2 - .5, t=D - J["hit2"] + 1); h = int((J["hit2"] - .5) * SR); z = min(n - h, len(m2)); x_ = np.linspace(0, 1, int(.45 * SR))[:, None]; k_ = len(x_); ra[h:h + k_] = ra[h:h + k_] * (1 - x_) + m2[:k_] * x_; ra[h + k_:h + z] = m2[k_:z]
    rms = np.sqrt((ra[int(mc["hit"] * SR):] ** 2).mean()); ra *= db(-15) / (rms + 1e-9)
    # duong am luong: truoc cu nen dim 0,12 s, phan ho -3 dB, phan minh ve 0, ket tat dan
    P = [(0, 0), (mc["hit"] - .16, 0), (mc["hit"] - .1, -9), (mc["hit"] - .012, -9), (mc["hit"], 1), (mc["hit"] + 1, -2.6), (mc["minh"] - .25, -2.6), (mc["minh"] + .1, 0), (mc["ket"] + 1.35, 0), (D - .02, -46)]
    P = P if not J.get("hit2") else [(0, 0), (mc["hit"] - .16, 0), (mc["hit"] - .1, -9), (mc["hit"] - .012, -9), (mc["hit"], 1), (mc["hit"] + 1, -1), (J["hit2"] - 1.1, -1), (J["hit2"] - .5, -7), (J["hit2"] - .12, -20), (J["hit2"] - .012, -20), (J["hit2"], 2.5), (J["hit2"] + 1.2, .5), (mc["ket"] - .1, 1), (mc["ket"] + 2.6, 0), (D - .02, -46)]
    g = np.interp(np.arange(n) / SR, [p[0] for p in P], [p[1] for p in P]); ra *= (10 ** (g / 20))[:, None].astype(np.float32)
    def dat(k, t, muc, nua=0.0, dinh=None, cat=None, pan=0.0):
        x = tieng(k, nua); p = int(np.abs(x).max(1).argmax()) if dinh else int(np.argmax(np.abs(x).max(1) > .06))
        if cat: x = x[:p + int(cat * SR)].copy(); f = min(len(x), int(.12 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
        s = int(t * SR) - p; d0 = max(0, -s); s = max(0, s); L = min(len(x) - d0, n - s)
        if L > 0: sfx[s:s + L] += x[d0:d0 + L] * db(muc) * np.array([min(1, 1 - pan), min(1, 1 + pan)], np.float32)
    dem = {}
    vong = lambda ten, ds: ds[(dem.setdefault(ten, so) + dem.update({ten: dem[ten] + 1} ) if False else dem.setdefault(ten, so)) % len(ds)]
    def ke(ten, ds): i = dem.get(ten, so); dem[ten] = i + 1; return ds[i % len(ds)]
    dat("riser", mc["hit"], -15, dinh=True, cat=.05)
    for e in sorted(J["sk"], key=lambda e: e["t"]):
        t, l = e["t"], e["l"]
        if l == "tu": dat(ke("tu", ["s1", "s3", "s4", "s5", "s2"]), t, -21, pan=.35 * (-1) ** dem["tu"])
        elif l == "tu2": dat(ke("tu2", ["s4", "s2", "s3"]), t, -17); dat("c3", t + .02, -20, NC[dem["tu2"] % 6] - 5)
        elif l == "hit": dat("sub" if so % 2 else "sub2", t, -7, cat=1.6); dat("gio" if so % 3 else "vang", t, -13, dinh=True, cat=1.2)
        elif l == "hit2": dat("sub2", t, -5, cat=1.8); dat("vang", t, -11, dinh=True, cat=1.6); dat("riser", t, -11, dinh=True, cat=.05)
        elif l == "dam": dat("sub2" if dem.get("dam", 0) % 2 else "sub", t, -12, (dem.get("dam", 0) % 4 - 1.5) * .9, cat=.32); dat(["s5", "s2", "s4", "s3"][dem.get("dam", 0) % 4], t, -13); dem["dam"] = dem.get("dam", 0) + 1
        elif l == "tin": dat("tin", t, -15, [0, 2, 4][dem.get("tin", 0) % 3]); dem["tin"] = dem.get("tin", 0) + 1
        elif l == "luot": dat(ke("luot", ["w1", "w2", "w3", "w4"]), t + .16, -15, dinh=True, pan=.25 * (-1) ** dem["luot"])
        elif l == "hien": dat("ok", t, -16)
        elif l == "tich": k = ke("tich", ["c1", "c5", "c2", "c6", "c3"]); dat(k, t, -19, NC[(dem["tich"] - so) % 6] - 4, pan=.2 * (-1) ** dem["tich"])
        elif l == "bam": k = ke("bam", ["m1", "c1", "c6", "c5"]); dat(k, t, -13, ((dem["bam"] - so) % 3 - 1) * .8)
        elif l == "chup": dat("c6", t, -11, -3); dat("s4", t + .03, -17)
        elif l == "phim": dat("c4", t, -13, NC[(dem.get("ph", 0)) % 6] - 7); dem["ph"] = dem.get("ph", 0) + 1
        elif l == "logo": dat("sub2" if so % 2 else "sub", t, -10, cat=1.5); dat("vang" if so % 3 else "gio", t, -17, dinh=True, cat=1.8)
    if J.get("giong"):   # giong to nhat: nhac thap hon 5 dB luc dang noi, len lai o khe nghi; tieng dong bot 4 dB
        W_ = json.load(open(f"{G}/giong/{J['giong']}.words.json")); le_ = J["lech"]; v = doc(f"{G}/giong/{J['giong']}", af="highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120")
        noi = np.zeros(n, np.float32); 
        for x in W_: noi[int(max(0, x["start"] + le_ - .06) * SR):int((x["end"] + le_ + .08) * SR)] = 1
        i0 = int(le_ * SR); vo = np.zeros((n, 2), np.float32); L = min(n - i0, len(v)); vo[i0:i0 + L] = v[:L]; vo *= db(-16.5) / (np.sqrt((vo[noi > 0] ** 2).mean()) + 1e-9)
        k_ = int(.09 * SR); cs_ = np.concatenate([[0], np.cumsum(np.pad(noi, (k_ // 2, k_ - k_ // 2), mode="edge").astype(np.float64))]); noi = ((cs_[k_:k_ + n] - cs_[:n]) / k_).astype(np.float32); ra *= (10 ** ((-5.0 * noi) / 20))[:, None].astype(np.float32); sfx *= (10 ** ((-1.5 - 3 * noi) / 20))[:, None].astype(np.float32)
        r_ = lambda a: 20 * np.log10(np.sqrt((a[noi > .9] ** 2).mean()) + 1e-9); print("giong", round(r_(vo), 1), "nhac duoi giong", round(r_(vo) - r_(ra), 1), "dB, tieng dong", round(r_(vo) - r_(sfx), 1), "dB"); ra += vo
    tong = ra + sfx; w = f"{G}/out/tho/{ma}.f32"; tong.astype(np.float32).tofile(w)
    do = lambda af: subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", w, "-af", af, "-f", "null", "-"], capture_output=True, text=True, encoding="utf8").stderr
    lufs = lambda s: (float(re.findall(r"I:\s+(-?[\d.]+) LUFS", s)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", s)[-1]))
    bu = 0.0; LIM = "aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=disabled,aresample=48000"
    for _ in range(4):
        i, p = lufs(do(f"volume={bu:.2f}dB,{LIM},ebur128=peak=true"));
        if abs(i + 14) < .2: break
        bu += -14 - i
    os.makedirs(G + "/out/xong", exist_ok=True); o = f"{G}/out/xong/{TEN[ma]}{J['ban'] if J.get('ban') is not None else ('_v2' if J.get('giong') else '')}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{G}/out/tho/{ma}.mp4", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", w, "-map", "0:v", "-map", "1:a", "-c:v", "h264_nvenc", "-preset", "p7", "-tune", "hq", "-rc", "vbr", "-cq", "18", "-b:v", "9M", "-maxrate", "12M", "-bufsize", "18M", "-spatial-aq", "1", "-temporal-aq", "1", "-profile:v", "high", "-pix_fmt", "yuv420p", "-g", "15", "-bf", "2",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-af", f"volume={bu:.2f}dB,{LIM}", "-c:a", "aac", "-b:a", "256k", "-t", f"{D:.3f}", "-threads", "6", "-movflags", "+faststart", o], check=True)
    h = int(mc["hit"] * SR); r = lambda a, b: 10 * np.log10((tong[int(a * SR):int(b * SR)] ** 2).mean() + 1e-9)
    return f"{TEN[ma]:38} {D:5.1f}s {os.path.getsize(o)/1e6:5.1f}MB  {i:6.1f} LUFS dinh {p:5.1f}  cu mo +{r(mc['hit'], mc['hit']+.25) - r(mc['hit']-.5, mc['hit']-.02):4.1f} dB  {bai[:24]} @{BAI[bai][cu]['t']:.1f}"
ds = [f"{i:02d}" for i in range(1, 21)] if sys.argv[1] == "all" else sys.argv[1].split(",")
assert len({c for c in CHIA.values()}) == 20
with ThreadPoolExecutor(4) as ex:
    for x in ex.map(lam, ds): print(x, flush=True)
