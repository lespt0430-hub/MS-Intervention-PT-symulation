# make_wards.py — 전기·운동·수·통합 치료실을 만들고 빛을 구워 .glb 로 내보낸다
#   blender --background --python tools/make_wards.py -- --room electro --occ occ/electro.json --out assets/rooms/electro.glb [--size 3072 --shell 2048 --samples 96] [--preview x.png]
# 좌표는 게임 그대로다: 블렌더 (x, y, z) = 게임 (x, -z, y). --occ 는 실시간 기구의 형상으로, 그늘을 만드는 데만 쓴다.
import bpy, bmesh, math, os, sys, random, argparse, json
from mathutils import Vector, Matrix, noise
import numpy as np
p = argparse.ArgumentParser()
p.add_argument('--room', required=True); p.add_argument('--out', default=''); p.add_argument('--occ', default='')
p.add_argument('--size', type=int, default=3072); p.add_argument('--shell', type=int, default=2048); p.add_argument('--gear', type=int, default=2048); p.add_argument('--cam', default='')
p.add_argument('--samples', type=int, default=96); p.add_argument('--preview', default='')
A = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'make_room.py'), encoding='utf8').read()
random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
exec(SRC[SRC.index('def lin('):SRC.index('# 방 껍데기')])            # 재질과 형태 도우미는 도수치료실과 같다
# 큰 방은 멀리서도 보므로 모서리를 덜 나눈다 — 파일이 셋 중 하나로 준다
box0, cyl0 = box, cyl
def box(x0, y0, z0, x1, y1, z1, m, r=0.0, seg=3, name='box'): return box0(x0, y0, z0, x1, y1, z1, m, r if r >= .005 else 0, 1 if r < .015 else 2, name)
def cyl(p, q, r, m, r2=None, n=24, name='cyl'): return cyl0(p, q, r, m, r2, min(n, 12 if r < .03 else 20), name)
BED = SRC[SRC.index("box(bx0 + .04, byc - bw"):SRC.index('# 머리맡 의료 패널')]
H = 3.36
objs = lambda: set(col.objects)
class place:                      # with 안에서 만든 물체를 통째로 옮기고 돌린다
    def __init__(s, x, y, deg=0, z=0): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(deg), 4, 'Z')
    def __enter__(s): s.a = objs()
    def __exit__(s, *e):
        for o in objs() - s.a: o.matrix_world = s.m @ o.matrix_world
class shell:                      # 넓은 면 — 그림 칸을 따로 쓴다. w 는 면적당 해상도
    def __init__(s, w=1.0): s.w = w
    def __enter__(s): s.a = objs()
    def __exit__(s, *e):
        for o in objs() - s.a: o['sh'] = 1; o['w'] = s.w
def brick(name, c1, c2, grout, bw, bh, mortar=.004, wall=None, off=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n.get('Principled BSDF')
    g = n.new('ShaderNodeNewGeometry'); sp = n.new('ShaderNodeSeparateXYZ'); cb = n.new('ShaderNodeCombineXYZ'); l.new(g.outputs['Position'], sp.inputs[0])
    if wall:                      # 벽 — 가로는 x+y, 세로는 z
        ad = n.new('ShaderNodeMath'); l.new(sp.outputs[0], ad.inputs[0]); l.new(sp.outputs[1], ad.inputs[1]); l.new(ad.outputs[0], cb.inputs[0]); l.new(sp.outputs[2], cb.inputs[1])
    else: l.new(sp.outputs[1], cb.inputs[0]); l.new(sp.outputs[0], cb.inputs[1])
    t = n.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = 1; t.inputs['Brick Width'].default_value = bw; t.inputs['Row Height'].default_value = bh
    t.inputs['Mortar Size'].default_value = mortar; t.offset = off; t.inputs['Color1'].default_value = lin(c1); t.inputs['Color2'].default_value = lin(c2); t.inputs['Mortar'].default_value = lin(grout)
    l.new(cb.outputs[0], t.inputs['Vector']); l.new(t.outputs['Color'], b.inputs['Base Color']); return m
plank = brick('plank', 'b39a7c', 'a48a6b', '86705a', 1.35, .19, .0025)
tilef = brick('tilef', 'a9b0b0', 'a1a9aa', '838c8e', .40, .40, .004, off=0)
tilew = brick('tilew', 'dfe2e0', 'd8dcda', 'b7bfc0', .60, .30, .004, wall=1)
tileb = brick('tileb', '7f9fae', '7696a6', 'a9b8bf', .60, .30, .004, wall=1)
walnut = mat('soft', 'c3a47d', 'woodz', 'ae8c64', 1.0, .7); navy = mat('navy', '2c4a66'); aqua = mat('aqua', '9cc3cc')
lampm = bpy.data.materials.new('lamp'); skym = bpy.data.materials.new('sky')
LIGHTS = []; EXTRA = []
def quad(m, *v):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(q) for q in v]); uvl = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[uvl].uv = uv
    o = obj(m.name, bm, m); o['x'] = 1; EXTRA.append(o); return o
def light(kind, loc, energy, color, size=None, rot=(0, 0, 0)):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = rot; col.objects.link(o)
    if kind == 'AREA': d.shape = 'RECTANGLE'; d.size, d.size_y = size
    return o
LG = {'electro': 2.3, 'exercise': 1.7, 'func': 1.5, 'hydro': 1.1, 'wing': 1.8, 'lab': 1.7, 'motion': 1.7, 'corridor': 1.7, 'sling': 1}[A.room]   # 방마다 천장등 세기
def lamp(x, y, z, sx=.6, sy=.6, e=9):
    for q in ((x - sx / 2 - .03, y - sy / 2 - .03, x + sx / 2 + .03, y - sy / 2), (x - sx / 2 - .03, y + sy / 2, x + sx / 2 + .03, y + sy / 2 + .03), (x - sx / 2 - .03, y - sy / 2, x - sx / 2, y + sy / 2), (x + sx / 2, y - sy / 2, x + sx / 2 + .03, y + sy / 2)): box(q[0], q[1], z - .012, q[2], q[3], z, white)
    quad(lampm, (x - sx / 2, y - sy / 2, z - .006), (x - sx / 2, y + sy / 2, z - .006), (x + sx / 2, y + sy / 2, z - .006), (x + sx / 2, y - sy / 2, z - .006))
    light('AREA', (x, y, z - .03), e * LG * sx * sy / .36, (1, .95, .87), (sx, sy))

