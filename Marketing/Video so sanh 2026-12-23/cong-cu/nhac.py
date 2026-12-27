# tim cu nen trong moi bai: muc 0,25 s sau - 0,5 s truoc >= 5 dB, va doan sau to (gan P85 cua bai)
import subprocess,numpy as np,json,glob,os,sys
from concurrent.futures import ThreadPoolExecutor
D="D:/Production/Highend Video/AiO Shot and Save - Quang cao 30s/05_Asset/nhac/"
B=["2050 - Power Punch","Captain Joz - Hit the Gas","Captain Qubz - Beam Me Up","Evgeny Bardyuzha - Hooligans","Just for Kicks - Ghost Pepper","Kerei - Redline Pulse","Out of Flux - CHONKLAP","Out of Flux - NIGHTRIDER","Roie Shpigler - Grounding (Short version)","VESHZA - Tulip","dannyminus - SIGMA FUNK - Alternative version"]
def do(b):
    r=subprocess.run(["ffmpeg","-v","error","-i",D+b+".mp3","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout
    x=np.frombuffer(r,np.float32); n=80; m=len(x)//n; e=(x[:m*n].reshape(m,n)**2).mean(1)   # 5 ms
    c=np.concatenate([[0],np.cumsum(e)]); db=lambda a,z:10*np.log10((c[z]-c[a])/(z-a)+1e-9)
    T=np.arange(400,m-2700); tr=np.array([db(t-100,t) for t in T]); sa=np.array([db(t,t+50) for t in T]); dai=np.array([db(t,t+1600) for t in T])
    s=(sa-tr); ng=np.percentile(sa,60); diem=s+0.35*(dai-np.percentile(dai,50)); diem[sa<ng]=-99
    ra=[]
    while len(ra)<4:
        i=int(diem.argmax())
        if diem[i]<4: break
        # diem bat dau: cho bien do len gan dinh
        t=T[i]; ra.append(dict(t=round(t*0.005,3),nhay=round(float(s[i]),1),muc=round(float(sa[i]),1),dai=round(float(dai[i]),1))); a=max(0,i-900); diem[a:i+900]=-99
    return b,round(m*0.005,1),ra
with ThreadPoolExecutor(8) as ex: kq=list(ex.map(do,B))
json.dump([dict(b=b,dai=d,cu=r) for b,d,r in kq],open("nhac.json","w"))
for b,d,r in kq: print(b[:34].ljust(35),d,[(q["t"],q["nhay"],q["muc"]) for q in r])
