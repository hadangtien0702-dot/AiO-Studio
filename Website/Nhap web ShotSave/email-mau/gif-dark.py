from PIL import Image
import os
N = 63
frames = [Image.open('d-%02d.png' % k).convert('RGB') for k in range(N)]
frames = [f.crop((0, 0, f.size[0], f.size[1] - 1)) for f in frames]   # bo hang cuoi bi lam tron
w, h = frames[0].size
sample = Image.new('RGB', (w * 4, h * 2))
for i, k in enumerate([0, 21, 26, 36, 40, 47, 52, 62]):
    sample.paste(frames[k], ((i % 4) * w, (i // 4) * h))
pal = sample.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
p = pal.getpalette()
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
for i in range(256):
    if max(p[i*3:i*3+3]) <= 6: p[i*3:i*3+3] = [0, 0, 0]   # moi o gan den -> den tinh (khop mau the thu)
for im in q: im.putpalette(p)
q[0].save('hero-anim-dark.gif', save_all=True, append_images=q[1:], duration=[80] * N, loop=0, optimize=False, disposal=1)
g = Image.open('hero-anim-dark.gif'); g.seek(0); r = g.convert('RGB')
print('hero-anim-dark.gif', os.path.getsize('hero-anim-dark.gif') // 1024, 'KB', g.size, 'khung gop', g.n_frames, '| goc', r.getpixel((0, 0)), r.getpixel((w - 1, h - 1)))
