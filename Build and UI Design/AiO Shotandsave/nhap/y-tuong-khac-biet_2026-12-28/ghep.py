import os
D = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), '/')
doc = lambda f: open(D + '/' + f, encoding='utf-8').read()
anh = ''.join(f'<img id="{i}" src="{D}/anh/{i}.jpg" alt="">' for i in ['n1', 'n2', 'n3', 'n4'] + [f's{k}' for k in range(1, 10)])
CSS = '''
*{box-sizing:border-box}body{margin:0;font-family:var(--font-sans);color:var(--foreground)}
section{margin:0 0 34px}h2{font-size:19px;line-height:1.25;margin:0 0 4px;font-weight:700;letter-spacing:-.01em}p{margin:0 0 12px;font-size:14.5px;line-height:1.5;color:var(--muted-foreground)}
.san{position:relative;width:100%;aspect-ratio:16/9.6;border-radius:14px;overflow:hidden;background:#0c0c0d;user-select:none;-webkit-user-select:none;font-family:Inter,system-ui,sans-serif}
.san.tay{touch-action:none;cursor:crosshair}.san>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.duoi{display:flex;align-items:center;gap:12px;margin-top:10px;min-height:36px}.duoi span{font-size:13px;color:var(--muted-foreground)}
.duoi button{height:36px;padding:0 16px;border:0;border-radius:11px;font:600 13.5px/1 var(--font-sans);color:#f5f5f7;cursor:pointer;background:linear-gradient(#343438,#242427);box-shadow:inset 0 1px 0 rgb(255 255 255/16%),0 1px 2px rgb(0 0 0/60%),0 3px 8px rgb(0 0 0/35%)}
.kho{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
#khoanh{position:absolute;left:0;top:0;pointer-events:none;opacity:0}
#khoanh i{position:absolute;width:18px;height:18px;border:3px solid #f86820}#khoanh i:nth-child(1){left:-3px;top:-3px;border-right:0;border-bottom:0;border-radius:7px 0 0 0}#khoanh i:nth-child(2){right:-3px;top:-3px;border-left:0;border-bottom:0;border-radius:0 7px 0 0}#khoanh i:nth-child(3){left:-3px;bottom:-3px;border-right:0;border-top:0;border-radius:0 0 0 7px}#khoanh i:nth-child(4){right:-3px;bottom:-3px;border-left:0;border-top:0;border-radius:0 0 7px 0}
#khoanh b{position:absolute;left:0;top:-28px;font:600 11px/20px Inter,system-ui,sans-serif;color:#fff;background:rgb(12 12 13/82%);padding:0 7px;border-radius:6px;white-space:nowrap}
#con{position:absolute;left:0;top:0;width:24px;height:24px;pointer-events:none;z-index:9;filter:drop-shadow(0 2px 3px rgb(0 0 0/55%))}#con svg{position:absolute;left:-3px;top:-2px}#con .n{display:none;left:-12px;top:-11px}#con.nam .m{display:none}#con.nam .n{display:block}
.vach{position:absolute;opacity:0;pointer-events:none;z-index:4;display:flex;align-items:center;justify-content:center;transition:opacity .18s}
.vach::before{content:"";position:absolute;background:#f86820;border-radius:3px;box-shadow:0 0 14px 2px rgb(248 104 32/75%)}
.vach span{position:relative;font:600 12px/24px Inter,system-ui,sans-serif;color:#fff;padding:0 10px;border-radius:9px;background:rgb(18 18 20/86%);box-shadow:inset 0 1px 0 rgb(255 255 255/12%),0 3px 10px rgb(0 0 0/50%);white-space:nowrap}.vach.nham span{background:linear-gradient(#ff8a45,#e8540f)}
#v-khay{left:0;right:0;bottom:10px;height:34px}#v-khay::before{bottom:-8px;width:34%;height:3px}#v-ghim{left:0;right:0;top:10px;height:34px}#v-ghim::before{top:-8px;width:34%;height:3px}
#v-chat{right:10px;top:0;bottom:0}#v-chat::before{right:-8px;height:40%;width:3px}#v-bang{left:10px;top:0;bottom:0}#v-bang::before{left:-8px;height:40%;width:3px}
.dich{position:absolute;z-index:-0;pointer-events:none}.cho{background-size:cover;background-position:center}
.kinh{background:linear-gradient(rgb(44 44 48/94%),rgb(24 24 26/96%));box-shadow:inset 0 1px 0 rgb(255 255 255/14%),0 14px 34px rgb(0 0 0/60%)}
#d-khay{left:0;right:0;bottom:0;height:104px;transform:translateY(100%);display:flex;justify-content:center;align-items:flex-end;padding-bottom:14px}
#d-khay>div{display:flex;gap:7px;padding:9px;border-radius:17px}#d-khay u{display:block;width:88px;height:58px;border-radius:9px;background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgb(255 255 255/10%)}#d-khay .cho{box-shadow:inset 0 2px 7px rgb(0 0 0/80%),inset 0 0 0 1px rgb(255 255 255/6%);background-color:#0f0f10}
#d-chat{right:0;top:0;bottom:0;width:216px;transform:translateX(100%);padding:20px 14px 20px 0}#d-chat>div{height:100%;border-radius:17px;padding:13px;display:flex;flex-direction:column;gap:9px;justify-content:flex-end}
#d-chat em{font:600 12.5px/1 Inter,system-ui,sans-serif;color:#f5f5f7;margin-bottom:auto;display:flex;gap:7px;align-items:center}#d-chat em::before{content:"";width:22px;height:22px;border-radius:11px;background:radial-gradient(circle at 34% 30%,#ffd9bd,#f86820 55%,#7a2a06)}#d-chat q:empty{visibility:hidden}#d-chat q{min-height:44px;margin-bottom:auto}#d-chat em{margin-bottom:auto!important}#gl2{pointer-events:none;z-index:3}
#d-chat q{quotes:none;align-self:flex-start;font:500 12px/1.35 Inter,system-ui,sans-serif;color:#e8e8ec;background:#3a3a3f;padding:7px 10px;border-radius:12px 12px 12px 4px;max-width:92%}#d-chat .cho{align-self:flex-end;width:158px;height:92px;border-radius:12px 12px 4px 12px}
#d-bang{left:0;top:0;bottom:0;width:232px;transform:translateX(-100%);padding:20px 0 20px 14px}#d-bang>div{position:relative;height:100%;border-radius:17px;overflow:hidden;background-color:#111113;background-image:radial-gradient(rgb(255 255 255/14%) 1px,transparent 1.2px);background-size:16px 16px;box-shadow:inset 0 0 0 1px rgb(255 255 255/9%),0 14px 34px rgb(0 0 0/60%)}
.pol{position:absolute;padding:5px 5px 15px;background:#f4f1ea;border-radius:3px;box-shadow:0 4px 12px rgb(0 0 0/55%)}.pol u{display:block;background-size:cover;background-position:center}
#d-ghim{right:22px;top:0;width:210px;height:150px;transform:translateY(-100%)}#d-ghim .cho{position:absolute;right:0;top:20px;width:196px;height:124px;opacity:0}
.dich.dap>div{animation:dap .42s cubic-bezier(.2,.9,.3,1.2)}@keyframes dap{0%{transform:none}28%{transform:translate(var(--dx,0),var(--dy,7px)) scale(.985)}100%{transform:none}}#d-chat{--dx:7px;--dy:0px}#d-bang{--dx:-7px;--dy:0px}
#sanC{aspect-ratio:16/9.6;background:#0c0c0d}#banC{pointer-events:none;z-index:3}
#chatC{position:absolute;right:12px;top:12px;bottom:12px;width:calc(44% - 18px);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:10px;z-index:1}
#hangAI{display:flex;gap:2px;padding:3px;border-radius:11px;background:#101011;box-shadow:inset 0 1px 3px rgb(0 0 0/80%)}#hangAI b{flex:1;text-align:center;font:600 12px/26px Inter,system-ui,sans-serif;color:#8d8d95;border-radius:8px}#hangAI b.mo{color:#f5f5f7;background:linear-gradient(#45454a,#303034);box-shadow:inset 0 1px 0 rgb(255 255 255/14%),0 1px 3px rgb(0 0 0/50%)}
#cauC{align-self:flex-end;max-width:88%;font:500 13px/1.42 Inter,system-ui,sans-serif;color:#fff;background:#45454b;border-radius:13px 13px 4px 13px;padding:9px 12px}
#thanC{flex:1;position:relative;display:flex;flex-direction:column;gap:9px;min-height:0}#timC{opacity:0;position:absolute;left:0;top:2px;font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#ffb07a;transition:opacity .2s}
#khungC{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:7px;border-radius:12px;background:#0f0f10;box-shadow:inset 0 0 0 1px rgb(255 255 255/8%)}#khungC div{aspect-ratio:3/4;border-radius:6px;background:#19191b}#khungC span{font:600 9.5px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;color:#a1a1aa}
#dapC{font:500 13px/1.45 Inter,system-ui,sans-serif;color:#e8e8ec;min-height:38px}
#oC{height:40px;border-radius:12px;background:#101011;box-shadow:inset 0 1px 3px rgb(0 0 0/80%);display:flex;align-items:center;padding:0 12px;font:500 12.5px/1.2 Inter,system-ui,sans-serif;color:#f5f5f7;overflow:hidden;white-space:nowrap}#goC{flex:none}#oC i{font-style:normal;color:#77777f}#goC.dang::after{content:"";display:inline-block;width:1.5px;height:15px;background:#f86820;margin-left:2px;vertical-align:-2px}
.cho{visibility:visible}.dich:not(.co) .cho{background-image:none!important}
@media(max-width:560px){#sanC{aspect-ratio:4/7.6}#chatC{left:12px;right:12px;width:auto;top:calc(46% + 2px);bottom:12px}#khungC div{aspect-ratio:1/1}.san{aspect-ratio:4/4.9}#d-khay u{width:68px;height:46px}#d-khay u:nth-child(1){display:none}#d-chat{width:178px}#d-chat .cho{width:134px;height:88px}#d-bang{width:186px}#d-ghim{width:170px;right:16px}#d-ghim .cho{width:150px;height:112px}}
'''
MUI = '<svg class="m" width="22" height="24" viewBox="0 0 22 24"><path d="M3 2l14.5 13.2-6.9.5 4 6.6-2.9 1.6-3.8-6.9L3 21.6z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>'
NAM = '<svg class="n" width="26" height="24" viewBox="0 0 26 24"><path d="M6.5 11.2c-1.6-.6-3 .6-2.6 2.2l1.5 4.9c.8 2.6 3 4.2 5.8 4.2h3.4c3.4 0 6-2.6 6-6V9.6c0-1.2-.9-2-1.9-2s-1.7.7-1.8 1.6c0-1.6-.8-2.6-2-2.6-1 0-1.8.8-1.8 1.8 0-1.4-.8-2.3-2-2.3-1.100 0-1.900.9-1.900 2 0-1-.8-1.700-1.700-1.700-1 0-1.800.8-1.800 1.900v5z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>'
u = lambda k: f'style="background-image:url({D}/anh/s{k}.jpg)"'
H = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{CSS}</style></head><body>
<div class="kho">{anh}</div>
<section><h2>A. Bóc và ném</h2><p>Khoanh xong, mảnh hình bong khỏi màn. Ném xuống vào khay, sang phải hỏi AI, sang trái lên Canvas, lên trên thì ghim lại.</p>
<div class="san" id="sanA"><canvas id="gl"></canvas>
<div class="dich" id="d-khay"><div class="kinh"><u data-s="3"></u><u data-s="4"></u><u data-s="6"></u><u class="cho"></u></div></div>
<div class="dich" id="d-chat"><div class="kinh"><em>AI</em><div class="cho"></div><q id="dapA"></q></div></div>
<div class="dich" id="d-bang" data-xoay="-.05"><div><div class="pol" style="left:16px;top:9%;transform:rotate(-4deg)"><u data-s="2" style="width:104px;height:62px"></u></div><div class="pol" style="right:14px;bottom:7%;transform:rotate(3deg)"><u data-s="7" style="width:112px;height:66px"></u></div><div class="pol" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(-3deg)"><u class="cho" style="width:148px;height:92px"></u></div></div></div>
<div class="dich" id="d-ghim" data-xoay=".02"><div><div class="cho"></div></div></div>
<canvas id="gl2"></canvas><div class="vach" id="v-khay"><span>Khay</span></div><div class="vach" id="v-ghim"><span>Ghim</span></div><div class="vach" id="v-chat"><span>Hỏi AI</span></div><div class="vach" id="v-bang"><span>Canvas</span></div>
<div id="khoanh"><i></i><i></i><i></i><i></i><b id="coKhoanh"></b></div><div id="con">{MUI}{NAM}</div><p id="loiA" hidden>Máy này không vẽ được hình 3D.</p></div>
<div class="duoi"><button id="thuA">Anh tự thử</button><span id="nhacA" hidden>Khoanh một vùng, rồi cầm mảnh hình ném đi.</span></div></section>
<section><h2>B. Bàn soi phim</h2><p>Khay thành cái bàn đèn soi phim. Tấm mới rơi xuống, đèn bật, kính lúp đi tới đâu hình to rõ tới đó.</p>
<div class="san" id="sanB"><canvas id="ban"></canvas></div>
<div class="duoi"><button id="thuB">Anh tự thử</button><span id="nhacB" hidden>Rê tay trên bàn để soi.</span></div></section>
<section><h2>C. AI với tay vào khay</h2><p>Nói một câu trong app AI đang dùng. AI tự tìm trong khay, lấy đúng tấm, làm xong trả lại khay.</p>
<div class="san" id="sanC"><div class="kinh" id="chatC"><div id="hangAI"><b>Claude</b><b>ChatGPT</b><b>Gemini</b></div><div id="cauC">Lấy 3 tấm xe đua anh chụp sáng nay, ghép thành storyboard nhé</div>
<div id="thanC"><div id="timC">Đang xem khay…</div><div id="khungC"><div id="shot0"></div><div id="shot1"></div><div id="shot2"></div><span>SHOT 01</span><span>SHOT 02</span><span>SHOT 03</span></div><div id="dapC"></div></div><div id="oC"><span id="goC"></span><i id="nhacC">Nhắn cho AI</i></div></div><canvas id="banC"></canvas></div></section>
<script>document.querySelectorAll('u[data-s]').forEach(e=>e.style.backgroundImage='url('+document.getElementById('s'+e.dataset.s).src+')')</script>
<script>{doc('a.js')}</script><script>{doc('b.js')}</script><script>{doc('c.js')}</script></body></html>'''
open(D + '/xem.html', 'w', encoding='utf-8').write(H)
print(len(H))
