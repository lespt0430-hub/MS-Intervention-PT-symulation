// humans.js — 리깅된 인체 모델(.glb)을 불러와 자세를 입힌다
//
// 기존 buildPatientFigure(game.js)는 캡슐·구를 조립해 사람을 만들고, 자세는
// 각 마디를 직접 배치해 냈다. 여기서는 MakeHuman으로 만든 .glb 한 벌을
// 불러와 뼈를 돌려 같은 자세를 만든다.
//
//   왜 바꾸는가 — 1인당 메시 33개 → 5개. 저사양 PC에서 먼저 막히는 것은
//   삼각형이 아니라 드로우콜이라, 인물 24명이면 드로우콜이 700개 넘게 줄어든다.
//   (측정값은 test/probe-figure-cost.mjs · test/probe-crowd.mjs 참고)
//
// 배치 규약은 buildPatientFigure 와 똑같이 맞춘다. 호출부(rooms/*.js)를
// 고치지 않아도 되도록:
//   - 누운 사람: 원점이 베개, 발끝이 +z, 등이 y=0 에 닿는다
//   - 선 사람 : 원점이 발바닥, y=0 이 바닥
//
// 담요·목베개·얼음팩 같은 질환별 소품은 사람이 아니라 침대 위의 물건이라
// game.js 의 buildPatientProps 를 그대로 불러 쓴다 (인형과 공용).
//
// 모델을 못 불러오면 예전 인형으로 되돌아간다. 수업 중에 3D가 통째로
// 안 뜨는 것보다는 인형이라도 나오는 편이 낫다.

const HUMANS = {
  enabled: true,      // false 면 전부 예전 인형으로
  models: {},         // id -> THREE.Group (원본, 복제해서 쓴다)
  loaded: false,
  missing: [],
};

// 환자 서른여섯 명과 치료사 네 명 — 모두 tools/make_person.py 로 만든 한국인 모델이다.
// 원본은 tools/pack_people.py 로 줄여 두었고, 여럿이 함께 쓰는 그림은 humans/tex/ 에 한 벌만 있다.
HUMANS.STAFF = ['staff_km', 'staff_kf', 'staff_km2', 'staff_kf2'];
HUMANS.ALIAS = {};                                  // 환자 id → 모델 id. p33~p36 은 이름이 같다
for (let i = 1; i <= 32; i++) HUMANS.ALIAS['p' + i] = 'k' + i;
HUMANS.IDS = Object.values(HUMANS.ALIAS).concat(['p33', 'p34', 'p35', 'p36'], HUMANS.STAFF);
HUMANS.NEW = new Set(HUMANS.IDS);                   // 옷·머리색이 파일에 들어 있고 뼈의 축이 다르다

