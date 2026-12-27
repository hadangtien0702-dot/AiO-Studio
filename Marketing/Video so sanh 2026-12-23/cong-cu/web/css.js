window.VCSS=`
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