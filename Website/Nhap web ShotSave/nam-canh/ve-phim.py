# Doan phim 4 giay cho phan Tinh nang tren web: nguoi cam den di trong tuyet toi can nha, may quay lui theo. Tu dung bang Blender, chep khung tu boc-nem/ve-canh.py.
#   blender -b -P ve-phim.py -- <thu muc ra> nha [mau] [khung dau] [khung cuoi] [rong]
import bpy, sys, math, random, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
RA, CANH, MAU = a[0], a[1], int(a[2]) if len(a) > 2 else 160
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
p = bpy.context.preferences.addons['cycles'].preferences
for loai in ('OPTIX', 'CUDA'):
    try:
        p.compute_device_type = loai; p.get_devices(); ds = [d for d in p.devices if d.type == loai]
        if ds:
            for d in p.devices: d.use = d.type == loai
            break
    except Exception: pass
sc.cycles.device = 'GPU'; sc.cycles.samples = MAU; sc.cycles.use_denoising = True
K0, K1, RONG = (int(a[3]), int(a[4]), int(a[5])) if len(a) > 5 else (1, 96, 1280)
sc.render.resolution_x, sc.render.resolution_y = RONG, RONG * 9 // 16
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; wn = W.node_tree

def chat(ten, mau, nham=.8, gon=0, sang=None, manh=0, ti=4):
    m = bpy.data.materials.new(ten); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*mau, 1); b.inputs['Roughness'].default_value = nham
    if sang: b.inputs['Emission Color'].default_value = (*sang, 1); b.inputs['Emission Strength'].default_value = manh
    if gon:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = ti; t.inputs['Detail'].default_value = 12
        k = n.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = gon; n.links.new(t.outputs['Fac'], k.inputs['Height']); n.links.new(k.outputs['Normal'], b.inputs['Normal'])
    return m
