# make_person.py — MakeHuman(MPFB) 인체에 실제 옷·머리카락·신발·피부 사진을 입혀 .glb 로 내보낸다
#   BLENDER_USER_RESOURCES=.build/blender-user blender --background --python tools/make_person.py -- \
#     --out assets/sample/x.glb --sex M --age 38 --height-m 1.74 --skin middleage_asian_male --hair short02 ...
#
# 예전 mpfb_make_human.py 는 옷과 머리를 몸 껍질을 부풀려 만들어, 머리는 헬멧 같고
# 옷은 구겨진 종이 같았다. 여기서는 CC0 의상 자료를 체형에 맞춰 입힌다.
# 이름 규약(PT_Skin / Garment* / Hair, mixamorig 뼈)은 화면 코드가 쓰므로 그대로 지킨다.
import bpy, os, sys, glob, argparse, importlib
import numpy as np
A = argparse.ArgumentParser(); add = A.add_argument
add('--out', required=True); add('--sex', default='M'); add('--age', type=float, default=40); add('--height-m', type=float, default=1.7)
add('--weight', type=float, default=.5); add('--muscle', type=float, default=.5); add('--skin', required=True); add('--hair', default='')
add('--haircolor', default='241c18'); add('--top', required=True); add('--topcolor', default='8fb3b0'); add('--pants', required=True); add('--pantscolor', default='5a6b78')
add('--cut', type=float, default=0, help='바지를 자를 높이(키에 대한 비율). 무릎 위는 0.33'); add('--shoes', default=''); add('--shoecolor', default='f0efea'); add('--brow', default='eyebrow001'); add('--gown', action='store_true', help='병원 환자복 무늬'); add('--badge', default='', help='가슴 이름표 그림'); add('--ease', type=float, default=.006); add('--tex', type=int, default=1024)
add('--face', default='', help='얼굴 미세조정 이름=세기, 쉼표로 구분'); add('--tone', default='', help='피부 평균색 16진수'); add('--preview', default='')
a = A.parse_args(sys.argv[sys.argv.index('--') + 1:])
ROOT = os.environ.get('MH_ROOT') or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.build', 'mh')
MOD = 'bl_ext.user_default.mpfb'
bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=False)
bpy.ops.preferences.addon_enable(module=MOD)
svc = lambda n, c: getattr(importlib.import_module(MOD + '.services.' + n), c)
Human, Target = svc('humanservice', 'HumanService'), svc('targetservice', 'TargetService')
def find(name, ext):
    hit = glob.glob(os.path.join(ROOT, '**', name, '*' + ext), recursive=True)
    if not hit: raise SystemExit('자료 없음: ' + name + ext)
    return hit[0]
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
slider = lambda y: (y - 1) / 9 * .1875 if y < 10 else .1875 + (y - 10) / 15 * .3125 if y < 25 else .5 + (y - 25) / 65 * .5

m = Target.get_default_macro_info_dict()
m.update(gender=1.0 if a.sex == 'M' else 0.0, age=slider(a.age), weight=a.weight, muscle=a.muscle, height=.5 if a.sex == 'M' else .55, proportions=.85)
m['race'] = dict(asian=1.0, caucasian=0.0, african=0.0)
body = Human.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=False, feet_on_ground=True, scale=.1, macro_detail_dict=m)
# 한국인 얼굴 — 기본 아시아형은 한국 사람 같지 않다. 눈꺼풀 주름을 얕게, 눈구석 주름과
# 완만한 콧대, 살짝 도드라진 광대, 좁은 콧방울을 공통으로 주고 개인차는 --face 로 더한다.
KOREAN = {'eye-epicanthus-in': .45, 'eye-eyefold-convex': .45, 'eye-eyefold-down': .30, 'eye-height2-decr': .15, 'eye-corner2-up': .12, 'eye-bag-decr': .25,
          'nose-nostrils-width-decr': .45, 'nose-flaring-decr': .45, 'nose-width3-decr': .40, 'nose-width2-decr': .20, 'nose-volume-decr': .20, 'nose-greek-incr': .12,
          'mouth-upperlip-volume-decr': .40, 'mouth-lowerlip-volume-decr': .40, 'mouth-upperlip-height-decr': .20, 'mouth-lowerlip-height-decr': .20, 'mouth-scale-horiz-decr': .12,
          'head-oval': .35, 'chin-jaw-drop-decr': .10, 'cheek-bones-incr': .10, 'eyebrows-angle-up': .10, 'mouth-angles-up': .35, 'eyebrows-trans-up': .15}
