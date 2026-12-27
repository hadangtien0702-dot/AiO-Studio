/* Video 01 ban 2 (23/12/2026): giong Emma + man hinh Windows THAT (Explorer, thanh Snipping Tool, taskbar chup tu may), may quay bay theo con tro.
   Anh: "animation chua on, chua co voice, chua co man hinh thuc te tren desktop". Moc chu lay tu giong/v01_emma.mp3.words.json + 0,30 s. */
(() => {
  const E = (p, c, s, h) => { const e = document.createElement("div"); if (c) e.className = c; if (s) e.style.cssText = s; if (h != null) e.innerHTML = h; p.append(e); return e; };
  const LOGO = '<svg viewBox="0 0 385.89 351.31"><path fill="currentColor" d="M71.66,232.56h61.05v46.15c0,39.55-32.11,71.66-71.66,71.66H0v-46.15C0,264.67,32.11,232.56,71.66,232.56Z"/><path fill="currentColor" d="M385.89,351.31h-53.03c-96.53-2.15-100.18,5.1-136.92-40.6l-116.4-144.82c-36.73-45.7-28.47-110.09,16.24-149.27L116.47,0l269.42,351.31Z"/></svg>';
  const CUR = '<svg viewBox="0 0 24 24"><path d="M4 2.5 19.5 14l-6.8 1.1-3.6 6.1z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const css = `
@font-face{font-family:"IS";font-style:italic;src:url(f/InstrumentSerif-Italic.ttf)}@font-face{font-family:"MR";font-weight:500;src:url(f/Manrope-Medium.ttf)}@font-face{font-family:"MR";font-weight:800;src:url(f/Manrope-ExtraBold.ttf)}
html,body{margin:0!important;width:360px;height:640px;overflow:hidden!important;background:#070709!important}body>*:not(#S){display:none!important}
#S,#S *{box-sizing:border-box}#S{position:fixed;inset:0;overflow:hidden;background:#070709;font-family:MR,sans-serif;color:#f5f5f7}
.den{position:absolute;width:640px;height:640px;margin:-320px 0 0 -320px;border-radius:50%;background:radial-gradient(circle,rgb(255 122 48/.6),rgb(248 104 32/.22) 36%,transparent 68%)}
#san{position:absolute;inset:0;perspective:1100px;perspective-origin:50% 56%}
#desk{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;border-radius:12px;background:radial-gradient(70% 90% at 82% 88%,rgb(248 104 32/.55),transparent 70%),radial-gradient(60% 80% at 10% 10%,rgb(70 110 190/.5),transparent 70%),#1a1c26 url(v01/nen.jpg) center/cover;background-blend-mode:screen;box-shadow:0 0 0 9px #17171b,0 0 0 10px #3a3a42,0 60px 120px -20px #000,0 0 160px 0 rgb(248 104 32/.28)}
#man{position:absolute;inset:0;overflow:hidden;border-radius:6px}
.tb{position:absolute;left:0;right:0;bottom:0;height:40px;background:#17181d;border-top:1px solid rgb(255 255 255/.08);z-index:60}
.tb img{position:absolute;top:0;height:40px}
.cs{position:absolute;border-radius:9px;overflow:hidden;background:#1b1b1d;box-shadow:0 40px 80px -20px #000,0 0 0 1px rgb(255 255 255/.14)}
.cs .tt{position:absolute;left:0;right:0;top:0;height:30px;background:#202024;font:500 12.5px/30px Inter,sans-serif;color:#dcdce0;padding-left:14px}.cs .tt img{position:absolute;right:0;top:4px;height:22px}
.po{position:absolute;background-size:cover;background-position:center;border-radius:3px;box-shadow:0 14px 26px -8px #000}
.mo{position:absolute;inset:0;background:rgb(0 0 0/.46);z-index:40;opacity:0}
.kh{position:absolute;z-index:41;opacity:0;background-size:cover;background-position:center}
.kh.w{box-shadow:0 0 0 1.5px #fff}.kh.c{box-shadow:0 0 0 1.6px #f86820}
.kh u{position:absolute;left:0;top:-27px;padding:0 8px;height:21px;border-radius:6px;background:#f86820;color:#fff;font:700 12px/21px Inter,sans-serif;text-decoration:none;white-space:nowrap}
.kh i{position:absolute;width:9px;height:9px;margin:-4.5px;background:#fff;border:1.6px solid #f86820;border-radius:2px}
.con{position:absolute;left:0;top:0;width:30px;height:30px;margin:-3px 0 0 -5px;z-index:90;filter:drop-shadow(0 3px 4px rgb(0 0 0/.6))}.con svg{width:100%;height:100%}
.bay{position:absolute;z-index:70;background-size:cover;background-position:center;border-radius:5px;opacity:0}
.khay{position:absolute;z-index:50;left:676px;top:486px;width:380px;height:128px;transform-origin:0 0;background:#181818;border:1px solid rgb(255 255 255/16%);border-radius:12px;overflow:hidden;box-shadow:0 30px 60px -16px #000,0 0 70px -8px rgb(248 104 32/.55);font-family:Inter,sans-serif;opacity:0}
.khay .kb{position:absolute;left:0;top:0;right:0;height:30px;background:#141414;border-bottom:1px solid rgb(255 255 255/6%)}.khay .kb img{position:absolute;top:0;height:30px;width:380px}.khay .kb img.p{right:0}
.khay .dem{position:absolute;left:70px;top:7.5px;min-width:17px;height:15px;padding:0 5px;display:grid;place-items:center;font-size:9px;font-weight:700;color:#ffb891;background:#352016;border:1px solid rgb(248 104 32/40%);border-radius:999px}
.o{position:absolute;top:40px;width:58px;height:77px;border-radius:6px;background-size:cover;background-position:center;border:1px solid rgb(255 255 255/14%)}
.o b{position:absolute;left:4px;bottom:4px;height:14px;padding:0 4px;font:700 9px/13px Inter,sans-serif;color:#c3c3c8;background:rgba(9,10,13,.82);border:1px solid rgba(255,255,255,.12);border-radius:3px}
.gh{position:absolute;z-index:64;border-radius:8px;background-size:cover;background-position:center;box-shadow:0 0 0 2.5px #f86820,0 50px 80px -18px #000,0 0 60px -6px rgb(248 104 32/.7);opacity:0}
.gh s{position:absolute;right:8px;top:8px;width:26px;height:26px;border-radius:50%;background:#f86820;display:grid;place-items:center;text-decoration:none;color:#fff}.gh s svg{width:15px}
.toi1{position:absolute;left:0;right:0;top:0;height:250px;background:linear-gradient(180deg,rgb(7 7 9/.97) 40%,rgb(7 7 9/.7) 64%,transparent)}
.toi2{position:absolute;left:0;right:0;bottom:0;height:170px;background:linear-gradient(0deg,rgb(7 7 9/.95),transparent)}
.ca{position:absolute;left:16px;right:16px;top:112px;text-align:center;font-weight:800;font-size:36px;line-height:1.03;letter-spacing:-.045em}
.ca span{display:inline-block}.ca em,.ket em{font-family:IS;font-style:italic;font-weight:400;font-size:1.26em;line-height:.88;letter-spacing:-.02em;color:#ff7a30;text-shadow:0 0 22px rgb(248 104 32/.65)}
.ch{position:absolute;left:0;right:0;top:74px;display:flex;justify-content:center;opacity:0}.ch b{display:inline-flex;align-items:center;gap:7px;height:27px;padding:0 13px;border-radius:99px;font:800 12.5px/1 MR;background:rgb(60 60 66/.9);box-shadow:inset 0 0 0 1px rgb(255 255 255/.18);color:#e2e2e6}
.ch b.ta{background:linear-gradient(180deg,#ff8a45,#f0591a);color:#1b0a02;box-shadow:0 8px 26px -6px rgb(248 104 32/.8)}.ch svg{width:14px;height:13px}
.lo{position:absolute;inset:0;background:#fff;opacity:0;z-index:95}
.lg{position:absolute;left:50%;top:186px;width:88px;height:80px;margin-left:-44px;color:#ff7a30;filter:drop-shadow(0 0 26px rgb(248 104 32/.75));opacity:0}.lg svg{width:100%;height:100%}
.ket{position:absolute;left:0;right:0;text-align:center;font-weight:800;letter-spacing:-.04em;opacity:0}`;
  const cu = window.__san;
  window.__san = async ma => {
    if (ma !== "01") return cu(ma);
    const g = window.gsap, sk = window.__sk = [], st = document.createElement("style"); st.textContent = css; document.head.append(st);
    const S = E(document.body); S.id = "S"; const den = E(S, "den", "left:76%;top:20%"), den2 = E(S, "den", "left:16%;top:92%;opacity:.55");
    const san = E(S); san.id = "san"; const desk = E(san); desk.id = "desk"; const man = E(desk); man.id = "man";
    const nut = '<img src="v01/nut.png">', po = (p, k, x, y, w, h) => E(p, "po", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(v01/${k}.jpg)`);
    // bang tham khao
    const bg = E(man, "cs", "left:120px;top:34px;width:1040px;height:612px;background:#141417", `<div class="tt">Moodboard${nut}</div>`);
    [["bay_19", 28, 70, 176, 252], ["bay_17", 28, 340, 176, 244], ["bay_08", 222, 70, 196, 282], ["bay_05", 222, 370, 196, 214], ["bay_23", 436, 70, 274, 392], ["bay_06", 728, 70, 200, 284], ["bay_14", 946, 70, 176, 252]].forEach(a => po(bg, ...a));
    // Explorer that
    const ex = E(man, "cs", "left:200px;top:26px;width:850px;height:640px;opacity:0;z-index:20", '<img src="v01/ex_dau.png" style="position:absolute;left:0;top:0;width:850px;z-index:3"><img src="v01/ex_ben.png" style="position:absolute;left:0;top:67px;width:148px;z-index:2">');
    const cot = E(ex, "", "position:absolute;left:148px;top:67px;width:697px"); cot.innerHTML = ["ex_o", "ex_o2", "ex_o", "ex_o2"].map(k => `<img src="v01/${k}.jpg" style="display:block;width:697px">`).join("");
    // Premiere
    const pr = E(man, "cs", "left:96px;top:22px;width:1010px;height:656px;opacity:0;z-index:22", `<div class="tt">Adobe Premiere Pro${nut}</div><img src="v01/pr.jpg" style="position:absolute;left:0;top:30px;width:1010px">`);
    const pc = E(pr, "", "position:absolute;left:380px;top:88px;width:580px;height:210px;background:url(v01/bay_23.jpg) 50% 30%/cover;opacity:0"), dau = E(pr, "", "position:absolute;left:150px;top:392px;width:2px;height:250px;background:#4aa3ff;box-shadow:0 0 8px #4aa3ff");
    E(man, "tb", "", '<img src="v01/tb_giua.png" style="left:440px"><img src="v01/tb_phai.png" style="right:0">');
    const mo = E(man, "mo"), thanh = E(man, "", "position:absolute;z-index:42;left:473px;top:10px;width:334px;height:50px;border-radius:10px;background:url(v01/snip.png) center/cover;box-shadow:0 12px 30px -8px #000,0 0 0 1px rgb(255 255 255/.16);opacity:0");
    const KH = (cls, k, x, y, w, h) => { const e = E(man, "kh " + cls, `left:${x}px;top:${y}px;width:${w}px;height:${h}px`, `<div style="position:absolute;inset:0;overflow:hidden"><div class="po" style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;box-shadow:none;background-image:url(v01/${k}.jpg)"></div></div>` + (cls === "c" ? `<u></u>` + [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]].map(q => `<i style="left:${q[0]}%;top:${q[1]}%"></i>`).join("") : "")); e.W = w; e.H = h; return e; };
    const HX = 556, HY = 104, HW = 274, HH = 392, k1 = KH("w", "bay_23", HX, HY, HW, HH);
    // khay that cua app
    const kv = E(man, "khay", "", '<div class="kb"><img src="v01/bar_trai.png"><img class="p" src="v01/bar_phai.png"><span class="dem">12</span></div>'), dem = kv.querySelector(".dem"), hang = E(kv, "", "position:absolute;inset:0");
    const oo = ["bay_19", "bay_17", "bay_05", "bay_08", "bay_19", "bay_17"].map((k, i) => { const e = E(hang, "o", `left:${11 + i * 64}px;background-image:url(v01/${k}.jpg)`, `<b>#${12 - i}</b>`); return e; });
    const con = E(man, "con", "", CUR), lo = E(man, "lo");
    E(S, "toi1"); E(S, "toi2");
    const T = E(S), lg = E(S, "lg", "", LOGO), kt = [["276px;font-size:39px", "Shot & Save"], ["330px;font-size:24px", "Every shot, <em>within reach.</em>"], ["396px;font-size:14.5px;letter-spacing:-.01em;color:#c3c3c8", "aio-shotsave.vercel.app"]].map(a => E(S, "ket", "top:" + a[0], a[1]));
    await Promise.all(["800 20px MR", "500 20px MR", "italic 20px IS", "700 12px Inter"].map(f => document.fonts.load(f)));
    await Promise.all([...S.querySelectorAll("img")].map(i => i.decode().catch(() => {}))); await Promise.all(["bay_23", "bay_06", "bay_14", "bay_19", "bay_17", "bay_05", "bay_08", "o06_goc"].map(k => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `v01/${k}.jpg`; })));
    window.__dh.dung();
    const M = g.timeline({ paused: true }), dai = 18.6;
    // ---- MAY QUAY: (x, y) tren man hinh Windows nam o giua khung, s = do phong, ry/rx = nghieng
    const C = { x: 560, y: 120, s: 1.75, ry: -16, rx: 7, rz: -1.5 };
    const quay = () => { desk.style.transform = `translate(180px,372px) rotateX(${C.rx}deg) rotateY(${C.ry}deg) rotateZ(${C.rz}deg) scale(${C.s}) translate(${-C.x}px,${-C.y}px)`; };
    const cam = (at, d, o, ease = "power3.inOut") => M.to(C, { ...o, duration: d, ease, onUpdate: quay }, at); quay();
    cam(.1, 1.15, { x: 690, y: 318, s: .88, ry: -5, rx: 3, rz: 0 }, "power2.inOut");
    cam(1.3, .95, { s: .93, ry: 3 }, "none");
    cam(2.3, .75, { x: 640, y: 330, s: .4, ry: 15, rx: 10, rz: 1.5 }, "expo.out"); cam(3.05, .85, { ry: 9, s: .43 }, "none");
    cam(3.85, .75, { x: 610, y: 262, s: .62, ry: -9, rx: 5, rz: 0 }); cam(4.6, .75, { x: 520, y: 205, s: .94, ry: -3, rx: 3 }); cam(5.4, 1.2, { s: 1.02, ry: 2 }, "none");
    cam(6.62, .7, { x: 640, y: 300, s: .54, ry: 12, rx: 8 }, "power3.out"); cam(7.35, .6, { ry: 6, s: .57 }, "none");
    cam(7.98, .6, { x: 820, y: 350, s: .63, ry: -10, rx: 6, rz: -1 }, "power4.inOut"); cam(8.6, .9, { x: 850, y: 400, ry: -5 }, "none");
    cam(9.45, .75, { x: 866, y: 545, s: .93, ry: 6, rx: 4, rz: 0 }); cam(10.2, 1.5, { ry: -4, s: .86, y: 520 }, "none");
    cam(11.72, .7, { x: 660, y: 330, s: .5, ry: -13, rx: 8, rz: 1 }); cam(12.42, .5, { x: 830, y: 520, s: .82, ry: -4, rx: 4 }, "power2.inOut");
    cam(13.15, .7, { x: 590, y: 318, s: .62, ry: 11, rx: 6, rz: 0 }, "power3.out"); cam(13.85, .75, { ry: 4, s: .66 }, "none");
    cam(14.5, .6, { x: 640, y: 360, s: .1, ry: 40, rx: 24, rz: -8 }, "power3.in"); M.to([desk], { opacity: 0, duration: .22 }, 14.86);
    M.to(den, { x: -70, y: 90, duration: 14, ease: "sine.inOut" }, 0).to(den2, { x: 90, y: -70, duration: 14, ease: "sine.inOut" }, 0);
    // ---- CON TRO
    const di = (at, d, x, y, e = "power2.inOut") => M.to(con, { x, y, duration: d, ease: e }, at), bam = at => { M.to(con, { scale: .78, duration: .06, yoyo: true, repeat: 1 }, at); sk.push({ t: at, l: "bam" }); };
    g.set(con, { x: HX - 60, y: HY - 70 });
    // ---- 1. Snipping Tool chup
    M.to(mo, { opacity: 1, duration: .2 }, .1).fromTo(thanh, { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: .3, ease: "back.out(1.6)" }, .1); sk.push({ t: .12, l: "luot" });
    di(.1, .35, HX, HY); bam(.44); const keo = (e, at, d, cx) => { M.set(e, { opacity: 1, width: 0, height: 0 }, at).to(e, { width: e.W, height: e.H, duration: d, ease: "power2.inOut", onUpdate() { const u = e.querySelector("u"); if (u) u.textContent = Math.round(e.offsetWidth * 1.6) + " × " + Math.round(e.offsetHeight * 1.6); } }, at); if (cx) M.to(con, { x: parseFloat(e.style.left) + e.W, y: parseFloat(e.style.top) + e.H, duration: d, ease: "power2.inOut" }, at); };
    keo(k1, .48, .85, 1); bam(1.36);
    const chop = (at, m = .7) => { M.set(lo, { opacity: m }, at).to(lo, { opacity: 0, duration: .3 }, at + .03); sk.push({ t: at, l: "chup" }); }; chop(1.4);
    M.to([mo, thanh], { opacity: 0, duration: .2 }, 1.45);
    const b1 = E(man, "bay", `left:${HX}px;top:${HY}px;width:${HW}px;height:${HH}px;background-image:url(v01/bay_23.jpg);box-shadow:0 0 0 2px #fff,0 40px 70px -10px #000`);
    M.set(b1, { opacity: 1 }, 1.42).set(k1, { opacity: 0 }, 1.42).to(b1, { scale: 1.07, y: -14, rotation: -2, duration: .8, ease: "power2.out" }, 1.45);
    // HIT: tam anh vut di mat
    const HIT = 2.38; M.to(b1, { x: -260, y: 60, scale: .2, rotation: -38, opacity: 0, filter: "blur(7px)", duration: .42, ease: "power3.in" }, 2.2); sk.push({ t: HIT, l: "hit" });
    M.to(den, { scale: 1.6, duration: .1 }, HIT).to(den, { scale: 1, duration: 1 }, HIT + .1);
    di(2.5, .35, 860, 420); di(2.85, .3, 420, 300); di(3.15, .4, 980, 200); M.to(bg, { filter: "brightness(.55)", duration: .3 }, HIT);
    // ---- 2. Thu muc Screenshots
    M.fromTo(ex, { opacity: 0, scale: .7, y: 260, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, y: 0, duration: .45, ease: "back.out(1.25)" }, 3.86); sk.push({ t: 3.8, l: "luot" });
    di(3.9, .5, 700, 420);
    const b2 = E(ex, "bay", "left:300px;top:-260px;width:150px;height:214px;background-image:url(v01/bay_23.jpg);box-shadow:0 0 0 2px #fff,0 30px 50px -8px #000;z-index:9");
    M.set(b2, { opacity: 1, rotation: -14 }, 4.55).to(b2, { x: -108, y: 336, scale: .52, rotation: 0, duration: .62, ease: "power3.in" }, 4.6).to(b2, { scale: .5, duration: .12, yoyo: true, repeat: 1 }, 5.22); sk.push({ t: 5.24, l: "tich" });
    M.to(b2, { boxShadow: "0 0 0 4px #fff,0 0 40px 6px rgb(255 255 255/.5)", duration: .16, yoyo: true, repeat: 3 }, 5.3); di(5.3, .8, 420, 330);
    M.to([cot, b2], { y: "-=1820", duration: 1.15, ease: "power2.inOut" }, 6.62).to(cot, { filter: "blur(0px) brightness(1)", duration: .01 }, 6.6).to(cot, { filter: "blur(2.6px) brightness(.92)", duration: .3 }, 6.75).to(cot, { filter: "blur(0px) brightness(1)", duration: .3 }, 7.45); for (let i = 0; i < 7; i++) sk.push({ t: 6.78 + i * .13, l: "tich" });
    di(6.6, .4, 900, 480); di(7.0, .4, 520, 250); di(7.4, .45, 820, 400);
    // ---- 3. Shot & Save: chup lien 3 tam vao khay
    M.to(ex, { opacity: 0, scale: .55, y: 380, duration: .3, ease: "power3.in" }, 7.92).to(bg, { filter: "brightness(1)", duration: .25 }, 7.95); sk.push({ t: 7.98, l: "luot" });
    g.set(kv, { scale: 1.2 }); M.fromTo(kv, { opacity: 0, y: 190 }, { opacity: 1, y: 0, duration: .5, ease: "back.out(1.35)" }, 8.12); sk.push({ t: 8.22, l: "hien" });
    const OX = 676 + 11 * 1.2, OY = 486 + 40 * 1.2, OW = 58 * 1.2, OH = 77 * 1.2; let ds = oo.slice(), so = 12;
    const chup = (k, x, y, w, h, at, d) => {
      const e = KH("c", k, x, y, w, h); di(at - .2, .2, x, y); M.to(mo, { opacity: .8, duration: .1 }, at - .04); keo(e, at, d, 1); chop(at + d + .02, .5); M.to(mo, { opacity: 0, duration: .15 }, at + d + .04).set(e, { opacity: 0 }, at + d + .05);
      const b = E(man, "bay", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(v01/${k}.jpg);box-shadow:0 0 0 2px #f86820,0 30px 50px -10px #000`), t = at + d + .05;
      M.set(b, { opacity: 1 }, t).to(b, { left: OX, top: OY, width: OW, height: OH, duration: .42, ease: "power3.inOut" }, t);
      const moi = E(hang, "o", `left:11px;background-image:url(v01/${k}.jpg);opacity:0`, `<b>#${++so}</b>`), n = so; M.to(ds, { x: "+=64", duration: .3, ease: "power3.out" }, t + .2); ds = [moi, ...ds];
      M.set(moi, { opacity: 1 }, t + .42).set(b, { opacity: 0 }, t + .43).fromTo(moi, { scale: 1.18 }, { scale: 1, duration: .3, ease: "back.out(2.4)" }, t + .42).add(() => { dem.textContent = n; }, t + .42).fromTo(dem, { scale: 1.7 }, { scale: 1, duration: .3 }, t + .42); sk.push({ t: t + .42, l: "tich" });
      return moi;
    };
    const m1 = chup("bay_23", HX, HY, HW, HH, 8.5, .3); chup("bay_06", 848, 104, 200, 284, 9.45, .26); chup("bay_14", 1066 - 40, 104, 134, 192, 10.35, .24);
    di(10.75, .6, 1010, 440); M.to(kv, { boxShadow: "0 30px 60px -16px #000,0 0 110px 6px rgb(248 104 32/.85)", duration: .4, yoyo: true, repeat: 1 }, 10.55);
    // ---- 4. Doi sang Premiere, bam mot o la ghim noi
    M.fromTo(pr, { opacity: 0, x: -700, rotationY: 30 }, { opacity: 1, x: 0, rotationY: 0, duration: .5, ease: "expo.out" }, 11.74).to(bg, { opacity: 0, duration: .2 }, 11.8); sk.push({ t: 11.74, l: "luot" });
    M.to(dau, { x: 620, duration: 3, ease: "none" }, 11.8); const xo = 676 + (11 + 128 + 30) * 1.2, yo = 486 + 78 * 1.2; di(12.2, .7, xo, yo); bam(12.95);
    M.to(m1, { y: -8, boxShadow: "0 0 0 2px #f86820", duration: .15 }, 12.8);
    const gh = E(man, "gh", "left:410px;top:120px;width:252px;height:360px;background-image:url(v01/bay_23.jpg)", '<s><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 10.8V4h6v6.8l2.8 3.2H6.2z"/></svg></s>');
    M.fromTo(gh, { opacity: 0, x: xo - 536, y: yo - 300, scale: .2 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .55, ease: "back.out(1.3)" }, 13.0).fromTo(gh.firstChild, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .35, ease: "back.out(2.6)" }, 13.5).to(gh, { y: -14, rotation: 1.2, duration: 1, ease: "sine.inOut" }, 13.6); sk.push({ t: 13.42, l: "hien" });
    di(13.3, .7, 700, 400);
    // ---- CHU theo tung tu cua giong
    const CA = [[[["You", .46], ["took", .7], ["the", .9], ["<br>", 0], ["<em>screenshot.</em>", 1.02]], 2.2, 0], [[["So", 2.38], ["<em>where</em>", 2.78], ["<br>", 0], ["is", 3.02], ["it?", 3.18]], 3.78, 1], [[["In", 5.0], ["your", 5.12], ["<em>Screenshots</em>", 5.34], ["<br>", 0], ["folder.", 5.98]], 6.66, 2], [[["With", 6.78], ["<em>all</em>", 6.94], ["the", 7.1], ["<br>", 0], ["others.", 7.26]], 7.96, 3],
      [[["Keeps", 8.94], ["it", 9.3], ["<br>", 0], ["<em>right here.</em>", 9.5]], 10.12, 4], [[["On", 10.22], ["a", 10.34], ["shelf,", 10.46], ["<br>", 0], ["<em>beside your work.</em>", 10.78]], 11.84, 0], [[["Need", 11.98], ["it?", 12.42], ["<br>", 0], ["<em>Click.</em>", 12.97]], 13.22, 1], [[["It", 13.32], ["<em>floats</em>", 13.5], ["<br>", 0], ["on", 13.9], ["top.", 14.14]], 14.62, 2]];
    const VAO = [{ y: -46, scale: 1.9, filter: "blur(12px)" }, { scale: 2.7, rotation: 6, filter: "blur(14px)" }, { x: 90, skewX: -16, filter: "blur(9px)" }, { y: 60, rotation: 8, scale: .6, filter: "blur(8px)" }, { x: -90, skewX: 16, filter: "blur(9px)" }];
    const RA = [{ y: -34 }, { scale: 1.5 }, { x: -80 }, { y: 40 }, { x: 80 }];
    CA.forEach(([tu, het, k]) => { const c = E(T, "ca", "", tu.map(t => t[0] === "<br>" ? "<br>" : `<span>${t[0]}</span>`).join(" ")), sp = [...c.querySelectorAll(":scope>span")]; tu.filter(t => t[0] !== "<br>").forEach((t, i) => { M.fromTo(sp[i], { opacity: 0, ...VAO[k] }, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, skewX: 0, filter: "blur(0px)", duration: .26, ease: "expo.out" }, t[1] - .05); }); M.to(c, { opacity: 0, filter: "blur(6px)", ...RA[k], duration: .16, ease: "power2.in" }, het - .16); });
    const n1 = E(T, "ch", "", "<b>Windows Snipping Tool</b>"), n2 = E(T, "ch", "", `<b class="ta">${LOGO}Shot & Save</b>`);
    M.fromTo(n1, { opacity: 0, y: -24 }, { opacity: 1, y: 0, duration: .3, ease: "back.out(1.8)" }, 3.95).to(n1, { opacity: 0, duration: .15 }, 7.85).fromTo(n2, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .35, ease: "back.out(2)" }, 8.2).to(n2, { opacity: 0, duration: .15 }, 14.55);
    // ---- KET
    M.fromTo(lg, { opacity: 0, scale: 0, rotation: -110 }, { opacity: 1, scale: 1, rotation: 0, duration: .55, ease: "expo.out" }, 14.74).to(den, { left: "50%", top: "36%", x: 0, y: 0, scale: 1.2, duration: .7, ease: "expo.out", overwrite: "auto" }, 14.74);
    [[15.0, 0], [15.88, 1], [16.9, 2]].forEach(([t, i]) => M.fromTo(kt[i], { opacity: 0, y: 24, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .4, ease: "expo.out" }, t - .2));
    M.to([lg, kt[0], kt[1]], { scale: 1.06, duration: 4, ease: "none" }, 15.3).to(den, { scale: 1.45, duration: 3.6, ease: "sine.inOut" }, 15.5); { const d = E(S, "", "position:absolute;left:-40px;top:452px;height:86px;width:900px;opacity:0;-webkit-mask-image:linear-gradient(90deg,transparent 4%,#000 14%,#000 36%,transparent 46%)"); ["bay_23", "bay_06", "bay_14", "bay_08", "bay_19", "bay_17", "bay_05", "o06_goc", "bay_23", "bay_06"].forEach((k, i) => E(d, "o", `top:4px;left:${i * 68}px;background-image:url(v01/${k}.jpg)`));
      const o = { x: 0 }; M.fromTo(d, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .5, ease: "expo.out" }, 15.2).to(o, { x: 190, duration: 3.6, ease: "none", onUpdate() { [...d.children].forEach((e, i) => { e.style.left = i * 68 - o.x + "px"; }); } }, 15.1); }
    sk.push({ t: 14.62, l: "luot" }, { t: 14.8, l: "logo" });
    M.to(S, { opacity: 0, duration: .3 }, dai - .3);
    const bd = window.__dh.now(); window.__khung = ms => { window.__dh.buoc(ms); M.time((window.__dh.now() - bd) / 1000); window.__dh.buoc(0); }; window.__khung(0);
    return { dai, moc: { hit: HIT, ho: 3.86, minh: 8.0, ket: 14.8 }, giong: "v01_emma.mp3", lech: .3 };
  };
})();
