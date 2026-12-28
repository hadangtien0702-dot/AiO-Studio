'use strict'
const path=require('path'),EL='D:/Production/AiO Studio/Build and UI Design/AiO Shotandsave/node_modules/electron'
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('child_process').spawnSync(require(EL),[__filename],{env,stdio:'inherit',timeout:50000});process.exit(r.status||0)}
const {app,BrowserWindow}=require('electron');process.stdout.on('error',()=>{});process.on('uncaughtException',(e)=>{console.log('LOI '+e.stack);app.exit(1)})
app.setPath('userData',path.join(app.getPath('temp'),'aio-tay-'+process.pid));const cho=(m)=>new Promise(r=>setTimeout(r,m))
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:728,height:1300,show:false,frame:false,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setFrameRate(60)
 let loi=0;w.webContents.on('console-message',(e)=>{if(e.level==='error'){loi++;console.log('LOI TRANG '+e.message)}})
 await w.loadFile(path.join(__dirname,'xem.html'));await cho(700);const js=(s)=>w.webContents.executeJavaScript(s,true)
 const hop=(s)=>js(`(()=>{const r=document.querySelector('${s}').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()`)
 const ch=(type,x,y)=>w.webContents.sendInputEvent({type,x:Math.round(x),y:Math.round(y),button:'left',clickCount:1})
 const n=await hop('#thuA');ch('mouseDown',n[0]+20,n[1]+15);ch('mouseUp',n[0]+20,n[1]+15);await cho(200)
 const g=await hop('#sanA'),keo=async(a,b,buoc,ms)=>{ch('mouseMove',...a);ch('mouseDown',...a);for(let i=1;i<=buoc;i++){ch('mouseMove',a[0]+(b[0]-a[0])*i/buoc,a[1]+(b[1]-a[1])*i/buoc);await cho(ms)}ch('mouseUp',...b)}
 const P=(x,y)=>[g[0]+g[2]*x,g[1]+g[3]*y],m=()=>js('window.__A.s.m+":"+window.__A.s.den')
 for(const [ten,dich] of [['khay',P(.5,.95)],['chat',P(.93,.55)],['ghim',P(.5,.06)],['bang',P(.06,.5)]]){
  for(let i=0;i<50&&!(await m()).startsWith('cho');i++)await cho(100)
  await keo(P(.35,.35),P(.62,.7),12,16);await cho(1100);const a=await m();await keo(P(.49,.53),dich,7,14);await cho(60);const b=await m();await cho(700);console.log(ten,'sau khoanh',a,'| sau nem',b,'| roi',await m())}
 for(let i=0;i<50&&!(await m()).startsWith('cho');i++)await cho(100)
 await keo(P(.4,.4),P(.42,.42),3,16);await cho(200);console.log('khoanh qua nho ->',await m())
 await keo(P(.35,.35),P(.62,.7),12,16);await cho(1100);await keo(P(.49,.53),P(.55,.5),10,40);await cho(300);console.log('keo cham roi tha ->',await m());console.log('loi trang',loi);app.exit(0)})