def cam(vt, nhin, mm, net=None, f=2.8):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); o.location = vt; c.lens = mm
    o.rotation_euler = (Vector(nhin) - Vector(vt)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
    if net: c.dof.use_dof = True; c.dof.focus_distance = net; c.dof.aperture_fstop = f
def den(loai, vt, nhin, manh, mau, co=1, **k):
    l = bpy.data.lights.new('l', loai); l.energy = manh; l.color = mau; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = vt
    o.rotation_euler = (Vector(nhin) - Vector(vt)).to_track_quat('-Z', 'Y').to_euler()
    if loai == 'AREA': l.size = co
    if loai == 'SUN': l.angle = co
    for x, y in k.items(): setattr(l, x, y)
def khoi(vt, co, m, vat=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=vt); o = bpy.context.object; o.scale = co; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if vat: b = o.modifiers.new('b', 'BEVEL'); b.width = vat; b.segments = 3
    return o

if CANH == 'nha':
    # Khung phim: can nha nho giua doi tuyet luc chap toi, den trong nha la nguon sang am duy nhat
    from mathutils import noise
    random.seed(4)
    def cao(x, y):
        v = noise.noise(Vector((x * .045, y * .045, 2))) * 5 + noise.noise(Vector((x * .13, y * .13, 7))) * 1.3 + noise.noise(Vector((x * .7, y * .7, 1))) * .07
        d = math.hypot(x, y); k = min(1, max(0, (d - 5) / 16)); xa = max(0, (y - 26) / 60)
        return v * k * .75 + xa * xa * 26 + (abs(x) / 60) ** 2 * 9 * k
    N = 420; L = 170
    vs = []; fs = []
    for j in range(N + 1):
        for i in range(N + 1): x = (i / N - .5) * L; y = (j / N) * 130 - 32; vs.append((x, y, cao(x, y)))
    for j in range(N):
        for i in range(N): q = j * (N + 1) + i; fs.append((q, q + 1, q + N + 2, q + N + 1))
    me = bpy.data.meshes.new('dat'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True] * len(fs)); o = bpy.data.objects.new('dat', me); sc.collection.objects.link(o)
    tuyet = chat('tuyet', (.78, .83, .92), .75, .35, ti=9); tuyet.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .15; me.materials.append(tuyet)
    go = chat('go', (.36, .075, .03), .7, .5, ti=14); toi = chat('toi', (.03, .028, .03), .6); vang = chat('vang', (1, .5, .16), .5, sang=(1, .36, .07), manh=7)
    khoi((0, 0, 1.35), (4.6, 3.4, 2.7), go)
    for k in range(24): khoi((-2.3 + k * .2, -1.715, 1.35), (.03, .03, 2.7), toi)
    for s in (-1, 1):
        m = khoi((s * 1.42, 0, 3.42), (3.5, 4.3, .14), tuyet if False else toi); m.rotation_euler = (0, s * math.radians(38), 0)
        t = khoi((s * 1.46, 0, 3.6), (3.5, 4.34, .24), tuyet, .1); t.rotation_euler = (0, s * math.radians(38), 0)
    me2 = bpy.data.meshes.new('hoi'); me2.from_pydata([(-2.3, -1.7, 2.7), (2.3, -1.7, 2.7), (0, -1.7, 4.4), (-2.3, 1.7, 2.7), (2.3, 1.7, 2.7), (0, 1.7, 4.4)], [], [(0, 1, 2), (3, 5, 4)]); o = bpy.data.objects.new('hoi', me2); sc.collection.objects.link(o); me2.materials.append(go)
    khoi((1.25, .6, 4.5), (.55, .55, 1.6), toi); khoi((1.25, .6, 5.38), (.66, .66, .2), tuyet, .06)
    for x, w, h, z in ((-1.2, 1.0, 1.05, 1.55), (1.25, .95, 2.0, 1.02)):
        khoi((x, -1.74, z), (w + .2, .06, h + .2), toi); khoi((x, -1.78, z), (w, .05, h), vang)
        khoi((x, -1.82, z), (.05, .04, h), toi)
        if h < 1.5: khoi((x, -1.82, z), (w, .04, .05), toi)
        den('AREA', (x, -2.0, z), (x * 1.3, -9, -1), 330, (1, .5, .18), 1.0)
    la = chat('thong', (.012, .03, .028), .9); nhan = chat('tuyet2', (.7, .77, .88), .8)
    def thong(x, y, h):
        z = cao(x, y) - .2; khoi((x, y, z + h * .08), (h * .035, h * .035, h * .2), toi)
        for t in range(6):
            r = h * (.24 - t * .034); zz = z + h * (.18 + t * .135)
            bpy.ops.mesh.primitive_cone_add(vertices=26, radius1=r, radius2=r * .12, depth=h * .24, location=(x, y, zz)); c = bpy.context.object; c.data.materials.append(la); c.rotation_euler = (random.uniform(-.04, .04), random.uniform(-.04, .04), random.random() * 6)
            for v in c.data.vertices:
                if v.co.z < 0: k = random.uniform(.72, 1.12); v.co.x *= k; v.co.y *= k; v.co.z -= random.uniform(0, h * .035)
            bpy.ops.mesh.primitive_cone_add(vertices=26, radius1=r * .8, radius2=0, depth=h * .17, location=(x, y, zz + h * .055)); c = bpy.context.object; c.data.materials.append(nhan)
            for v in c.data.vertices:
                if v.co.z < 0: k = random.uniform(.6, 1.1); v.co.x *= k; v.co.y *= k
    for x, y, h in ((-7.5, 3, 8), (-10.5, 7, 10), (-13, 1, 7), (8, 5, 9), (11.5, 9, 11), (14.5, 3, 7.5), (-18, 12, 12), (19, 14, 12), (6, 15, 10), (-5, 17, 11), (-23, 5, 9), (25, 8, 10)): thong(x, y, h)
    for _ in range(80):
        x = random.uniform(-62, 62); y = random.uniform(24, 62)
        thong(x, y, random.uniform(7, 13))
    dc = chat('dc', (.36, .4, .54), 1)
    for k in range(26):   # dau chan sau lung nguoi
        y = -11.6 - k * .42; x = 1.25 + math.sin(k * .5) * .35 + (.17 if k % 2 else -.17); bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=20, ring_count=10, location=(x, y, cao(x, y) + .002)); q = bpy.context.object; q.scale = (.085, .2, .006); q.data.materials.append(dc)
    fl = bpy.data.meshes.new('hat'); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.02); mau = bpy.context.object; mau.data.materials.append(chat('hat', (.9, .93, 1), 1, sang=(.6, .7, 1), manh=.25))
    for _ in range(1100):
        # tuyet roi: moi hat di het 11 m theo so vong nguyen trong 96 khung -> phim lap lai khong giat
        o = bpy.data.objects.new('h', mau.data); sc.collection.objects.link(o); x0, y0, z0 = random.uniform(-14, 14), random.uniform(-17, 14), random.uniform(0, 11); k = random.uniform(.6, 1.7); o.scale = (k, k, k)
        v = random.uniform(2.6, 4.2); lx = random.uniform(-.9, .3)
        for f in (1, 97): o.location = (x0 + lx * (f - 1) / 96, y0, z0 - v * (f - 1) / 96); o.keyframe_insert('location', frame=f)
        for lay in o.animation_data.action.layers:
            for st in lay.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    # troi: xanh dam tren cao, vet cam mong sat chan troi
    g = wn.nodes; tc = g.new('ShaderNodeTexCoord'); sx = g.new('ShaderNodeSeparateXYZ'); cr = g.new('ShaderNodeValToRGB'); wn.links.new(tc.outputs['Generated'], sx.inputs[0]); wn.links.new(sx.outputs['Z'], cr.inputs[0]); wn.links.new(cr.outputs[0], g['Background'].inputs[0])
    e = cr.color_ramp.elements; e[0].position = .0; e[0].color = (.55, .2, .1, 1); e[1].position = .75; e[1].color = (.008, .016, .05, 1)
    for ps, c in ((.1, (.3, .15, .19, 1)), (.24, (.055, .085, .2, 1))): x = e.new(ps); x.color = c
    g['Background'].inputs[1].default_value = .55
    den('SUN', (30, 60, 20), (0, 0, 0), .55, (.5, .62, 1), .2)
    khoi_ = bpy.data.materials.new('suong'); khoi_.use_nodes = True; kn = khoi_.node_tree; kn.nodes.clear(); vo = kn.nodes.new('ShaderNodeVolumePrincipled'); vo.inputs['Density'].default_value = .0065; vo.inputs['Color'].default_value = (.7, .8, 1, 1); vo.inputs['Anisotropy'].default_value = .45; ou = kn.nodes.new('ShaderNodeOutputMaterial'); kn.links.new(vo.outputs[0], ou.inputs['Volume'])
    khoi((0, 30, 12), (170, 125, 34), khoi_)
    sc.cycles.volume_bounces = 1; sc.view_settings.exposure = .75
    # nguoi di trong tuyet: ao khoac dai, khan do, tay xach den bao
    ao = chat('ao', (.02, .025, .04), .85, .4, ti=20); da = chat('da', (.3, .16, .1), .6); khan = chat('khan', (.42, .06, .02), .8, .5, ti=30); lua = chat('lua', (1, .5, .16), .5, sang=(1, .4, .1), manh=40)
    goc = bpy.data.objects.new('nguoi', None); sc.collection.objects.link(goc)
    def bo(o, cha=goc): o.parent = cha; return o
    def tron(r, vt, m, co=(1, 1, 1), cha=goc):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=28, ring_count=18, location=vt); o = bpy.context.object; o.scale = co; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return bo(o, cha)
    def ong(r1, r2, c, vt, m, cha=goc):
        bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=r1, radius2=r2, depth=c, location=vt); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return bo(o, cha)
    ong(.3, .17, .95, (0, 0, .92), ao); tron(.2, (0, 0, 1.38), ao, (1.15, .8, .6)); tron(.125, (0, 0, 1.68), da); tron(.145, (0, .02, 1.73), ao, (1, 1, .85)); ong(.17, .14, .13, (0, 0, 1.52), khan)
    chan = []
    for s_ in (-1, 1):
        h = bpy.data.objects.new('hong', None); sc.collection.objects.link(h); h.location = (s_ * .11, 0, .78); h.parent = goc
        ong(.075, .09, .74, (0, 0, -.38), ao, h); tron(.09, (0, .06, -.72), toi, (.9, 1.7, .7), h); chan.append(h)
    vai = bpy.data.objects.new('vai', None); sc.collection.objects.link(vai); vai.location = (.25, 0, 1.36); vai.parent = goc; vai.rotation_euler = (math.radians(38), 0, 0)
    ong(.055, .075, .56, (.02, 0, -.27), ao, vai)
    tron(.05, (.02, 0, -.58), da, cha=vai); lb = ong(.07, .07, .16, (.02, 0, -.78), lua, vai); ong(.085, .03, .06, (.02, 0, -.67), toi, vai); ong(.085, .085, .03, (.02, 0, -.88), toi, vai)
    pl = bpy.data.lights.new('denbao', 'POINT'); pl.energy = 190; pl.color = (1, .5, .18); pl.shadow_soft_size = .12; po = bpy.data.objects.new('denbao', pl); sc.collection.objects.link(po); po.location = (.02, .02, -.78); po.parent = vai; lb.visible_shadow = False
    tay = bpy.data.objects.new('tay', None); sc.collection.objects.link(tay); tay.location = (-.25, 0, 1.36); tay.parent = goc; ong(.055, .075, .6, (0, 0, -.3), ao, tay)
    cam((0, -23, 3), (0, 0, 2.6), 42)
    cm = sc.camera; import bpy as _b
    for f in range(1, 98):
        t = (f - 1) / 96; y = -11.4 + 6.6 * t; x = 1.2 + math.sin((y + 2.8) / -.75 * .5) * .35; ph = t * math.tau * 5
        goc.location = (x, y, cao(x, y) - .06 + abs(math.sin(ph)) * .045); goc.rotation_euler = (math.radians(-4), 0, math.sin(ph) * .05); goc.keyframe_insert('location', frame=f); goc.keyframe_insert('rotation_euler', frame=f)
        for k_, h in enumerate(chan): h.rotation_euler = (math.sin(ph + k_ * math.pi) * .55, 0, 0); h.keyframe_insert('rotation_euler', frame=f)
        tay.rotation_euler = (math.sin(ph) * .45, 0, 0); tay.keyframe_insert('rotation_euler', frame=f)
        vai.rotation_euler = (math.radians(34) + math.sin(ph + .6) * .1, math.sin(ph) * .08, 0); vai.keyframe_insert('rotation_euler', frame=f)
        # may quay: bat dau thap, sat lung nguoi, bay len va lui ra thay ca can nha
        e = t * t * (3 - 2 * t); vt = Vector((3.4 - 2.6 * e, -17.2 - 5.2 * e, 1.15 + 3.1 * e)); nh = Vector((.9 - .7 * e, -4 + 3 * e, 1.75 + .7 * e))
        cm.location = vt; cm.rotation_euler = (nh - vt).to_track_quat('-Z', 'Y').to_euler(); cm.data.lens = 38
        cm.keyframe_insert('location', frame=f); cm.keyframe_insert('rotation_euler', frame=f)

sc.render.image_settings.file_format = 'PNG'; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = True
sc.frame_start, sc.frame_end = 1, 96
for f in ([K0] if K0 == K1 else range(K0, K1 + 1)) if len(a) <= 6 else [int(x) for x in a[6].split(',')]:
    sc.frame_set(f); sc.render.filepath = os.path.join(RA, 'k%03d.png' % f); bpy.ops.render.render(write_still=True); print('KHUNG', f, flush=True)
print('XONG')
