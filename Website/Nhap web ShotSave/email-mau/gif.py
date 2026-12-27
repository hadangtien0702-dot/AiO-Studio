from PIL import Image
import os, sys
N = 63
frames = [Image.open('f-%02d.png' % k).convert('RGB') for k in range(N)]
w, h = frames[0].size
sample = Image.new('RGB', (w * 4, h * 2))
for i, k in enumerate([0, 21, 26, 36, 40, 47, 52, 62]):
    sample.paste(frames[k], ((i % 4) * w, (i // 4) * h))
pal = sample.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
# ep nen = trang tinh (255,255,255) de khong lech mau voi the thu trang tinh
p = pal.getpalette()
q0 = frames[0].quantize(palette=pal, dither=Image.Dither.NONE)
idx_trang = q0.getpixel((0, 0))
p[idx_trang * 3:idx_trang * 3 + 3] = [255, 255, 255]
pal.putpalette(p)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
for i in range(256):
    if min(p[i*3:i*3+3]) >= 249: p[i*3:i*3+3] = [255, 255, 255]   # moi o gan trang -> trang tinh
for im in q: im.putpalette(p)   # gan lai bang mau da ep trang cho TUNG khung
q[0].save('hero-anim.gif', save_all=True, append_images=q[1:], duration=[80] * N, loop=0, optimize=False, disposal=1)
print('hero-anim.gif', os.path.getsize('hero-anim.gif') // 1024, 'KB')
g = Image.open('hero-anim.gif'); g.seek(0)
print('pixel (0,0) =', g.convert('RGB').getpixel((0, 0)), '| pixel (5,445) =', g.convert('RGB').getpixel((5, 445)))