// 피부톤 — 원본 그림마다 밝기가 크게 달라(그을린 사람, 지나치게 흰 사람) 한국인 평균 살색 쪽으로 7할쯤 당긴다.
// 남은 3할이 사람마다의 차이로 남는다.
HUMANS.skinTone = function (mat) {
  const im = mat.map && mat.map.image, want = [0.62, 0.40, 0.295];      // 선형 값
  if (!im) { mat.color.setRGB(0.90, 0.84, 0.80); return; }
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, s = [0, 0, 0]; let n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i] < 70 || d[i + 3] < 200) continue; n++; for (let k = 0; k < 3; k++) s[k] += Math.pow(d[i + k] / 255, 2.2); }
  if (!n) return;
  const f = want.map((w, k) => Math.max(0.55, Math.min(1.8, Math.pow(w / (s[k] / n), 0.7)))); mat.color.setRGB(f[0], f[1], f[2]);
};
// 팔을 내리면 헐렁한 소매가 어깨 위로 불룩 솟는다. 위팔뼈에서 멀리 떨어진 천을 팔 쪽으로 당겨 둔다.
HUMANS.slimSleeve = function (o) {
  const sk = o.skeleton, geo = o.geometry; if (!sk || geo.userData.slim) return; geo.userData.slim = true;
  const P = geo.attributes.position, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, v = new THREE.Vector3(), q = new THREE.Vector3();
  sk.bones.forEach((b, k) => {
    if (!/(Right|Left)Arm$/.test(b.name)) return;
    const c = b.children.find((x) => /ForeArm/.test(x.name)); if (!c) return;
    const M = sk.boneInverses[k].clone().multiply(o.bindMatrix), inv = M.clone().invert(), len = c.position.length(), ax = c.position.clone().normalize(), cap = len * 0.215;
    for (let i = 0; i < P.count; i++) {
      let w = 0; for (let n = 0; n < 4; n++) if (I.getComponent(i, n) === k) w += W.getComponent(i, n);
      if (w < 0.15) continue;
      v.fromBufferAttribute(P, i).applyMatrix4(M); const t = v.dot(ax); q.copy(v).addScaledVector(ax, -t); const r = q.length();
      if (r <= cap) continue;
      const f = Math.min(1, (w - 0.15) / 0.45), nr = r + (cap + (r - cap) * 0.30 - r) * f;
      v.copy(ax).multiplyScalar(t).addScaledVector(q, nr / r).applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z);
    }
  });
  P.needsUpdate = true;
};
// 윗옷 자락에 가려지는 바지 윗부분을 잘라 낸다. 남겨 두면 허리를 굽힐 때마다 윗옷을 뚫고 나온다.
HUMANS.trimPants = function (root, staff) {
  const find = (re) => { let m = null; root.traverse((o) => { if (o.isSkinnedMesh && re.test(o.material.name)) m = o; }); return m; };
  const top = find(/GarmentTop/), pants = find(/GarmentPants/); if (!top || !pants || !pants.geometry.index) return;
  // 골반을 기준으로 한 꼭짓점의 높이와 둘레 방향(16칸)
  const frame = (o) => {
    const k = o.skeleton.bones.findIndex((b) => /Hips$/.test(b.name)), up = o.skeleton.bones[k].children.find((b) => /Spine$/.test(b.name)).position.clone().normalize();
    const e = Math.abs(up.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), a = e.addScaledVector(up, -e.dot(up)).normalize(), b = up.clone().cross(a);
    const M = o.skeleton.boneInverses[k].clone().multiply(o.bindMatrix), v = new THREE.Vector3(), p = o.geometry.attributes.position, h = new Float32Array(p.count), s = new Uint8Array(p.count);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); h[i] = v.dot(up); s[i] = Math.floor((Math.atan2(v.dot(b), v.dot(a)) / Math.PI + 1) * 8) & 15; }
    return { up, M, p, h, s };
  };
  const T = frame(top), Q = frame(pants), a = Array.from(T.h).sort((x, y) => x - y), hem = a[Math.floor(a.length * 0.03)], len = a[a.length - 1] - a[0], ix = pants.geometry.index.array, keep = [];
  // 자락은 앞뒤 높이가 달라 둘레 방향마다 따로 잰다
  const low = new Array(16).fill(Infinity); T.h.forEach((h, i) => { low[T.s[i]] = Math.min(low[T.s[i]], h); });
  const at = (k) => { const m = Math.max(low[(k + 15) & 15], low[k], low[(k + 1) & 15]); return m < hem + len * 0.10 ? m : hem; }, cut = hem + len * (staff ? 0.015 : 0.05), v = new THREE.Vector3(), inv = Q.M.clone().invert();
  for (let i = 0; i < ix.length; i += 3) if (Math.min(Q.h[ix[i]], Q.h[ix[i + 1]], Q.h[ix[i + 2]]) < cut) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  // 자락에 덮이는 띠는 몸 안쪽으로 밀어 넣는다
  for (let i = 0; i < Q.p.count; i++) {
    const f = Math.min(1, Math.max(0, (Q.h[i] - at(Q.s[i]) - len * 0.006) / (len * 0.03))); if (!f) continue;
    v.fromBufferAttribute(Q.p, i).applyMatrix4(Q.M); const y = v.dot(Q.up); v.addScaledVector(Q.up, -y).multiplyScalar(1 - 0.13 * f).addScaledVector(Q.up, y).applyMatrix4(inv); Q.p.setXYZ(i, v.x, v.y, v.z);
  }
  Q.p.needsUpdate = true;
  if (keep.length > ix.length * 0.6) pants.geometry.setIndex(keep);
};
// 윗옷에 완전히 덮이는 살은 그리지 않는다. 팔을 들 때 소매를 뚫고 나오던 살이 없어지고 그릴 면도 줄어든다.
HUMANS.isMan = (id) => /^staff_km/.test(id) || PATIENTS.some((p) => p.sex === '남' && (HUMANS.ALIAS[p.id] || p.id) === id);
HUMANS.trimSkin = function (root) {
  const find = (re) => { let m = null; root.traverse((o) => { if (o.isSkinnedMesh && re.test(o.material.name)) m = o; }); return m; };
  const top = find(/GarmentTop/), skin = find(/PT_Skin/); if (!top || !skin || !top.geometry.index || !skin.geometry.index) return 0;
  const points = (o) => {
    const k = o.skeleton.bones.findIndex((b) => /Hips$/.test(b.name)), M = o.skeleton.boneInverses[k].clone().multiply(o.bindMatrix), v = new THREE.Vector3(), p = o.geometry.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(a, i * 3);
    return a;
  };
  const T = points(top), B = points(skin), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < T.length; i++) { const c = i % 3; lo[c] = Math.min(lo[c], T[i]); hi[c] = Math.max(hi[c], T[i]); }
  const R = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 0.055, key = (x, y, z) => ((x + 50000) * 1e5 + y + 50000) * 1e5 + z + 50000;
  // 옷의 열린 가장자리(목둘레·소매 끝·자락) — 이음새는 같은 자리의 점을 하나로 묶어 가려낸다
  const id = new Map(), w = new Int32Array(T.length / 3), E = new Map(), ti = top.geometry.index.array;
  for (let i = 0; i < w.length; i++) { const k = key(Math.round(T[i * 3] / R * 80), Math.round(T[i * 3 + 1] / R * 80), Math.round(T[i * 3 + 2] / R * 80)); if (!id.has(k)) id.set(k, i); w[i] = id.get(k); }
  for (let i = 0; i < ti.length; i += 3) for (let e = 0; e < 3; e++) { const a = w[ti[i + e]], b = w[ti[i + (e + 1) % 3]]; if (a === b) continue; const k = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(k, (E.get(k) || 0) + 1); }
  const edge = new Set(); E.forEach((n, k) => { if (n === 1) { edge.add(Math.floor(k / 1e6)); edge.add(k % 1e6); } });
  const cells = new Map(), cell = (a, i) => [0, 1, 2].map((c) => Math.floor(a[i * 3 + c] / R));
  id.forEach((i) => { const k = key(...cell(T, i)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); });
  const hidden = new Uint8Array(B.length / 3);
  for (let i = 0; i < hidden.length; i++) {
    const [x, y, z] = cell(B, i); let cover = false, open = false;
    for (let a = -1; a < 2 && !open; a++) for (let b = -1; b < 2 && !open; b++) for (let c = -1; c < 2 && !open; c++) {
      const L = cells.get(key(x + a, y + b, z + c)); if (!L) continue;
      for (const j of L) { const d = Math.hypot(T[j * 3] - B[i * 3], T[j * 3 + 1] - B[i * 3 + 1], T[j * 3 + 2] - B[i * 3 + 2]); if (d < R) { cover = true; if (edge.has(j)) { open = true; break; } } }
    }
    hidden[i] = cover && !open ? 1 : 0;
  }
  const ix = skin.geometry.index.array, keep = [];
  for (let i = 0; i < ix.length; i += 3) if (!(hidden[ix[i]] && hidden[ix[i + 1]] && hidden[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  if (keep.length > ix.length * 0.3) skin.geometry.setIndex(keep);
  return (ix.length - keep.length) / 3;
};
// 여성 치료사의 이름표가 가슴 아래에 걸려 옆구리의 흰 조각처럼 보였다. 가슴 위쪽 옷 면에 맞춰 올려 붙인다.
HUMANS.liftBadge = function (root) {
  const find = (re) => { let m = null; root.traverse((o) => { if (o.isSkinnedMesh && re.test(o.material.name)) m = o; }); return m; };
  const top = find(/GarmentTop/), tag = find(/Badge/); if (!top || !tag) return;
  const frame = (o) => { const k = o.skeleton.bones.findIndex((b) => /Hips$/.test(b.name)); return { k, M: o.skeleton.boneInverses[k].clone().multiply(o.bindMatrix), p: o.geometry.attributes.position }; };
  const read = (f) => Array.from({ length: f.p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(f.p, i).applyMatrix4(f.M));
  const T = frame(top), G = frame(tag), cloth = read(T), q = read(G), up = top.skeleton.bones[T.k].children.find((b) => /Spine$/.test(b.name)).position.clone().normalize();
  const mid = q.reduce((c, v) => c.add(v), new THREE.Vector3()).multiplyScalar(1 / q.length), h = cloth.map((v) => v.dot(up)), len = Math.max(...h) - Math.min(...h);
  // 앞쪽 = 옷 중심에서 이름표를 향하는 수평 방향 가운데 몸의 좌우 성분을 뺀 것
  const side = q.map((v) => v.clone().sub(mid)).map((v) => v.addScaledVector(up, -v.dot(up))).sort((a, b) => b.length() - a.length())[0].normalize(), front = side.clone().cross(up).normalize();
  if (front.dot(mid.clone().sub(cloth.reduce((c, v) => c.add(v), new THREE.Vector3()).multiplyScalar(1 / cloth.length))) < 0) front.negate();
  const lift = Math.max(...h) - len * 0.27 - mid.dot(up), inv = G.M.clone().invert();
  const depth = (s, u) => { let w = 0, d = 0; cloth.forEach((v) => { const f = v.dot(front); if (f < mid.dot(front) - len * 0.25) return; const r = Math.hypot(v.dot(side) - s, v.dot(up) - u), k = Math.exp(-r * r / (len * len * 0.0022)); w += k; d += k * f; }); return d / w; };
  q.forEach((v, i) => {
    const s = v.dot(side), u = v.dot(up) + lift, d = depth(mid.dot(side), u) + len * 0.030 + (depth(s, u) - depth(mid.dot(side), u)) * 0.8;
    v.set(0, 0, 0).addScaledVector(side, s).addScaledVector(up, u).addScaledVector(front, d).applyMatrix4(inv); G.p.setXYZ(i, v.x, v.y, v.z);
  });
  G.p.needsUpdate = true; tag.geometry.computeVertexNormals();
};
// 몸의 굴곡을 따라 흘러내리는 담요. 몸 꼭짓점의 높이를 격자로 떠서 천처럼 고르게 편다.
HUMANS.drape = function (out, model) {
  out.updateMatrixWorld(true);
  const inv = out.matrixWorld.clone().invert(), v = new THREE.Vector3(), X0 = -0.43, S = 0.03, NX = 30, body = []; let zMax = 0, hip = 0;
  model.traverse((o) => {
    if (!o.isSkinnedMesh || !/GarmentPants|Shoes/.test(o.material.name)) return;
    o.skeleton.update(); const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); body.push(v.x, v.y, v.z); zMax = Math.max(zMax, v.z); }
    const h = o.skeleton.bones.find((b) => /Hips$/.test(b.name)); if (h) hip = h.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).z;
  });
  const Z0 = hip + 0.05, NZ = Math.ceil((Math.min(zMax, hip + 1.05) + 0.05 - Z0) / S), H = new Float32Array((NX + 1) * (NZ + 1));
  for (let n = 0; n < body.length; n += 3) { const i = Math.round((body[n] - X0) / S), j = Math.round((body[n + 2] - Z0) / S); if (i < 0 || j < 0 || i > NX || j > NZ) continue; const k = j * (NX + 1) + i; H[k] = Math.max(H[k], body[n + 1]); }
  const at = (a, i, j) => a[Math.min(NZ, Math.max(0, j)) * (NX + 1) + Math.min(NX, Math.max(0, i))], raw = H.slice();
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { let m = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) m = Math.max(m, at(raw, i + a, j + b)); H[j * (NX + 1) + i] = m; }
  const top = H.slice();
  for (let r = 0; r < 9; r++) { const A = H.slice(); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i; H[k] = Math.max(top[k], (at(A, i - 1, j) + at(A, i + 1, j) + at(A, i, j - 1) + at(A, i, j + 1) + at(A, i, j) * 2) / 6); } }
  const g = new THREE.PlaneGeometry(NX * S, NZ * S, NX, NZ), p = g.attributes.position;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, e = Math.abs(i / NX - 0.5) * 2, fold = Math.sin(j * 0.55 + i * 0.35) * 0.005 + Math.sin(i * 1.1 - j * 0.2) * 0.004; p.setXYZ(k, X0 + i * S, H[k] + 0.016 + fold - Math.max(0, e - 0.90) * 0.55, Z0 + j * S); }
  g.computeVertexNormals();
  const cloth = KIT.cache('blanketCloth', () => { const m = KIT.std(0x9fb4c4, { roughness: 0.97, envMapIntensity: 0.45 }).clone(); m.side = THREE.DoubleSide; m.bumpMap = HUMANS.surfaceMap('fabric'); m.bumpScale = 0.0014; return m; });
  const m = new THREE.Mesh(g, cloth); m.castShadow = m.receiveShadow = true; m.userData.noBatch = true; out.add(m);
};
// 같은 그림은 그래픽 메모리에도 한 번만 올린다. pack_people.py 가 그림마다 'shared:지문' 이름을 붙여 둔다
HUMANS.shareTexture = function (t) {
  if (!t || !/^shared:/.test(t.name)) return;
  const pool = HUMANS._pool || (HUMANS._pool = {}), first = pool[t.name];
  if (!first) { pool[t.name] = t.source; return; }
  if (first === t.source) return;
  const old = t.source.data; t.source = first; t.needsUpdate = true;
  if (old && old.close) old.close();
};