# 벽 한 면. ax='x'(길이가 x 방향)|'y', at=안쪽 면, face=방을 향한 방향(+1|-1), holes=[(a,b,z0,z1)]
def wallrun(ax, at, a, b, face, holes=(), m=None, guard=True, hz=H):
    def B(u0, u1, z0, z1, d0, d1, mm, r=0.0):
        q0, q1 = sorted((at + face * d0, at + face * d1))
        box(*((u0, q0, z0, u1, q1, z1) if ax == 'x' else (q0, u0, z0, q1, u1, z1)), mm, r)
    cuts = sorted({a, b, *[h[0] for h in holes], *[h[1] for h in holes]})
    with shell(1.0):
        for u0, u1 in zip(cuts, cuts[1:]):
            hs = [h for h in holes if h[0] <= u0 + 1e-6 and h[1] >= u1 - 1e-6]
            zc = 0
            for h in sorted(hs, key=lambda h: h[2]):
                if h[2] > zc: B(u0, u1, zc, h[2], -.05, 0, m or wall)
                zc = h[3]
            if zc < hz: B(u0, u1, zc, hz, -.05, 0, m or wall)
    segs = []; c = a                                     # 바닥까지 뚫린 구멍(문)을 뺀 구간
    for h in sorted([h for h in holes if h[2] <= 0]):
        segs.append((c, h[0] - .09)); c = h[1] + .09
    segs.append((c, b))
    for u0, u1 in segs:
        if u1 - u0 < .05: continue
        B(u0, u1, 0, .12, 0, .012, grey, .004)
        if guard: B(u0, u1, .80, .94, 0, .026, panel, .010)
def window(ax, at, face, a, b, z0, z1, mull=1, blind=.30, e=60, warm=False):
    def B(u0, u1, q0, q1, d0, d1, mm, r=.004):
        s0, s1 = sorted((at + face * d0, at + face * d1)); box(*((u0, s0, q0, u1, s1, q1) if ax == 'x' else (s0, u0, q0, s1, u1, q1)), mm, r, 2)
    for u0, u1, q0, q1 in ((a - .05, a, z0 - .05, z1 + .05), (b, b + .05, z0 - .05, z1 + .05), (a, b, z1, z1 + .05)): B(u0, u1, q0, q1, -.05, .02, white)
    B(a - .06, b + .06, z0 - .05, z0, -.05, .07, white, .008)
    for i in range(1, mull + 1): u = a + (b - a) * i / (mull + 1); B(u - .022, u + .022, z0, z1, -.05, -.01, white)
    if blind: B(a - .02, b + .02, z1 - blind, z1 + .10, .030, .034, panel, 0); B(a - .02, b + .02, z1 - blind - .02, z1 - blind, .024, .040, white)
    k = at - face * .30; w = (b - a) * .5 + .8; c = (a + b) / 2
    pts = [(c - w, z0 - .7), (c + w, z0 - .7), (c + w, z1 + .6), (c - w, z1 + .6)]
    if (ax == 'x') == (face > 0): pts = [pts[1], pts[0], pts[3], pts[2]]
    quad(skym, *[((u, k, z) if ax == 'x' else (k, u, z)) for u, z in pts])
    n = Vector((0, face, 0) if ax == 'x' else (face, 0, 0)); o = light('AREA', ((c, at - face * .12, (z0 + z1) / 2) if ax == 'x' else (at - face * .12, c, (z0 + z1) / 2)), e, (.88, .95, 1), (b - a, z1 - z0)); o.rotation_euler = n.to_track_quat('-Z', 'Y').to_euler()
def table(x, y, deg):
    with place(x, y, deg):
        with place(-2.46, -1.95):
            g = dict(globals(), bx0=1.45, bx1=3.47, byc=1.95, bh=.74, bw=.39); exec(BED, g)
def headwall(x, y, deg, w=2.0, mon=True, top=2.40, low=False):
    """머리맡 의료 패널 — 로컬 +y 가 방 쪽, y=0 이 벽면"""
    with place(x, y, deg):
        n = max(3, round(w / .42)); k = w / n
        for i in range(n): box(-w / 2 + i * k, 0, .13, -w / 2 + (i + 1) * k - .006, .022, top, oak, .003, 2)
        a, b = -w / 2 + .10, w / 2 - .10; zz = 1.18
        box(a, .02, zz, b, .085, zz + .25, panel, .012); box(a + .02, .083, zz, b - .02, .088, zz + .024, blue)
        for i, c in enumerate((ui3, yellow, white)): cyl((a + .15 + i * .14, .083, zz + .14), (a + .15 + i * .14, .105, zz + .14), .034, white, n=32); cyl((a + .15 + i * .14, .105, zz + .14), (a + .15 + i * .14, .113, zz + .14), .019, c, n=24)
        for i in range(3): box(a + .60 + i * .13, .083, zz + .09, a + .70 + i * .13, .092, zz + .20, white, .005); cyl((a + .65 + i * .13, .091, zz + .145), (a + .65 + i * .13, .0935, zz + .145), .023, grey, n=24)
        box(b - .28, .083, zz + .08, b - .16, .095, zz + .21, white, .008); cyl((b - .22, .094, zz + .145), (b - .22, .101, zz + .145), .023, red, n=24)
        if mon:
            c = 0; z0 = 1.62; box(c - .36, .03, z0, c + .36, .065, z0 + .43, dark, .010); box(c - .345, .0655, z0 + .015, c + .345, .0665, z0 + .415, screen)
            box(c - .31, .0668, z0 + .35, c - .02, .0675, z0 + .375, ui2)
            for i in range(10): q = .04 + .12 * (.5 + .5 * math.sin(i * .8 + x * 3 + y)); box(c - .30 + i * .037, .0668, z0 + .06, c - .275 + i * .037, .0675, z0 + .06 + q, ui1)
            for i in range(3): box(c + .12, .0668, z0 + .28 - i * .085, c + .30, .0675, z0 + .315 - i * .085, (ui3, ui1, ui2)[i])
def slatwall(x0, x1, y, face, z0=.12, z1=H, along='x', step=.10):
    for i in range(int((x1 - x0) / step)):
        u = x0 + step * (i + .5); q = sorted((y, y + face * .035)); box(*((u - .034, q[0], z0, u + .034, q[1], z1) if along == 'x' else (q[0], u - .034, z0, q[1], u + .034, z1)), walnut, .004, 2)
