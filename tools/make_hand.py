# 1인칭 치료사 손 — 치료사 원본 모델(.glb)에서 오른손과 팔뚝만 떼어 촘촘하게 다듬는다.
#   blender --background --python tools/make_hand.py -- 원본.glb 결과.glb [미리보기.png]
# 왼손은 만들지 않는다. tools.js 가 이 손을 거울처럼 뒤집어 쓴다.
import bpy, bmesh, sys, os, tempfile
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A[0])
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
skin = max((o for o in bpy.data.objects if o.type == 'MESH' and any(m.material and 'PT_Skin' in m.material.name for m in o.material_slots)), key=lambda o: len(o.data.vertices))
for o in list(bpy.data.objects):
    if o not in (arm, skin): bpy.data.objects.remove(o)
arm.animation_data_clear()
names = {g.index: g.name for g in skin.vertex_groups}
keep = lambda n: 'RightHand' in n or 'RightForeArm' in n
hand = lambda n: 'RightHand' in n
bone = lambda s: next(b for b in arm.data.bones if b.name.endswith(s))
fore, wrist = bone('RightForeArm'), bone('RightHand')
inv = skin.matrix_world.inverted() @ arm.matrix_world
W, E = inv @ wrist.head_local, inv @ fore.head_local
axis = (E - W).normalized(); L = (E - W).length
bm = bmesh.new(); bm.from_mesh(skin.data); dl = bm.verts.layers.deform.active
def main(v):
    d = v[dl]; return names[max(d.keys(), key=lambda k: d[k])] if len(d) else ''
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(main(v)) or (v.co - W).dot(axis) > L * .97], context='VERTS')
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(skin.data); bm.free()
print('HAND verts', len(skin.data.vertices), 'forearm', round(L, 3))
# 피부 그림에서 손이 쓰는 부분만 잘라 낸다
mat = skin.material_slots[0].material
for sl in skin.material_slots:
    if 'PT_Skin' in sl.material.name: mat = sl.material
img = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
uv = skin.data.uv_layers.active.data
us, vs = [d.uv.x for d in uv], [d.uv.y for d in uv]
u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
print('HAND tex', img.size[:], 'uv', [round(x, 3) for x in (u0, u1, v0, v1)])
import numpy as np
w, h = img.size; px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
x0, x1, y0, y1 = int(u0 * w), min(w, int(u1 * w) + 1), int(v0 * h), min(h, int(v1 * h) + 1)
crop = px[y0:y1, x0:x1].copy()
used = np.zeros((y1 - y0, x1 - x0), bool)
for d in uv: used[min(y1 - y0 - 1, int(d.uv.y * h) - y0), min(x1 - x0 - 1, int(d.uv.x * w) - x0)] = True
tone = np.median(crop[used][:, :3], axis=0)
# 손등과 팔의 얼룩은 줄이고 손톱과 주름은 남긴다
crop[..., :3] = tone + (crop[..., :3] - tone) * .62
im = bpy.data.images.new('hand', x1 - x0, y1 - y0); im.pixels = crop.ravel().tolist()
s = min(1, 768 / max(im.size)); im.scale(max(1, int(im.size[0] * s)), max(1, int(im.size[1] * s)))
p = os.path.join(tempfile.gettempdir(), 'pt_hand.png'); im.filepath_raw = p; im.file_format = 'PNG'; im.save()
for d in uv: d.uv = ((d.uv.x * w - x0) / (x1 - x0), (d.uv.y * h - y0) / (y1 - y0))
def material(name, rough, tex=None, col=(1, 1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = col; m.use_backface_culling = True
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    return m
skin.data.materials.clear(); skin.data.materials.append(material('PT_Hand', .55, p))
for f in skin.data.polygons: f.material_index = 0
# 소매 — 팔뚝을 살짝 부풀린 통에 접은 단을 준다
def rings():
    n, m, out = 40, [(.30, .0), (.292, .0035), (.296, .0075), (.32, .0085), (.40, .0085), (.408, .0060), (.42, .0066), (.55, .0085), (.75, .0105), (.99, .013)], []
    s1 = axis.cross(Vector((0, 0, 1))).normalized(); s2 = axis.cross(s1).normalized()
    V = [v.co.copy() for v in skin.data.vertices]
    for t, off in m:
        c0 = W + axis * L * t; near = [v for v in V if abs((v - W).dot(axis) - L * t) < L * .07]
        c = sum(near, Vector()) / len(near); c = c - axis * (c - c0).dot(axis)
        r = [max((v - c).dot(d) for v in near) for d in (s1, -s1, s2, -s2)]
        ring = []
        for k in range(n):
            a = k / n * 6.283185; ca, sa = np.cos(a), np.sin(a)
            wob = .0012 * np.sin(a * 3 + t * 22) * min(1, max(0, (t - .42) * 6))
            ring.append(c + s1 * ca * ((r[0] if ca > 0 else r[1]) + off + wob) + s2 * sa * ((r[2] if sa > 0 else r[3]) + off + wob))
        out.append(ring)
    return out, n
R, n = rings()
me = bpy.data.meshes.new('sleeve'); vs_ = [v for r in R for v in r]
fs = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(R) - 1) for k in range(n)]
me.from_pydata(vs_, [], fs); me.update()
sl = bpy.data.objects.new('sleeve', me); bpy.context.collection.objects.link(sl)
b2 = bmesh.new(); b2.from_mesh(me); bmesh.ops.recalc_face_normals(b2, faces=b2.faces)
f = b2.faces[:][len(fs) // 2]; c = W + axis * (f.calc_center_median() - W).dot(axis)
if (f.calc_center_median() - c).dot(f.normal) < 0: bmesh.ops.reverse_faces(b2, faces=b2.faces)
b2.to_mesh(me); b2.free()
sm = material('PT_Sleeve', .9, None, (.035, .20, .23, 1)); sm.use_backface_culling = False; me.materials.append(sm)
sl.vertex_groups.new(name=fore.name).add(range(len(vs_)), 1, 'REPLACE')
sl.parent = skin.parent; sl.matrix_parent_inverse = skin.matrix_parent_inverse.copy(); sl.matrix_basis = skin.matrix_basis.copy(); print('HAND basis', skin.parent and skin.parent.name, [round(x, 3) for r in skin.matrix_basis for x in r]); md = sl.modifiers.new('a', 'ARMATURE'); md.object = arm
# 표면을 한 번 나누어 매끈하게 (뼈 가중치도 함께 나뉜다)
bpy.context.view_layer.objects.active = skin; skin.select_set(True)
if skin.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
q = skin.modifiers.new('s', 'SUBSURF'); q.levels = 1; bpy.ops.object.modifier_move_to_index(modifier='s', index=0); bpy.ops.object.modifier_apply(modifier='s')
for o in (skin, sl):
    for f in o.data.polygons: f.use_smooth = True
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for b in list(arm.data.edit_bones):
    if not keep(b.name): arm.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode='OBJECT')
for g in list(skin.vertex_groups):
    if not keep(g.name): skin.vertex_groups.remove(g)
bpy.ops.export_scene.gltf(filepath=A[1], export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_animations=False, export_morph=False)
print('HAND out', os.path.getsize(A[1]), 'verts', len(skin.data.vertices), 'bones', len(arm.data.bones))