// 옷 주름 펴기.
//
// 환자복 메시는 꼭짓점마다 법선이 들쭉날쭉해 구겨진 종이처럼 번들거렸다.
// 모양은 그대로 두고 법선만 이웃끼리 여러 번 평균하면 면 옷감처럼 부드러워진다.
// 삼각형 수도 파일 크기도 늘지 않고, 불러올 때 한 번만 계산한다.
HUMANS.softenNormals = function (geo, rounds) {
  const P = geo.attributes.position, N = geo.attributes.normal, ix = geo.index;
  if (!ix || !N) return;
  // 이음선에서 갈라진 꼭짓점은 같은 자리끼리 하나로 본다
  const ids = new Map(), id = new Uint32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const k = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4);
    if (!ids.has(k)) ids.set(k, ids.size);
    id[i] = ids.get(k);
  }
  let a = new Float32Array(ids.size * 3);
  for (let i = 0; i < P.count; i++) { const o = id[i] * 3; a[o] += N.getX(i); a[o + 1] += N.getY(i); a[o + 2] += N.getZ(i); }
  const norm = (v) => { for (let o = 0; o < v.length; o += 3) { const l = Math.hypot(v[o], v[o + 1], v[o + 2]) || 1; v[o] /= l; v[o + 1] /= l; v[o + 2] /= l; } };
  norm(a);
  for (let r = 0; r < rounds; r++) {
    const b = Float32Array.from(a);
    for (let t = 0; t < ix.count; t += 3) {
      const v = [id[ix.getX(t)] * 3, id[ix.getX(t + 1)] * 3, id[ix.getX(t + 2)] * 3];
      for (let k = 0; k < 3; k++) {
        const p = v[k], q = v[(k + 1) % 3], w = v[(k + 2) % 3];
        for (let c = 0; c < 3; c++) b[p + c] += (a[q + c] + a[w + c]) * 0.5;
      }
    }
    norm(b); a = b;
  }
  for (let i = 0; i < P.count; i++) { const o = id[i] * 3; N.setXYZ(i, a[o], a[o + 1], a[o + 2]); }
  N.needsUpdate = true;
};