def cabinet(x, y, deg, w, tall=False):
    """붙박이장 — 로컬 +y 가 방 쪽"""
    with place(x, y, deg):
        n = max(2, round(w / .5)); k = w / n
        if tall:
            box(-w / 2, 0, .08, w / 2, .43, 2.30, white, .006); box(-w / 2 + .02, 0, 0, w / 2 - .02, .38, .08, dark)
            for i in range(n):
                for z0, z1 in ((.09, 1.10), (1.11, 2.29)): box(-w / 2 + i * k + .004, .43, z0, -w / 2 + (i + 1) * k - .004, .448, z1, oak if z0 < 1 else white, .004, 2)
                cyl((-w / 2 + i * k + .06, .468, 1.16), (-w / 2 + i * k + .06, .468, 1.42), .007, steel)
            return
        box(-w / 2, 0, .10, w / 2, .47, .84, white, .006); box(-w / 2 + .02, 0, 0, w / 2 - .02, .42, .10, dark); box(-w / 2 - .01, 0, .84, w / 2 + .01, .49, .875, grey, .007)
        for i in range(n): box(-w / 2 + i * k + .004, .47, .108, -w / 2 + (i + 1) * k - .004, .488, .832, white, .004, 2); box(-w / 2 + i * k + .10, .487, .775, -w / 2 + (i + 1) * k - .10, .498, .787, steel, .003, 2)
        for z in (1.45, 1.80):
            box(-w / 2, 0, z, w / 2, .28, z + .028, oakx, .004, 2)
            for i in range(int(w / .36)): stack(-w / 2 + .22 + i * .36, .14, z + .030, random.randint(2, 4), towel, towel2, .28, .22)
def stack(x, y, z, n, m0, m1, sx=.30, sy=.20):
    for i in range(n): j = random.uniform(-.004, .004); box(x - sx / 2 + j, y - sy / 2, z + i * .043, x + sx / 2 + j, y + sy / 2, z + i * .043 + .041, (m0, m1)[i % 2], .018, 4)
def bench(x, y, deg, n=3):
    with place(x, y, deg):
        w = n * .60
        box(-w / 2, .10, .30, w / 2, .16, .34, steel, .006)
        for s in (-w / 2 + .25, w / 2 - .25): box(s - .03, .02, 0, s + .03, .52, .03, steel, .006); box(s - .025, .10, .03, s + .025, .16, .32, steel, .005)
        for i in range(n): a = -w / 2 + i * .60; box(a + .015, .04, .36, a + .585, .54, .44, navy, .030, 5); box(a + .015, .0, .46, a + .585, .07, .86, navy, .028, 5)
def floor(x0, x1, y0, y1, m, holes=()):
    with shell(1.25):
        xs = sorted({x0, x1, *[h[0] for h in holes], *[h[1] for h in holes]}); ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
        for a, b in zip(xs, xs[1:]):
            for c, d in zip(ys, ys[1:]):
                if not any(h[0] <= a + 1e-6 and h[1] >= b - 1e-6 and h[2] <= c + 1e-6 and h[3] >= d - 1e-6 for h in holes): box(a, c, -.05, b, d, 0, m)
def ceiling(x0, x1, y0, y1, z=H, m=None):
    with shell(.5): box(x0, y0, z, x1, y1, z + .05, m or ceil)
def soffit(x0, x1, y0, y1, z=2.62, edge=()):
    with shell(.8): box(x0, y0, z, x1, y1, z + .05, ceil)
    light('AREA', ((x0 + x1) / 2, (y0 + y1) / 2, 1.5), 3.2 * (x1 - x0) * (y1 - y0), (1, .96, .90), (x1 - x0 - .3, y1 - y0 - .3), (math.pi, 0, 0))   # 침대와 벽에서 되비치는 빛
    for ax, at, a, b, f in edge:           # 낮은 천장의 옆면 — 나무 띠
        q = sorted((at, at + f * .03)); box(*((a, q[0], z - .02, b, q[1], z + .16) if ax == 'x' else (q[0], a, z - .02, q[1], b, z + .16)), oakx, .004, 2)
        with shell(.7): q = sorted((at - f * .02, at + f * .005)); box(*((a, q[0], z + .16, b, q[1], H) if ax == 'x' else (q[0], a, z + .16, q[1], b, H)), wall)
def sun(d, e=5):
    o = light('SUN', (0, 0, 5), e, (1, .91, .77)); o.data.angle = .012; o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
