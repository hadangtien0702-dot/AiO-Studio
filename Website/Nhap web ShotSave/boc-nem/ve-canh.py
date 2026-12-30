# Hai tam hinh nen cho san khau "boc va nem" tren web: tu dung bang Blender (khong lay hinh cua ai).
#   blender -b -P ve-canh.py -- <thu muc ra> <canh: nha|poster> [mau]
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
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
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
    dc = chat('dc', (.16, .18, .27), 1)
    for k in range(16):   # dau chan toi cua
        y = -2.8 - k * .75; x = 1.25 + math.sin(k * .5) * .35 + (.17 if k % 2 else -.17); bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=20, ring_count=10, location=(x, y, cao(x, y) + .012)); q = bpy.context.object; q.scale = (.085, .2, .02); q.data.materials.append(dc)
    fl = bpy.data.meshes.new('hat'); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.02); mau = bpy.context.object; mau.data.materials.append(chat('hat', (.9, .93, 1), 1, sang=(.6, .7, 1), manh=.25))
    for _ in range(900):
        o = bpy.data.objects.new('h', mau.data); sc.collection.objects.link(o); o.location = (random.uniform(-14, 14), random.uniform(-15, 14), random.uniform(0, 11)); k = random.uniform(.6, 1.7); o.scale = (k, k, k)
    # troi: xanh dam tren cao, vet cam mong sat chan troi
    g = wn.nodes; tc = g.new('ShaderNodeTexCoord'); sx = g.new('ShaderNodeSeparateXYZ'); cr = g.new('ShaderNodeValToRGB'); wn.links.new(tc.outputs['Generated'], sx.inputs[0]); wn.links.new(sx.outputs['Z'], cr.inputs[0]); wn.links.new(cr.outputs[0], g['Background'].inputs[0])
    e = cr.color_ramp.elements; e[0].position = .0; e[0].color = (.55, .2, .1, 1); e[1].position = .75; e[1].color = (.008, .016, .05, 1)
    for ps, c in ((.1, (.3, .15, .19, 1)), (.24, (.055, .085, .2, 1))): x = e.new(ps); x.color = c
    g['Background'].inputs[1].default_value = .55
    den('SUN', (30, 60, 20), (0, 0, 0), .55, (.5, .62, 1), .2)
    khoi_ = bpy.data.materials.new('suong'); khoi_.use_nodes = True; kn = khoi_.node_tree; kn.nodes.clear(); vo = kn.nodes.new('ShaderNodeVolumePrincipled'); vo.inputs['Density'].default_value = .0065; vo.inputs['Color'].default_value = (.7, .8, 1, 1); vo.inputs['Anisotropy'].default_value = .45; ou = kn.nodes.new('ShaderNodeOutputMaterial'); kn.links.new(vo.outputs[0], ou.inputs['Volume'])
    khoi((0, 30, 12), (170, 125, 34), khoi_)
    sc.cycles.volume_bounces = 1; sc.view_settings.exposure = .75
    cam((1.6, -23, 3.1), (0, 0, 2.7), 42)
else:
    # Poster tu ve (mat troi, song, chim) dan tren tuong be tong, nang xien qua cua so
    im = bpy.data.images.load(os.path.join(RA, 'poster-ve.jpg'))
    tuong = chat('tuong', (.40, .385, .36), .92, .55, ti=5); n = tuong.node_tree; b = n.nodes['Principled BSDF']
    t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.1; t.inputs['Detail'].default_value = 14; cr = n.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .32; cr.color_ramp.elements[0].color = (.085, .085, .085, 1); cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (.27, .26, .245, 1); n.links.new(t.outputs['Fac'], cr.inputs[0]); n.links.new(cr.outputs[0], b.inputs['Base Color'])
    khoi((0, .1, 0), (14, .2, 9), tuong)
    for x in (-3.4, 3.4): khoi((x, -.002, 0), (.012, .01, 9), chat('ke', (.05, .05, .05), 1))
    for x in (-3.1, 3.1, -3.7, 3.7):
        for z in (-1.6, 1.5): bpy.ops.mesh.primitive_cylinder_add(radius=.035, depth=.02, location=(x, 0, z), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(chat('lo', (.04, .04, .04), 1))
    N = 40; w, h = 1.72, 2.36; vs = []; fs = []; uv = []
    for j in range(N + 1):
        for i in range(N + 1):
            u, v = i / N, j / N; dx, dy = min(u, 1 - u), min(v, 1 - v); cong = .05 * max(0, 1 - math.hypot(u, v) / .22) ** 2 + .075 * max(0, 1 - math.hypot(1 - u, v) / .3) ** 2 + .02 * max(0, 1 - math.hypot(1 - u, 1 - v) / .2) ** 2
            vs.append(((u - .5) * w, -.012 - cong - .003 * math.sin(u * 9 + v * 4), (v - .5) * h)); uv.append((u, v))
    for j in range(N):
        for i in range(N): q = j * (N + 1) + i; fs.append((q, q + 1, q + N + 2, q + N + 1))
    me = bpy.data.meshes.new('p'); me.from_pydata(vs, [], fs); l = me.uv_layers.new(); [setattr(l.data[k], 'uv', uv[me.loops[k].vertex_index]) for k in range(len(me.loops))]; me.polygons.foreach_set('use_smooth', [True] * len(fs))
    o = bpy.data.objects.new('p', me); sc.collection.objects.link(o); m = chat('giay', (1, 1, 1), .62, .05, ti=60); x = m.node_tree.nodes.new('ShaderNodeTexImage'); x.image = im; m.node_tree.links.new(x.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(m); o.rotation_euler = (0, math.radians(-.8), 0)
    for q, z in ((-.62, 1.14), (.6, 1.15)): k = khoi((q, -.02, z), (.34, .006, .1), chat('bang', (.78, .7, .5), .5)); k.rotation_euler = (0, random.Random(q).uniform(-.12, .12), 0)
    # khung cua so chan nang: bong song cua do cheo len tuong
    den_ = chat('chan', (0, 0, 0), 1); H = Vector((-4.6, -6, 4.4))
    for x in (-3.05, -1.55, -.05, 1.45): khoi((x - 2.6, -4.2, 2.6), (.12, .05, 6), den_)
    for z in (.4, 2.0, 3.6, 5.2): khoi((-3.2, -4.2, z), (6, .05, .12), den_)
    for x in (-9.2, 3.2): khoi((x, -4.2, 2.6), (6.4, .05, 14), den_)
    khoi((-3.2, -4.2, 8.9), (9, .05, 7), den_); khoi((-3.2, -4.2, -3.6), (9, .05, 7.4), den_)
    for o in sc.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] == den_: o.visible_camera = o.visible_diffuse = o.visible_glossy = False   # chi do bong, khong che may quay
    den('SUN', H, (0, 0, 0), 5.2, (1, .7, .42), .02)
    wn.nodes['Background'].inputs[0].default_value = (.32, .42, .6, 1); wn.nodes['Background'].inputs[1].default_value = .5
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = -.05
    cam((1.15, -7.6, -.35), (.02, 0, .02), 52, 7.6, 4)
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.join(RA, CANH + '.png')
bpy.ops.render.render(write_still=True); print('XONG', sc.render.filepath)