// 같은 모델을 나눠 쓰는 환자끼리 달라 보이게 한다 — 머리색(나이)·옷 색·키.
// 재질만 나눠 갖고 형태와 텍스처는 함께 쓰므로 받을 파일은 그대로다.
HUMANS.GOWNS = [0xd9e2e4, 0xe9dcc6, 0xd5dfcd, 0xe8d3cb, 0xdcd8e4, 0xf0e8d8];
HUMANS.personalize = function (model, patient) {
  const n = +String(patient.id).slice(1) || 0, age = +patient.age || 30;
  const hair = new THREE.Color(age >= 72 ? 0xb9b4ad : age >= 62 ? 0x857d75 : age >= 54 ? 0x4b423b : [0x1d1613, 0x2c1d15, 0x3a261a, 0x18130f][n % 4]);
  const gown = new THREE.Color(HUMANS.GOWNS[n % HUMANS.GOWNS.length]);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const hit = /Hair/.test(o.material.name) ? hair : /Garment/.test(o.material.name) ? gown : null;
    if (!hit) return;
    o.material = o.material.clone();
    o.material.color.copy(hit);
  });
  if (HUMANS.ALIAS[patient.id]) model.scale.multiplyScalar(1 + ((n * 7) % 5 - 2) * 0.012);
};

// 옷 그림을 못 받았을 때 하얗게 두지 않으려고 적어 둔 옷의 대표색 (윗옷 바지)
HUMANS.TINT = {'k1': 'f0f5f6 eff4f5', 'k2': 'f0f5f6 eff4f5', 'k3': 'f0f5f6 eff4f5', 'k4': 'f0f6f7 eff4f5', 'k5': 'f0f6f7 eff4f5', 'k6': 'f0f5f6 eff4f5', 'k7': '506776 303841', 'k8': 'f0f5f6 eff4f5', 'k9': '8f7393 2e333b', 'k10': '30718f 242a2f', 'k11': 'f0f6f7 eff4f5', 'k12': 'ac4d52 3d434c', 'k13': 'f0f5f6 eff4f5', 'k14': 'f0f6f7 eff4f5', 'k15': 'f0f6f7 eff4f5', 'k16': 'c7938c 31353e', 'k17': 'f0f6f7 eff4f5', 'k18': '7193ae 31353e', 'k19': '5a6370 24282f', 'k20': 'e0c062 3d4d67', 'k21': '80a091 2e343b', 'k22': 'f9faf5 2b4169', 'k23': 'f0f6f7 eff4f5', 'k24': 'f0f5f6 eff4f5', 'k25': 'f0f5f6 eff4f5', 'k26': 'f0f5f6 eff4f5', 'k27': 'f0f6f7 eff4f5', 'k28': 'eef4f5 eff4f5', 'k29': '717d65 4d515b', 'k30': 'f0f6f7 eff4f5', 'k31': 'f0f6f7 eff4f5', 'k32': 'f0f5f6 eff4f5', 'p33': 'f0f6f7 eff4f5', 'p34': '94afbe 3f424b', 'p35': 'd0483e 23292f', 'p36': 'eaac3e 23292f', 'staff_km': '25496f 2e3744', 'staff_kf': '254a6f 2e3744', 'staff_km2': '3d848a 2e3744', 'staff_kf2': '3d848a 2e3744'};
HUMANS.tint = (id, mat) => { const t = HUMANS.TINT[id], k = /GarmentTop/.test(mat.name) ? 0 : /GarmentPants/.test(mat.name) ? 1 : -1; if (t && k >= 0 && !mat.map) mat.color.set('#' + t.split(' ')[k]); };
// 인물 파일에도 판 번호를 붙인다 — 브라우저에 남은 예전 파일은 없어진 그림을 찾다가 하얗게 나온다
HUMANS.VER = (() => { const s = [...document.scripts].find((x) => /humans\.js\?/.test(x.src)); return s ? '?' + s.src.split('?')[1] : ''; })();
HUMANS.path = (id) => 'assets/' + (RENDER.tier === 'high' && !HUMANS.NEW.has(id) ? 'humans_high' : 'humans') + '/' + id + '.glb' + HUMANS.VER;
HUMANS.fallbackPath = (id) => 'assets/humans/' + id + '.glb' + HUMANS.VER;

// Reuse two tiny surface maps across the whole class roster. Their detail comes
// from lighting, so neither a large skin image nor extra geometry is needed.
HUMANS.surfaceMap = function (kind) {
  const cache = HUMANS._surfaces || (HUMANS._surfaces = {});
  if (cache[kind]) return cache[kind];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(64, 64);
  let seed = kind === 'fabric' ? 91 : 47;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = ((seed >>> 24) / 255 - 0.5) * 18;
      const weave = kind === 'fabric' ? ((x % 2) * 7 + (y % 2) * 5) : 0;
      const shade = Math.round(126 + grain + weave);
      const i = (y * 64 + x) * 4;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(kind === 'fabric' ? 36 : 18, kind === 'fabric' ? 36 : 18);
  texture.anisotropy = 2;
  cache[kind] = texture;
  return texture;
};

function finishHumanVisuals(root) {
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    // SkinnedMesh owns these bounds in r185: clones can therefore share their
    // geometry while retaining different bounds for standing/lying/seated poses.
    if (mesh.isSkinnedMesh && typeof mesh.computeBoundingSphere === 'function') {
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.015;
      mesh.frustumCulled = true;
    }
  });
  return root;
}