CAMS = {}
def r_electro():
    X = 3.74; F, K = 10.94, -10.94                 # F 출입문 쪽(+y), K 안쪽
    floor(-3.9, 3.9, -11.2, 11.0, floorm); ceiling(-X, X, K, F)
    wallrun('y', -X, K, F, 1, [(5.05, 6.75, 0, 2.4)]); wallrun('y', X, K, F, -1, [(3.6, 6.8, 0, 2.4)])
    wallrun('x', K, -X, X, 1, [(-1.1, 1.1, 0, 2.4)]); wallrun('x', F, -X, X, -1, [(-1.5, 1.5, 0, 2.4)])
    # 베이 위 낮은 천장
    for s in (-1, 1):
        x0, x1 = sorted((s * 1.38, s * X)); soffit(x0, x1, -7.85, 3.45, edge=[('y', s * 1.38, -7.85, 3.45, -s), ('x', 3.45, x0, x1, 1), ('x', -7.85, x0, x1, -1)])
        for cz in (-2.0, .8, 3.6, 6.4):
            table(s * 2.62, -cz, 0 if s < 0 else 180); headwall(s * X, -cz, -90 if s < 0 else 90, 2.1); lamp(s * 2.9, -cz, 2.62, .55, .55, 8); 
    for y in (-9.4, -6.6, -3.8, -1.0, 1.8): lamp(0, y, H, .28, 2.0, 7)
    for y in (5.2, 8.6): lamp(-1.6, y, H, .6, 1.2, 8); lamp(1.6, y, H, .6, 1.2, 8)
    # 유리 미닫이 출입문과 햇빛
    for x in (-1.5, -.74, 0, .74, 1.5): box(x - .03, F - .02, 0, x + .03, F + .05, 2.4, steel, .005, 2)
    box(-1.56, F - .05, 2.36, 1.56, F + .05, 2.50, steel, .008); box(-1.5, F - .01, 0, 1.5, F + .04, .10, steel, .005)
    for x in (-.10, .10): cyl((x, F - .06, .85), (x, F - .06, 1.35), .013, steel)
    quad(skym, (3.0, F + .6, -.1), (-3.0, F + .6, -.1), (-3.0, F + .6, 2.9), (3.0, F + .6, 2.9))
    o = light('AREA', (0, F + .12, 1.3), 95, (.88, .95, 1), (3.0, 2.3)); o.rotation_euler = Vector((0, -1, 0)).to_track_quat('-Z', 'Y').to_euler(); sun((-.22, -.80, -.62), 5)
    # 접수대 — 흰 상판과 나무 앞판, 뒤쪽 벽은 나무 루버
    slatwall(7.0, 10.8, X, -1, along='y'); cabinet(3.50, 8.6, 90, .02) if 0 else None
    box(2.56, 8.35, .10, 2.62, 10.65, 1.08, oak, .006); box(2.60, 8.35, 0, 2.66, 10.65, .10, dark)
    for i in range(22): box(2.535, 8.37 + i * .104, .12, 2.56, 8.44 + i * .104, 1.07, walnut, .004, 2)
    box(2.44, 8.30, 1.08, 2.80, 10.70, 1.115, white, .010, 4); box(2.62, 8.35, .945, 3.18, 10.65, .985, white, .008)
    for y in (8.38, 10.60): box(2.60, y, 0, 3.14, y + .04, .95, white, .006)
    box(2.70, 9.86, .985, 2.90, 10.10, 1.0, dark, .006); cyl((2.76, 9.98, 1.0), (2.76, 9.98, 1.14), .018, dark); box(2.745, 9.68, 1.10, 2.775, 10.28, 1.46, dark, .010); box(2.7755, 9.70, 1.12, 2.777, 10.26, 1.44, screen); box(2.777, 9.74, 1.36, 2.778, 10.0, 1.40, ui2)
    box(2.72, 8.55, .985, 2.94, 8.86, 1.03, linen, .006); box(2.95, 8.70, 1.115, 2.60, 8.9, 1.12, white) if 0 else None
    cyl((3.45, 9.5, .40), (3.45, 9.5, .475), .23, navy, n=40); cyl((3.45, 9.5, .06), (3.45, 9.5, .40), .024, steel); box(3.655, 9.28, .55, 3.70, 9.72, .98, navy, .02, 5)
    for i in range(5): an = i * 2 * math.pi / 5; cyl((3.45, 9.5, .09), (3.45 + math.cos(an) * .24, 9.5 + math.sin(an) * .24, .05), .015, steel)
    bench(-X + .06, 8.85, -90, 3)
    for i in range(9): box(-X, 7.2 + i * .42, .13, -X + .02, 7.2 + (i + 1) * .42 - .006, 1.30, oak, .003, 2) if 7.2 + (i + 1) * .42 < 10.9 else None
    # 안쪽 끝 — 온습포기와 린넨장
    cabinet(3.02, K, 0, 1.30)
    cabinet(-3.02, K, 0, 1.30)
    with place(-3.02, K + .24):
        box(-.42, -.18, .875, .42, .20, 1.22, steel, .020, 4); box(-.44, -.20, 1.22, .44, .22, 1.27, grey, .012); box(.18, .20, .95, .34, .206, 1.10, dark, .004); cyl((-.2, .20, 1.03), (-.2, .222, 1.03), .03, dark)
    CAMS['a'] = ((0, 6.0, 1.6), (0, -2, 1.25)); CAMS['b'] = ((-.6, 2.0, 1.6), (3.2, -1.6, 1.0)); CAMS['c'] = ((0, 3.0, 1.6), (1.2, 11, 1.4))
FGL = [(3.05, 4.55, 0, 2.4), (4.75, 9.70, .95, 2.65)]     # 운동치료실과 기능훈련실 사이의 문과 유리
def fglow(x, face):                           # 유리 너머 옆방의 밝기
    for a, b, c, d in FGL: o = light('AREA', (x - face * .10, (a + b) / 2, (c + d) / 2), 7 * (b - a), (1, .97, .92), (d - c, b - a)); o.rotation_euler = Vector((face, 0, 0)).to_track_quat('-Z', 'Y').to_euler()
def r_func():
    x0, x1, F, K = 14.56, 20.60, 9.94, 2.20
    floor(14.5, 20.7, 2.1, 10.0, plank); ceiling(x0, x1, K, F)
    wallrun('y', x0, K, F, 1, FGL); fglow(x0, 1); wallrun('x', F, x0, x1, -1); wallrun('x', K, x0, x1, 1)
    wins = [(2.9, 5.5), (6.4, 9.0)]
    wallrun('y', x1, K, F, -1, [(a, b, .95, 2.65) for a, b in wins])
    for a, b in wins: window('y', x1, -1, a, b, .95, 2.65, 2, .34, 105)
    sun((-.62, .34, -.62), 4.5)
    wains('y', x0, K + .01, 2.93, 1); wains('y', x0, 4.67, 9.73, 1, .92); wains('y', x1, K + .01, F - .01, -1, .90); wains('x', K, x0 + .02, x1 - .02, 1)
    slatwall(16.95, 20.55, F, -1, .95, 2.62); wains('x', F, x0 + .02, 16.95, -1)
    for y in (3.6, 6.0, 8.4): lamp(17.5, y, H, 2.6, .28, 7)
    for x in (18.0, 19.6): lamp(x, 9.45, H, .22, .22, 7)
    CAMS['a'] = ((14.9, 3.4, 1.6), (19.5, 8.0, .9)); CAMS['b'] = ((19.8, 8.6, 1.6), (15, 3.4, 1.0)); CAMS['c'] = ((16.0, 9.0, 1.6), (18.4, 2.4, .9)); CAMS['d'] = ((13.6, 6.6, 1.6), (18.6, 6.6, 1.0))
