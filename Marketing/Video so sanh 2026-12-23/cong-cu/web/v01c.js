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
.ket{position:absolute;left:0;right:0;text-align:center;font-weight:800;letter-spacing:-.04em;opacity:0}
.hp{position:absolute;inset:0;z-index:50;pointer-events:none}.hp .tn{position:absolute;left:20px;top:82px;font:800 10.5px/1 MR;letter-spacing:.04em;color:#d2d2d8}.hp .tn.r{left:auto;right:20px;color:#ff9a62}
.hp .mau{position:absolute;top:97px;width:138px;height:13px;border-radius:3px;background:#222227;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(255 255 255/.22),0 4px 14px rgb(0 0 0/.6)}.hp .mau.l{left:20px}.hp .mau.rr{right:20px}.hp .mau i{position:absolute;top:0;bottom:0;left:0;width:100%}.hp .m{background:linear-gradient(180deg,#e6e6ec,#8e8e98)}.hp .m.c{background:linear-gradient(180deg,#ffb27a,#f86820)}.hp .tr{background:#ff3b30}
.hp .hi{position:absolute;left:50%;top:88px;width:28px;height:28px;margin-left:-14px;border-radius:50%;display:grid;place-items:center;background:#111114;box-shadow:0 0 0 1.5px #ff7a30,0 0 16px rgb(248 104 32/.6);font:800 14px/1 MR}.hp .dm{position:absolute;left:118px;top:76px;font:800 19px/1 MR;color:#ff4a3d;text-shadow:0 2px 8px #000;opacity:0}
.vs{position:absolute;inset:0;z-index:20}.nua{position:absolute;inset:0}.vt{clip-path:polygon(0 0,100% 0,100% 40%,0 62%);background:#0c0d10}.vd{--a:62%;--b:40%;clip-path:polygon(0 var(--a),100% var(--b),100% 110%,0 110%);background:radial-gradient(80% 60% at 60% 72%,#ff7a30,#8d2f08 50%,#1a0702 92%)}
.tia{position:absolute;left:50%;top:68%;width:1100px;height:1100px;margin:-550px;background:repeating-conic-gradient(from 4deg,rgb(255 226 190/.2) 0 5deg,transparent 5deg 13deg);-webkit-mask-image:radial-gradient(circle,#000 14%,transparent 66%)}
.chem{position:absolute;left:-50px;top:322px;width:460px;height:9px;transform:rotate(-21.5deg);background:linear-gradient(90deg,transparent,#ffd9b8 12%,#fff 50%,#ffd9b8 88%,transparent);box-shadow:0 0 24px 7px rgb(255 140 70/.9),0 0 90px 24px rgb(248 104 32/.55)}
.toe{position:absolute;left:0;top:0;border-radius:9px;background:#ffe0c0;box-shadow:0 0 8px 2px rgb(255 140 60/.95);opacity:0;z-index:5}.td{position:absolute;left:0;right:0;text-align:center;font-weight:800;line-height:1;letter-spacing:-.05em;text-shadow:0 6px 30px rgb(0 0 0/.55)}.td em{font-family:IS;font-style:italic;font-weight:400;color:#ff7a30;text-shadow:0 0 26px rgb(248 104 32/.8)}
.ko{letter-spacing:-.07em;color:#fff;text-shadow:0 0 0 #fff,0 10px 0 #7a2405,0 26px 50px rgb(40 8 0/.9)}.ko span{display:inline-block}
.tos{position:absolute;z-index:75;width:368px;min-height:86px;padding:14px 16px;border-radius:12px;display:flex;gap:13px;align-items:center;background:#2b2c33;box-shadow:0 30px 60px -10px #000,0 0 0 1px rgb(255 255 255/.18);opacity:0;font-family:Inter}.tos b{font:700 14px/1 Inter;color:#fff}.tos p{margin:7px 0 0;font:500 16.5px/1.28 Inter;color:#e8e8ec}
.av{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 19px/1 MR;color:#fff;background:linear-gradient(160deg,#4f8cff,#2456c9)}
.nhn{position:absolute;width:94px;height:14px;z-index:8;opacity:0}.nhn i{position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:3px;background:rgba(255,255,255,.2);box-shadow:0 0 0 1.4px #fff}
.mi{position:absolute;left:-60px;right:-60px;height:330px;background:#050506;border-radius:50%/40%;z-index:12;box-shadow:0 0 40px 20px #050506}
.ctt{position:absolute;left:0;right:0;top:0;height:58px;background:#fff;border-bottom:1px solid #dfe1e6;display:flex;align-items:center;gap:11px;padding-left:16px;font:700 17px/1 Inter;color:#17181c}.ctt .av{width:36px;height:36px;font-size:15px}.ctt img{position:absolute;right:0;top:0;height:26px;filter:invert(1)}
.bb{position:absolute;max-width:400px;padding:12px 16px;border-radius:18px;font:500 18px/1.25 Inter}.bb.a{left:18px;background:#e2e5eb;color:#17181c;border-bottom-left-radius:5px}.bb.b{right:18px;padding:7px;background:#f86820;border-bottom-right-radius:5px}.tim{position:absolute;width:44px;height:44px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 6px 16px rgb(0 0 0/.3);z-index:4}.tim svg{width:27px}`;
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
    // ==================== VO DAI ====================
    const HP = E(S, "hp", "", '<span class="tn">SNIPPING TOOL</span><span class="tn r">SHOT & SAVE</span><div class="mau l"><i class="tr"></i><i class="m"></i></div><div class="mau rr"><i class="m c"></i></div><b class="hi">1</b>');
    const VS = E(S, "vs"), vt = E(VS, "nua vt"), vd = E(VS, "nua vd");
    const vtx = E(vt, "", "position:absolute;left:-150px;top:120px;width:720px;transform:perspective(700px) rotateX(24deg) rotateZ(-12.6deg);filter:grayscale(.92) brightness(.62)", '<img src="v01/ex_dau.png" style="width:720px;display:block"><img src="v01/ex_o.jpg" style="width:720px;display:block">'); E(vt, "", "position:absolute;inset:0;background:linear-gradient(180deg,rgb(7 7 9/.94) 24%,rgb(7 7 9/.2) 40%,transparent 60%)");
    const tia = E(vd, "tia"), vk = E(vd, "khay", "left:-6px;top:520px;opacity:1;transform-origin:0 0;box-shadow:0 40px 60px -10px rgb(40 8 0/.9),0 0 0 1px rgb(255 190 140/.5)", '<div class="kb"><img src="v01/bar_trai.png"><img class="p" src="v01/bar_phai.png"><span class="dem">15</span></div>' + ["bay_06", "bay_14", "bay_19", "bay_17", "bay_05", "bay_08"].map((k, i) => `<div class="o" style="left:${11 + i * 64}px;background-image:url(v01/${k}.jpg)"><b>#${15 - i}</b></div>`).join(""));
    g.set(vk, { rotation: -12.6, scale: 1.02 });
    const vp = E(VS, "", "position:absolute;left:106px;top:360px;width:148px;height:212px;border-radius:5px;background:url(v01/bay_23.jpg) center/cover;box-shadow:0 0 0 4px #fff,0 0 0 6.5px #f86820,0 40px 60px -8px #200600,0 0 70px 6px rgb(255 160 90/.8)"), chem = E(VS, "chem");
    let sd = 5; const Rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const toe = Array.from({ length: 30 }, () => { const s = 1 + Rn() * 3; return E(VS, "toe", `width:${s * 3.4}px;height:${s}px`); });
    const no = (at, n = 30, y0 = 330) => toe.slice(0, n).forEach((e, i) => { const a = Rn() * 6.28, r = 90 + Rn() * 210; M.set(e, { x: 180 + (Rn() - .5) * 160, y: y0 + (Rn() - .5) * 40, opacity: 1, scale: 1, rotation: a * 57 }, at).to(e, { x: "+=" + Math.cos(a) * r, y: "+=" + (Math.sin(a) * r * .8 + 50), opacity: 0, scale: .3, duration: .55 + Rn() * .5, ease: "power3.out" }, at); });
    const RD = E(VS, "td", "top:128px;font-size:62px", "Round 1"), FI = E(VS, "td", "top:186px;font-size:64px", "<em>Find it.</em>"), SV = E(VS, "td", "top:138px;font-size:46px", "Shot & Save"), KO = E(VS, "td ko", "top:206px;font-size:168px", "<span>K</span><span>.</span><span>O</span><span>.</span>");
    [RD, FI, SV, KO].forEach(e => g.set(e, { opacity: 0 }));
    const chopS = E(S, "", "position:absolute;inset:0;z-index:40;opacity:0;background:radial-gradient(circle at 50% 52%,#fff,#ffb27c 45%,#f86820)");
    const M = g.timeline({ paused: true }), dai = 32, F = .25;
    const rung = (at, m = 9, n = 6) => { for (let i = 0; i < n; i++) M.to([san, VS], { x: (i % 2 ? -1 : 1) * m * (1 - i / n), y: (i % 3 - 1) * m * .7 * (1 - i / n), duration: .04, ease: "none" }, at + i * .04); M.to([san, VS], { x: 0, y: 0, duration: .05 }, at + n * .04); };
    const ml = HP.querySelector(".l .m"), mt2 = HP.querySelector(".l .tr"), ho = HP.querySelector(".tn");
    const mat = (at, con_, so) => { M.to(ml, { width: con_ + "%", duration: .1, ease: "power2.out" }, at).to(mt2, { width: con_ + "%", duration: .45, ease: "power2.inOut" }, at + .28).to([HP.querySelector(".mau.l"), ho], { x: 6, duration: .035, yoyo: true, repeat: 5 }, at); const e = E(HP, "dm", "", "-" + so); M.fromTo(e, { opacity: 0, y: 14, scale: 2 }, { opacity: 1, y: 0, scale: 1, duration: .16, ease: "back.out(3)" }, at).to(e, { opacity: 0, y: -14, duration: .3 }, at + .5); rung(at, 7, 5); sk.push({ t: at, l: "dam" }); };
    // ---- MO MAN: hai nua lao vao nhau, chem, Round 1, Find it
    const H1 = 1.36 + F, H2 = 18.8 + F, H3 = 26.4 + F;
    g.set(san, { opacity: 0 }); g.set(T, { zIndex: 30, position: "relative" });
    M.fromTo(vt, { x: -420, y: -120 }, { x: 0, y: 0, duration: .38, ease: "power4.in" }, 0).fromTo(vd, { x: 420, y: 120 }, { x: 0, y: 0, duration: .38, ease: "power4.in" }, 0).fromTo(vp, { y: 420, rotation: 60, scale: .6 }, { y: 0, rotation: 7, scale: 1, duration: .55, ease: "back.out(1.4)" }, .36);
    M.fromTo(chem, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .14, ease: "power4.out" }, .36).to(chem, { opacity: .85, duration: .4 }, .6); no(.38, 22); rung(.38, 12, 6); sk.push({ t: .06, l: "luot" }, { t: .38, l: "dam" });
    M.fromTo(RD, { opacity: 0, scale: 3.4, rotation: -9, filter: "blur(16px)" }, { opacity: 1, scale: 1, rotation: 0, filter: "blur(0px)", duration: .3, ease: "expo.out" }, .16 + F).fromTo(FI, { opacity: 0, scale: 3, filter: "blur(16px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .26, ease: "expo.out" }, H1 - .06);
    M.set(chopS, { opacity: .6 }, H1).to(chopS, { opacity: 0, duration: .3 }, H1 + .03).to(vp, { scale: 1.16, rotation: -5, duration: .16, ease: "power2.out" }, H1).to(vp, { scale: 1.04, rotation: 3, duration: .6 }, H1 + .16); no(H1); rung(H1, 11, 6); sk.push({ t: H1, l: "hit" });
    M.fromTo(tia, { rotation: 0 }, { rotation: 46, duration: 9, ease: "none" }, 0).to(vtx, { y: -30, duration: 2.4, ease: "none" }, 0);
    M.fromTo(HP, { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: .4, ease: "back.out(1.6)" }, .5);
    // lao vao desktop
    M.to([RD, FI], { opacity: 0, y: -40, duration: .16 }, 2.32).to(vd, { x: 300, y: 420, duration: .32, ease: "power3.in" }, 2.3).to(vp, { x: 260, y: 420, rotation: 50, duration: .32, ease: "power3.in" }, 2.3).to(vt, { scale: 1.6, opacity: 0, duration: .34, ease: "power3.in" }, 2.34).to(chem, { opacity: 0, duration: .12 }, 2.3).set(VS, { visibility: "hidden" }, 2.72).to(san, { opacity: 1, duration: .16 }, 2.42); sk.push({ t: 2.34, l: "luot" });
    // ---- MAY QUAY
    const C = { x: 700, y: 330, s: .3, ry: 26, rx: 14, rz: -4 };
    const quay = () => { desk.style.transform = `translate(180px,386px) rotateX(${C.rx}deg) rotateY(${C.ry}deg) rotateZ(${C.rz}deg) scale(${C.s}) translate(${-C.x}px,${-C.y}px)`; };
    const cam = (at, d, o, ease = "power3.inOut") => M.to(C, { ...o, duration: d, ease, onUpdate: quay }, at); quay();
    const di = (at, d, x, y, e = "power2.inOut") => M.to(con, { x, y, duration: d, ease: e }, at), bam = at => { M.to(con, { scale: .78, duration: .06, yoyo: true, repeat: 1 }, at); sk.push({ t: at, l: "bam" }); };
    const keo = (e, at, d, cx) => { M.set(e, { opacity: 1, width: 0, height: 0 }, at).to(e, { width: e.W, height: e.H, duration: d, ease: "power2.inOut", onUpdate() { const u = e.querySelector("u"); if (u) u.textContent = Math.round(e.offsetWidth * 1.6) + " × " + Math.round(e.offsetHeight * 1.6); } }, at); if (cx) M.to(con, { x: parseFloat(e.style.left) + e.W, y: parseFloat(e.style.top) + e.H, duration: d, ease: "power2.inOut" }, at); };
    const chop = (at, m = .7) => { M.set(lo, { opacity: m }, at).to(lo, { opacity: 0, duration: .3 }, at + .03); sk.push({ t: at, l: "chup" }); };
    const TOS = (chu, x, y) => E(man, "tos", `left:${x}px;top:${y}px`, `<div class="av">C</div><div><b>Client</b><p>${[...chu].map(c => c === " " ? " " : `<span>${c}</span>`).join("")}</p></div>`);
    // 1. khach nhan tin
    cam(2.42, .75, { x: 1010, y: 560, s: .86, ry: -8, rx: 5, rz: 0 }, "expo.out"); cam(3.2, 2.5, { ry: 5, s: .95, x: 1030, y: 566 }, "none");
    const t1 = TOS("Send me that poster from this morning.", 846, 536); g.set(con, { x: 760, y: 420 });
    M.fromTo(t1, { opacity: 0, x: 420, rotation: 5 }, { opacity: 1, x: 0, rotation: 0, duration: .45, ease: "back.out(1.5)" }, 2.86).fromTo(t1.querySelectorAll("span"), { opacity: 0 }, { opacity: 1, duration: .02, stagger: .042 }, 3.68 + F); sk.push({ t: 2.98, l: "tin" }); di(3.4, 1.1, 1000, 640); M.to(t1, { scale: 1.05, duration: .1, yoyo: true, repeat: 1 }, 5.25);
    // 2. nho lai: da chup roi
    cam(5.72, .6, { x: 690, y: 322, s: .84, ry: 9, rx: 4 }, "power4.inOut"); cam(6.35, 1.5, { ry: -4, s: .92 }, "none"); M.to(t1, { opacity: 0, x: 300, duration: .25 }, 5.8); sk.push({ t: 5.76, l: "luot" });
    M.to(mo, { opacity: 1, duration: .18 }, 6.1).fromTo(thanh, { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: .25, ease: "back.out(1.6)" }, 6.1); di(5.95, .4, HX, HY); bam(6.4); keo(k1, 6.43, .6, 1); bam(7.05); chop(7.08); M.to([mo, thanh], { opacity: 0, duration: .15 }, 7.12);
    const b1 = E(man, "bay", `left:${HX}px;top:${HY}px;width:${HW}px;height:${HH}px;background-image:url(v01/bay_23.jpg);box-shadow:0 0 0 2px #fff,0 40px 70px -10px #000`);
    M.set(b1, { opacity: 1 }, 7.1).set(k1, { opacity: 0 }, 7.1).to(b1, { scale: 1.07, y: -12, rotation: -2.5, duration: .7, ease: "power2.out" }, 7.12).to(b1, { x: -80, y: -520, scale: .4, rotation: 22, duration: .4, ease: "power3.in" }, 7.8).set(b1, { opacity: 0 }, 8.2);
    // 3. roi vao thu muc
    M.to(bg, { filter: "brightness(.5)", duration: .3 }, 7.9).fromTo(ex, { opacity: 0, rotationX: -70, y: 200, transformPerspective: 900, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: 0, y: 0, duration: .5, ease: "back.out(1.2)" }, 7.95); sk.push({ t: 7.98, l: "luot" });
    cam(7.9, .7, { x: 610, y: 270, s: .6, ry: -11, rx: 7 }); cam(8.75, .75, { x: 520, y: 216, s: .92, ry: -3, rx: 3 }); cam(9.55, 1.1, { s: 1, ry: 3 }, "none");
    const b2 = E(ex, "bay", "left:300px;top:-260px;width:150px;height:214px;background-image:url(v01/bay_23.jpg);box-shadow:0 0 0 2px #fff,0 30px 50px -8px #000;z-index:9");
    M.set(b2, { opacity: 1, rotation: -16 }, 8.85).to(b2, { x: -108, y: 336, scale: .52, rotation: 0, duration: .55, ease: "power3.in" }, 8.9).to(b2, { scale: .5, duration: .12, yoyo: true, repeat: 1 }, 9.45); sk.push({ t: 9.47, l: "tich" }); di(9.2, 1, 430, 330);
    cam(10.62, .62, { x: 650, y: 330, s: .5, ry: 14, rx: 9, rz: 2 }, "expo.out"); cam(11.25, .75, { ry: 8, s: .53 }, "none"); mat(11.04 + F, 76, 24); M.to(b2, { opacity: 0, duration: .3 }, 10.75);
    // 4. ten giong nhau, khac moi day so
    const nh = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) nh.push(E(ex, "nhn", `left:${148 + 55 + 98.7 * (c + 1) - 47}px;top:${67 + 98 * (r + 1) - 8}px`, "<i></i>"));
    cam(11.98, .55, { x: 650, y: 330, s: 1.02, ry: -5, rx: 3, rz: 0 }, "power4.inOut"); cam(12.55, 1.7, { y: 372, ry: 4, s: 1.1 }, "none");
    M.fromTo(nh, { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: .16, ease: "power3.out", stagger: .045 }, 12.0 + F).to(nh.map(e => e.firstChild), { width: "44%", left: "55%", backgroundColor: "rgba(248,104,32,.55)", duration: .22, stagger: .03 }, 13.04 + F).to(nh, { opacity: 0, duration: .2 }, 14.35); for (let i = 0; i < 5; i++) sk.push({ t: 12.28 + i * .13, l: "tich" }); mat(13.36 + F, 55, 21);
    // 5. cuon, nheo mat, cuon lai
    const cuon = (at, dy, d) => { M.to(cot, { y: "-=" + dy, duration: d, ease: "power2.inOut" }, at).to(cot, { filter: "blur(2.8px)", duration: d * .3 }, at + .04).to(cot, { filter: "blur(0px)", duration: d * .35 }, at + d * .65); for (let i = 0; i < 4; i++) sk.push({ t: at + .1 + i * d * .2, l: "tich" }); };
    M.set(cot, { filter: "blur(0px)" }, 14.3); cam(14.4, .5, { x: 640, y: 320, s: .58, ry: 10, rx: 7 }); cuon(14.78, 760, .8); mat(15.0 + F, 40, 15); di(14.5, .4, 900, 460); di(14.95, .5, 560, 260);
    const mi1 = E(S, "mi", "top:-330px"), mi2 = E(S, "mi", "bottom:-330px"); cam(15.55, .45, { x: 600, y: 330, s: .92, ry: -2, rx: 0 }, "power2.inOut"); M.to(mi1, { y: 336, duration: .32, ease: "power2.inOut" }, 15.6).to(mi2, { y: -262, duration: .32, ease: "power2.inOut" }, 15.6).to(cot, { filter: "blur(3.4px)", duration: .2 }, 15.7).to(cot, { filter: "blur(0px)", duration: .4 }, 16.1).to([mi1, mi2], { y: 0, duration: .25, ease: "power2.in" }, 16.55); mat(15.68 + F, 27, 13);
    cam(16.6, .5, { x: 680, y: 350, s: .52, ry: -13, rx: 8 }); cuon(16.85, 900, .85); mat(17.12 + F, 14, 13); di(16.7, .4, 420, 250); di(17.15, .45, 900, 420); cam(17.1, 1, { ry: -7, s: .56 }, "none");
    const t2 = TOS("Did you find it?", 560, 470), t3 = TOS("Hello??", 600, 566); [[t2, 15.1], [t3, 17.25]].forEach(([e, at]) => { M.fromTo(e, { opacity: 0, x: 380 }, { opacity: 1, x: 0, duration: .32, ease: "back.out(1.7)" }, at); sk.push({ t: at + .05, l: "tin" }); }); M.to(t2, { opacity: 0, duration: .15 }, 15.62).set(t2, { opacity: 1 }, 16.75);
    // 6. NOW: toi lai, chem, Shot & Save
    M.to(san, { filter: "grayscale(1) brightness(.34)", duration: .3 }, 17.95); cam(17.95, .95, { s: .48, ry: 0, rx: 4 }, "power2.in");
    M.set(VS, { visibility: "visible" }, H2 - .12).set([vt, vd, vp], { clearProps: "transform,opacity" }, H2 - .14).set(vt, { opacity: 0 }, H2 - .13).fromTo(chem, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .1, ease: "power4.out" }, H2 - .12);
    g.set(vd, { "--a": "62%", "--b": "40%" }); M.fromTo(vd, { "--a": "62%", "--b": "40%", opacity: 0 }, { opacity: 1, duration: .02 }, H2 - .03).to(vd, { "--a": "-6%", "--b": "-28%", duration: .3, ease: "expo.out" }, H2).to(vt, { opacity: 0, duration: .01 }, H2);
    M.fromTo(vp, { y: 480, scale: .5, rotation: 80 }, { y: -40, scale: 1.12, rotation: 6, duration: .4, ease: "back.out(1.5)" }, H2 - .02).to(vp, { rotation: -2, scale: 1.18, duration: .8, ease: "none" }, H2 + .4).fromTo(SV, { opacity: 0, scale: 3.2, filter: "blur(16px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .28, ease: "expo.out" }, H2 + .02);
    M.set(chopS, { opacity: .9 }, H2).to(chopS, { opacity: 0, duration: .34 }, H2 + .03).to(chem, { opacity: 0, duration: .3 }, H2 + .1); no(H2); rung(H2, 14, 7); sk.push({ t: H2, l: "hit2" }); M.fromTo(tia, { rotation: 0 }, { rotation: 40, duration: 3, ease: "none" }, H2 - .1);
    // 7. chup vao khay
    M.set(ex, { opacity: 0 }, H2 + .3).set([t2, t3], { opacity: 0 }, H2 + .3).set(bg, { filter: "brightness(1)" }, H2 + .3).set(san, { filter: "none" }, H2 + .3).set(C, { x: 760, y: 330, s: .4, ry: 22, rx: 12, onComplete: quay }, H2 + .3);
    M.to(VS, { scale: 1.7, opacity: 0, duration: .3, ease: "power3.in" }, 20.02).set(VS, { visibility: "hidden", scale: 1, opacity: 1 }, 20.34).set(SV, { opacity: 0 }, 20.34); sk.push({ t: 20.05, l: "luot" });
    cam(20.05, .6, { x: 820, y: 350, s: .62, ry: -8, rx: 5 }, "power3.out"); g.set(kv, { scale: 1.2 }); M.fromTo(kv, { opacity: 0, y: 190 }, { opacity: 1, y: 0, duration: .45, ease: "back.out(1.35)" }, 20.2);
    const OX = 676 + 11 * 1.2, OY = 486 + 40 * 1.2, OW = 58 * 1.2, OH = 77 * 1.2; let ds = oo.slice(), so = 12;
    const chup = (k, x, y, w, h, at, d) => {
      const e = KH("c", k, x, y, w, h); di(at - .2, .2, x, y); M.to(mo, { opacity: .8, duration: .1 }, at - .04); keo(e, at, d, 1); chop(at + d + .02, .5); M.to(mo, { opacity: 0, duration: .15 }, at + d + .04).set(e, { opacity: 0 }, at + d + .05);
      const b = E(man, "bay", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(v01/${k}.jpg);box-shadow:0 0 0 2px #f86820,0 30px 50px -10px #000`), t = at + d + .05;
      M.set(b, { opacity: 1 }, t).to(b, { left: OX, top: OY, width: OW, height: OH, duration: .42, ease: "power3.inOut" }, t);
      const moi = E(hang, "o", `left:11px;background-image:url(v01/${k}.jpg);opacity:0`, `<b>#${++so}</b>`), n = so; M.to(ds, { x: "+=64", duration: .3, ease: "power3.out" }, t + .2); ds = [moi, ...ds];
      M.set(moi, { opacity: 1 }, t + .42).set(b, { opacity: 0 }, t + .43).fromTo(moi, { scale: 1.18 }, { scale: 1, duration: .3, ease: "back.out(2.4)" }, t + .42).add(() => { dem.textContent = n; }, t + .42).fromTo(dem, { scale: 1.7 }, { scale: 1, duration: .3 }, t + .42); sk.push({ t: t + .42, l: "tich" }); return moi;
    };
    const m1 = chup("bay_23", HX, HY, HW, HH, 20.72, .32); cam(21.25, .65, { x: 866, y: 520, s: .92, ry: 5, rx: 4 }); chup("bay_06", 848, 104, 200, 284, 21.9, .22); chup("bay_14", 1026, 104, 134, 192, 22.62, .2); cam(21.9, 1.5, { ry: -4, s: .85, y: 505 }, "none");
    // 8. keo vao khung chat
    const ct = E(man, "cs", "left:96px;top:54px;width:520px;height:590px;background:#f4f5f7;opacity:0;z-index:30", '<div class="ctt"><div class="av">C</div><b>Client</b><img src="v01/nut.png"></div>');
    const bb = (cls, h, top) => { const e = E(ct, "bb " + cls, `top:${top}px`, h); return e; }, q1 = bb("a", "Send me that poster from this morning.", 74), q2 = bb("a", "Hello??", 134), an = bb("b", '<div style="width:176px;height:252px;border-radius:8px;background:url(v01/bay_23.jpg) center/cover"></div>', 190), q3 = bb("a", "Perfect!", 500), tim = E(ct, "tim", "right:206px;top:424px", '<svg viewBox="0 0 24 24" fill="#ff3b4e"><path d="M12 21s-8-5.3-8-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8 3.2C20 15.700 12 21 12 21z"/></svg>');
    [an, q3, tim].forEach(e => g.set(e, { opacity: 0 })); M.fromTo(ct, { opacity: 0, x: -640, rotationY: 34, transformPerspective: 1000 }, { opacity: 1, x: 0, rotationY: 0, duration: .5, ease: "expo.out" }, 23.4); sk.push({ t: 23.4, l: "luot" }, { t: 23.75, l: "tin" });
    cam(23.35, .7, { x: 590, y: 372, s: .46, ry: -12, rx: 7 }); cam(24.1, .45, { x: 660, y: 430, s: .54, ry: -4, rx: 4 }); cam(25.0, 1.4, { x: 470, y: 380, s: .62, ry: 8 }, "power2.inOut"); M.fromTo(q2, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .25, ease: "back.out(2)" }, 23.8);
    const xo = 676 + (11 + 128 + 30) * 1.2, yo = 486 + 78 * 1.2, nha = 25.32; di(23.9, .6, xo, yo); bam(24.55);
    const kg = E(man, "bay", `left:${xo - 35}px;top:${yo - 46}px;width:70px;height:92px;z-index:80;background-image:url(v01/bay_23.jpg);box-shadow:0 0 0 2px #f86820,0 40px 50px -8px #000`);
    M.set(kg, { opacity: 1 }, 24.6).to(m1, { opacity: .35, duration: .1 }, 24.6).to(kg, { scale: 1.9, rotation: -9, duration: .2, ease: "back.out(2)" }, 24.62).to(kg, { x: 470 - xo, y: 370 - yo, rotation: 4, duration: .6, ease: "power2.inOut" }, 24.72).to(con, { x: 482, y: 392, duration: .6, ease: "power2.inOut" }, 24.72).to(kg, { scale: 2.5, rotation: 0, opacity: 0, duration: .1 }, nha); bam(nha - .02);
    M.fromTo(an, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .3, ease: "back.out(1.9)" }, nha + .03).to(m1, { opacity: 1, duration: .2 }, nha + .1); sk.push({ t: nha + .02, l: "hien" });
    M.fromTo(tim, { opacity: 0, scale: 0, rotation: -30 }, { opacity: 1, scale: 1, rotation: 0, duration: .3, ease: "back.out(3)" }, 25.76 + F).fromTo(q3, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .22, ease: "back.out(2)" }, 25.9 + F); sk.push({ t: 26.02, l: "tich" }); mat(25.76 + F, 5, 9);
    // 9. K.O.
    M.set(VS, { visibility: "visible" }, H3 - .1).set(vp, { opacity: 0 }, H3 - .1).set(vk, { opacity: 0 }, H3 - .1).fromTo(vd, { "--a": "106%", "--b": "84%" }, { "--a": "-6%", "--b": "-28%", duration: .16, ease: "power3.in" }, H3 - .1).fromTo(tia, { rotation: 0 }, { rotation: 60, duration: 3, ease: "none" }, H3 - .1);
    M.set(KO, { opacity: 1 }, H3).fromTo([...KO.children], { opacity: 0, scale: 5, filter: "blur(20px)", rotation: i => (i % 2 ? 24 : -24) }, { opacity: 1, scale: 1, filter: "blur(0px)", rotation: i => [-5, 0, 5, 0][i], duration: .24, ease: "expo.out", stagger: .09 }, H3 - .02);
    const nga = E(VS, "", "position:absolute;left:60px;top:392px;width:240px;height:180px;border-radius:9px;overflow:hidden;filter:grayscale(1);box-shadow:0 30px 50px -8px #200600", '<img src="v01/ex_dau.png" style="width:300px;display:block"><img src="v01/ex_o.jpg" style="width:300px;display:block">');
    M.fromTo(nga, { opacity: 1, x: 0, y: -60, rotation: 0, scale: 1 }, { x: -130, y: 330, rotation: -210, scale: .55, duration: 1.05, ease: "power2.in" }, H3 + .04); g.set(nga, { opacity: 0 });
    M.set(chopS, { opacity: 1 }, H3).to(chopS, { opacity: 0, duration: .4 }, H3 + .04); no(H3, 30, 300); rung(H3, 16, 8); mat(H3, 0, 5); sk.push({ t: H3, l: "hit" });
    M.to(VS, { opacity: 0, scale: 1.35, duration: .26, ease: "power3.in" }, 27.4).set(san, { opacity: 0 }, H3 + .3).to(HP, { opacity: 0, y: -30, duration: .25 }, 27.4);
    // ---- CHU
    const CA = [[[["Your", 2.4], ["<em>client</em>", 2.56], ["writes:", 2.88]], 3.75, 0], [[["<em>Easy.</em>", 5.76]], 6.42, 1], [[["You", 6.48], ["took", 6.64], ["a", 6.75], ["<br>", 0], ["<em>screenshot.</em>", 6.8]], 7.8, 2], [[["Snipping", 7.92], ["Tool", 8.32], ["put", 8.64], ["it", 8.8], ["<br>", 0], ["in", 8.92], ["the", 9.04], ["<em>Screenshots</em>", 9.2], ["folder.", 9.76]], 10.5, 3], [[["With", 10.59], ["<em>all</em>", 10.72], ["the", 10.88], ["others.", 11.04]], 11.9, 4],
      [[["<em>Same</em>", 12], ["name.", 12.32]], 12.98, 1], [[["<em>Different</em>", 13.04], ["numbers.", 13.36]], 14.3, 2], [[["You", 14.4], ["scroll.", 15]], 15.5, 3], [[["You", 15.55], ["<em>squint.</em>", 15.68]], 16.55, 1], [[["You", 16.64], ["scroll", 16.8], ["<em>again.</em>", 17.12]], 17.95, 4], [[["Now,", 18.08]], 18.72, 1],
      [[["Box", 19.92], ["the", 20.24], ["<em>poster,</em>", 20.6]], 20.98, 0], [[["it", 21.04], ["lands", 21.32], ["on", 21.52], ["a", 21.64], ["<em>shelf</em>", 21.76]], 22.04, 2], [[["beside", 22.08], ["your", 22.48], ["<em>work.</em>", 22.96]], 23.3, 3], [[["Client", 23.36], ["<em>writes?</em>", 23.68]], 24.28, 4], [[["<em>Drag</em>", 24.32], ["it", 24.56], ["into", 24.64], ["the", 24.88], ["chat.", 25.12]], 25.7, 0], [[["<em>Done.</em>", 25.76]], 26.3, 1]];
    const VAO = [{ y: -46, scale: 1.9, filter: "blur(12px)" }, { scale: 2.7, rotation: 6, filter: "blur(14px)" }, { x: 90, skewX: -16, filter: "blur(9px)" }, { y: 60, rotation: 8, scale: .6, filter: "blur(8px)" }, { x: -90, skewX: 16, filter: "blur(9px)" }], RA = [{ y: -34 }, { scale: 1.5 }, { x: -80 }, { y: 40 }, { x: 80 }];
    CA.forEach(([tu, het, k]) => { const c = E(T, "ca", "top:126px;white-space:nowrap", tu.map(t => t[0] === "<br>" ? "<br>" : `<span>${t[0]}</span>`).join(" ")), sp = [...c.querySelectorAll(":scope>span")]; const r = document.createRange(); r.selectNodeContents(c); const w = r.getBoundingClientRect().width; c.style.fontSize = Math.min(44, 36 * 316 / w) + "px";
      tu.filter(t => t[0] !== "<br>").forEach((t, i) => M.fromTo(sp[i], { opacity: 0, ...VAO[k] }, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, skewX: 0, filter: "blur(0px)", duration: .24, ease: "expo.out" }, t[1] + F - .05)); M.to(c, { opacity: 0, filter: "blur(6px)", ...RA[k], duration: .13, ease: "power2.in" }, het + F - .14); });
    // ---- KET
    M.fromTo(lg, { opacity: 0, scale: 5, filter: "blur(20px)" }, { opacity: 1, scale: 1, filter: "blur(0px) drop-shadow(0 0 26px rgb(248 104 32/.75))", duration: .4, ease: "expo.out" }, 27.56).set(den, { left: "50%", top: "38%" }, 27.4).fromTo(den, { scale: 2 }, { scale: 1.15, duration: .8, ease: "expo.out" }, 27.5);
    [[27.52, 0], [28.8, 1], [29.76, 2]].forEach(([t, i]) => M.fromTo(kt[i], { opacity: 0, y: 24, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .4, ease: "expo.out" }, t + F - .15));
    { const d = E(S, "", "position:absolute;left:-40px;top:452px;height:86px;width:1100px;opacity:0"); ["bay_23", "bay_06", "bay_14", "bay_08", "bay_19", "bay_17", "bay_05", "o06_goc", "bay_23", "bay_06", "bay_14", "bay_08"].forEach((k, i) => E(d, "o", `top:4px;left:${i * 68}px;background-image:url(v01/${k}.jpg)`)); const o = { x: 0 }; M.fromTo(d, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .5, ease: "expo.out" }, 28.1).to(o, { x: 250, duration: 4, ease: "none", onUpdate() { [...d.children].forEach((e, i) => { e.style.left = i * 68 - o.x + "px"; }); } }, 28); }
    M.to([lg, kt[0], kt[1]], { scale: 1.06, duration: 3.6, ease: "none" }, 28.3); sk.push({ t: 27.42, l: "luot" }, { t: 27.62, l: "logo" }); M.to(S, { opacity: 0, duration: .3 }, dai - .3);
    const bd = window.__dh.now(); window.__khung = ms => { window.__dh.buoc(ms); M.time((window.__dh.now() - bd) / 1000); window.__dh.buoc(0); }; window.__khung(0);
    return { dai, moc: { hit: H1, ho: 2.4, minh: H2, ket: 27.7 }, hit2: H2, giong: "v01c_emma.mp3", lech: F, ban: "_v3" };
  };
})();