// ── 불러오기 ────────────────────────────────────────────────
// 장면은 동기로 지어지는데 .glb 는 비동기로 온다. 장면을 짓는 도중에
// 기다릴 수는 없으니, 입장 버튼을 누른 뒤 로딩 화면에서 전부 받아 놓고
// 그 다음에 initGame() 을 부른다.
HUMANS.preload = function (onProgress) {
  if (!HUMANS.enabled || !window.TX || !TX.GLTFLoader) {
    HUMANS.loaded = false;
    return Promise.resolve(false);
  }
  const loader = new TX.GLTFLoader();
  let done = 0;
  const one = (id) => new Promise((resolve) => {
    const accept = (gltf) => {
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          // 스킨드 메시는 뼈가 움직이면 경계상자가 실제와 어긋나, 화면 안에
          // 있는데도 컬링으로 사라지는 일이 생긴다.
          o.frustumCulled = false;
          const materials = Array.isArray(o.material) ? o.material : [o.material];
          materials.forEach((mat) => {
            if (!mat || !mat.isMeshStandardMaterial) return;
            HUMANS.shareTexture(mat.map); HUMANS.shareTexture(mat.normalMap); if (mat.normalMap) mat.normalScale.setScalar(0.22);   // 주름 그림이 세면 얼룩으로 보인다
            if (HUMANS.NEW.has(id)) { HUMANS.tint(id, mat); mat.envMapIntensity = /Eye/.test(mat.name) ? 0.8 : 0.5; if (/PT_Skin/.test(mat.name)) HUMANS.skinTone(mat);
              // 몸을 굽히면 속에 있는 것이 겉옷을 뚫고 나온다 — 살은 뒤로, 윗옷은 앞으로 살짝 밀어 그린다
              const lay = /GarmentTop|Badge/.test(mat.name) ? -1 : /PT_Skin|Eye/.test(mat.name) ? 1 : 0;
              if (lay) { mat.polygonOffset = true; mat.polygonOffsetFactor = lay * 4; mat.polygonOffsetUnits = lay * 90; }
              if (/GarmentTop/.test(mat.name)) { HUMANS.slimSleeve(o); mat.side = THREE.DoubleSide; }
              return; }
            const name = mat.name || '';
            if (/PT_Skin/.test(name)) {
              mat.roughness = 0.64;
              mat.metalness = 0;
              mat.bumpMap = HUMANS.surfaceMap('skin');
              mat.bumpScale = 0.00055;
              mat.envMapIntensity = 0.62;
            } else if (/Garment/.test(name)) {
              mat.roughness = 0.86;
              mat.metalness = 0;
              mat.bumpMap = HUMANS.surfaceMap('fabric');
              mat.bumpScale = 0.0009;
              mat.roughness = 0.94;
              mat.envMapIntensity = 0.55;
              HUMANS.softenNormals(o.geometry, 5);
            } else if (/Hair/.test(name)) {
              mat.roughness = 0.74;
              mat.envMapIntensity = 0.5;
            } else if (/Eye/.test(name)) {
              mat.roughness = 0.20;
              mat.envMapIntensity = 0.85;
            }
          });
        });
        if (HUMANS.NEW.has(id)) { HUMANS.trimPants(gltf.scene, HUMANS.STAFF.includes(id)); if (/^staff_kf/.test(id)) HUMANS.liftBadge(gltf.scene); if (HUMANS.isMan(id)) HUMANS.trimSkin(gltf.scene); }   // 여성 인물은 파일에서 이미 정리되어 있다
        HUMANS.models[id] = gltf.scene;
        resolve(true);
    };
    const missing = () => { HUMANS.missing.push(id); resolve(false); };
    const primary = HUMANS.path(id);
    loader.load(primary, accept, undefined, () => {
      // A high-detail model may still be building or absent in an older release.
      // Keep the simulation usable by retrying the proven mobile asset.
      if (primary !== HUMANS.fallbackPath(id)) {
        loader.load(HUMANS.fallbackPath(id), accept, undefined, missing);
      } else {
        missing();
      }
    });
  }).then((ok) => {
    done += 1;
    if (onProgress) onProgress(done, HUMANS.IDS.length);
    return ok;
  });

  return Promise.all(HUMANS.IDS.map(one)).then((res) => {
    HUMANS.loaded = res.some(Boolean);
    if (HUMANS.missing.length) {
      console.warn('[humans] 못 불러온 모델:', HUMANS.missing.join(', '));
    }
    return HUMANS.loaded;
  });
};

HUMANS.has = (id) => !!HUMANS.models[id];

// ── 뼈 찾기 ────────────────────────────────────────────────
// 내보내기 과정에서 'mixamorig:Hips' 의 콜론이 빠져 'mixamorigHips' 가 된다.
// 다른 출처의 모델은 콜론이 남아 있기도 해서, 접미사로 찾는다.
function boneOf(root, suffix) {
  let found = null;
  root.traverse((o) => {
    if (found || !o.isBone) return;
    if (o.name === suffix || o.name.endsWith(suffix)) found = o;
  });
  return found;
}

function collectBones(root) {
  const want = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
    'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
    'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot',
    'RightUpLeg', 'RightLeg', 'RightFoot'];
  const b = {};
  want.forEach((n) => { b[n] = boneOf(root, n); });
  return b;
}

// ── 팔 자세 ────────────────────────────────────────────────
// game.js 의 자세표는 팔을 이름으로 부른다('neck','belly','knee'…).
// 여기서는 그 이름을 '손이 가야 할 자리'로 옮기고, 어깨·팔꿈치를 그 자리에
// 닿도록 푼다(2뼈 IK).
//
// 처음에는 어깨·팔꿈치의 오일러 각을 손으로 맞췄다. 그게 왜 안 되는지:
//
//   1) 각의 뜻이 뼈마다 다르다. 팔꿈치의 회전축은 어깨를 돌리면 같이 딸려
//      돌아서, "팔을 붙이고 팔꿈치를 굽힌다"가 손을 배가 아니라 등 뒤로 보냈다.
//   2) 앞뒤 오차가 정면 사진에서는 안 보인다. 정면에서 팔이 몸에 붙어 보이길래
//      맞았다고 봤는데, 그 팔은 앞으로 45° 들려 있었다. 그 사람을 눕히자
//      팔이 천장을 향해 솟았다 (test/shots/h1-캐릭터0.png).
//
// 손이 놓일 자리는 뼈에서 직접 읽는다. 사람마다 키·팔 길이가 다르므로
// 숫자를 고정하면 어떤 사람은 배를 짚고 어떤 사람은 허공을 짚는다.
//
// 좌표계는 '서 있는 모델'의 것이다 — +y 머리, +z 얼굴이 보는 앞쪽,
// +x 는 모델의 왼쪽. 눕히기 전에 자세를 다 입히므로 누운 환자에도 그대로 통한다.
//
// sx = +1 이면 왼팔, -1 이면 오른팔.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o) => (o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3());