def r_exercise():
    x0, x1, F, K = 4.06, 14.44, 10.94, -3.14
    floor(3.9, 14.5, -3.3, 11.0, plank); ceiling(x0, x1, K, F)
    wallrun('y', x0, K, F, 1, [(3.6, 6.8, 0, 2.4)]); wallrun('y', x1, K, F, -1, FGL); fglow(x1, -1)
    wins = [(4.7, 7.3), (7.95, 10.55), (11.2, 13.8)]
    wallrun('x', F, x0, x1, -1, [(a, b, .95, 2.65) for a, b in wins]); wallrun('x', K, x0, x1, 1, [(4.3, 6.5, 0, 2.4)])
    for a, b in wins: window('x', F, -1, a, b, .95, 2.65, 2, .42, 120)
    sun((.26, -.74, -.62), 5.5)
    for i in range(3): slatwall(7.45 + i * 3.25, 7.80 + i * 3.25, F, -1, .95, 2.65) if i < 2 else None
    # 벽 허리까지 나무 판, 천장 가장자리 나무 띠
    wains('y', x1, K + .01, 2.93, -1); wains('y', x1, 4.67, 9.73, -1, .92); wains('y', x1, 9.75, F - .01, -1)
    for y0, y1 in ((K, 3.5), (6.9, F)):
        n = round((y1 - y0) / .84); k = (y1 - y0) / n
        for i in range(n): box(x0, y0 + i * k, .13, x0 + .022, y0 + (i + 1) * k - .008, 1.02, oak, .003, 2)
    for x in (5.4, 8.0, 10.6, 13.2):
        for y in (-1.6, 1.4, 4.6, 7.8): lamp(x, y, H, .30, 1.8, 6.2)
    for q in ((x0, F - .35, x1, F), (x0, K, x1, K + .35)): box(q[0], q[1], H - .16, q[2], q[3], H - .001, white, .006)
    for x in (6.7, 11.9): box(x - .2, 3.0, H - .014, x + .2, 3.4, H, grey, .004, 2)
    CAMS['a'] = ((5.0, 5.0, 1.6), (12.5, -1, 1.1)); CAMS['b'] = ((8.0, -2.4, 1.6), (9.5, 9, 1.1)); CAMS['c'] = ((9.5, 5.5, 1.6), (14.4, 6.2, 1.3))
def r_hydro():
    x0, x1, F, K = 4.06, 14.44, -3.46, -10.94
    P = (10.30 - 1.8, 10.30 + 1.8, -6.55 - 2.0, -6.55 + 2.0)
    floor(3.9, 14.5, -11.0, -3.3, tilef, [P]); ceiling(x0, x1, K, F)
    wallrun('y', x0, K, F, 1, m=tilew, guard=False); wallrun('x', F, x0, x1, -1, [(4.3, 6.5, 0, 2.4)], m=tilew, guard=False)
    wallrun('x', K, x0, x1, 1, m=tilew, guard=False); wins = [(-7.0, -4.5), (-10.4, -7.6)]
    wallrun('y', x1, K, F, -1, [(a, b, .80, 2.75) for a, b in wins], m=tilew, guard=False)
    for a, b in wins: window('y', x1, -1, a, b, .80, 2.75, 1, .35, 135)
    sun((-.78, .16, -.52), 5.5)
    with shell(1.0):                                # 허리 높이 파란 타일 띠
        box(x0, K, .90, x0 + .006, F, 1.20, tileb); box(x0, K, .90, x1, K + .006, 1.20, tileb); box(6.6, F - .006, .90, x1, F, 1.20, tileb)
    # 풀 둘레 넘침 배수 — 가는 줄무늬 그레이팅
    for q in ((P[0] - .22, P[2] - .22, P[1] + .22, P[2] - .04), (P[0] - .22, P[3] + .04, P[1] + .22, P[3] + .22), (P[0] - .22, P[2] - .04, P[0] - .04, P[3] + .04), (P[1] + .04, P[2] - .04, P[1] + .22, P[3] + .04)): box(q[0], q[1], .0, q[2], q[3], .006, white)
    # 나무 루버 천장과 간접등
    for i in range(22): box(P[0] - .5 + i * .22, -9.3, H - .13, P[0] - .43 + i * .22, -3.9, H - .02, walnut, .004, 2)
    for x, y in ((5.4, -4.6), (5.4, -7.2), (5.4, -9.6), (7.4, -4.6), (7.4, -9.6), (13.4, -4.6), (13.4, -9.6)): lamp(x, y, H, .6, .6, 9)
    for y in (-5.0, -6.6, -8.2): lamp(10.35, y, H - .135, 3.4, .10, 18)
    bench(6.9, K, 0, 3) if 0 else None
    cabinet(13.2, K + .0, 0, 2.0)
    CAMS['a'] = ((5.0, -3.9, 1.6), (11, -8, .7)); CAMS['b'] = ((13.8, -10.0, 1.6), (6.5, -5, .9))
def r_wing():
    x0, x1, F, K = -3.74, 15.84, -11.26, -18.34
    floor(-3.9, 15.9, -18.4, -11.05, plank); ceiling(x0, x1, K, F)
    wins = [(x - 1.15, x + 1.15) for x in (3.6, 7.1, 10.6, 14.1)]
    wallrun('x', K, x0, x1, 1, [(a, b, 1.56, 2.50) for a, b in wins]); wallrun('x', F, x0, x1, -1, [(-1.1, 1.1, 0, 2.4)])
    wallrun('y', x0, K, F, 1, [(-15.7, -13.9, 0, 2.4)]); wallrun('y', x1, K, F, -1, [(-16.2, -13.4, .95, 2.55)])
    for a, b in wins: window('x', K, 1, a, b, 1.56, 2.50, 1, .16, 62)
    window('y', x1, -1, -16.2, -13.4, .95, 2.55, 2, .30, 95); sun((-.52, .60, -.62), 5)
    soffit(1.85, x1, K, -15.95, edge=[('x', -15.95, 1.85, x1, 1), ('y', 1.85, K, -15.95, -1)]); soffit(1.85, x1, -13.60, F, edge=[('x', -13.60, 1.85, x1, -1), ('y', 1.85, -13.60, F, -1)])
    for x in (3.6, 7.1, 10.6, 14.1):
        headwall(x, K, 0, 2.3, mon=False, top=1.50); headwall(x, F, 180, 2.1); lamp(x, -17.0, 2.62, .55, .55, 8); lamp(x, -12.5, 2.62, .55, .55, 8)
    for x in (7.1, 10.6, 14.1, 3.6): table(x, -17.05, 90)
    for x in (7.1, 10.6): table(x, -12.55, -90)
    for x in (-2.0, 1.2, 4.4, 7.6, 10.8, 14.0): lamp(x, -14.78, H, 2.0, .28, 7)
    lamp(-2.6, -12.4, H, .6, .6, 8); lamp(-2.6, -17.2, H, .6, .6, 8); lamp(.4, -17.0, H, .6, .6, 8)
    slatwall(-1.55, 1.55, K, 1); slatwall(1.35, 1.75, F, -1, .12, H)
    cabinet(-2.75, K, 0, 1.6)
    for a, b in ((-18.32, -15.82), (-13.78, -11.28)):   # 도수치료실 쪽 벽의 나무 허리판
        for i in range(3): k = (b - a) / 3; box(x0, a + i * k, .13, x0 + .022, a + (i + 1) * k - .008, 1.02, oak, .003, 2)
    CAMS['a'] = ((0, -12.4, 1.6), (6.5, -17, 1.1)); CAMS['b'] = ((8.4, -14.6, 1.6), (15, -15, 1.2)); CAMS['c'] = ((5.3, -14.8, 1.6), (-1, -16.5, 1.4))
