"""인물 파일을 웹용으로 줄인다.
   사용: python -I tools/pack_people.py <gltfpack cli.js> <원본 glb> <나갈 glb>
   1) gltfpack 으로 삼각형을 절반쯤 덜고 좌표를 압축한다 (뼈·재질 이름은 지킨다)
   2) 여러 사람이 똑같이 쓰는 그림은 humans/tex/ 에 한 번만 둔다. 나머지 그림은 webp 로 담는다"""
import sys, json, struct, io, os, hashlib, subprocess
from PIL import Image
cli, src, dst = sys.argv[1:4]

tmp = dst + '.tmp.glb'
subprocess.run(['node', cli, '-i', src, '-o', tmp, '-kn', '-km', '-si', '0.48'], check=True)
def load(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]
j, B = load(tmp); os.remove(tmp)
tex = os.path.join(os.path.dirname(os.path.abspath(dst)), 'tex'); os.makedirs(tex, exist_ok=True)
mats = {}
for m in j['materials']:
    p = m.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in p: mats[j['textures'][p['baseColorTexture']['index']]['source']] = m['name']
    if 'normalTexture' in m: mats[j['textures'][m['normalTexture']['index']]['source']] = m['name'] + 'N'
imgs = {im['bufferView']: (i, im) for i, im in enumerate(j.get('images', []))}
new, remap, out = [], {}, bytearray()
for i, v in enumerate(j['bufferViews']):
    o = v.get('byteOffset', 0); d = B[o:o + v['byteLength']]
    if i in imgs:
        k, im = imgs[i]; pic = Image.open(io.BytesIO(d)); f = io.BytesIO()
        kind = mats.get(k, '')
        pic = pic.convert('RGBA' if pic.mode in ('RGBA', 'LA', 'P') else 'RGB'); pic.save(f, 'WEBP', quality=90 if kind == 'Eye' else 84, method=6)
        d = f.getvalue(); im['mimeType'] = 'image/webp'
        if kind is not None:
            h = hashlib.sha1(pic.tobytes()).hexdigest()[:12]; name = h + '.webp'; q = os.path.join(tex, name)
            if not os.path.exists(q): open(q, 'wb').write(d)
            del im['bufferView'], im['mimeType']; im['uri'] = 'tex/' + name
            for t in j['textures']:
                if t.get('source') == k: t['name'] = 'shared:' + h
            continue
    while len(out) % 4: out.append(0)
    remap[i] = len(new); v = dict(v, byteOffset=len(out), byteLength=len(d)); out += d; new.append(v)
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('bufferView'), int): o['bufferView'] = remap[o['bufferView']]
        for x in o.values(): walk(x)
    elif isinstance(o, list):
        for x in o: walk(x)
walk({k: v for k, v in j.items() if k != 'bufferViews'}); j['bufferViews'] = new
while len(out) % 4: out.append(0)
j['buffers'] = [{'byteLength': len(out)}]
J = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
open(dst, 'wb').write(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(J) + len(out), len(J), b'JSON') + J + struct.pack('<I4s', len(out), b'BIN\0') + out)
print(os.path.basename(dst), os.path.getsize(src), '->', os.path.getsize(dst))
