# pack_glb.py — 구운 방의 좌표를 16비트로 줄인다 (KHR_mesh_quantization, three.js 가 그대로 읽는다)
#   python tools/pack_glb.py in.glb out.glb        법선이 없는 정적 모델 전용. 위치 오차는 방 크기의 1/65000 (0.3mm)
import sys, json, struct
import numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); D = b[28 + n:]
A, V = j['accessors'], j['bufferViews']; out = bytearray(); views = []
def put(x, target=None, stride=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(x)}
    if target: v['target'] = target
    if stride: v['byteStride'] = stride
    out.extend(x); views.append(v); return len(views) - 1
raw = lambda i: D[V[i].get('byteOffset', 0):V[i].get('byteOffset', 0) + V[i]['byteLength']]
T = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def get(i):
    a = A[i]; w = W[a['type']]; assert not V[a['bufferView']].get('byteStride'); return np.frombuffer(raw(a['bufferView']), T[a['componentType']], a['count'] * w, a.get('byteOffset', 0)).reshape(-1, w)
acc = []
for node in j['nodes']:
    if 'mesh' not in node: continue
    assert not any(k in node for k in ('matrix', 'rotation', 'scale', 'translation')), node
    pr = j['meshes'][node['mesh']]['primitives']; assert len(pr) == 1; p = pr[0]; assert set(p['attributes']) == {'POSITION', 'TEXCOORD_0'}
    P = get(p['attributes']['POSITION']).astype('f8'); U = np.clip(get(p['attributes']['TEXCOORD_0']), 0, 1); I = get(p['indices']).ravel()
    lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; s = float((hi - lo).max() / 2) or 1.0
    q = np.round((P - c) / s * 32767).astype('<i2'); u = np.round(U * 65535).astype('<u2')
    # 같은 꼭짓점을 합치고, 캐시에 맞게 쓰이는 차례로 다시 세운다
    key = np.concatenate([q.view('<u2'), u], 1); K, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.ravel()[I]
    _, at = np.unique(I, return_index=True); order = I[np.sort(at)]; new = np.empty(len(K), 'i8'); new[order] = np.arange(len(order)); I = new[I]; q, u = q[first][order], u[first][order]
    tri = I.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; I = tri.ravel()
    pq = np.concatenate([q, np.zeros((len(q), 1), '<i2')], 1); t = '<u2' if len(q) < 65535 else '<u4'
    acc.append({'bufferView': put(pq.tobytes(), 34962, 8), 'componentType': 5122, 'normalized': True, 'count': len(q), 'type': 'VEC3', 'min': [int(x) for x in q.min(0)], 'max': [int(x) for x in q.max(0)]})
    acc.append({'bufferView': put(u.tobytes(), 34962), 'componentType': 5123, 'normalized': True, 'count': len(u), 'type': 'VEC2'})
    acc.append({'bufferView': put(I.astype(t).tobytes(), 34963), 'componentType': 5123 if t == '<u2' else 5125, 'count': len(I), 'type': 'SCALAR'})
    k = len(acc) - 3; p['attributes'] = {'POSITION': k, 'TEXCOORD_0': k + 1}; p['indices'] = k + 2; node['translation'] = [float(x) for x in c]; node['scale'] = [s, s, s]
    print(node.get('name'), 'tris', len(I) // 3, 'verts', len(q))
for i in j.get('images', []): i['bufferView'] = put(raw(i['bufferView']))
while len(out) % 4: out.append(0)
j['accessors'], j['bufferViews'], j['buffers'] = acc, views, [{'byteLength': len(out)}]
for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted(set(j.get(k, [])) | {'KHR_mesh_quantization'})
h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(out)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(out), 0x004E4942) + out)
print('PACKED', len(b), '->', 28 + len(h) + len(out))