rubber = mat('rubber', '5a6166', 'noise', '4b5257', 90, .8); lane = mat('lane', '5c7486', 'noise', '516879', 90, .8); acou = mat('acou', '46607a', 'noise', '3d556d', 70, .8); acou2 = mat('acou2', 'a8b6bd', 'noise', '9cabb3', 70, .8)
def wains(ax, at, a, b, face, z1=1.02):       # 벽 아래 나무 판
    n = max(1, round((b - a) / .84)); k = (b - a) / n
    for i in range(n):
        q = sorted((at, at + face * .022)); u0, u1 = a + i * k, a + (i + 1) * k - .008
        box(*((u0, q[0], .13, u1, q[1], z1) if ax == 'x' else (q[0], u0, .13, q[1], u1, z1)), oak, .003, 2)
def r_lab():
    x0, x1, F, K = -14.84, -4.06, -11.26, -25.14
    gym = (-14.95, -8.0, -25.3, -20.95)            # 운동 구역만 고무 바닥
    floor(-14.95, -3.85, -25.3, -11.05, floorm, [gym]); floor(*gym, rubber); ceiling(x0, x1, K, F)
    wallrun('x', F, x0, x1, -1, [(-6.65, -4.85, 0, 2.4)]); wallrun('x', K, x0, x1, 1, [(-7.6, -5.6, 0, 2.4)])
    wins = [(-18.0, -15.4), (-14.8, -12.2), (-24.6, -21.6)]
    wallrun('y', x0, K, F, 1, [(a, b, .95, 2.65) for a, b in wins]); wallrun('y', x1, K, F, -1, [(-15.7, -13.9, 0, 2.4)])
    for a, b in wins: window('y', x0, 1, a, b, .95, 2.65, 2, .38, 120)
    sun((.74, -.22, -.60), 5.5)
    # 검사 구역 — 화면이 걸린 벽은 높은 나무 판, 천장은 나무 루버와 간접등
    wains('x', F, -14.8, -7.75, -1, 2.62); slatwall(-7.70, -6.95, F, -1)
    for i in range(30): box(-14.1 + i * .22, -17.2, H - .13, -14.03 + i * .22, -11.9, H - .02, walnut, .004, 2)
    for y in (-12.7, -14.5, -16.3): lamp(-10.9, y, H - .135, 6.0, .10, 15)
    # 근력 검사 구역 — 화면 둘레 나무 판
    wains('y', x0, -20.95, -18.25, 1, 2.62)
    wains('y', x0, -25.1, -21.0, 1, .92); wains('x', K, -14.8, -7.75, 1); wains('y', x1, -13.75, F - .02, -1)
    for x in (-13.0, -10.2, -7.4):
        for y in (-19.4, -23.0): lamp(x, y, H, .30, 1.8, 7)
    # 복도 쪽 — 낮은 천장 아래 붙박이장과 대기 의자
    soffit(-5.35, x1, K, -16.3, edge=[('y', -5.35, K, -16.3, -1), ('x', -16.3, -5.35, x1, 1)])
    cabinet(x1, -20.90, 90, 4.0, True); bench(x1 - .04, -17.30, 90, 3); slatwall(-18.35, -16.25, x1, -1, .12, 2.62, along='y')
    for y in (-18.0, -20.4, -22.8): lamp(-4.75, y, 2.62, .5, .5, 7)
    lamp(-5.8, -13.2, H, .6, .6, 8); wains('y', x1, -25.1, -23.0, -1)
    CAMS['a'] = ((-6.2, -12.6, 1.6), (-13, -19, 1.0)); CAMS['b'] = ((-8.2, -24.4, 1.6), (-10, -12, 1.3)); CAMS['c'] = ((-13.6, -18.6, 1.6), (-4.5, -19.5, 1.2))
def r_motion():
    x0, x1, F, K = -14.84, -4.06, -25.46, -32.34
    ln = (-14.95, -3.85, -30.75, -28.65)           # 보행로 둘레의 푸른 바닥
    floor(-14.95, -3.85, -32.45, -25.3, floorm, [ln]); floor(*ln, lane); ceiling(x0, x1, K, F)
    wallrun('x', F, x0, x1, -1, [(-7.6, -5.6, 0, 2.4)]); wallrun('x', K, x0, x1, 1); wallrun('y', x0, K, F, 1)
    wins = [(-31.5, -29.2), (-28.6, -26.3)]
    wallrun('y', x1, K, F, -1, [(a, b, .95, 2.65) for a, b in wins])
    for a, b in wins: window('y', x1, -1, a, b, .95, 2.65, 1, .55, 95)
    sun((-.72, .26, -.62), 4.5)
    wains('x', K, x0 + .02, x1 - .02, 1); wains('x', F, x0 + .02, -7.75, -1); wains('y', x1, K + .02, F - .02, -1, .88)
    # 소리를 먹는 천 패널 — 벽마다 높이를 맞춘다
    n = 9; k = (x1 - x0 - .3) / n
    for i in range(n): box(x0 + .15 + i * k, K, 1.12, x0 + .15 + (i + 1) * k - .03, K + .035, 2.86, (acou, acou2)[i % 3 == 1], .010, 3)
    for i in range(6): a = x0 + .15 + i * 1.16; box(a, F - .035, 1.12, a + 1.13, F, 2.86, (acou2, acou)[i % 3 == 1], .010, 3)
    slatwall(-32.30, -28.30, x0, 1, along='y'); wains('y', x0, -28.25, F - .02, 1, 2.86); cabinet(x0 + .022, -27.0, -90, 1.8)
    for x in (-12.7, -9.45, -6.2):
        for y in (-27.3, -29.7, -31.2)[:2]: lamp(x, y, H, 2.2, .26, 8)
    CAMS['a'] = ((-6.0, -26.0, 1.6), (-12.5, -30.5, 1.0)); CAMS['b'] = ((-13.6, -31.4, 1.6), (-5, -28, 1.2))