const ARM_TARGETS = {
  // 몸 옆에 늘어뜨림 — 손이 허벅지 바깥에 닿는다
  side:    (P, sx) => P.hip.clone().add(V(sx * 0.20, -0.12, 0.03)),
  hang:    (P, sx) => P.hip.clone().add(V(sx * 0.20, -0.14, 0.03)),
  // 배 위에 손을 얹음. 몸 표면보다 조금 앞(+z)이라야 손이 배에 파묻히지 않는다
  belly:   (P, sx) => P.belly.clone().add(V(sx * 0.05, -0.02, 0.16)),
  // 아픈 목을 감쌈
  neck:    (P, sx) => P.neck.clone().add(V(sx * 0.07, -0.03, 0.11)),
  // 사타구니·고관절 앞
  hip:     (P, sx) => P.hip.clone().add(V(sx * 0.12, 0.03, 0.14)),
  // 세운 무릎을 잡음 — 같은 쪽 무릎 뼈에서 읽는다
  knee:    (P, sx) => (sx > 0 ? P.kneeL : P.kneeR).clone().add(V(0, 0.06, 0.10)),
  // 앉은 사람이 무릎 위에 손을 얹음
  rest:    (P, sx) => P.hip.clone().add(V(sx * 0.185, -0.07, 0.10)),   // 팔꿈치를 조금 굽혀 편하게 내린 팔
  lap:     (P, sx) => P.hip.clone().lerp(sx > 0 ? P.kneeL : P.kneeR, 0.65).add(V(0, 0.09, 0.02)),
  // 옆으로 웅크린 환자가 가슴 앞에 팔을 모음
  forward: (P, sx) => P.chest.clone().add(V(sx * 0.08, -0.16, 0.26)),
  // 치료사 — 환자 위로 두 손을 뻗는다. 침대 위의 환자를 만지려면 손이
  // 가슴보다 한참 아래에 있어야 한다 (상체를 숙이는 것은 lean 이 맡는다).
  reach:   (P, sx) => P.chest.clone().add(V(sx * 0.13, -0.30, 0.40)),
  // 자전거 손잡이 · 의자 옆 손잡이 · 균형 잡으려 벌린 팔
  bar:     (P, sx) => P.chest.clone().add(V(sx * 0.17, -0.24, 0.40)),
  rail:    (P, sx) => P.hip.clone().add(V(sx * 0.445, -0.02, 0.16)),
  grip:    (P, sx) => P.hip.clone().add(V(sx * 0.29, 0.02, 0.10)),
  spread:  (P, sx) => P.chest.clone().add(V(sx * 0.52, -0.22, 0.12)),
  // 걷는 사람의 팔 흔들기
  swingF:  (P, sx) => P.hip.clone().add(V(sx * 0.18, -0.10, 0.26)),
  swingB:  (P, sx) => P.hip.clone().add(V(sx * 0.18, -0.14, -0.22)),
};

// 자세를 잡는 데 쓰는 몸의 기준점들. 다리를 먼저 굽힌 뒤에 읽어야
// '세운 무릎을 잡는' 자세에서 손이 무릎을 따라간다.
function landmarks(bones, model) {
  model.updateMatrixWorld(true);
  return {
    neck: at(bones.Neck),
    chest: at(bones.Spine2),
    belly: at(bones.Spine),
    hip: at(bones.Hips),
    kneeR: at(bones.RightLeg),
    kneeL: at(bones.LeftLeg),
  };
}

// 뼈가 자식을 향한 방향을 target 쪽으로 돌린다.
//
// 회전축이 뼈마다 어떻게 놓여 있는지 몰라도 된다는 게 요점이다. 지금 향한
// 방향과 향해야 할 방향, 둘 사이의 최단 회전을 월드에서 구한 뒤 그것을 뼈의
// 로컬 회전으로 되돌려 넣는다.
function aim(bone, child, target) {
  if (!bone || !child) return;
  bone.updateMatrixWorld(true);
  const p = at(bone);
  const from = at(child).sub(p);
  const to = target.clone().sub(p);
  if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return;
  const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  // 월드 회전 q 를 로컬에 반영: q_local' = inv(부모월드) · q · 부모월드 · q_local
  const pq = new THREE.Quaternion();
  if (bone.parent) bone.parent.getWorldQuaternion(pq);
  bone.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  bone.updateMatrixWorld(true);
}

// 어깨-팔꿈치-손 2뼈 IK.
//
// 팔꿈치가 어디로 튀어나올지는 target 만으로 정해지지 않는다(팔을 축으로
// 한 바퀴 돌 수 있다). 사람의 팔꿈치는 바깥·뒤로 빠지므로 그쪽을 힌트로 준다.
function reachArm(bones, side, target) {
  const sx = side === 'Left' ? 1 : -1;
  const up = bones[side + 'Arm'], fore = bones[side + 'ForeArm'], hand = bones[side + 'Hand'];
  if (!up || !fore || !hand) return;

  const S = at(up);
  const L1 = at(fore).distanceTo(S);
  const L2 = at(hand).distanceTo(at(fore));
  const toT = target.clone().sub(S);
  // 닿지 않는 곳을 짚으라고 하면 팔이 뽑히는 대신 쭉 뻗기만 한다
  const d = Math.min(Math.max(toT.length(), Math.abs(L1 - L2) + 1e-3), L1 + L2 - 1e-3);
  const u = toT.normalize();

  // 팔꿈치는 어깨에서 a 만큼 간 지점에서 h 만큼 옆으로 빠진다 (코사인 법칙)
  const a = (d * d + L1 * L1 - L2 * L2) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // 바깥·아래·뒤. 바깥 성분을 크게 잡았더니 앞으로 손을 뻗은 치료사의 팔꿈치가
  // 닭날개처럼 옆으로 벌어졌다 — 아래·뒤가 크고 바깥은 조금이어야 한다.
  const pole = V(sx * 0.28, -0.62, -0.73).normalize();
  const perp = pole.clone().addScaledVector(u, -pole.dot(u));
  if (perp.lengthSq() < 1e-8) perp.set(sx, 0, 0);           // 팔이 힌트와 나란하면
  perp.normalize();
  const elbow = S.clone().addScaledVector(u, a).addScaledVector(perp, h);

  aim(up, fore, elbow);
  aim(fore, hand, target);
}