if a.face: KOREAN.update((k, float(v)) for k, v in (q.split('=') for q in a.face.split(',')))
TDIR = os.path.join(os.path.dirname(importlib.import_module(MOD).__file__), 'data', 'targets')
for k, w in KOREAN.items():
    hit = [f for s in ('', 'l-', 'r-') for f in glob.glob(os.path.join(TDIR, '*', s + k + '.target*'))]
    if not hit: print('TARGET_MISSING', k)
    for f in hit: Target.load_target(body, f, weight=w, name=os.path.basename(f).split('.')[0])
rig = Human.add_builtin_rig(body, 'mixamo', import_weights=True) or body.parent
Human.set_character_skin(find(a.skin, '.mhmat'), body, skin_type='MAKESKIN')

parts = []
def wear(name, kind, tag, color=None, ease=0.0, stripes=False):
    if os.environ.get('SKIP_MISSING') and not glob.glob(os.path.join(ROOT, '**', name, '*.mhclo'), recursive=True): print('SKIP', name); return
    o = Human.add_mhclo_asset(find(name, '.mhclo'), body, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN'); parts.append((o, tag, color, ease, stripes)); return o
wear('low-poly', 'Eyes', 'Eye'); wear(a.brow, 'Eyebrows', 'Brow', a.haircolor); wear('eyelashes01', 'Eyelashes', 'Lash')
wear(a.pants, 'Clothes', 'GarmentPants', a.pantscolor, a.ease * .8, a.gown); wear(a.top, 'Clothes', 'GarmentTop', a.topcolor, a.ease * 1.6, a.gown)
if a.cut:
    # 긴 바지를 무릎 위에서 잘라 운동 반바지로 — 옷이 가리던 다리 살은 다시 보이게 한다
    import bmesh
    from mathutils import Vector
    bpy.context.view_layer.update(); o = next(q[0] for q in parts if q[1] == 'GarmentPants')
    zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]; top_, low_ = max(zs), min(zs); z_ = low_ + (top_ - low_) * a.cut
    M_ = o.matrix_world.inverted(); bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=M_ @ Vector((0, 0, z_)), plane_no=(M_.to_3x3() @ Vector((0, 0, 1))).normalized(), clear_inner=True)
    bm.to_mesh(o.data); bm.free()
    gr = [g for g in body.vertex_groups if g.name.lower().startswith('delete')]; print('CUT', z_, [g.name for g in gr])
    ids = [i for i, z in enumerate(zs) if z < z_ + (top_ - low_) * .02 and z > low_ + (top_ - low_) * .06]
    for g in gr: g.remove(ids)
if a.shoes: wear(a.shoes, 'Clothes', 'Shoes', a.shoecolor if a.shoecolor != 'none' else None)
if a.hair: wear(a.hair, 'Hair', 'Hair', a.haircolor)

def image(mat, sock='Base Color'):
    # 재질 노드에서 원본 그림을 찾는다. 이름이 normal/spec 인 것은 색이 아니다.
    im = [n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]]
    pick = [i for i in im if ('norm' in i.filepath.lower() or 'nrm' in i.filepath.lower()) == (sock == 'Normal') and not any(k in i.filepath.lower() for k in ('spec', 'bump', '_ao', 'disp'))]
    return pick[0] if pick else None
def pixels(im, size):
    im = im.copy(); s = min(size, max(im.size)); k = s / max(im.size); im.scale(max(4, int(im.size[0] * k)), max(4, int(im.size[1] * k)))
    p = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(p); return p.reshape(im.size[1], im.size[0], 4)