def r_corridor():                             # 도수치료실 복도
    x0, x1, F, K = -7.47, -4.06, 10.94, -10.94
    doors = sorted(-(z + .675) for z in (-8.55, -4.41, -.27, 3.87, 8.01))
    band = (-6.30, -5.20, K - .1, F + .1)      # 가운데 길은 나무 바닥
    floor(-7.70, -3.85, K - .1, F + .1, floorm, [band]); floor(*band, plank); ceiling(x0, x1, K, F)
    wallrun('y', x0, K, F, 1, [(y - .525, y + .525, 0, 2.12) for y in doors])
    wallrun('y', x1, K, F, -1, [(5.05, 6.75, 0, 2.4)])
    wallrun('x', K, x0, x1, 1, [(-6.65, -4.85, 0, 2.4)])
    wallrun('x', F, x0, x1, -1, [(-6.95, -4.55, .95, 2.65)]); window('x', F, -1, -6.95, -4.55, .95, 2.65, 1, .35, 130)
    sun((.13, -.80, -.42), 5)
    # 방문 옆 — 실명 사인이 붙는 높은 나무 판
    for y in doors: wains('y', x0, y - 1.72, y - .64, 1, 2.62)
    # 맞은편 — 낮은 나무 판과 길게 이어지는 손잡이, 대기 의자 두 곳 뒤의 나무 살
    for a, b in ((K + .02, -7.60), (-5.40, -.70), (1.50, 4.94), (6.86, F - .02)): wains('y', x1, a, b, -1)
    for a, b in ((-7.55, -5.45), (-.65, 1.45)): slatwall(a, b, x1, -1, .12, 2.62, along='y')
    bench(x1 - .04, -6.50, 90, 3); bench(x1 - .04, .40, 90, 3)
    # 천장 양옆은 낮추고 가운데로 간접등이 지나간다
    for a, b, e, f in ((x0, -6.55, -6.55, 1), (-4.95, x1, -4.95, -1)): soffit(a, b, K, F, 2.80, edge=[('y', e, K, F, f)])
    for i in range(6): lamp(-5.75, -9.1 + i * 3.64, H, .16, 2.9, 15)
    for y in doors: lamp(-7.02, y - 1.15, 2.80, .22, .22, 9)
    for y in (-6.50, .40, 5.9): lamp(-4.50, y, 2.80, .22, .22, 9)
    cabinet(x1, 9.35, 90, 2.4, True)
    CAMS['a'] = ((-5.7, 9.6, 1.6), (-5.75, -6, 1.45)); CAMS['b'] = ((-5.7, -9.4, 1.6), (-5.8, 6, 1.45)); CAMS['c'] = ((-6.6, 3.6, 1.6), (-4.4, -3.5, 1.2))
def r_sling():                                # 도수치료실 다섯 방에 똑같이 거는 슬링 — 벽 없이 빛만 받는다
    for x, y in ((-1.06, -.9), (-1.06, .9), (1.04, -.9), (1.04, .9)): light('AREA', (x, y, 2.72), 16, (1, .95, .87), (.6, .6))
    light('AREA', (0, 0, .2), 40, (1, .97, .92), (4, 4), (math.pi, 0, 0)); light('AREA', (-3, 0, 1.6), 30, (.88, .95, 1), (2.2, 1.3), (0, -math.pi / 2, 0))
    CAMS['a'] = ((2.6, 1.3, 1.6), (0, 0, 2.2)); CAMS['b'] = ((.3, .9, 1.5), (-.83, -1.95, 1.5))
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gear.py'), encoding='utf8').read(), 'gear.py', 'exec'))
globals()['r_' + A.room]()
if 'gear_' + A.room in globals(): globals()['gear_' + A.room]()          # 치료 장비 (tools/gear.py)
if A.cam: CAMS.clear(); CAMS.update({k: (tuple(v[:3]), tuple(v[3:])) for k, v in json.loads(A.cam).items()})
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = lin('cfe0ee'); wd.node_tree.nodes['Background'].inputs[1].default_value = .25

# ── 합치기: 껍데기 / 가구 ──
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
MS = [o for o in col.objects if o.type == 'MESH' and not o.get('x')]
NEW = [(o, bpy.data.meshes.new_from_object(o.evaluated_get(dg)), o.matrix_world.copy()) for o in MS]
for o, me, mw in NEW:
    o.modifiers.clear(); o.data = me; me.transform(mw); o.matrix_world = Matrix()
    w = me.attributes.new('w', 'FLOAT', 'POINT'); w.data.foreach_set('value', [o.get('w', 1.0)] * len(me.vertices))
SPLIT = [('Shell', A.shell, [o for o in MS if o.get('sh')]), ('Fit', A.size, [o for o in MS if not o.get('sh') and not o.get('g')]), ('Gear', A.gear, [o for o in MS if o.get('g')])]
SPLIT = [q for q in SPLIT if q[2]]
def join(L, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); r = bpy.context.object; r.name = name; return r
R = [join(L, n) for n, z, L in SPLIT]; SIZE = [z for n, z, L in SPLIT]
# 껍데기는 방 안쪽을 보는 면만 남긴다
bm = bmesh.new(); bm.from_mesh(R[0].data); bm.normal_update(); bb = {'electro': (-3.74, 3.74, -10.94, 10.94), 'exercise': (4.06, 14.44, -3.14, 10.94), 'hydro': (4.06, 14.44, -10.94, -3.46), 'func': (14.56, 20.60, 2.20, 9.94), 'wing': (-3.74, 15.84, -18.34, -11.26), 'lab': (-14.84, -4.06, -25.14, -11.26), 'motion': (-14.84, -4.06, -32.34, -25.46), 'corridor': (-7.47, -4.06, -10.94, 10.94)}.get(A.room)
def drop(f):
    c = f.calc_center_median(); n = f.normal
    if c.z < -.001: return True
    if n.z > .5 and c.z > 2.6: return True
    return c.x < bb[0] - .002 or c.x > bb[1] + .002 or c.y < bb[2] - .002 or c.y > bb[3] + .002 if abs(n.z) < .5 and c.z > .01 and (c.x < bb[0] - .04 or c.x > bb[1] + .04 or c.y < bb[2] - .04 or c.y > bb[3] + .04) else False
