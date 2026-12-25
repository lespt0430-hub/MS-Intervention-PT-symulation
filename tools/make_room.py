# make_room.py — 도수치료실 견본 한 칸을 만들고 빛을 구워 .glb 로 내보낸다
#   blender --background --python tools/make_room.py -- --out assets/sample/room.glb [--size 4096] [--samples 96]
#
# 왜 굽는가: 실시간 조명으로는 가구 밑 그늘·벽 모서리의 어둠·벽에 번지는 창빛이
# 나오지 않아 모형처럼 보인다. 미리 계산해 그림 한 장으로 입히면 이 모든 것이
# 들어가고, 브라우저는 조명 계산 없이 그림만 붙이므로 오히려 가볍다.
#
# 좌표(블렌더): x = 창(0) → 문(L), y = 폭(0..W), z = 위. 단위 m.
import bpy, bmesh, math, os, sys, random, argparse
from mathutils import Vector, noise

a = argparse.ArgumentParser()
a.add_argument('--out', required=True); a.add_argument('--size', type=int, default=4096)
a.add_argument('--samples', type=int, default=96); a.add_argument('--preview', default='')
a.add_argument('--clinic', action='store_true')   # 큰 치료실에 끼워 넣는 방 — 더 길고, 복도 쪽은 게임이 짓는다
a = a.parse_args(sys.argv[sys.argv.index('--') + 1:])
random.seed(4)
L, W, H = (6.6, 3.9, 2.75) if a.clinic else (5.6, 4.5, 2.75)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

# ── 재질 ── (굽고 나면 색만 남으므로 무늬를 노드로 만든다)
MATS = {}
def mat(name, hexc, kind=None, hex2=None, scale=1.0, amt=.5):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n.get('Principled BSDF'); b.inputs['Base Color'].default_value = lin(hexc); b.inputs['Roughness'].default_value = .8
    if kind:
        geo = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); l.new(geo.outputs['Position'], mp.inputs['Vector'])
        mix = n.new('ShaderNodeMixRGB'); mix.inputs[1].default_value = lin(hexc); mix.inputs[2].default_value = lin(hex2 or hexc)
        ns = n.new('ShaderNodeTexNoise'); ns.inputs['Detail'].default_value = 6
        if kind == 'woodx': mp.inputs['Scale'].default_value = (1.2 * scale, 22 * scale, 22 * scale)
        elif kind == 'woodz': mp.inputs['Scale'].default_value = (22 * scale, 22 * scale, 1.2 * scale)
        else: mp.inputs['Scale'].default_value = (scale,) * 3
        ns.inputs['Scale'].default_value = 1.6
        l.new(mp.outputs['Vector'], ns.inputs['Vector'])
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .5 - amt * .4; r.color_ramp.elements[1].position = .5 + amt * .4
        l.new(ns.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], mix.inputs[0]); l.new(mix.outputs[0], b.inputs['Base Color'])
    MATS[name] = m; return m

