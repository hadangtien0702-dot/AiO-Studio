# Cat va nen hinh cho phan "Nam canh" cua web. python chuan-bi.py <thu muc khung phim>
import sys, os
from PIL import Image
G = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(G, 'anh'); R = os.path.join(G, '..', '..', 'AiO ShotSave Web', 'nam'); W = os.path.join(G, '..', '..', 'AiO ShotSave Web')
os.makedirs(R, exist_ok=True); F = sys.argv[1]
def mo(f, hop=None):
    i = Image.open(f).convert('RGB')
    if hop: k = i.width / 1024; i = i.crop([round(v * k) for v in hop])
    return i
def ghi(i, ten, co, q=80): i = i.resize(co, Image.LANCZOS); i.save(os.path.join(R, ten), quality=q, method=6); print(ten, os.path.getsize(os.path.join(R, ten)) // 1024, 'KB')
TRON = (0, 0, 904, 508.5)          # chua goc phai duoi ra ngoai khung
ban = mo(f'{A}/ban-rong_1.jpg', (140, 95, 904, 524.75)); ghi(ban, 'ban.webp', (1600, 900), 82)
giay = mo(f'{A}/giay-cam_1.jpg', TRON); ghi(giay, 'giay.webp', (1600, 900), 78)
cam = mo(f'{A}/trai-cam_1.jpg', TRON); ghi(cam, 'cam.webp', (1600, 900), 78)
pho = mo(f'{A}/pho-mua_1.jpg', TRON); ghi(pho, 'pho.webp', (1600, 900), 76)
thang = mo(f'{A}/cau-thang_1.jpg', TRON)
k = lambda n: mo(os.path.join(F, 'k%03d.png' % n))
if os.path.exists(os.path.join(F, 'k096.png')):
    ghi(k(96), 'phim.webp', (1600, 900), 74)
    S = Image.new('RGB', (1440, 540))
    for j, n in enumerate((1, 20, 39, 58, 77, 96)): S.paste(k(n).resize((480, 270), Image.LANCZOS), ((j % 3) * 480, j // 3 * 270))
    ghi(S, 'sau-khung.webp', S.size, 78)
o = [k(1), giay, cam, pho, thang, mo(f'{W}/boc/poster.jpg'), mo(f'{W}/boc/chan-dung.jpg').crop((0, 37, 1200, 712)), k(48)]
S = Image.new('RGB', (1600, 450))
for j, i in enumerate(o): S.paste(i.resize((400, 225), Image.LANCZOS), ((j % 4) * 400, j // 4 * 225))
ghi(S, 'tam-o.webp', S.size, 78)
