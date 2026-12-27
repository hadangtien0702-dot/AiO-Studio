/* 20 video so sanh Shot & Save (23/12/2026). San 360 x 640 don vi CSS, chup x3 = 1080 x 1920.
   Canh dien tinh nang lay NGUYEN tu trang ban hang (window.ssRap / window.ssCv), khong ve lai giao dien. */
(() => {
  const LOGO = '<svg viewBox="0 0 385.89 351.31"><path fill="currentColor" d="M71.66,232.56h61.05v46.15c0,39.55-32.11,71.66-71.66,71.66H0v-46.15C0,264.67,32.11,232.56,71.66,232.56Z"/><path fill="currentColor" d="M385.89,351.31h-53.03c-96.53-2.15-100.18,5.1-136.92-40.6l-116.4-144.82c-36.73-45.7-28.47-110.09,16.24-149.27L116.47,0l269.42,351.31Z"/></svg>';
  const SN = "Windows Snipping Tool", LS = "Lightshot", CS = "CleanShot X";
  const NG = { [SN]: "support.microsoft.com", [LS]: "app.prntscr.com", [CS]: "cleanshot.com" };
  // hook: [dong 1, dong 2]; <em> = chu nhan. ho: cach ke phia doi thu. minh: cau cua app. canh: so canh tren web (0..23) | "canvas" | "bang"
  const DS = {
    "01": { a: SN, hook: ["Where did that", "<em>screenshot</em> go?"], ho: { k: "thumuc", t: "Saved to your<br>Screenshots folder." }, minh: "It stays on a shelf,<br><em>right beside you.</em>", canh: 5, den: [82, 18] },
    "02": { a: SN, hook: ["Stop alt-tabbing", "to your <em>reference.</em>"], ho: { k: "hang", t: "What it does", d: ["Capture", "Mark up", "Copy text", "Record video"], thieu: ["Pin on top"] }, minh: "Pin any shot.<br><em>It floats on top.</em>", canh: 6, den: [16, 24] },
    "03": { a: SN, hook: ["One screenshot", "can't show <em>motion.</em>"], ho: { k: "vien", t: "5 snip types", d: ["Rectangle", "Freeform", "Window", "Full screen", "Video"], thieu: ["Storyboard"] }, minh: "3 seconds. 6 frames.<br><em>One strip.</em>", canh: 10, den: [70, 78] },
    "04": { a: SN, hook: ["Page longer than", "your <em>screen?</em>"], ho: { k: "so", t: "snip types", so: 5, p: "None of them scrolls." }, minh: "Scroll once.<br><em>One long image.</em>", canh: 15, den: [20, 70] },
    "05": { a: SN, hook: ["Your GIF", "got <em>cut off.</em>"], ho: { k: "so", t: "seconds, max", so: 30, p: "GIFs stop at 30 seconds." }, minh: "Up to 60 seconds.<br><em>Ready to drag.</em>", canh: 16, den: [84, 30] },
    "06": { a: SN, hook: ["Love that color.", "What's the <em>code?</em>"], ho: { k: "khoa", t: "Color picker", p: "Only on a<br>Copilot+ PC." }, minh: "Any Windows 10 or 11 PC.<br><em>Press I.</em>", canh: 19, den: [50, 12] },
    "07": { a: SN, hook: ["Don't send", "that <em>number.</em>"], ho: { k: "hang", t: "Quick redact hides", d: ["Email addresses", "Phone numbers"], thieu: ["Card numbers", "Links"] }, minh: "Cards and links too.<br><em>One click.</em>", canh: 18, den: [18, 82] },
    "08": { a: SN, hook: ["No, the", "<em>other</em> button."], ho: { k: "vien", t: "Markup tools", d: ["Pen", "Highlighter", "Shapes", "Emoji", "Eraser"], thieu: ["Step numbers"] }, minh: "Click. 1. Click. 2.<br><em>Everyone gets it.</em>", canh: 13, den: [86, 60] },
    "09": { a: LS, hook: ["Why upload it", "just to <em>share</em> it?"], ho: { k: "mang", t: "Upload to the server,<br>get a short link." }, minh: "Drag it straight<br><em>into the chat.</em>", canh: 7, den: [24, 16] },
    "10": { a: LS, hook: ["Want your old", "screenshots <em>back?</em>"], ho: { k: "hoi", q: "Can I find all the screenshots I've taken?", tl: "You need to have an account on prntscr.com in order to do it." }, minh: "No account.<br><em>They come right back.</em>", canh: 8, den: [76, 84] },
    "11": { a: LS, hook: ["Some things", "need to <em>move.</em>"], ho: { k: "hang", t: "What it does", d: ["Select an area", "Edit it", "Upload it", "Find similar images"], thieu: ["Screen recording"] }, minh: "Press R.<br><em>Get an MP4 with sound.</em>", canh: 11, den: [12, 48] },
    "12": { a: LS, hook: ["Still <em>retyping</em>", "text from images?"], ho: { k: "vien", t: "After you capture", d: ["Copy", "Save", "Upload", "Edit online"], thieu: ["Copy the text"] }, minh: "Press 5.<br><em>Copy the words.</em>", canh: 9, den: [66, 14] },
    "13": { a: LS, hook: ["You just uploaded", "your <em>phone number.</em>"], ho: { k: "hoi", q: "I have accidentally uploaded a screenshot with my private information. How can I remove it?", tl: "You can ask our support team to remove the screenshot." }, minh: "Blur it first.<br><em>Nothing gets uploaded.</em>", canh: 3, den: [30, 88] },
    "14": { a: LS, hook: ["Boxed the", "<em>wrong</em> thing?"], ho: { k: "tep", t: "Saves a flat image.", d: ["JPG", "PNG", "BMP"] }, minh: "Already saved?<br><em>Still editable.</em>", canh: 21, den: [88, 44] },
    "15": { a: CS, hook: ["Want CleanShot", "on <em>Windows?</em>"], ho: { k: "hoi", q: "Does CleanShot work on Windows?", tl: "There's no Windows version and at the moment there are no plans on releasing one." }, minh: "Shot & Save<br><em>runs on Windows.</em>", canh: 0, den: [50, 86] },
    "16": { a: CS, hook: ["New features", "shouldn't cost <em>extra.</em>"], ho: { k: "gia", t: "Includes one year of updates", p: "Optional, to keep getting updates." }, minh: "$14.99 once.<br><em>Every update included.</em>", canh: 2, den: [80, 12] },
    "17": { a: CS, hook: ["You captured it.", "<em>Where</em> is it?"], ho: { k: "so", t: "month of history", so: 1, p: "Searching inside shots needs its Cloud." }, minh: "Type a word in it.<br><em>There it is.</em>", canh: 17, den: [14, 32] },
    "18": { a: CS, hook: ["Explained it", "<em>three times</em> already?"], ho: { k: "hang", t: "Feature list", d: ["Annotate", "Backgrounds", "Video editor", "Cloud"], thieu: ["Step by step guide"] }, minh: "Pick shots, add a line,<br><em>export the guide.</em>", canh: 23, den: [60, 80] },
    "19": { a: CS, hook: ["Your <em>ideas</em> live", "in ten folders."], ho: { k: "vien", t: "Feature list", d: ["Quick Access Overlay", "Floating shots", "Capture history", "Cloud"], thieu: ["Idea board"] }, minh: "One board.<br><em>Each frame is a folder.</em>", canh: "canvas", den: [22, 58] },
    "20": { a: "4 apps, side by side", hook: ["Four screenshot apps.", "<em>Six jobs.</em>"], ho: null, minh: "Only one does<br><em>all six.</em>", canh: "bang", den: [50, 40] },
  };
  const css = `
@font-face{font-family:"IS";font-style:italic;src:url(f/InstrumentSerif-Italic.ttf)}
@font-face{font-family:"MR";font-weight:500;src:url(f/Manrope-Medium.ttf)}
@font-face{font-family:"MR";font-weight:800;src:url(f/Manrope-ExtraBold.ttf)}
html,body{margin:0!important;width:360px;height:640px;overflow:hidden!important;background:#08080a!important}
body>*:not(#V):not(#V2):not(#rap):not(#cxV){display:none!important}
#V,#V *{box-sizing:border-box}
#V{position:fixed;inset:0;overflow:hidden;font-family:MR,sans-serif;color:#f5f5f7;-webkit-font-smoothing:antialiased}
#V.nen{z-index:1;background:#08080a}
#rap{position:fixed!important;left:20px;top:196px;width:320px;height:284px!important;margin:0!important;z-index:5;border-radius:14px;overflow:hidden;visibility:hidden}
#V2{position:fixed;inset:0;z-index:9;pointer-events:none;font-family:MR,sans-serif;color:#f5f5f7}
#V2 *{box-sizing:border-box}
.vden{position:absolute;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:radial-gradient(circle,rgb(255 122 48/.62),rgb(248 104 32/.24) 34%,transparent 68%);filter:blur(6px)}
.vden.b{background:radial-gradient(circle,rgb(255 176 120/.20),transparent 62%)}
.vtoi{position:absolute;inset:0;background:radial-gradient(120% 78% at 50% 46%,transparent 34%,rgb(0 0 0/.72) 100%)}
.vsan{position:absolute;left:-40px;right:-40px;bottom:-30px;height:190px;background:linear-gradient(180deg,transparent,rgb(248 104 32/.10) 60%,rgb(0 0 0/.5));transform:perspective(300px) rotateX(38deg)}
.vthe{position:absolute;border-radius:9px;overflow:hidden;box-shadow:0 26px 40px -14px #000,inset 0 0 0 1px rgb(255 255 255/.14),inset 0 1px 0 rgb(255 255 255/.30)}
.vthe i{position:absolute;display:block}
.vhat{position:absolute;inset:0;opacity:.13;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.6 -.3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.vhook{position:absolute;left:22px;right:22px;top:196px;text-align:center;font-weight:800;letter-spacing:-.045em;line-height:1.04;font-size:39px}
.vhook span.t{display:inline-block;will-change:transform}
.vhook em,.vcau em,.vket em{font-family:IS,serif;font-style:italic;font-weight:400;letter-spacing:-.02em;color:#ff7a30;text-shadow:0 0 22px rgb(248 104 32/.65)}
.vhook em{font-size:1.28em;line-height:.86}
.vnhan{position:absolute;left:0;right:0;top:92px;display:flex;justify-content:center}
.vnhan b{display:inline-flex;align-items:center;gap:7px;height:27px;padding:0 13px;border-radius:99px;font:800 12.5px/1 MR;letter-spacing:-.01em;background:rgb(255 255 255/.09);box-shadow:inset 0 0 0 1px rgb(255 255 255/.16);color:#d5d5da}
.vnhan b.ta{background:linear-gradient(180deg,#ff8a45,#f0591a);color:#1b0a02;box-shadow:0 8px 26px -6px rgb(248 104 32/.8),inset 0 1px 0 rgb(255 255 255/.4)}
.vnhan svg{width:14px;height:13px}
.vcau{position:absolute;left:18px;right:18px;top:128px;text-align:center;font-weight:800;font-size:25px;line-height:1.12;letter-spacing:-.035em}
.vcau em{font-size:1.2em;line-height:.95}
.vo{position:absolute;left:30px;right:30px;top:140px;height:318px}
.vkinh{position:absolute;inset:0;border-radius:20px;background:linear-gradient(160deg,rgb(54 54 60/.94),rgb(22 22 26/.96));box-shadow:0 40px 60px -24px #000,inset 0 0 0 1px rgb(255 255 255/.10),inset 0 1px 0 rgb(255 255 255/.26);overflow:hidden}
.vkinh::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 40%,rgb(255 255 255/.09) 50%,transparent 60%);transform:translateX(var(--q,-80%))}
.vtd{position:absolute;left:22px;right:22px;top:22px;font-weight:800;font-size:21px;line-height:1.14;letter-spacing:-.03em}
.vng{position:absolute;left:0;right:0;top:466px;text-align:center;font:500 10.5px/1 MR;color:#9a9aa3}
.vh{position:absolute;left:22px;right:22px;height:38px;display:flex;align-items:center;gap:10px;font-weight:800;font-size:16.5px;letter-spacing:-.02em;border-top:1px solid rgb(255 255 255/.08)}
.vh u{flex:none;width:19px;height:19px;border-radius:50%;display:grid;place-items:center;background:rgb(255 255 255/.12);text-decoration:none}
.vh u svg{width:11px;height:11px}
.vh.th{color:#ffb48a}.vh.th u{background:rgb(248 104 32/.22);color:#ff7a30}.vh.th small{margin-left:auto;font:800 10.5px/1 MR;color:#ff9a62;letter-spacing:0}
.vv{position:absolute;padding:0 14px;height:36px;display:flex;align-items:center;border-radius:99px;background:rgb(255 255 255/.10);box-shadow:inset 0 0 0 1px rgb(255 255 255/.12);font-weight:800;font-size:14.5px;letter-spacing:-.02em;white-space:nowrap}
.vv.th{background:transparent;box-shadow:none;border:1.6px dashed #ff7a30;color:#ff9a62}
.vso{position:absolute;left:0;right:0;top:66px;text-align:center;font-weight:800;font-size:136px;line-height:1;letter-spacing:-.07em}
.vso+div{position:absolute;left:0;right:0;top:204px;text-align:center;font-weight:800;font-size:19px;letter-spacing:-.02em;color:#c3c3c8}
.vp{position:absolute;left:22px;right:22px;bottom:24px;text-align:center;font-weight:800;font-size:17px;line-height:1.2;letter-spacing:-.025em;color:#ff9a62}
.vf{position:absolute;width:58px;height:46px;border-radius:6px;background:#2f2f36;box-shadow:0 6px 12px -5px #000,inset 0 0 0 1px rgb(255 255 255/.08)}
.vf i{position:absolute;left:5px;right:5px;top:5px;height:24px;border-radius:3px}.vf s{position:absolute;left:5px;right:14px;bottom:7px;height:3.5px;border-radius:2px;background:rgb(255 255 255/.28)}
.vq{position:absolute;left:22px;right:22px;top:24px;padding:14px 15px;border-radius:15px 15px 15px 4px;background:rgb(255 255 255/.10);font:500 14.5px/1.36 MR;color:#d5d5da}
.vq.tl{left:30px;right:16px;border-radius:15px 15px 4px 15px;background:#f5f5f7;color:#141417;font-weight:800;font-size:16px;line-height:1.3;letter-spacing:-.015em}
.vq small{display:block;font:800 10px/1 MR;letter-spacing:.02em;margin-bottom:7px;opacity:.62}
.vkhung{position:absolute;left:19px;top:195px;width:322px;height:286px;border-radius:15px;box-shadow:0 0 0 1px rgb(255 255 255/.16),0 0 60px -6px rgb(248 104 32/.55),0 34px 60px -20px #000}
.vquet{position:absolute;left:0;top:0;width:100%;height:3px;background:linear-gradient(90deg,transparent,#ffb48a,#fff,#ffb48a,transparent);box-shadow:0 0 26px 7px rgb(248 104 32/.75);opacity:0}
.vlg{position:absolute;left:50%;top:176px;width:84px;height:77px;margin-left:-42px;color:#ff7a30;filter:drop-shadow(0 0 26px rgb(248 104 32/.75))}
.vlg svg{width:100%;height:100%}
.vket{position:absolute;left:0;right:0;text-align:center;font-weight:800;letter-spacing:-.04em}
.vsang{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,#ffc79e,#ff7a30 34%,rgb(248 104 32/0) 76%);opacity:0;mix-blend-mode:screen}
.vb{position:absolute;left:14px;right:14px;top:150px;border-radius:16px;background:linear-gradient(160deg,rgb(44 44 50/.95),rgb(18 18 22/.97));box-shadow:0 40px 60px -24px #000,inset 0 0 0 1px rgb(255 255 255/.10),inset 0 1px 0 rgb(255 255 255/.24);overflow:hidden;font-weight:800}
.vb div{display:grid;grid-template-columns:1fr 50px 50px 50px 56px;align-items:center;height:41px;font-size:12.5px;letter-spacing:-.02em;border-top:1px solid rgb(255 255 255/.07);padding-left:12px}
.vb div:first-child{height:46px;border:0;font-size:9.5px;line-height:1.1;color:#b9b9c0;text-align:center;letter-spacing:-.01em}
.vb span{display:grid;place-items:center;height:100%}.vb span:last-child{background:rgb(248 104 32/.17);color:#ff9a62}
.vb i{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:rgb(255 255 255/.14)}.vb i svg{width:11px;height:11px}
.vb i.x{background:none;color:#6c6c75}.vb span:last-child i{background:#ff7a30;color:#1b0a02}
#cxV{position:fixed;left:-1400px;top:196px;width:320px;height:284px;overflow:hidden;border-radius:14px;z-index:5;visibility:hidden;background:#101013}
`;
  const TICH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5 10 18 19.5 7"/></svg>';
  const GACH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M6 12h12"/></svg>';
  const E = (p, c, s, h) => { const e = document.createElement("div"); if (c) e.className = c; if (s) e.style.cssText = s; if (h != null) e.innerHTML = h; p.append(e); return e; };
  // poster tu ve bang mau (khong dung anh cua nguoi khac)
  const PO = [
    ["linear-gradient(160deg,#f25c1f,#7c1f08)", '<i style="left:18%;top:16%;width:64%;aspect-ratio:1;border-radius:50%;background:#ffd9b0"></i><i style="left:18%;bottom:12%;width:46%;height:7%;background:#1b0a02"></i>'],
    ["linear-gradient(200deg,#123a3c,#0a1719)", '<i style="left:-10%;top:44%;width:120%;height:22%;background:#e8c97a;transform:rotate(-24deg)"></i><i style="right:14%;top:12%;width:26%;aspect-ratio:1;border-radius:50%;background:#f3efe4"></i>'],
    ["#ece4d4", '<i style="left:14%;top:14%;width:34%;height:72%;background:#c9361c"></i><i style="right:14%;top:14%;width:30%;height:34%;background:#16161a"></i><i style="right:14%;bottom:14%;width:30%;height:30%;border-radius:50%;background:#e39a2d"></i>'],
    ["linear-gradient(140deg,#24264f,#0d0e20)", '<i style="left:12%;bottom:-18%;width:76%;aspect-ratio:1;border-radius:50%;background:conic-gradient(#ff8a45,#ffd1a6,#ff8a45)"></i>'],
  ];
  const the = (p, i, x, y, w, h, mo, xoay) => { const q = PO[i % 4]; return E(p, "vthe", `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${q[0]};filter:blur(${mo}px) brightness(.72);transform:rotate(${xoay}deg)`, q[1]); };

  window.__san = async ma => {
    const d = DS[ma], so = +ma, g = window.gsap, sk = window.__sk = [];
    const st = document.createElement("style"); st.textContent = css; document.head.append(st);
    const rap = document.getElementById("rap"), rg = rap.shadowRoot, s2 = document.createElement("style");
    s2.textContent = `:host{margin:0!important}.dinh{position:absolute!important;inset:0!important;height:auto!important}.dinh::before{display:none}.tren,.duoi,.tl{display:none!important}.san{margin:0!important;border-radius:14px!important}.san-khung{position:absolute!important;inset:0;padding:0!important}.bv-tieu,.bv-phu{visibility:hidden}.bang .l{white-space:nowrap!important;font-size:12.5px!important}`;
    rg.append(s2); document.body.append(rap); rap.hidden = false;
    let cxV = null;
    if (d.canh === "canvas") { cxV = document.createElement("div"); cxV.id = "cxV"; document.body.append(cxV); cxV.append(document.getElementById("cxBang")); }
    const V = E(document.body, "nen"); V.id = "V"; const V2 = E(document.body); V2.id = "V2";
    // nen: den chinh + den phu + san + the mo o vien (tien canh / hau canh) + toi goc
    const [dx, dy] = d.den;
    const d1 = E(V, "vden", `left:${dx}%;top:${dy}%`), d2 = E(V, "vden b", `left:${100 - dx}%;top:${100 - dy}%`);
    E(V, "vsan");
    const L = dx > 50, t1 = the(V, so, L ? -34 : 300, 92, 92, 124, 5, L ? -11 : 10), t2 = the(V, so + 1, L ? 296 : -40, 470, 104, 138, 3.5, L ? 9 : -12), t3 = the(V, so + 2, L ? 18 : 250, 560, 66, 88, 7, 14);
    E(V, "vtoi"); E(V, "vhat");
    const sang = E(V2, "vsang");
    await document.fonts.load("800 20px MR"); await document.fonts.load("500 20px MR"); await document.fonts.load("italic 20px IS"); await document.fonts.load("800 14px Inter"); await document.fonts.ready;

    window.__dh.dung();
    const M = g.timeline({ paused: true }); g.ticker.lagSmoothing(0);
    // ---- 1. CAU MO: tung tu dap vao, cu cuoi trung giay HIT
    const HIT = 1.62;
    const hk = E(V2, "vhook", null, d.hook.map(l => l.replace(/<em>(.*?)<\/em>/g, (_, w) => "<em>" + w.replace(/ /g, "\u00a0") + "</em>").split(" ").map(w => `<span class="t">${w}</span>`).join(" ")).join("<br>"));
    { hk.style.whiteSpace = "nowrap"; const rg2 = document.createRange(); rg2.selectNodeContents(hk); const r = rg2.getBoundingClientRect().width; if (r > 312) hk.style.fontSize = 39 * 312 / r + "px"; else if (r < 262) hk.style.fontSize = Math.min(46, 39 * 280 / r) + "px"; }
    const tu = [...hk.querySelectorAll(".t")], kieu = so % 4, n = tu.length, nhip = 1.12 / Math.max(1, n - 1);
    tu.forEach((w, i) => {
      const at = .12 + i * nhip * .92, cuoi = !!w.querySelector("em") || w.closest("em");
      const tuD = [{ y: -60, scale: 2.1, filter: "blur(14px)" }, { y: 74, scale: .6, rotation: 9, filter: "blur(10px)" }, { x: i % 2 ? 130 : -130, skewX: i % 2 ? -18 : 18, filter: "blur(12px)" }, { scale: 3, rotation: i % 2 ? 7 : -7, filter: "blur(16px)" }][kieu];
      M.fromTo(w, { opacity: 0, ...tuD }, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, skewX: 0, filter: "blur(0px)", duration: .3, ease: "expo.out" }, at);
      sk.push({ t: at + .03, l: cuoi ? "tu2" : "tu" });
    });
    M.to(hk, { scale: 1.05, duration: HIT + .55, ease: "none" }, 0).to(sang, { opacity: .42, duration: .06 }, HIT).to(sang, { opacity: 0, duration: .34 }, HIT + .06);
    if (hk.querySelector("em")) M.to(hk.querySelectorAll("em"), { color: "#fff", duration: .05 }, HIT - .01).to(hk.querySelectorAll("em"), { color: "#ff7a30", duration: .3 }, HIT + .1);
    M.to(d1, { scale: 1.5, duration: .12, ease: "power2.out" }, HIT).to(d1, { scale: 1, duration: 1.1, ease: "power2.inOut" }, HIT + .12);
    sk.push({ t: HIT, l: "hit" });
    // the vien troi suot video (khong khuc nao dung im)
    M.to(t1, { y: 46, rotation: "+=7", duration: 16, ease: "none" }, 0).to(t2, { y: -58, rotation: "-=8", duration: 16, ease: "none" }, 0).to(t3, { y: -40, x: 22, duration: 16, ease: "none" }, 0);
    M.to(d1, { x: L ? -70 : 70, y: 50, duration: 15, ease: "sine.inOut" }, HIT + 1.3).to(d2, { x: L ? 80 : -80, y: -60, duration: 16, ease: "sine.inOut" }, 0);
    let T = HIT + .72;
    M.to(tu, { y: -46, opacity: 0, filter: "blur(9px)", duration: .22, stagger: .018, ease: "power3.in" }, T - .3);

    // ---- 2. PHIA HO
    const nh = E(V2, "vnhan", null, `<b>${d.a}</b>`), nhB = nh.firstChild; g.set(nhB, { opacity: 0 });
    M.fromTo(nhB, { opacity: 0, y: -18, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .34, ease: "back.out(1.7)" }, T);
    sk.push({ t: T - .12, l: "luot" });
    if (d.ho) {
      const o = E(V2, "vo"), k = E(o, "vkinh"), h = d.ho; let dai = 2.5;
      const vao = [{ y: 90, rotationX: -38 }, { x: 260, rotationY: 40 }, { scale: .55, rotationX: 30 }, { x: -260, rotationY: -40 }][(so + 1) % 4];
      g.set(o, { transformPerspective: 700 });
      M.fromTo(o, { opacity: 0, ...vao }, { opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0, rotationY: 0, duration: .5, ease: "back.out(1.25)" }, T);
      M.fromTo(k, { "--q": "-80%" }, { "--q": "90%", duration: 1.5, ease: "power1.inOut" }, T + .35);
      const pop = (e, at, t = {}) => { M.fromTo(e, { opacity: 0, y: 16, scale: .9, ...t }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .3, ease: "back.out(1.6)" }, at); sk.push({ t: at, l: "tich" }); };
      if (h.k === "thumuc") {
        E(k, "vtd", null, h.t);
        const mau = ["#5a6b7a", "#7a5a63", "#5d7a5a", "#7a705a", "#5f5a7a"];
        for (let i = 0; i < 20; i++) { const c = i % 5 === 4 ? 0 : i % 4, r = Math.floor(i / 4), f = E(k, "vf", `left:${22 + (i % 4) * 66}px;top:${92 + r * 55}px`, `<i style="background:${mau[(i * 3 + r) % 5]}"></i><s></s>`);
          M.fromTo(f, { opacity: 0, y: -120, rotation: (i % 3 - 1) * 14 }, { opacity: 1, y: 0, rotation: 0, duration: .3, ease: "power3.out" }, T + .4 + i * .062); if (i % 3 === 0) sk.push({ t: T + .55 + i * .062, l: "tich" }); }
        M.to([...k.querySelectorAll(".vf")], { y: -56, duration: 1.1, ease: "power2.inOut" }, T + 1.75); g.set(k.querySelector(".vtd"), { zIndex: 2 });
        k.insertAdjacentHTML("beforeend", '<div style="position:absolute;left:0;right:0;top:0;height:84px;background:linear-gradient(180deg,#34343a 72%,transparent);z-index:1"></div>'); dai = 2.75;
      } else if (h.k === "hang") {
        E(k, "vtd", null, h.t); let y = 64; const hang = [...h.d.map(t => [t, 0]), ...h.thieu.map(t => [t, 1])], cao = Math.min(46, 236 / hang.length);
        hang.forEach(([t, th], i) => { const e = E(k, "vh" + (th ? " th" : ""), `top:${y}px;height:${cao}px`, `<u>${th ? GACH : TICH}</u>${t}${th ? "<small>not listed</small>" : ""}`); y += cao; pop(e, T + .45 + i * .2 + (th ? .22 : 0), { x: -30, y: 0 }); if (th) M.to(e, { x: 5, duration: .07, yoyo: true, repeat: 3 }, T + .95 + i * .2); });
        dai = 1.75 + hang.length * .22;
      } else if (h.k === "vien") {
        E(k, "vtd", null, h.t); let x = 22, y = 70; const all = [...h.d.map(t => [t, 0]), ...h.thieu.map(t => [t, 1])];
        all.forEach(([t, th], i) => { const e = E(k, "vv" + (th ? " th" : ""), "", t); const w = e.offsetWidth; if (th) { x = 22; y += 58; } else if (x + w > 280) { x = 22; y += 46; } e.style.left = x + "px"; e.style.top = y + "px"; x += w + 8; pop(e, T + .42 + i * .16 + (th ? .3 : 0), { scale: .4 });
          if (th) { const c = E(k, "vp", null, "Not on the list."); M.fromTo(c, { opacity: 0 }, { opacity: 1, duration: .3 }, T + 1 + i * .16); } }); dai = 2.75;
      } else if (h.k === "so") {
        const s = E(k, "vso", null, "0"), o2 = { v: 0 }; E(k, "", "", h.t); const p = E(k, "vp", null, h.p);
        M.to(o2, { v: h.so, duration: h.so > 9 ? .9 : .35, ease: "power2.out", onUpdate() { s.textContent = Math.round(o2.v); } }, T + .4).fromTo(s, { scale: 1.5, filter: "blur(8px)" }, { scale: 1, filter: "blur(0px)", duration: .5, ease: "expo.out" }, T + .4);
        pop(p, T + 1.35); sk.push({ t: T + .45, l: "tu2" }); M.to(s, { scale: 1.07, duration: 1.4, ease: "none" }, T + 1); dai = 2.6;
      } else if (h.k === "khoa") {
        E(k, "vtd", "text-align:center;top:30px;font-size:23px", h.t);
        const b = E(k, "", "position:absolute;left:50%;top:84px;width:118px;height:118px;margin-left:-59px;border-radius:50%;background:conic-gradient(#f86820,#e8c033,#3fae6a,#2b88d8,#7a4fd0,#e0457b,#f86820);filter:saturate(1)"); E(b, "", "position:absolute;inset:30px;border-radius:50%;background:#25252a");
        M.fromTo(b, { rotation: -160, scale: .3, opacity: 0 }, { rotation: 0, scale: 1, opacity: 1, duration: .7, ease: "expo.out" }, T + .3).to(b, { rotation: 70, duration: 2, ease: "none" }, T + 1);
        M.to(b, { filter: "saturate(0) brightness(.6)", duration: .25 }, T + 1.3); const p = E(k, "vp", "font-size:20px", h.p); pop(p, T + 1.3); sk.push({ t: T + 1.3, l: "tu2" }); dai = 2.7;
      } else if (h.k === "mang") {
        E(k, "vtd", "text-align:center;", h.t);
        const f = E(k, "vf", "left:34px;top:200px;width:70px;height:54px", '<i style="background:#7a5a63;height:30px"></i><s></s>');
        const m = E(k, "", "position:absolute;left:50%;top:112px;width:96px;margin-left:-48px;color:#c3c3c8", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01" stroke-width="2.4" stroke-linecap="round"/></svg>');
        const lk = E(k, "vv", "right:20px;top:240px;font-size:13px", "short link");
        pop(m, T + .4); M.fromTo(f, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .3 }, T + .55).to(f, { x: 78, y: -66, scale: .3, opacity: 0, duration: .55, ease: "power2.in" }, T + 1); sk.push({ t: T + 1.05, l: "luot" });
        M.to(m, { scale: 1.12, duration: .12, yoyo: true, repeat: 1 }, T + 1.52); pop(lk, T + 1.72, { x: -70, y: -60, scale: .3 }); dai = 2.8;
      } else if (h.k === "hoi") {
        const q = E(k, "vq", null, "<small>THEIR FAQ</small>" + h.q); const a = E(k, "vq tl", `top:${24 + q.offsetHeight + 14}px`, "<small>THEIR ANSWER</small>" + h.tl);
        const tong = 24 + q.offsetHeight + 14 + a.offsetHeight, le = Math.max(0, (318 - tong - 24) / 2); q.style.top = 24 + le + "px"; a.style.top = 24 + le + q.offsetHeight + 14 + "px";
        pop(q, T + .3, { x: -40, y: 0 }); pop(a, T + 1.15, { x: 40, y: 0 }); dai = 3.7 + (h.q.length > 60 ? .7 : 0);
      } else if (h.k === "tep") {
        E(k, "vtd", "text-align:center;top:34px;font-size:23px", h.t);
        h.d.forEach((t, i) => { const e = E(k, "", `position:absolute;left:${26 + i * 84}px;top:112px;width:76px;height:98px;border-radius:9px;background:linear-gradient(160deg,#4a4a52,#2a2a30);box-shadow:0 16px 24px -10px #000,inset 0 1px 0 rgb(255 255 255/.25);display:grid;place-items:center;font-weight:800;font-size:18px`, t); pop(e, T + .45 + i * .2, { y: -70, rotation: (i - 1) * 16 }); M.to(e, { scaleY: .1, y: 46, duration: .28, ease: "power3.in" }, T + 1.6 + i * .06); });
        const p = E(k, "vp", null, "The marks are baked in."); pop(p, T + 1.9); sk.push({ t: T + 1.88, l: "tu2" }); dai = 2.95;
      } else if (h.k === "gia") {
        const a = E(k, "vso", "top:40px;font-size:104px", "$35"); E(k, "", "position:absolute;left:0;right:0;top:148px;text-align:center;font:800 15px/1.2 MR;color:#c3c3c8", h.t);
        const b = E(k, "", "position:absolute;left:0;right:0;top:184px;text-align:center;font:800 46px/1 MR;letter-spacing:-.05em;color:#ff9a62", "+ $19 / year"), p = E(k, "vp", "font-size:14.5px;color:#d5d5da", h.p);
        M.fromTo(a, { scale: 1.8, opacity: 0, filter: "blur(10px)" }, { scale: 1, opacity: 1, filter: "blur(0px)", duration: .4, ease: "expo.out" }, T + .35); sk.push({ t: T + .38, l: "tu2" }); pop(b, T + 1.15, { y: 50 }); M.to(b, { scale: 1.06, duration: .16, yoyo: true, repeat: 1 }, T + 1.5); pop(p, T + 1.55); dai = 3.2;
      }
      const ng = E(V2, "vng", null, "Source: " + NG[d.a] + ", Dec 2026"); M.fromTo(ng, { opacity: 0 }, { opacity: 1, duration: .3 }, T + .5);
      M.to(o, { scale: 1.035, duration: dai - .5, ease: "none" }, T + .5);
      T += dai;
      const ra = [{ y: -520, rotationX: 40 }, { x: -420, rotationY: -50 }, { scale: 1.9, filter: "blur(16px)" }, { x: 420, rotationY: 50 }][so % 4];
      M.to(o, { ...ra, opacity: 0, duration: .32, ease: "power3.in" }, T - .3).to(ng, { opacity: 0, duration: .2 }, T - .3).to(nhB, { opacity: 0, y: -14, duration: .2 }, T - .28);
    } else { nh.remove(); T -= .05; }

    // ---- 3. PHIA MINH: canh that
    const n2 = E(V2, "vnhan", null, `<b class="ta">${LOGO}Shot & Save</b>`), cau = E(V2, "vcau", null, d.minh), cauDong = d.minh.split("<br>");
    cau.innerHTML = cauDong.map(x => `<div>${x}</div>`).join("");
    M.fromTo(n2.firstChild, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: "back.out(2)" }, T);
    [...cau.children].forEach((x, i) => M.fromTo(x, { opacity: 0, y: 26, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .36, ease: "expo.out" }, T + .08 + i * .16));
    sk.push({ t: T - .16, l: "luot" }, { t: T + .04, l: "hien" });
    const moc = { ho: HIT + .72, minh: T };
    const S0 = T + .22; let sd = 5;
    if (d.canh === "bang") {
      g.set(cau, { top: 104 }); g.set(n2, { display: "none" });
      const v = [["", "Snipping<br>Tool", "Light-<br>shot", "Clean-<br>Shot X", "Shot &<br>Save"], ["Runs on Windows", 1, 1, 0, 1], ["Pin on top", 0, 0, 1, 1], ["Scrolling capture", 0, 0, 1, 1], ["Storyboard strip", 0, 0, 0, 1], ["Step by step guide", 0, 0, 0, 1], ["Idea board", 0, 0, 0, 1]];
      const b = E(V2, "vb", "top:178px"); const dg = v.map((r, i) => E(b, "", "", r.map((x, j) => i === 0 ? `<span>${x}</span>` : j === 0 ? x : `<span><i class="${x ? "" : "x"}">${x ? TICH : GACH}</i></span>`).join("")));
      M.fromTo(b, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .45, ease: "expo.out" }, S0 + .15);
      dg.slice(1).forEach((r, i) => { const at = S0 + .7 + i * .62; M.fromTo(r, { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: .26, ease: "power3.out" }, at);
        [...r.querySelectorAll("i")].forEach((x, j) => { M.fromTo(x, { scale: 0 }, { scale: 1, duration: .26, ease: "back.out(2.6)" }, at + .1 + j * .07); }); sk.push({ t: at + .1, l: "tich" }, { t: at + .34, l: "bam" }); });
      const ng = E(V2, "vng", "top:478px;font-size:9.5px", "From each maker's official pages, Dec 23, 2026"); M.fromTo(ng, { opacity: 0 }, { opacity: 1, duration: .3 }, S0 + .8);
      sd = 6.6; M.to([b, ng, cau], { opacity: 0, y: -30, duration: .3, ease: "power3.in" }, S0 + sd - .12);
    } else {
      const kh = E(V2, "vkhung"), qt = E(kh, "vquet"), hop = cxV || rap;
      M.set(hop, { visibility: "visible", clipPath: "inset(0 0 100% 0 round 14px)" }, S0 - .1).to(hop, { clipPath: "inset(0 0 0% 0 round 14px)", duration: .5, ease: "power3.inOut" }, S0 - .1);
      M.fromTo(kh, { opacity: 0 }, { opacity: 1, duration: .3 }, S0 + .1).fromTo(qt, { opacity: 1, top: 0 }, { top: "100%", duration: .5, ease: "power3.inOut" }, S0 - .1).to(qt, { opacity: 0, duration: .15 }, S0 + .4);
      if (cxV) { sd = 6.6; M.set(cxV, { left: 20 }, S0 - .15); M.add(() => { window.ssCv && window.ssCv.vao(); }, S0 + .05); }
      else {
        window.ssRap.dien(d.canh); const t = window.ssRap.tl(); sd = Math.min(8.2, t.duration() - .55 - (d.canh === 5 ? .55 : 0)); t.kill();
        M.add(() => { window.ssRap.dien(d.canh); const t = window.ssRap.tl(); t.eventCallback("onComplete", null); t.resume(); if (d.canh === 5) t.time(.55); window.__theo = true; }, S0 + .12);
      }
      M.to(hop, { clipPath: "inset(100% 0 0% 0 round 14px)", duration: .34, ease: "power3.in" }, S0 + sd).to(kh, { opacity: 0, duration: .25 }, S0 + sd + .1).to(cau, { opacity: 0, y: -30, duration: .26, ease: "power3.in" }, S0 + sd).to(n2.firstChild, { opacity: 0, scale: .7, duration: .22 }, S0 + sd);
      M.add(() => { window.__theo = false; }, S0 + sd);
    }
    // ---- 4. KET
    const K = S0 + sd + .3; moc.ket = K;
    const lg = E(V2, "vlg", null, LOGO), k1 = E(V2, "vket", "top:270px;font-size:38px", "Shot & Save"), k2 = E(V2, "vket", "top:322px;font-size:23px", "Every shot, <em>within reach.</em>"), k3 = E(V2, "vket", "top:386px;font-size:14.5px;letter-spacing:-.01em;color:#c3c3c8", "aio-shotsave.vercel.app");
    const kv = [{ scale: 0, rotation: -120 }, { y: -190 }, { scale: 4, filter: "blur(18px)" }, { x: 220, rotation: 60 }][(so + 2) % 4];
    M.fromTo(lg, { opacity: 0, ...kv }, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, filter: "blur(0px) drop-shadow(0 0 26px rgb(248 104 32/.75))", duration: .5, ease: "expo.out" }, K);
    M.to(sang, { opacity: .42, duration: .06 }, K + .16).to(sang, { opacity: 0, duration: .6 }, K + .22).to(d1, { left: "50%", top: "36%", x: 0, y: 0, scale: 1.12, duration: .7, ease: "expo.out", overwrite: "auto" }, K);
    [k1, k2, k3].forEach((x, i) => M.fromTo(x, { opacity: 0, y: 24, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .4, ease: "expo.out" }, K + .22 + i * .16));
    M.to([lg, k1, k2], { scale: 1.04, duration: 1.9, ease: "none" }, K + .75);
    sk.push({ t: K - .1, l: "luot" }, { t: K + .16, l: "logo" });
    const dai = Math.ceil((K + 2.45) * 30) / 30; M.to([V, V2], { opacity: 0, duration: .3 }, dai - .3);

    // moi khung: tien dong ho ao, dat timeline chinh, bat su kien trong canh that (bam chuot, chup, phim) de dat tieng
    let vt = 0, truoc = { bam: false, flash: 0, pk: 0 }; window.__theo = false; const bd = window.__dh.now();
    window.__khung = ms => {
      window.__dh.buoc(ms); vt = (window.__dh.now() - bd) / 1000; M.time(vt); window.__dh.buoc(0);
      if (window.__theo) {
        const s = window.ssRap.san, b = !!s.querySelector(".cur.bam"), f = Math.max(0, ...[...s.querySelectorAll(".flash")].map(x => +getComputedStyle(x).opacity)), p = s.querySelectorAll(".pk b.cam").length;
        if (b && !truoc.bam) sk.push({ t: vt, l: "bam" }); if (f > .3 && truoc.flash <= .3) sk.push({ t: vt, l: "chup" }); if (p > truoc.pk) sk.push({ t: vt, l: "phim" });
        truoc = { bam: b, flash: f, pk: p };
      }
    };
    window.__khung(0);
    return { dai, moc: { hit: HIT, ...moc } };
  };
})();