def save(name, p, alpha):
    im = bpy.data.images.new(name, p.shape[1], p.shape[0], alpha=alpha); im.pixels.foreach_set(p.ravel()); im.update()
    f = os.path.join(bpy.app.tempdir, name + ('.png' if alpha else '.jpg')); im.filepath_raw = f; im.file_format = 'PNG' if alpha else 'JPEG'; im.save(); return bpy.data.images.load(f)
GARM = {}
def material(o, tag, color, stripes):
    old = o.active_material; src = image(old) if old else None; nrm = image(old, 'Normal') if old else None
    mt = bpy.data.materials.new(tag); mt.use_nodes = True; n, l = mt.node_tree.nodes, mt.node_tree.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = {'PT_Skin': .58, 'Eye': .12, 'Hair': .82, 'Shoes': .6}.get(tag, .92); b.inputs['Metallic'].default_value = 0
    cut = tag in ('Hair', 'Brow', 'Lash', 'Eye')
    if src is None: b.inputs['Base Color'].default_value = (*(hexc(color or 'cccccc') ** 2.2), 1)
    else:
        p = pixels(src, a.tex if tag in ('PT_Skin', 'Hair') else a.tex // 2 if tag != 'Eye' else 512)
        if tag == 'PT_Skin' and a.tone:
            # 정수리 쪽 갈색 머리 바탕을 검게 — 머리카락 사이로 비쳐도 자연스럽다
            h, wd_ = p.shape[:2]; yy, xx = np.mgrid[0:h, 0:wd_] / float(h); L0 = p[..., :3].mean(-1); r_, b_ = p[..., 0], p[..., 2]
            sc_ = np.clip((.60 - L0) / .14, 0, 1) * np.clip((xx - .635) / .01, 0, 1) * np.clip((.90 - xx) / .04, 0, 1) * (np.abs(yy - .48) > .115); p[..., :3] *= (1 - .72 * sc_)[..., None]
            # 붉은 입술·볼을 가라앉힌다
            red_ = np.clip((p[..., 0] - p[..., 1] - .20) / .15, 0, 1) * (xx > .635); p[..., 0] -= red_ * .07; p[..., 1] += red_ * .035
            c = p[..., :3]; w = c.sum(-1) > .6; k = hexc(a.tone) / np.median(c[w], 0); p[..., :3] = np.clip(c * (1 + (k - 1) * .85), 0, 1)
        if tag == 'Eye':
            # 홍채를 조금 줄여 흰자가 보이게, 붉은 기를 빼 짙은 갈색으로, 반짝임 한 점
            h, w_ = p.shape[:2]; yy, xx = np.mgrid[0:h, 0:w_] / float(h); src_ = p.copy()
            for cu, cv in ((.2925, .29), (.705, .7025)):
                dx, dy = xx - cu, yy - cv; r = np.hypot(dx, dy); k = 1 + .20 * np.clip((.20 - r) / .06, 0, 1); iy = np.clip(((cv + dy * k) * h).astype(int), 0, h - 1); ix = np.clip(((cu + dx * k) * w_).astype(int), 0, w_ - 1); m_ = r < .21; p[m_] = src_[iy[m_], ix[m_]]
                i_ = r < .099; g = p[i_][:, :3] @ np.array([.5, .4, .1], np.float32); p[i_, :3] = np.clip(g[:, None] * np.array([1.35, .92, .66]) + .012, 0, 1)
                p[np.hypot(dx + .028, dy - .034) < .016, :3] = .96
        if tag == 'Lash' and a.sex == 'M': p[..., 3] *= .6
        if color:
            # 원본의 주름·결 명암만 남기고 색을 바꾼다
            lum = p[..., :3] @ np.array([.3, .59, .11], np.float32); w = p[..., 3] > .5; mean = max(.02, float(lum[w].mean()) if w.any() else .5)
            d = np.clip(lum / mean, .35, 1.7); d = 1 + (d - 1) * (.9 if tag in ('Hair', 'Brow') else .55); p[..., :3] = np.clip(hexc(color) * d[..., None], 0, 1)
        t = n.new('ShaderNodeTexImage'); t.image = save(tag, p, cut); l.new(t.outputs['Color'], b.inputs['Base Color'])
        if cut:
            l.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if tag.startswith('Garment'):
        # 밋밋한 옷감에 주름과 짜임을 넣는다: 주름은 요철 그림, 접힌 곳의 그늘은 구워서 색에 곱한다
        N = a.tex; rg = np.random.default_rng(3 if tag == 'GarmentTop' else 5); f = np.fft.rfft2(rg.standard_normal((N, N))); ky, kx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.rfftfreq(N) * N, indexing='ij')
        def band(fx, fy, s): g = np.fft.irfft2(f * np.exp(-(((np.abs(kx) - fx) / s) ** 2 + ((np.abs(ky) - fy) / s) ** 2)), (N, N)); return g / g.std()
        k = 1.0 if tag == 'GarmentTop' else 1.6
        hgt = np.maximum(band(3 * k, 5 * k, 4), -.4) * 3.2 + band(9 * k, 6 * k, 5) * .9 + band(150, 150, 60) * .10
        gy, gx = np.gradient(hgt); nn = np.dstack([-gx * 1.5, -gy * 1.5, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        q = np.ones((N, N, 4), np.float32); q[..., :3] = nn * .5 + .5
        t = n.new('ShaderNodeTexImage'); t.image = save(tag + 'N', q, False); t.image.colorspace_settings.name = 'Non-Color'; mp = n.new('ShaderNodeNormalMap'); mp.inputs['Strength'].default_value = .8; l.new(t.outputs['Color'], mp.inputs['Color']); l.new(mp.outputs['Normal'], b.inputs['Normal'])
        base = np.ones((N, N, 4), np.float32); base[..., :3] = hexc(color) * np.clip(1 + .035 * hgt / hgt.std(), .85, 1.1)[..., None]
        if stripes:
            # 병원 환자복: 흰 바탕에 작은 마름모와 점이 엇갈린 잔무늬
            v, u = np.mgrid[0:N, 0:N] / N; r = 30 * (1.0 if tag == 'GarmentTop' else 1.55); cu, cv = u * r, v * r; row = np.floor(cv); du = np.abs((cu + .5 * (row % 2)) % 1 - .5); dv = np.abs(cv % 1 - .5)
            dia = np.clip((.17 - (du + dv)) * 14, 0, 1); du2 = np.abs((cu + .5 + .5 * (row % 2)) % 1 - .5); dot = np.clip((.075 - np.hypot(du2, dv)) * 22, 0, 1)
            base[..., :3] = base[..., :3] * (1 - dia[..., None]) + np.array([.24, .42, .60]) * dia[..., None]; base[..., :3] = base[..., :3] * (1 - dot[..., None]) + np.array([.45, .66, .74]) * dot[..., None]
        GARM[tag] = (o, base, b, l, n)
    elif nrm is not None and tag == 'Shoes':
        t = n.new('ShaderNodeTexImage'); t.image = save(tag + 'N', pixels(nrm, a.tex // 2), False); t.image.colorspace_settings.name = 'Non-Color'
        q = n.new('ShaderNodeNormalMap'); l.new(t.outputs['Color'], q.inputs['Color']); l.new(q.outputs['Normal'], b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(mt); 
    for f in o.data.polygons: f.material_index = 0
    o.name = tag
def bake(o):
    """체형 모프를 굳히고, 옷에 가려지는 살을 잘라내는 마스크까지 적용한다. 뼈대는 남긴다."""
    bpy.context.view_layer.objects.active = o
    if o.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for md in list(o.modifiers):
        if md.type == 'MASK': bpy.ops.object.modifier_apply(modifier=md.name)
        elif md.type != 'ARMATURE': o.modifiers.remove(md)
for o, tag, color, ease, st in parts:
    bake(o)
    if ease:
        n = [v.normal.copy() for v in o.data.vertices]
        for v, q in zip(o.data.vertices, n): v.co += q * ease / (o.scale[0] or 1)
    material(o, tag, color, st)
# 표정: 원래 꼭짓점 번호를 적어 두었다가, 살을 잘라낸 뒤 남은 꼭짓점에 표정 이동량을 되살린다
oid = body.data.attributes.new('oid', 'INT', 'POINT'); oid.data.foreach_set('value', list(range(len(body.data.vertices))))
bake(body); material(body, 'PT_Skin', None, False)
import gzip
EXPR = {'pain': {'eye-left-closure': .55, 'eye-right-closure': .62, 'eyebrows-left-down': .9, 'eyebrows-right-down': .9, 'nose-compression': .5, 'mouth-depression-retraction': .75, 'mouth-depression': .35, 'mouth-compression': .4},
        'blink': {'eye-left-closure': 1.0, 'eye-right-closure': 1.0}}
def shapes():
    ids = np.array([q.value for q in body.data.attributes['oid'].data]); base = np.array([v.co[:] for v in body.data.vertices]); D = {}
    for k, parts_ in EXPR.items():
        d = np.zeros((40000, 3))
        for t, w in parts_.items():
            f = os.path.join(TDIR, 'expression', 'units', 'asian', t + '.target.gz')
            if not os.path.exists(f): print('EXPR_MISSING', t); continue
            for ln in gzip.open(f, 'rt', encoding='utf8'):
                q = ln.split()
                if len(q) == 4 and q[0].isdigit(): d[int(q[0])] += w * .1 * np.array([float(q[1]), -float(q[3]), float(q[2])])
        D[k] = d[ids]; print('EXPR', k, 'max move', round(float(np.linalg.norm(D[k], axis=1).max()), 4))
    head = np.where(np.linalg.norm(D['pain'], axis=1) + np.linalg.norm(D['blink'], axis=1) > 1e-5)[0]
    for o in [body] + [q[0] for q in parts if q[1] in ('Brow', 'Lash')]:
        co = np.array([v.co[:] for v in o.data.vertices]); o.shape_key_add(name='Basis')
        for k in EXPR:
            if o is body: mv = D[k]
            else:
                dist = np.linalg.norm(co[:, None] - base[head][None], axis=2); n4 = np.argsort(dist, 1)[:, :4]; w4 = 1 / (np.take_along_axis(dist, n4, 1) + 1e-4); mv = (D[k][head][n4] * (w4 / w4.sum(1, keepdims=True))[..., None]).sum(1)
            sk = o.shape_key_add(name=k); sk.data.foreach_set('co', (co + mv).ravel()); sk.value = 0
# 옷 그늘 굽기 (겨드랑이·허리·가랑이) — 옷 그림에 곱한다
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; aw = bpy.data.worlds.new('ao'); sc.world = aw; aw.light_settings.distance = .10
for tag, (o, base, b, l, n) in GARM.items():
    N = base.shape[0]; im = bpy.data.images.new('ao', N // 2, N // 2); tn = n.new('ShaderNodeTexImage'); tn.image = im; n.active = tn
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', margin=6)
    q = np.empty((N // 2) ** 2 * 4, np.float32); im.pixels.foreach_get(q); ao = q.reshape(N // 2, N // 2, 4)[..., 0]; ao = np.where(ao < .02, 1, ao); 
    for _ in range(3): ao = np.maximum(ao, (np.roll(ao, 3, 0) + np.roll(ao, -3, 0) + np.roll(ao, 3, 1) + np.roll(ao, -3, 1)) / 4)
    ao = np.clip(ao, .30, 1); ao = ao.repeat(2, 0).repeat(2, 1)
    base[..., :3] = np.clip(base[..., :3] * (.42 + .62 * np.clip(ao, 0, 1))[..., None], 0, 1); n.remove(tn)
    for q in [x for x in n if x.type == 'TEX_IMAGE' and x.outputs['Color'].links and x.outputs['Color'].links[0].to_node == b]: n.remove(q)
    tn = n.new('ShaderNodeTexImage'); tn.image = save(tag, base, False); l.new(tn.outputs['Color'], b.inputs['Base Color'])
if a.badge:
    # 가슴 왼쪽 이름표 — 옷 표면에 붙이고 가슴뼈를 따라 움직인다
    from mathutils import Vector
    top = GARM['GarmentTop'][0]; bpy.context.view_layer.update(); vs = np.array([top.matrix_world @ v.co for v in top.data.vertices]); zt = body.dimensions.z; cx, cz, bw, bh = .088, zt * .775, .074, .046
    def surf(x, z): d = (vs[:, 0] - x) ** 2 + (vs[:, 2] - z) ** 2; k = np.argsort(d + (vs[:, 1] > np.median(vs[:, 1])) * 9)[:4]; return vs[k, 1].mean()
    y0, y1 = surf(cx - bw / 2, cz), surf(cx + bw / 2, cz); yb, yt = surf(cx, cz - bh / 2), surf(cx, cz + bh / 2); ym = min((y0 + y1) / 2, (yb + yt) / 2) - .006
    co = [(cx + sx * bw / 2, ym + sx * (y1 - y0) / 2 + sz * (yt - yb) / 2, cz + sz * bh / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new('Badge'); me.from_pydata(co, [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
    for k, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[k].uv = q
    bo = bpy.data.objects.new('Badge', me); sc.collection.objects.link(bo); bo.parent = rig; vg = bo.vertex_groups.new(name=next(q.name for q in rig.data.bones if q.name.endswith('Spine2'))); vg.add(range(4), 1, 'REPLACE'); bo.modifiers.new('a', 'ARMATURE').object = rig
    mt = bpy.data.materials.new('Badge'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(os.path.abspath(a.badge)); mt.node_tree.links.new(tn.outputs[0], mt.node_tree.nodes['Principled BSDF'].inputs['Base Color']); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .35; me.materials.append(mt); parts.append((bo, 'Badge', None, 0, False))
for o in [body] + [p[0] for p in parts]:
    for f in o.data.polygons: f.use_smooth = True
    print('PART', o.name, len(o.data.polygons), [i.image.name for i in o.active_material.node_tree.nodes if i.type == 'TEX_IMAGE'])
shapes()
# 키 맞추기
bpy.context.view_layer.update(); hh = body.dimensions.z; f = a.height_m / hh; rig.scale = (f,) * 3; bpy.context.view_layer.update(); print('HEIGHT', round(hh, 3), '->', round(body.dimensions.z, 3))
if a.preview:
    from mathutils import Vector
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.50, .53, .56, 1)
    sc.view_settings.view_transform = 'Standard'; d = bpy.data.lights.new('s', 'SUN'); d.energy = 2.0; so = bpy.data.objects.new('s', d); so.rotation_euler = (.9, .2, .6); sc.collection.objects.link(so)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; sc.render.engine = 'BLENDER_EEVEE'
    for tag, dist, z, ang, res in (('full', 4.3, .5, .35, (420, 840)), ('face', 1.15, .925, .3, (640, 840))):
        cam.data.angle = .5 if tag == 'full' else .36; t = Vector((0, 0, a.height_m * z)); cam.location = t + Vector((np.sin(ang) * dist, -np.cos(ang) * dist, .05))
        cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = os.path.abspath(a.preview) + '-' + tag + '.png'; bpy.ops.render.render(write_still=True)
if a.preview:
    for o in [body] + [q[0] for q in parts if q[1] in ('Brow', 'Lash')]: o.data.shape_keys.key_blocks['pain'].value = 1
    sc.render.filepath = os.path.abspath(a.preview) + '-pain.png'; bpy.ops.render.render(write_still=True)
    for o in [body] + [q[0] for q in parts if q[1] in ('Brow', 'Lash')]: o.data.shape_keys.key_blocks['pain'].value = 0
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True)
for o in [body] + [p[0] for p in parts]: o.select_set(True)
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(a.out), export_format='GLB', use_selection=True, export_apply=False, export_skins=True, export_animations=False, export_morph=True, export_morph_normal=False, export_try_sparse_sk=True, export_yup=True, export_image_format='AUTO')
print('EXPORTED', a.out, os.path.getsize(a.out))