// 뼈를 돌린다 — 기본 자세에 '덧붙여서'.
//
// bone.rotation.set(...) 으로 덮어쓰면 안 된다. mixamo 리그의 뼈들은 기본
// 자세에서 이미 저마다 회전값을 갖고 있어서(팔은 벌어져 있고 다리도 살짝
// 틀어져 있다), 그걸 지우면 사람이 산산조각 난 것처럼 보인다. 실제로 그렇게
// 만들었다가 치료사가 찢어진 천 조각처럼 나왔다.
//
// 기본 회전(q0)을 한 번 기억해 두고 거기에 곱한다. 뷰어(tools/viewer.html)의
// 뼈 돌려보기가 쓰는 방식과 같다.
function restOf(bone) {
  if (!bone.userData.__q0) bone.userData.__q0 = bone.quaternion.clone();
  return bone.userData.__q0;
}

function turn(bone, x, y, z) {
  if (!bone) return;
  const q0 = restOf(bone);
  const e = new THREE.Euler(x || 0, y || 0, z || 0, 'XYZ');
  bone.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromEuler(e));
}

function applyArm(bones, side, poseName, marks) {
  const spot = ARM_TARGETS[poseName] || ARM_TARGETS.side;
  reachArm(bones, side, spot(marks, side === 'Left' ? 1 : -1));
}

// 소품을 놓으려면 무릎·발목이 어디로 갔는지 알아야 한다.
//
// 인형은 관절 좌표를 직접 계산해서 갖고 있었지만, 여기서는 뼈를 돌린 결과가
// 곧 관절 위치다. 자세를 다 입힌 뒤 뼈의 월드 좌표를 읽는다 — root(=out)는
// 아직 장면에 붙기 전이라 변환이 없으므로, 월드 좌표가 곧 침대 좌표다.
//
// 오른쪽/왼쪽은 모델 기준이다. 인형의 'R' 은 +x 쪽이었지만 사람 모델은 실제
// 해부학적 오른쪽(-x)이다. 자세와 소품이 같은 뼈를 보고 있으니 서로 어긋나지는
// 않는다 — 무릎을 세운 다리에 얼음팩이 올라간다.
function jointsFromBones(bones, root) {
  root.updateMatrixWorld(true);
  const j = {};
  [['R', 'Right'], ['L', 'Left']].forEach(([k, side]) => {
    const knee = at(bones[side + 'Leg']);
    const ankle = at(bones[side + 'Foot']);
    j['knee' + k] = knee;
    j['ankle' + k] = ankle;
    const d = ankle.clone().sub(knee);
    j['shankDir' + k] = d.lengthSq() > 1e-8 ? d.normalize() : new THREE.Vector3(0, 0, 1);
  });
  return j;
}

// 허리 굽힘. 양수가 앞으로 숙이는 방향이다.
// (부호는 실측했다 — 처음에 음수로 뒀더니 치료사가 뒤로 젖혔다.)
function applyLean(bones, rad) {
  turn(bones.Spine, rad * 0.40, 0, 0);
  turn(bones.Spine1, rad * 0.35, 0, 0);
  turn(bones.Spine2, rad * 0.25, 0, 0);
}

// 다리. game.js 표의 hip/knee 는 양수가 굽힘이다.
//   엉덩관절 굽힘 = UpLeg 를 +x 로
//   무릎 굽힘     = Leg 를 -x 로  (뷰어에서 실측: hip +90 / knee -90 이 앉은 자세)
function applyLeg(bones, side, spec) {
  const sign = side === 'Left' ? 1 : -1;
  turn(bones[side + 'UpLeg'], spec.hip || 0, 0, (spec.abd || 0) * sign);
  turn(bones[side + 'Leg'], -(spec.knee || 0), 0, 0);
}