if bb: bmesh.ops.delete(bm, geom=[f for f in bm.faces if drop(f)], context='FACES'); bm.to_mesh(R[0].data)
bm.free()
if A.occ:
    d = json.load(open(A.occ)); v = np.array(d['p'], np.float32).reshape(-1, 3); c = np.array(d['c'], np.float32).reshape(-1, 3); n = len(v) // 3
    me = bpy.data.meshes.new('occ'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], np.arange(n * 3).reshape(-1, 3).tolist())
    q = (c * 12).round().astype(int); u, ix = np.unique(q, axis=0, return_inverse=True)
    for k in u: m = bpy.data.materials.new('occ'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*[min(.8, x / 12 + .02) for x in k], 1); me.materials.append(m)
    me.polygons.foreach_set('material_index', ix.ravel().astype(np.int32)); oc = bpy.data.objects.new('occ', me); col.objects.link(oc)
print('TRIS', [sum(len(p.vertices) - 2 for p in r.data.polygons) for r in R])
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.sample_clamp_indirect = 2.5; cy.samples = A.samples; cy.max_bounces = 6; cy.use_denoising = True
pr = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = t; pr.get_devices(); ds = [d for d in pr.devices if d.type == t]
        if ds:
            for d in pr.devices: d.use = d.type == t
            cy.device = 'GPU'; print('GPU', t); break
    except Exception as e: print('skip', t, e)
if A.preview:
    for m, s in ((lampm, 5), (skym, 1.6)): m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, 1, .97, 1); b.inputs['Emission Strength'].default_value = s
    for o in EXTRA: o.visible_diffuse = False; o.visible_shadow = False
    for k, (a, b) in CAMS.items():
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(cam); cam.location = a; cam.data.lens_unit = 'FOV'; cam.data.angle = 1.40
        cam.rotation_euler = (Vector(b) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
        sc.render.resolution_x, sc.render.resolution_y = 800, 500; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(A.preview).replace('.png', '-' + k + '.png'); bpy.ops.render.render(write_still=True)
    print('PREVIEW')
if not A.out: sys.exit()

for o in EXTRA: o.hide_render = True
def bake(r, size):
    for o in R: o.select_set(o == r)
    bpy.context.view_layer.objects.active = r; me = r.data
    for l in list(me.uv_layers): me.uv_layers.remove(l)
    me.uv_layers.new(name='UVMap')
    n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); w = np.empty(n, np.float32); me.attributes['w'].data.foreach_get('value', w)
    me.vertices.foreach_set('co', (co.reshape(-1, 3) * w[:, None]).ravel())      # 잠깐 줄였다 되돌려 면마다 그림 칸을 달리 준다
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0008, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0008); bpy.ops.object.mode_set(mode='OBJECT')
    me.vertices.foreach_set('co', co); me.update()
    img = bpy.data.images.new('bake', size, size, float_buffer=True)
    for m in me.materials: k = m.node_tree.nodes.new('ShaderNodeTexImage'); k.image = img; m.node_tree.nodes.active = k
    def grab(filt, spp):
        cy.samples = spp; bpy.ops.object.bake(type='DIFFUSE', pass_filter=filt, margin=4); q = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(q); return q.reshape(size, size, 4)[..., :3].copy()
    alb = grab({'COLOR'}, 4); L = grab({'DIRECT', 'INDIRECT'}, A.samples)
    def smooth(L, step, rng):
        g = np.log(L.mean(-1) + .02); acc = np.zeros_like(L); w = np.zeros(g.shape, np.float32)
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                s = (dy * step, dx * step); k = np.exp(-((np.roll(g, s, (0, 1)) - g) / rng) ** 2) * math.exp(-(dx * dx + dy * dy) / 4.0); acc += np.roll(L, s, (0, 1)) * k[..., None]; w += k
        return acc / w[..., None]
    for st, rg in ((1, .55), (2, .30), (4, .16), (1, .16)): L = smooth(L, st, rg)
    x = alb * L * np.float32(1.18); k = .60; x = np.where(x > k, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))), x)
    c = np.ones((size, size, 4), np.float32); c[..., :3] = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.clip(x, 1e-6, 1), 1 / 2.4) - .055)
    print('MEAN', r.name, float(c[..., :3][alb.mean(-1) > .01].mean()))
    o8 = bpy.data.images.new(r.name + 'Baked', size, size); o8.pixels.foreach_set(c.ravel()); o8.update()
    tmp = os.path.splitext(os.path.abspath(A.out))[0] + r.name + '.png'; o8.filepath_raw = tmp; o8.file_format = 'PNG'; o8.save(); return tmp
TM = [bake(r, z) for r, z in zip(R, SIZE)]
for r, tmp in zip(R, TM):
    fm = bpy.data.materials.new(r.name + 'Baked'); fm.use_nodes = True; tn = fm.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(tmp)
    fm.node_tree.links.new(tn.outputs[0], fm.node_tree.nodes['Principled BSDF'].inputs['Base Color']); r.data.materials.clear(); r.data.materials.append(fm)
    r.data.polygons.foreach_set('material_index', [0] * len(r.data.polygons)); r.data.attributes.remove(r.data.attributes['w'])
bpy.ops.object.select_all(action='DESELECT')
GROUP = [[o for o in EXTRA if o.name.startswith(g)] for g in ('lamp', 'sky')]   # 합치면 사라지는 물체가 생기므로 먼저 나눠 둔다
for L in GROUP:
    if not L: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.hide_render = False; o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); R.append(bpy.context.object)
bpy.ops.object.select_all(action='DESELECT')
for r in R: r.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A.out), export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=84, export_yup=True, export_normals=False)
for t in TM: os.remove(t)
print('EXPORTED', os.path.getsize(A.out))