# 흰색 일색이면 빛의 차이가 사라져 모형처럼 보인다 — 벽·천장·장·바닥의 밝기를 서로 벌린다
wall = mat('wall', 'd9d8d3', 'noise', 'd2d1cb', 3.0, .9); white = mat('white', 'e6e6e3'); ceil = mat('ceil', 'dcdcd9', 'noise', 'cfcfcc', 60, .5); panel = mat('panel', 'b9c0c4'); blue = mat('blue', '2f5f86')
oak = mat('oak', 'b58f66', 'woodz', '97734e', 1.0, .8); oakx = mat('oakx', 'b58f66', 'woodx', '97734e', 1.0, .8)
grey = mat('grey', '8e979c'); pad = mat('pad', '34506a', 'noise', '2c465e', 40, .8); steel = mat('steel', '9aa1a6'); dark = mat('dark', '26292d'); screen = mat('screen', '10202c'); ui1 = mat('ui1', '5cc3d6'); ui2 = mat('ui2', 'dbe9ef'); ui3 = mat('ui3', '7ccf9a')
linen = mat('linen', 'e9eae8'); curt = mat('curt', '9fb4bf', 'noise', '8fa6b2', 50, .7); towel = mat('towel', 'e4e5e2', 'noise', 'd3d5d2', 120, .8); towel2 = mat('towel2', 'a9bfcb', 'noise', '98b0bd', 120, .8); bone = mat('bone', 'ddd2b8'); disc = mat('disc', '6a9ab8'); red = mat('red', 'c23c3c'); yellow = mat('yellow', 'd2a832')
# 바닥 — 병원용 비닐 시트. 아주 잔 알갱이에 넓은 얼룩을 옅게 얹는다(굵으면 카펫처럼 보인다)
def floor_mat():
    m = bpy.data.materials.new('floor'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n.get('Principled BSDF'); g = n.new('ShaderNodeNewGeometry')
    def ramp(scale, c0, c1, lo, hi):
        ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = scale; ns.inputs['Detail'].default_value = 2; l.new(g.outputs['Position'], ns.inputs['Vector'])
        r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = lo; e[0].color = lin(c0); e[1].position = hi; e[1].color = lin(c1); l.new(ns.outputs['Fac'], r.inputs['Fac']); return r
    r1, r2 = ramp(230, '98958d', 'a3a098', .40, .60), ramp(1.6, 'eeeeee', 'ffffff', .35, .65)
    x = n.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(r1.outputs[0], x.inputs[1]); l.new(r2.outputs[0], x.inputs[2]); l.new(x.outputs[0], b.inputs['Base Color']); return m
floorm = floor_mat()

# ── 형태 ──
def obj(name, bm, m, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); col.objects.link(o)
    me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(x0, y0, z0, x1, y1, z1, m, r=0.0, seg=3, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if r: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=.5, affect='EDGES')
    o = obj(name, bm, m, bool(r))
    if r:
        md = o.modifiers.new('n', 'WEIGHTED_NORMAL'); md.keep_sharp = False
    return o

def cyl(p, q, r, m, r2=None, n=24, name='cyl'):
    p, q = Vector(p), Vector(q); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=(q - p).length)
    rot = (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4(); rot.translation = (p + q) / 2
    bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
    o = obj(name, bm, m, True); md = o.modifiers.new('e', 'EDGE_SPLIT'); md.split_angle = .7; return o

def cloth(name, nx, ny, fn, m, thick=.004):
    bm = bmesh.new(); V = [[bm.verts.new(fn(i / nx, j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    o = obj(name, bm, m, True); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = thick; return o

# 방 껍데기 — 창 구멍(y 1.15~3.35, z 0.95~2.25), 문 구멍(y 0.75~1.80, z 0~2.12)
T = .14; w0, w1, wz0, wz1 = (.85, 3.05, .95, 2.25) if a.clinic else (1.15, 3.35, .95, 2.25); d0, d1, dz = .75, 1.80, 2.12
box(-T, -T, -.1, L + T + (0 if a.clinic else 1.6), W + T, 0, floorm)
box(-T, -T, H, L + T, W + T, H + .1, ceil)
box(-T, -T, 0, L + T, 0, H, wall); box(-T, W, 0, L + T, W + T, H, wall)
for q in ((0, w0, 0, H), (w1, W, 0, H), (w0, w1, 0, wz0), (w0, w1, wz1, H)): box(-T, q[0], q[2], 0, q[1], q[3], wall)
for q in ((0, d0, 0, H), (d1, W, 0, H), (d0, d1, dz, H)): box(L, q[0], q[2], L + T, q[1], q[3], wall)
if not a.clinic: box(L + T + 1.6, -T, 0, L + T + 1.7, W + T, H, wall); box(L + T, -T, H, L + T + 1.7, W + T, H + .1, ceil)   # 복도
# 걸레받이는 바닥재를 말아 올린 병원식, 벽 보호대는 회색 띠
for x0, y0, x1, y1 in ((0, 0, L, .012), (0, W - .012, L, W), (0, 0, .012, W), (L - .012, 0, L, d0 - .06), (L - .012, d1 + .06, L, W)): box(x0, y0, 0, x1, y1, .12, grey, .004, 2)
box(0, 0, .80, L, .024, .94, panel, .010); box(3.05, W - .024, .80, L, W, .94, panel, .010)
# 창 — 흰 알루미늄 틀과 롤 블라인드
for y0, y1, z0, z1 in ((w0 - .04, w0, wz0 - .04, wz1 + .04), (w1, w1 + .04, wz0 - .04, wz1 + .04), (w0, w1, wz1, wz1 + .04)): box(-.08, y0, z0, .02, y1, z1, white, .004, 2)
box(-.10, w0 - .04, wz0 - .04, .05, w1 + .04, wz0, white, .008); box(-.09, (w0 + w1) / 2 - .02, wz0, -.05, (w0 + w1) / 2 + .02, wz1, white, .004, 2)
cyl((.055, w0 - .06, wz1 + .10), (.055, w1 + .06, wz1 + .10), .032, white); box(.050, w0 - .04, 1.86, .054, w1 + .04, wz1 + .10, panel); box(.044, w0 - .04, 1.84, .060, w1 + .04, 1.862, white, .004, 2)
# 미닫이 병실문 — 흰 문짝, 세로 창, 긴 손잡이
for y0, y1, z0, z1 in ((d0 - .06, d0, 0, dz + .06), (d1, d1 + .06, 0, dz + .06), (d0, d1, dz, dz + .06)): box(L - .02, y0, z0, L + T + .02, y1, z1, grey, .005, 2)
box(L - .055, d1 + .02, .01, L - .02, W - .85, dz, white, .006); box(L - .058, d1 + .26, .95, L - .050, d1 + .40, 1.85, disc); box(L - .05, d1 - .02, dz + .02, L, W - .80, dz + .12, grey, .008)
cyl((L - .10, d1 + .12, .75), (L - .10, d1 + .12, 1.45), .014, steel)
for z in (.80, 1.40): cyl((L - .10, d1 + .12, z), (L - .05, d1 + .12, z), .008, steel)
# 침대 둘레 커튼 — 천장 레일, 한쪽으로 걷어 둠
cq = W - 4.5; box(.75, 3.62 + cq, H - .03, 4.25, 3.65 + cq, H - .005, steel); box(4.22, 1.15 + cq, H - .03, 4.25, 3.65 + cq, H - .005, steel)
def fn(u, v): return (4.235 + .045 * math.sin(u * math.pi * 18) * (1.15 - .4 * v), 3.05 + cq + .52 * u, .32 + (H - .36) * v)
cloth('curtain', 150, 14, fn, curt, .003)

# 전동 치료대 — 세 마디 상판, 양쪽 기둥 받침, 발판 스위치
bx0, bx1, byc, bh = 1.45, 3.47, (1.95 if a.clinic else 2.25), .74; bw = .39
box(bx0 + .04, byc - bw + .04, bh - .145, bx1 - .04, byc + bw - .04, bh - .095, grey, .012)
for x0, x1 in ((bx0, bx0 + .52), (bx0 + .53, bx0 + 1.13), (bx0 + 1.14, bx1)): box(x0, byc - bw, bh - .095, x1, byc + bw, bh, pad, .030, 7)
box(bx0 + .22, byc - .29, .07, bx1 - .22, byc + .29, .13, white, .024, 5)
for x in (bx0 + .60, bx1 - .60):
    box(x - .13, byc - .15, .13, x + .13, byc + .15, .38, white, .030, 5); box(x - .10, byc - .12, .36, x + .10, byc + .12, bh - .14, grey, .018)
for x in (bx0 + .32, bx1 - .32):
    for y in (byc - .25, byc + .25): cyl((x, y - .016, .040), (x, y + .016, .040), .040, dark); cyl((x, y - .019, .040), (x, y + .019, .040), .016, steel)
for y in (byc - bw - .012, byc + bw + .012): cyl((bx0 + .62, y, bh - .12), (bx1 - .30, y, bh - .12), .010, steel)
box(2.10, byc - .56, .005, 2.50, byc - .42, .045, dark, .012); box(2.14, byc - .54, .045, 2.28, byc - .44, .052, blue, .004, 2); box(2.32, byc - .54, .045, 2.46, byc - .44, .052, grey, .004, 2)
box(bx1 - .70, byc - bw - .055, bh - .19, bx1 - .56, byc - bw - .03, bh - .09, dark, .008)
def sheet(u, v):   # 위생 시트 — 상판 위에만 얇게
    x = bx0 + .54 + (bx1 - bx0 - .56) * u; s = (v - .5) * 2; y = s * (bw - .03); return (x, byc + y, bh + .005 + .0022 * noise.noise(Vector((x * 6, y * 8, 1))))
cloth('sheet', 80, 30, sheet, linen, .002)

# 머리맡 의료 패널 — 벽 전체가 아니라 허리 높이 한 줄: 산소·흡인 단자, 콘센트, 호출 버튼
for i in range(5): box(.55 + i * .50, W - .020, .13, 1.045 + i * .50, W, 2.45, oak, .003, 2)
hx0, hx1 = .75, 2.95; hy = W - .075
box(hx0, hy, 1.20, hx1, W - .02, 1.48, panel, .012); box(hx0 + .02, hy - .004, 1.20, hx1 - .02, hy, 1.226, blue)
for i, c in enumerate((ui3, yellow, white)):
    x = hx0 + .16 + i * .15; cyl((x, hy - .022, 1.35), (x, hy, 1.35), .036, white, n=40); cyl((x, hy - .030, 1.35), (x, hy - .022, 1.35), .020, c, n=32)
for i in range(4):
    x = hx0 + .66 + i * .13; box(x, hy - .008, 1.30, x + .10, hy, 1.41, white, .006); cyl((x + .05, hy - .009, 1.355), (x + .05, hy - .0075, 1.355), .024, grey, n=32)
box(hx0 + 1.28, hy - .012, 1.29, hx0 + 1.40, hy, 1.42, white, .008); cyl((hx0 + 1.34, hy - .018, 1.355), (hx0 + 1.34, hy - .012, 1.355), .024, red, n=32)
# 벽 모니터 — 척추 영상과 관절각도 그래프
def plate(x0, z0, x1, z1, y, m): box(x0, y - .0015, z0, x1, y, z1, m)
mx0, mx1, mz0, mz1 = 1.28, 2.42, 1.60, 2.24; my = W - .095
box(1.70, my + .02, 1.80, 2.00, W, 2.04, grey); box(mx0, my, mz0, mx1, my + .035, mz1, dark, .010); plate(mx0 + .015, mz0 + .015, mx1 - .015, mz1 - .015, my - .0002, screen)
for i in range(9):   # 척추뼈
    z = mz0 + .08 + i * .055; xx = mx1 - .22 + .028 * math.sin(i * .75); box(xx - .032, my - .0045, z, xx + .032, my - .002, z + .040, ui2, .001, 1)
plate(mx0 + .05, mz1 - .085, mx0 + .46, mz1 - .055, my - .002, ui2)
for i in range(12):
    h = .06 + .22 * (.5 + .5 * math.sin(i * .62 - .6)); plate(mx0 + .06 + i * .052, mz0 + .07, mx0 + .095 + i * .052, mz0 + .07 + h, my - .002, ui1 if i % 4 else ui3)

# 흰 붙박이장과 세면대
cx0, cx1 = 3.05, 5.05; cy = W - .50
box(cx0, cy + .02, .10, cx1, W, .84, white, .006); box(cx0 + .02, cy + .06, 0, cx1 - .02, W, .10, dark); box(cx0 - .01, cy, .84, cx1 + .01, W, .875, grey, .007)
for i in range(4):
    x = cx0 + .006 + i * .498; box(x, cy + .002, .108, x + .490, cy + .02, .832, white, .004, 2); box(x + .10, cy - .010, .775, x + .39, cy + .002, .787, steel, .003, 2)
box(cx0, W - .34, 1.52, cx1, W, 2.22, white, .006)
for i in range(4): x = cx0 + .006 + i * .498; box(x, W - .358, 1.526, x + .490, W - .34, 2.214, white, .004, 2); box(x + .10, W - .364, 1.535, x + .39, W - .357, 1.545, steel, .002, 1)
box(4.40, cy + .08, .870, 4.88, W - .10, .882, white, .005); box(4.43, cy + .11, .876, 4.85, W - .13, .884, steel, .004)
cyl((4.64, W - .07, .875), (4.64, W - .07, 1.10), .013, steel); cyl((4.64, W - .07, 1.10), (4.64, W - .24, 1.07), .011, steel)
cyl((4.24, W - .16, .875), (4.24, W - .16, 1.01), .032, white); cyl((4.24, W - .16, 1.01), (4.24, W - .16, 1.06), .009, steel); box(4.20, W - .175, 1.05, 4.25, W - .145, 1.065, steel, .004, 2)
def stack(x, y, z, n, m0, m1, sx=.30, sy=.20):
    for i in range(n): j = random.uniform(-.004, .004); box(x - sx / 2 + j, y - sy / 2, z + i * .043, x + sx / 2 + j, y + sy / 2, z + i * .043 + .041, (m0, m1)[i % 2], .018, 5)
stack(3.36, W - .24, .877, 4, towel, towel2); box(3.62, W - .30, .877, 3.86, W - .19, .965, disc, .008); box(3.64, W - .28, .965, 3.84, W - .21, .969, white)
# 척추 모형 (교육용)
cyl((4.02, W - .22, .877), (4.02, W - .22, .897), .075, dark, n=40); cyl((4.02, W - .22, .89), (4.02, W - .22, 1.44), .005, steel)
for i in range(13):
    z = .93 + i * .037; s = 1.25 - i * .05; px = 4.02 + .020 * math.sin(i * .55); cyl((px, W - .235, z), (px, W - .235, z + .025), .024 * s, bone, n=20); cyl((px, W - .235, z + .025), (px, W - .235, z + .037), .022 * s, disc, n=20); box(px - .036 * s, W - .212, z + .006, px + .036 * s, W - .196, z + .018, bone, .004, 2); box(px - .005, W - .200, z - .004, px + .005, W - .165, z + .012, bone, .003, 1)
# 복합 치료기 카트 — 화면, 도자 거치대, 바구니, 바퀴
gx, gy = 4.72, .42
box(gx - .26, gy - .22, .09, gx + .26, gy + .22, .13, grey, .014)
for x in (gx - .22, gx + .22):
    for y in (gy - .18, gy + .18): cyl((x, y - .013, .036), (x, y + .013, .036), .036, dark)
for x in (gx - .225, gx + .225): box(x - .018, gy - .16, .13, x + .018, gy - .10, .90, steel, .008)
for z in (.46, .88): box(gx - .26, gy - .20, z, gx + .26, gy + .20, z + .022, white, .008)
box(gx - .20, gy - .14, .905, gx + .20, gy + .16, 1.09, white, .024, 5); box(gx - .19, gy - .16, 1.10, gx + .19, gy - .125, 1.38, dark, .012); box(gx - .175, gy - .124, 1.115, gx + .175, gy - .1225, 1.365, screen)
plate(gx - .15, 1.30, gx + .02, 1.33, gy - .1195, ui2)
for i in range(7): plate(gx - .15 + i * .042, 1.15, gx - .122 + i * .042, 1.16 + .05 * (1 + math.sin(i * .9)), gy - .1195, ui1)
for i in range(3): cyl((gx - .12 + i * .12, gy + .16, 1.0), (gx - .12 + i * .12, gy + .178, 1.0), .022, (blue, grey, grey)[i], n=32)
box(gx - .18, gy - .15, .482, gx + .18, gy + .15, .62, panel, .016)
# 안내 화면판, 손소독제, 스위치, 시계
box(2.30, 0, 1.30, 3.10, .022, 1.94, white, .006); box(2.33, .022, 1.33, 3.07, .0235, 1.91, linen)
plate(2.37, 1.83, 2.76, 1.875, .0255, blue)
for i in range(5): plate(2.37, 1.75 - i * .060, 2.70 - .05 * (i % 2), 1.765 - i * .060, .0255, grey)
cyl((2.90, .0235, 1.80), (2.90, .0265, 1.80), .042, disc, n=40); box(2.845, .0235, 1.52, 2.955, .0265, 1.745, disc, .001, 1); box(2.855, .0235, 1.38, 2.893, .0265, 1.53, disc); box(2.907, .0235, 1.38, 2.945, .0265, 1.53, disc)
box(L - .10, .40, 1.05, L, .52, 1.30, white, .014); box(L - .015, .60, 1.16, L, .68, 1.28, white, .004, 2)
cyl((.0, W - .40, 2.30), (.03, W - .40, 2.30), .15, white, n=64); cyl((.03, W - .40, 2.30), (.034, W - .40, 2.30), .012, dark); box(.030, W - .405, 2.30, .034, W - .395, 2.40, dark); box(.030, W - .47, 2.295, .034, W - .40, 2.305, dark)
# 보호자 의자와 치료사 의자
for x in (.50, .92):
    for y in (.32, .70): cyl((x, y, 0), (x, y, .43), .013, steel)
box(.46, .28, .42, .96, .76, .48, pad, .026, 6); box(.46, .26, .56, .96, .32, .90, pad, .026, 6)
for x in (.50, .92): cyl((x, .30, .40), (x, .285, .88), .013, steel)
sx, sy = 3.72, 1.02
cyl((sx, sy, .46), (sx, sy, .53), .17, pad, n=48).modifiers.new('b', 'BEVEL').width = .02
cyl((sx, sy, .12), (sx, sy, .46), .022, steel)
for i in range(5):
    an = i * 2 * math.pi / 5; e = (sx + math.cos(an) * .24, sy + math.sin(an) * .24, .075); cyl((sx, sy, .12), e, .017, steel, .012); cyl((e[0], e[1] - .012, .028), (e[0], e[1] + .012, .028), .028, dark)
# 매입 천장등과 천장 이음선, 환기구
LAMPS = [(1.40, 1.05), (1.40, 2.85), (3.50, 1.05), (3.50, 2.85), (5.60, 1.95)] if a.clinic else [(1.30, 1.25), (1.30, 3.25), (3.30, 1.25), (3.30, 3.25), (4.95, 2.25)]
for x, y in LAMPS:
    for q in ((x - .33, y - .33, x + .33, y - .30), (x - .33, y + .30, x + .33, y + .33), (x - .33, y - .30, x - .30, y + .30), (x + .30, y - .30, x + .33, y + .30)): box(q[0], q[1], H - .012, q[2], q[3], H, white)
box(2.15, 2.10, H - .012, 2.45, 2.40, H, grey, .004, 2)

# ── 빛 ──
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = lin('cfe0ee'); wd.node_tree.nodes['Background'].inputs[1].default_value = .7
def light(kind, loc, energy, color, size=None, rot=(0, 0, 0)):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = rot; col.objects.link(o)
    if kind == 'AREA': d.shape = 'RECTANGLE'; d.size, d.size_y = size
    return o
# 주인공은 창빛과 햇살이다. 천장등은 약하게 받쳐 주기만 해야 가구 밑과 구석에 그늘이 남는다.
light('AREA', (-.25, (w0 + w1) / 2, 1.6), 88, (.86, .94, 1), (2.1, 1.25), (0, -math.pi / 2, 0))
sun = light('SUN', (0, 0, 5), 7.5, (1, .90, .74)); sun.data.angle = .012; sun.rotation_euler = Vector((.80, .34, -.62)).to_track_quat('-Z', 'Y').to_euler()
for x, y in LAMPS: light('AREA', (x, y, H - .02), 7, (1, .95, .87), (.60, .60))
light('AREA', (L + .9, 2.2, H - .02), 16, (1, .95, .87), (.4, 3))

# ── 하나로 합치고 굽기 ──
meshes = [o for o in col.objects if o.type == 'MESH']
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
for o in meshes:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]; bpy.ops.object.join(); room = bpy.context.object; room.name = 'Room'
# 방 밖을 향한 면은 보이지 않으므로 버린다 — 그림 칸을 아낀다
bm = bmesh.new(); bm.from_mesh(room.data)
E = .002
out = [f for f in bm.faces if (all(v.co.x < -T + E for v in f.verts) or all(v.co.y < -T + E for v in f.verts) or all(v.co.y > W + T - E for v in f.verts) or all(v.co.z > H + .1 - E for v in f.verts) or all(v.co.z < -.05 for v in f.verts))]
if a.clinic: out += [f for f in bm.faces if f not in out and all(v.co.x > L + T - E for v in f.verts)]   # 복도 쪽 벽면은 게임이 칠한다
bmesh.ops.delete(bm, geom=out, context='FACES'); bm.to_mesh(room.data); bm.free()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0008, area_weight=0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0008); bpy.ops.object.mode_set(mode='OBJECT')
print('TRIS', sum(len(p.vertices) - 2 for p in room.data.polygons))
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = a.samples; cy.max_bounces = 6; cy.use_denoising = True
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            pr.compute_device_type = t; pr.get_devices(); ds = [d for d in pr.devices if d.type == t]
            if ds:
                for d in pr.devices: d.use = d.type == t
                cy.device = 'GPU'; print('GPU', t, ds[0].name); break
        except Exception as e: print('skip', t, e)
except Exception as e: print('CPU', e)
if a.preview:
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(cam); cam.location = (L - .25, .95, 1.6); cam.data.lens_unit = 'FOV'; cam.data.angle = 1.35
    cam.rotation_euler = (Vector((1.6, 2.6, .95)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 1120, 720; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = os.path.abspath(a.preview); bpy.ops.render.render(write_still=True); print('PREVIEW'); 
    if a.size == 0: sys.exit()
img = bpy.data.images.new('bake', a.size, a.size, float_buffer=True)
for m in room.data.materials:
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
import numpy as np
def grab(filt, spp):
    cy.samples = spp; bpy.ops.object.bake(type='DIFFUSE', pass_filter=filt, margin=4)
    q = np.empty(a.size * a.size * 4, np.float32); img.pixels.foreach_get(q); return q.reshape(a.size, a.size, 4)[..., :3].copy()
# 빛과 색을 따로 구워 빛에서만 잡티를 지운다. 색 무늬(나뭇결·천)는 선명하게 남는다.
albedo = grab({'COLOR'}, 4); light_ = grab({'DIRECT', 'INDIRECT'}, a.samples)
def smooth(L, step, rng):
    g = np.log(L.mean(-1) + .02); acc = np.zeros_like(L); w = np.zeros(g.shape, np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            s = (dy * step, dx * step); k = np.exp(-((np.roll(g, s, (0, 1)) - g) / rng) ** 2) * math.exp(-(dx * dx + dy * dy) / 4.0)
            acc += np.roll(L, s, (0, 1)) * k[..., None]; w += k
    return acc / w[..., None]
for st, rg in ((1, .55), (2, .30), (4, .16), (1, .16)): light_ = smooth(light_, st, rg)
# 밝기 눌러 담기 — 창가가 하얗게 타지 않게 어깨를 둥글리고, 나무 바닥에서 번진 주황기를 던다
x = albedo * light_ * np.float32(1.18); g = x.mean(-1, keepdims=True); x = np.clip(g + (x - g) * 1.02, 0, None)
k = .60; x = np.where(x > k, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))), x)
c = np.ones((a.size, a.size, 4), np.float32); c[..., :3] = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.clip(x, 1e-6, 1), 1 / 2.4) - .055)
o8 = bpy.data.images.new('RoomBaked', a.size, a.size); o8.pixels.foreach_set(c.ravel()); o8.update()
tmp = os.path.splitext(os.path.abspath(a.out))[0] + '.png'; os.makedirs(os.path.dirname(tmp), exist_ok=True)
o8.filepath_raw = tmp; o8.file_format = 'PNG'; o8.save()
fm = bpy.data.materials.new('RoomBaked'); fm.use_nodes = True; tn = fm.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(tmp)
fm.node_tree.links.new(tn.outputs[0], fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
room.data.materials.clear(); room.data.materials.append(fm)
for p in room.data.polygons: p.material_index = 0
bpy.ops.object.select_all(action='DESELECT'); room.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(a.out), export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=86, export_yup=True)
os.remove(tmp); print('EXPORTED', os.path.getsize(a.out))