// ── 만들기 ──────────────────────────────────────────────────
// opts:
//   stance  — 있으면 서 있는 사람 (STANCES 의 이름)
//   staff   — 치료사 모델 id ('staff_m' / 'staff_f')
//   poses   — 자세표 (기본은 game.js 의 PATIENT_POSES / STANCES)
HUMANS.build = function (patient, opts) {
  const o = opts || {};
  const id = o.staff || (patient && patient.id);
  // 모델은 빌려 쓸 수 있지만(ALIAS) 자세는 그 환자 것을 그대로 써야 한다 —
  // 아래 자세표 조회에는 빌려 온 id 가 아니라 본인 id 를 넘긴다.
  const src = HUMANS.models[HUMANS.ALIAS[id] || id];
  if (!src) return null;

  const model = TX.SkeletonUtils.clone(src);
  const fresh = HUMANS.NEW.has(HUMANS.ALIAS[id] || id);
  if (patient && !o.staff && !fresh) HUMANS.personalize(model, patient);
  const bones = collectBones(model);

  // 자세표 — 누운 자세는 질환별, 선 자세는 STANCES
  // 자세표는 game.js 에 const 로 있어 window 에 붙지 않는다. 전역 스코프에서
  // 이름으로 직접 읽는다.
  const stances = (typeof STANCES !== 'undefined') ? STANCES : {};
  const lying = (typeof PATIENT_POSES !== 'undefined') ? PATIENT_POSES : {};
  const base = { roll: 0, lift: 0, legR: {}, legL: {}, armR: 'side', armL: 'side' };
  const pose = o.stance
    ? Object.assign({}, base, stances[o.stance] || {})
    : Object.assign({}, base, lying[id] || {});

  if (fresh && window.MOTION) {
    // 뼈마다 축이 달라 모델 좌표축으로 돌린다 (motion.js 의 손잡이를 빌린다)
    const rg = MOTION.rig(model, bones);
    [['Right', pose.legR || {}, -1], ['Left', pose.legL || {}, 1]].forEach(([s, l, k]) => {
      rg.set(s + 'UpLeg', -(l.hip || 0), 0, (l.abd === undefined ? (o.stance ? 0 : -0.07) : l.abd) * k); rg.set(s + 'Leg', l.knee || 0, 0, 0);
      if (o.stance && o.stance !== 'walk' && o.stance !== 'treadmill') rg.set(s + 'Foot', (l.hip || 0) - (l.knee || 0), 0, 0);
    });
    if (pose.lean) { rg.set('Spine', pose.lean * 0.4, 0, 0); rg.set('Spine1', pose.lean * 0.35, 0, 0); rg.set('Spine2', pose.lean * 0.25, 0, 0); rg.set('Neck', -pose.lean * 0.5, 0, 0); }
  } else {
    applyLeg(bones, 'Right', pose.legR || {});
    applyLeg(bones, 'Left', pose.legL || {});
  }
  // 허리를 숙인다 — 치료사가 침대 위 환자를 만지려면 상체가 앞으로 와야 한다.
  // 한 마디에 몰아 주면 꺾인 것처럼 보여서 세 마디에 나눈다.
  if (pose.lean && !fresh) applyLean(bones, pose.lean);
  // 팔은 다리 다음이다. 손이 무릎을 짚는 자세는 무릎이 어디로 갔는지부터 알아야 한다.
  const marks = landmarks(bones, model);
  applyArm(bones, 'Right', pose.armR || 'side', marks);
  applyArm(bones, 'Left', pose.armL || 'side', marks);

  // 움직임 손잡이 — 모델이 아직 아무 데도 붙지 않은 지금 달아야 축이 맞는다
  if (window.MOTION) {
    HUMANS.lastRig = MOTION.rig(model, bones);
    if (!o.preview) MOTION.add(HUMANS.lastRig, id, o.stance, !!o.staff);
  }

  if (o.stance) {
    // 앉은 사람 — 다리만 접으면 몸통은 선 키 그대로라 의자 위 40cm 에 떠 있게 된다.
    // (인형은 원점이 머리라 배치 쪽에서 높이를 내려 줬는데, 이 모델은 원점이
    //  발바닥이라 그 보정이 없다.) 골반뼈가 앉는 면에 오도록 사람을 내린다.
    if (pose.seatY) {
      model.updateMatrixWorld(true);
      const hipY = at(bones.Hips).y;
      if (hipY) model.position.y = pose.seatY - hipY;
      if (window.MOTION) HUMANS.lastRig.y0 = model.position.y;
    }

    // 선 사람 — 모델은 발바닥이 y=0 이고 얼굴이 +z 를 본다. 그대로 쓴다.
    //
    // 예전 인형도 얼굴이 +z 였고, 방 배치(rooms/*.js)의 yaw 값이 전부 그 규약에
    // 맞춰져 있다. 여기서 180° 돌렸더니 치료사 아홉 명이 일제히 환자를 등지고
    // 서서 허공에 손을 뻗었다 — 인형은 팔이 좌우 대칭이라 티가 안 났을 뿐이다.
    const g = new THREE.Group();
    g.add(model);
    return finishHumanVisuals(g);
  }

  // 누운 사람.
  //
  //   1) x축 -90° — 선 모델을 눕힌다. 머리가 -z, 배가 +y(천장)를 본다.
  //   2) z 로 키만큼 밀어 머리를 원점(베개)에 맞춘다.
  //   3) roll 은 몸의 긴 축(=모델의 y축) 회전이므로 눕히기 전에 건다.
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const height = size.y || 1.6;

  const roll = new THREE.Group();
  roll.rotation.y = pose.roll || 0;
  roll.add(model);

  const lay = new THREE.Group();
  lay.rotation.x = -Math.PI / 2;
  lay.add(roll);

  const out = new THREE.Group();
  // 머리 꼭대기가 베개보다 조금 안쪽에 오도록 살짝 당긴다
  lay.position.z = height - 0.10;
  // 등이 베드 면에 닿도록 띄운다.
  //
  // 처음에는 모델 bbox 의 앞뒤 두께(size.z) 절반을 썼는데, 환자복 자락이
  // 사방으로 퍼져 있어서 그 값이 몸통 두께가 아니라 치맛자락 폭이었다.
  // 환자가 베드 위에 20cm 쯤 떠 있었다. 사람 몸통 두께는 체형이 달라도
  // 크게 변하지 않으므로 고정값이 오히려 안전하다.
  lay.position.y = (pose.lift || 0) + 0.13;
  out.add(lay);

  // 질환별 소품 — 담요·목베개·무릎 받침·압박붕대·얼음팩.
  // 몸이 아니라 침대에 놓인 물건이라 roll 을 따라 돌면 안 된다. out 에 바로 건다.
  if (fresh) model.traverse((q) => { if (q.isMesh && /Shoes/.test(q.material.name)) { q.material = HUMANS.sock || (HUMANS.sock = new THREE.MeshStandardMaterial({ name: 'Shoes_sock', color: 0xc9ced2, roughness: 0.97, envMapIntensity: 0.4 })); } });   // 침대에서는 신발을 벗고 양말만 신는다
  if (Math.abs(pose.roll) > 1 && Math.abs(pose.roll) < 2 && fresh && window.KIT && KIT.softPillow) {
    // 옆으로 누운 사람 — 무릎 사이와 가슴 앞에 베개를 받쳐 골반과 어깨가 돌아가지 않게 한다
    out.updateMatrixWorld(true);
    const p = (n) => out.worldToLocal(bones[n].getWorldPosition(new THREE.Vector3())), k = p('RightLeg').add(p('LeftLeg')).multiplyScalar(0.5), f = p('RightFoot').add(p('LeftFoot')).multiplyScalar(0.5);
    const q = KIT.softPillow(k.x * 0.6 + f.x * 0.4, k.y, k.z * 0.6 + f.z * 0.4, 0.15, 0.055, 0.25, Math.atan2(f.x - k.x, f.z - k.z)); out.add(q);
  }
  let props = pose.props || [];
  if (fresh && window.KIT && props.includes('blanket')) { HUMANS.drape(out, model); props = props.filter((q) => q !== 'blanket'); }
  if (props.length && typeof buildPatientProps === 'function') {
    out.add(buildPatientProps(props, jointsFromBones(bones, out)));
  }
  return finishHumanVisuals(out);
};

window.HUMANS = HUMANS;
