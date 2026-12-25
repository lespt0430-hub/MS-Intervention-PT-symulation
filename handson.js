// handson.js — 직접 검사
//
// 환자와 함께 새 도수치료실로 가서, 손에 든 도구를 몸에 대고 자세를 지시한다.
// 환자마다 다른 값과 반응은 handson-data.js 에 있고 여기는 움직이는 방법만 있다.
// 방은 처음 들어갈 때 한 번 받는다. 들어가 있는 동안 큰 치료실은 그리지 않으므로 오히려 가볍다.
//
// 방 좌표: x 0(창)~5.6(문), z 0~-4.5. 몸 좌표: x 환자 왼쪽, y 머리 쪽, z 앞쪽
const HO = { active: false, bodies: {}, parts: {}, log: {} };

(() => {
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = Math.PI / 180;
const BED = { x0: 1.45, x1: 3.47, z: -2.25, top: 0.748 };
const SOLID = [[BED.x0, BED.x1, -2.66, -1.84], [3.05, 5.05, -4.5, -3.98], [0.42, 1.0, -0.80, -0.22], [4.42, 5.02, -0.68, -0.16], [3.46, 3.98, -1.28, -0.76], [4.14, 4.33, -3.62, -3.0]];
const POSES = { sit: ['Z', '앉기'], supine: ['X', '바로 눕기'], prone: ['C', '엎드리기'], side: ['V', '옆으로 눕기'], stand: ['B', '서기'], walk: ['G', '걷기'], squat: ['T', '쪼그려 앉기'] };
const NEED = { sit: '앉은', supine: '바로 누운', prone: '엎드린', side: '옆으로 누운', stand: '선' };
const MODES = [['palp', '눌러 보기(촉진)'], ['sens', '감각 검사'], ['force', '힘·저항 검사']];
const NAMES = { head: '머리', neck: '목', jawR: '오른쪽 턱', jawL: '왼쪽 턱', shoulderR: '오른쪽 어깨', shoulderL: '왼쪽 어깨', wristR: '오른쪽 손목', wristL: '왼쪽 손목', hipR: '오른쪽 엉덩관절', hipL: '왼쪽 엉덩관절', trapR: '오른쪽 어깨 위', trapL: '왼쪽 어깨 위', chest: '가슴', back: '등', belly: '배', lumbar: '허리', pelvis: '엉덩이·골반', elbowR: '오른쪽 팔꿈치', elbowL: '왼쪽 팔꿈치', handR: '오른손', handL: '왼손', thighR: '오른쪽 넓적다리', thighL: '왼쪽 넓적다리', kneeR: '오른쪽 무릎', kneeL: '왼쪽 무릎', shinR: '오른쪽 종아리', shinL: '왼쪽 종아리', ankleR: '오른쪽 발꿈치힘줄', ankleL: '왼쪽 발꿈치힘줄', footR: '오른발', footL: '왼발' };
const still = () => !!(window.MOTION && MOTION.still);
const ease = (k) => k * k * (3 - 2 * k), clamp = THREE.MathUtils.clamp;
const el = (id) => document.getElementById(id);
HO.has = (id) => !!HANDSON[id] && !!(window.HUMANS && HUMANS.models[HUMANS.ALIAS[id] || id]);

// ── 방 ──
function light(scene, c, i, p, t) { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); l.target.position.set(...t); scene.add(l, l.target); return l; }
HO.load = function () {
  if (HO.loading) return HO.loading;
  const scene = HO.scene = new THREE.Scene(); scene.background = new THREE.Color(0xe3ecee);
  HO.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 40);
  scene.add(new THREE.HemisphereLight(0xf6f4f1, 0xb9afa4, 2.15));
  const sun = light(scene, 0xeaf2fa, 1.75, [0.2, 3.0, -1.6], [2.7, 0.6, -2.3]); light(scene, 0xffead0, 0.55, [4.6, 3.6, -1.4], [2.6, 0.8, -2.4]);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.015;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 2.4, bottom: -2.4, near: 0.3, far: 8 });
  // 창밖의 흐린 하늘과 나무
  const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 144);
  g.addColorStop(0, '#cfe3ef'); g.addColorStop(0.6, '#f3f2e6'); g.addColorStop(1, '#dfe2cb'); x.fillStyle = g; x.fillRect(0, 0, 256, 144); x.filter = 'blur(3px)';
  for (let i = 0; i < 130; i++) { x.fillStyle = `hsla(${84 + Math.random() * 30},${14 + Math.random() * 14}%,${46 + Math.random() * 28}%,.5)`; x.beginPath(); x.arc(Math.random() * 256, 72 + Math.random() * 72, 4 + Math.random() * 12, 0, 7); x.fill(); }
  const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
  const out = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: sky })); out.position.set(-2.6, 1.7, -2.25); out.rotation.y = Math.PI / 2; scene.add(out);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfffaf1 });
  [[1.3, 1.25], [1.3, 3.25], [3.3, 1.25], [3.3, 3.25], [4.95, 2.25]].forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), lamp); m.rotation.x = Math.PI / 2; m.position.set(a, 2.744, -b); scene.add(m); });
  [[2.8, 0.004, -2.25, 5.5, 4.4, 0.26], [(BED.x0 + BED.x1) / 2, BED.top + 0.006, BED.z, 1.98, 0.77, 0.34]].forEach(([a, y, z, w, d, o]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.ShadowMaterial({ opacity: o, color: 0x14181c })); m.rotation.x = -Math.PI / 2; m.position.set(a, y, z); m.receiveShadow = true; scene.add(m); });
  // 베개
  const pg = new THREE.BoxGeometry(2, 2, 2, 24, 8, 24), pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const a = pp.getX(i), b = pp.getY(i), z = pp.getZ(i), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 3.2)) * Math.max(0, 1 - Math.pow(Math.abs(z), 3.2)), 0.42); pp.setXYZ(i, a * 0.19, b * (0.03 + 0.97 * e) * 0.045, z * 0.29); }
  pg.computeVertexNormals(); HO.pillow = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.96 })); HO.pillow.castShadow = HO.pillow.receiveShadow = true; scene.add(HO.pillow);
  // 손이 닿는 자리를 알려 주는 고리
  HO.ring = new THREE.Mesh(new THREE.RingGeometry(0.030, 0.037, 32), new THREE.MeshBasicMaterial({ color: 0x1d7f5f, transparent: true, opacity: 0.9, depthTest: false })); HO.ring.renderOrder = 9; scene.add(HO.ring);
  HO.loading = new TX.GLTFLoader().loadAsync('assets/rooms/handson.glb').then((r) => {
    r.scene.traverse((o) => { if (o.isMesh) { const m = o.material.map; if (m) m.anisotropy = 8; o.material = new THREE.MeshBasicMaterial({ map: m }); } });
    scene.add(r.scene);
  });
  HO.loading.catch(() => { HO.loading = null; });
  return HO.loading;
};

// ── 몸 ── 뼈를 몸 좌표축으로 돌린다 (누워 있어도 같은 말이 통한다)
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), A = V(0, 0, 0);
const at = (o) => o.getWorldPosition(V(0, 0, 0));
function spinW(b, axis, ang) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(Q1); Q2.setFromAxisAngle(axis, ang); b.quaternion.premultiply(Q3.copy(Q1).invert().multiply(Q2).multiply(Q1)); b.updateWorldMatrix(false, true); }
const UNIT = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };
function turn(H, n, ax, deg) { if (H.B[n] && Math.abs(deg) > 0.01) spinW(H.B[n], A.copy(UNIT[ax]).applyQuaternion(H.g.quaternion).normalize().clone(), deg * R); }
function aim(b, child, target) { const o = at(b), u = at(child).sub(o).normalize(), w = target.clone().sub(o).normalize(), q = new THREE.Quaternion().setFromUnitVectors(u, w), s = Math.sqrt(Math.max(0, 1 - q.w * q.w)); if (s > 1e-5) spinW(b, V(q.x / s, q.y / s, q.z / s), 2 * Math.acos(Math.min(1, q.w))); }
function reach(H, side, hand, pole) {
  const up = H.B[side + 'Arm'], fo = H.B[side + 'ForeArm'], ha = H.B[side + 'Hand'], S = at(up), a = at(fo).distanceTo(S), b = at(ha).distanceTo(at(fo));
  const d = clamp(hand.distanceTo(S), Math.abs(a - b) + 0.001, a + b - 0.001), u = hand.clone().sub(S).normalize(), k = (d * d + a * a - b * b) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)), n = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  aim(up, fo, S.clone().addScaledVector(u, k).addScaledVector(n, h)); aim(fo, ha, S.clone().addScaledVector(u, d));
}
function lowest(H, test) { let y = 9; const v = V(0, 0, 0); H.g.updateMatrixWorld(true); H.m.traverse((o) => { if (!o.isSkinnedMesh) return; o.skeleton.update(); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if ((!test || test(v)) && v.y < y) y = v.y; } }); return y; }

function body(id) {
  if (HO.bodies[id]) return HO.bodies[id];
  const m = TX.SkeletonUtils.clone(HUMANS.models[HUMANS.ALIAS[id] || id]), g = new THREE.Group(); g.add(m);
  const H = { id, m, g, B: {}, morph: [], pose: {} };
  m.traverse((o) => {
    if (o.isBone) { const n = o.name.replace(/[:_.]/g, '').replace('mixamorig', ''); if (!H.B[n]) H.B[n] = o; }
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = o.material.clone(); const t = o.material, n = t.name;
    if (/PT_Skin/.test(n)) t.color.set(0xffffff);
    if (/Hair|Brow|Lash|Eye/.test(n)) { t.transparent = false; t.alphaTest = n === 'Hair' ? 0.42 : 0.3; t.alphaToCoverage = true; t.side = THREE.DoubleSide; t.depthWrite = true; }
    if (/Garment|Shoes/.test(n)) t.side = THREE.DoubleSide;
    if (o.morphTargetDictionary) H.morph.push(o);
  });
  H.bones = Object.values(H.B); H.rest = H.bones.map((b) => b.quaternion.clone());
  g.updateMatrixWorld(true); H.ankle = at(H.B.LeftFoot).y; H.head = at(H.B.Head).y;
  ['stand', 'sit', 'supine', 'prone', 'side'].forEach((k) => { H.pose[k] = build(H, k); });
  H.pose.walk = H.pose.stand; H.pose.squat = H.pose.stand;
  return (HO.bodies[id] = H);
}
const restore = (H) => { H.bones.forEach((b, i) => b.quaternion.copy(H.rest[i])); H.g.position.set(0, 0, 0); H.g.quaternion.identity(); H.g.updateMatrixWorld(true); };
// 자세를 한 번 만들어 뼈 각도와 몸의 위치를 적어 둔다. 자세가 바뀔 때는 그 사이를 이어 준다
function build(H, k) {
  restore(H); const B = H.B, lean = HANDSON[H.id].lean || 0, both = (f) => ['Right', 'Left'].forEach((s) => f(s, s === 'Left' ? 1 : -1)); let head = null;
  if (k === 'stand') {
    both((s, q) => { const a = at(B[s + 'Arm']); reach(H, s, V(a.x + 0.06 * q, a.y - 0.55, a.z + 0.04), V(0.3 * q, 0, -1)); turn(H, s + 'UpLeg', 'z', 2.5 * q); turn(H, s + 'Foot', 'z', -2.5 * q); });
    if (lean) { turn(H, 'Spine', 'x', lean * 0.5); turn(H, 'Spine1', 'x', lean * 0.3); turn(H, 'Neck', 'x', -lean * 0.4); }
    H.g.position.set(4.45, 0, -2.35);
  } else if (k === 'sit') {
    both((s, q) => { turn(H, s + 'UpLeg', 'x', -86); turn(H, s + 'UpLeg', 'y', 7 * q); turn(H, s + 'Leg', 'x', 84); turn(H, s + 'Foot', 'x', 14); });
    turn(H, 'Spine', 'x', 4 + lean * 0.5); turn(H, 'Spine1', 'x', 4 + lean * 0.3); turn(H, 'Neck', 'x', -lean * 0.4);
    both((s, q) => { const n = at(B[s + 'Leg']), h = at(B[s + 'UpLeg']); reach(H, s, h.lerp(n, 0.68).add(V(0.02 * q, 0.105, 0)), V(0.7 * q, -0.2, -0.7)); });
    const n = at(B.LeftLeg); H.g.position.set(2.62, 0, BED.z + 0.45 - n.z); H.g.updateMatrixWorld(true);
    const hip = at(B.Hips); H.g.position.y += BED.top - lowest(H, (v) => v.z < BED.z + 0.24 && v.z > hip.z - 0.02 && Math.abs(v.x - 2.62) < 0.2) - 0.012;
  } else {
    if (k === 'side') {
      [['Spine', 6], ['Spine1', 6], ['Spine2', 4], ['Neck', 6], ['RightUpLeg', -35], ['RightLeg', 62], ['LeftUpLeg', -52], ['LeftLeg', 78]].forEach(([n, a]) => turn(H, n, 'x', a));
      turn(H, 'LeftUpLeg', 'z', -6); turn(H, 'RightShoulder', 'y', -16);
      both((s) => { const a = at(B[s + 'Arm']); reach(H, s, V(a.x * 0.8, a.y - 0.05, a.z + 0.5), V(0, -1, 0)); });
      H.g.quaternion.setFromAxisAngle(UNIT.z, Math.PI / 2);
    } else {
      const up = k === 'supine' ? 1 : -1;
      both((s, q) => { turn(H, s + 'UpLeg', 'z', 3 * q); turn(H, s + 'Foot', 'x', up > 0 ? 22 : 58); if (up > 0) turn(H, s + 'UpLeg', 'y', 8 * q); });
      if (up < 0) { turn(H, 'Neck', 'y', 34); turn(H, 'Head', 'y', 34); turn(H, 'Neck', 'x', -6); } else turn(H, 'Neck', 'x', 14);
      // 머리는 창 쪽(-x), 배는 위(바로 눕기) 또는 아래(엎드리기)
      const m4 = new THREE.Matrix4().makeBasis(V(0, 0, -up), V(-1, 0, 0), V(0, up, 0)); H.g.quaternion.setFromRotationMatrix(m4);
    }
    H.g.updateMatrixWorld(true); const hip = at(B.Hips); H.g.position.set(2.60 - hip.x, 0, BED.z - hip.z - (k === 'side' ? 0.10 : 0)); H.g.updateMatrixWorld(true);
    const sh = at(B.RightArm).x; H.g.position.y += BED.top - lowest(H, (v) => v.x > sh + 0.08 && v.x < 2.70 && (k === 'side' ? v.z < BED.z : Math.abs(v.z - BED.z) < 0.16)) - 0.014; H.g.updateMatrixWorld(true);
    if (k === 'side') for (let n = 0; n < 4; n++) { const a = at(B.RightLeg).y - BED.top - 0.075; spinW(B.RightUpLeg, UNIT.z, -a / 0.42 * 0.8); const b = at(B.LeftLeg).y - BED.top - 0.235; spinW(B.LeftUpLeg, UNIT.z, -b / 0.42 * 0.8); H.g.updateMatrixWorld(true); }
    // 팔은 몸이 놓인 다음에 침대 면에 내려놓는다
    const T = BED.top;
    if (k === 'side') {
      const h = at(B.Head), c = at(B.Spine2);
      reach(H, 'Right', V(h.x + 0.04, T + 0.045, h.z + 0.34), V(1, -0.5, 0.6)); reach(H, 'Left', V(c.x + 0.12, T + 0.06, c.z + 0.34), V(0.9, 0.7, 0.1));
    } else both((s) => { const a = at(B[s + 'Arm']), o = Math.sign(a.z - BED.z); reach(H, s, V(a.x + 0.50, T + 0.05, BED.z + o * 0.31), V(0, 0.25, o)); });
    H.g.updateMatrixWorld(true);
    const h = at(B.Head), low = lowest(H, (v) => v.x < h.x + 0.03 && Math.abs(v.z - h.z) < 0.14); head = { x: h.x - (k === 'side' ? 0.10 : 0.09), z: h.z, h: clamp(low - T + 0.03, 0.07, 0.2) };
  }
  H.g.updateMatrixWorld(true);
  return { q: H.bones.map((b) => b.quaternion.clone()), p: H.g.position.clone(), r: H.g.quaternion.clone(), head };
}

// 몸의 자리 — 조준할 때 쓰는 점과 반지름
function sites(H) {
  const B = H.B, f = (x, y, z) => V(x, y, z).applyQuaternion(H.g.quaternion), mid = (a, b, k) => at(B[a]).lerp(at(B[b]), k), S = {};
  S.head = [at(B.Head).add(f(0, 0.10, 0.02)), 0.12]; S.neck = [mid('Neck', 'Head', 0.45), 0.075];
  S.chest = [at(B.Spine2).add(f(0, 0.05, 0.09)), 0.15]; S.back = [at(B.Spine2).add(f(0, 0.02, -0.09)), 0.15]; S.belly = [at(B.Spine).add(f(0, 0.02, 0.10)), 0.13]; S.lumbar = [at(B.Spine).add(f(0, 0.03, -0.09)), 0.115]; S.pelvis = [at(B.Hips).add(f(0, -0.06, -0.10)), 0.11];
  [['R', 'Right'], ['L', 'Left']].forEach(([k, s]) => {
    S['trap' + k] = [mid('Neck', s + 'Arm', 0.52).add(f(0, 0.045, -0.01)), 0.07]; S['elbow' + k] = [at(B[s + 'ForeArm']), 0.075]; S['hand' + k] = [at(B[s + 'Hand']).lerp(at(B[s + 'HandMiddle1'] || B[s + 'Hand']), 0.7), 0.075];
    S['thigh' + k] = [mid(s + 'UpLeg', s + 'Leg', 0.55), 0.115]; S['knee' + k] = [at(B[s + 'Leg']), 0.085]; S['shin' + k] = [mid(s + 'Leg', s + 'Foot', 0.5), 0.08];
    const a = at(B[s + 'Foot']), l = at(B[s + 'Leg']).sub(a).normalize(), t = B[s + 'ToeBase'] ? at(B[s + 'ToeBase']) : a.clone().add(f(0, -0.05, 0.13)), heel = a.clone().sub(t); heel.addScaledVector(l, -heel.dot(l)).normalize();
    S['ankle' + k] = [a.clone().addScaledVector(l, 0.06).addScaledVector(heel, 0.035), 0.055]; S['foot' + k] = [a.clone().lerp(t, 0.6), 0.08];
  });
  [['R', 'Right', -1], ['L', 'Left', 1]].forEach(([k, s, q]) => {
    S['jaw' + k] = [at(B.Head).add(f(0.055 * q, 0.02, 0.055)), 0.042]; S['shoulder' + k] = [at(B[s + 'Arm']).add(f(0.02 * q, 0, 0)), 0.085];
    S['wrist' + k] = [at(B[s + 'Hand']), 0.045]; S['hip' + k] = [at(B[s + 'UpLeg']).add(f(0.05 * q, 0.01, 0.03)), 0.095];
  });
  S.front = f(0, 0, 1); return S;
}
const FRONT = { chest: 1, belly: 1, back: -1, lumbar: -1, pelvis: -1 };
// 턱·어깨·손목·엉덩관절은 그 환자의 자료에 있을 때만 겨눠진다 (옆의 손이나 팔꿈치를 가리지 않게)
const MORE = /^(jaw|shoulder|wrist|hip)[RL]$/;
function target() {
  const S = sites(HO.H), o = HO.cam.position, d = V(0, 0, -1).applyQuaternion(HO.cam.quaternion); let best = null;
  Object.keys(NAMES).forEach((k) => {
    if (MORE.test(k) && !HO.sitesOf[k.slice(0, -1)]) return;
    const [p, r] = S[k], v = p.clone().sub(o), along = v.dot(d); if (along < 0.1) return;
    if (FRONT[k] && v.dot(S.front) * FRONT[k] > 0.05) return;
    const off = Math.sqrt(Math.max(0, v.lengthSq() - along * along)) / r; if (off > 1.15) return;
    const score = off + along * 0.45; if (!best || score < best.score) best = { k, p, score, far: along > 1.55 };
  });
  return best;
}

// ── 들어가고 나가기 ──
HO.open = function (p) {
  if (!HO.has(p.id) || HO.active) return;
  UI.openConsult(p);
  if (UI.isDone(p.id)) return;
  const why = UI.gate('exam');
  if (why) { UI.notice(why); return; }
  HO.enter(p, null);
};
// 진료를 마친 환자가 2주·6주 뒤 다시 온 모습
HO.visit = function (p, r, week) {
  if (!HO.has(p.id) || HO.active) return;
  const m = FOLLOWUP.model(p, r), i = week === 'w2' ? 1 : 2; if (m.hold) return;
  FOLLOWUP.close(); UI.cur = p;
  HO.enter(p, { r, week, label: week === 'w2' ? '2주 뒤' : '6주 뒤', pain: m.n[i] / Math.max(1, m.n[0]), n0: m.n[0], n: m.n[i], rec: clamp((m.f[i] - m.f[0]) / Math.max(1, 96 - m.f[0]), 0, 1) });
};
HO.enter = function (p, visit) {
  HO.p = p; HO.D = HANDSON[p.id]; HO.v = visit;
  UI.toast('도수치료실로 이동합니다…', 2500);
  const fail = (e) => { console.warn('[직접 검사]', e); HO.active = false; panel(false); el('consult-modal').style.display = 'flex'; UI.toast('도수치료실을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. 검사는 진료 창에서도 할 수 있습니다.', 7000); };
  return HO.load().then(() => {
    if (UI.cur !== p || HO.active) return;                    // 기다리는 동안 창을 닫았다
    const H = HO.H = body(p.id);
    Object.values(HO.bodies).forEach((b) => HO.scene.remove(b.g)); HO.scene.add(H.g);
    const P = GAME.player; HO.back = { x: P.x, z: P.z, yaw: GAME.yaw, pitch: GAME.pitch };
    P.x = 2.95; P.z = -0.92; GAME.yaw = 0.28; GAME.pitch = -0.22; GAME.keys = {}; GAME.edge = 0;
    Object.assign(HO, { active: true, pose: 'sit', from: null, tr: 1, act: null, flinch: 0, pain: 0, sore: 0, hurt: 0, stop: false, t: 0, blink: 2, sit: 0, wrong: {}, turn: {}, mode: HO.mode || 0, aim: null, walk: null, ache: 0 });
    HO.sitesOf = {}; ['gonio', 'hammer', 'palp', 'sens', 'force', 'tape'].forEach((k) => Object.keys(HO.D[k] || {}).forEach((n) => { HO.sitesOf[n] = true; }));
    HO.parts[p.id] = HO.parts[p.id] || {}; HO.log[p.id] = visit ? [] : HO.log[p.id] || []; HO.list = HO.log[p.id];
    el('consult-modal').style.display = 'none'; el('hud-prompt').style.display = 'none';
    panel(true); draw(); if (window.SND) SND.chime();
    if (visit) {
      say(visit.rec > 0.45 ? HO.D.later : '글쎄요, 별로 달라진 게 없는 것 같아요.');
      note(visit.label + ' 재방문', '통증 ' + visit.n0 + '점 → ' + visit.n + '점. 걸음과 움직임을 처음과 비교하세요. (교육용 가상 경과)');
      setTimeout(() => { if (HO.active && HO.v === visit) HO.command('walk'); }, 2200);
    } else say(HO.D.hello);
  }).catch(fail);
};
HO.leave = function () {
  if (!HO.active) return;
  const p = HO.p, v = HO.v; HO.active = false; panel(false); if (window.VOICE) VOICE.stop();
  Object.assign(GAME.player, { x: HO.back.x, z: HO.back.z }); GAME.yaw = HO.back.yaw; GAME.pitch = HO.back.pitch; GAME.keys = {}; GAME.edge = 0;
  if (window.SND) SND.px = undefined;
  if (document.pointerLockElement) document.exitPointerLock();
  RENDER.invalidateShadows(GAME.renderer);
  UI.openConsult(p);
  if (v) FOLLOWUP.open(p, v.r); else UI.showTab('exam');
};

// ── 말과 기록 ──
function say(t) { if (!t) return; const b = el('ho-say'); b.textContent = '“' + t + '”'; b.style.display = 'block'; clearTimeout(HO.sayT); HO.sayT = setTimeout(() => { b.style.display = 'none'; }, 5200); if (window.VOICE) VOICE.say(t, HO.p); }
function note(name, text) { const i = HO.list.findIndex((n) => n[0] === name && n[1] === text); if (i >= 0) HO.list.splice(i, 1); HO.list.unshift([name, text]); draw(); }
function tip(t) { UI.toast(t, 4500); }
function record(e, part) {
  const k = part || e.part; if (HO.v || !e.ex || !k) return;
  const P = HO.parts[HO.p.id], need = HO.D.EXAMS[e.ex], got = P[e.ex] || (P[e.ex] = []); if (!need) return;
  if (!got.includes(k)) got.push(k);
  if (need.every((n) => got.includes(n)) && !UI.performed.includes(e.ex)) { UI.doExam(e.ex); tip('진료 기록에 남겼습니다: ' + examName(e.ex)); if (window.SND) SND.click(); }
}
const examName = (id) => { const x = getExamsForRegion(HO.p.region).find((e) => e.id === id); return x ? x.name : id; };

// ── 아픔 ── 자극성, 되풀이한 자극, 경과에 따라 세기가 달라진다
function ouch(p) {
  if (!p) return;
  const k = clamp(p * (HO.D.irr + HO.sore) * (HO.v ? HO.v.pain : 1), 0, 1.3);
  HO.pain = Math.max(HO.pain, k * HO.D.face); HO.flinch = Math.max(HO.flinch, k * HO.D.flinch);
  if (p >= 0.4) { HO.sore += 0.05; HO.hurt += 1; }
  if (!HO.v && HO.D.limit && HO.hurt >= HO.D.limit && !HO.stop) {
    HO.stop = true;
    setTimeout(() => { if (!HO.active) return; say(HO.D.stop); note('환자가 검사를 멈춤', '아픈 검사를 되풀이하면 증상이 심해집니다. 지금까지 나온 소견만으로 다음에 할 일을 판단하세요. (E 진료 창)'); }, 2600);
  }
}

// ── 자세 지시 ──
HO.command = function (k) {
  if (!HO.active || !POSES[k] || HO.pose === k) return;
  const no = (HO.D.refuse || {})[k];
  if (no && !HO.v) { ouch(0.39); say(no); note('자세 바꾸기: ' + POSES[k][1], '환자가 이 자세를 취하지 못함.'); return; }
  if (k === 'squat' && !HO.D.squat) { tip('이 환자의 자료에는 쪼그려 앉기 소견이 없습니다.'); return; }
  if (HO.stop && (k === 'walk' || k === 'squat')) { say(HO.D.stop); return; }
  const H = HO.H; HO.from = { q: H.bones.map((b) => b.quaternion.clone()), p: H.g.position.clone(), r: H.g.quaternion.clone(), pose: HO.pose };
  HO.pose = k; HO.tr = 0; HO.act = null; HO.again = false; HO.sit = 0; HO.done = false; HO.ache = 0;
  HO.walk = k === 'walk' ? { x: 4.45, dir: -1, yaw: -Math.PI / 2, ph: 0, t: 0 } : null;
  // 걸음은 길 끝에서 봐야 잘 보인다. 앞을 막고 서 있지 않게 자리를 옮겨 준다
  if (k === 'walk') { Object.assign(GAME.player, { x: 5.12, z: -1.12 }); GAME.yaw = 1.36; GAME.pitch = -0.2; }
  if (window.SND) SND.cloth(); draw();
};
function finishPose(dt) {                                     // 자세를 오래 유지할 때 생기는 일
  HO.sit += dt; const D = HO.D;
  if (HO.pose === 'prone' && D.prone && !HO.done && HO.sit > D.prone.after) { HO.done = true; HO.ache = 0.45 * (HO.v ? HO.v.pain : 1); say(D.prone.say); note('엎드린 자세', '유지하면 다리 증상이 나타남.'); }
  if (HO.pose === 'squat' && !HO.done && HO.sit > 1.1) { HO.done = true; const q = D.squat; ouch(q.pain); say(HO.v ? visitLine() : q.say); note('쪼그려 앉기', HO.v ? visitText() : q.t); record(q); }
  if (HO.pose === 'walk') {
    const w = D.walk; HO.walk.t += dt;
    if (!HO.done && HO.walk.t > 2.5) { HO.done = true; note('걸음 관찰', HO.v ? visitText() : w.t); record({ ex: 'obs_gait', part: 'walk' }); }
    const tire = w.tire && w.tire * (HO.v ? 1 + 2 * HO.v.rec : 1);
    if (tire && HO.walk.t > tire) { say(w.say); HO.command('sit'); }
  }
}
const visitText = () => '통증 ' + HO.v.n + '점 (처음 ' + HO.v.n0 + '점). 처음과 비교해 보세요. (교육용 가상 경과)';
const visitLine = () => (HO.v.pain < 0.35 ? '이제 거의 안 아파요.' : HO.v.pain < 0.75 ? '아직 조금 아프지만 처음보다는 나아요.' : '여기는 처음이랑 비슷하게 아파요.');

// ── 검사 ── 겨눈 자리와 손에 든 도구로 환자 자료를 찾는다
const isEntry = (o) => Array.isArray(o) || o.t !== undefined || o.R !== undefined;
HO.apply = function () {
  if (!HO.active || HO.tr < 1) return;
  if (HO.act) { HO.again = HO.act.told; return; }              // 앞 동작이 돌아오는 중이면 끝난 뒤에 이어서 한다
  const a = HO.aim, tool = TOOLS.LIST[TOOLS.cur].id; TOOLS.poke = 1;
  if (!a) return;
  if (a.far) { tip('조금 더 가까이 가세요.'); return; }
  if (HO.pose === 'walk') { tip('걷는 중에는 검사할 수 없습니다. 먼저 자세를 지시하세요.'); return; }
  const kind = tool === 'hand' ? MODES[HO.mode][0] : { gonio: 'gonio', hammer: 'hammer', tape: 'tape' }[tool];
  if (!kind) { tip('이 방에서는 맨손, 각도계, 반사 망치, 줄자를 씁니다. (숫자 1~4)'); return; }
  const side = /[RL]$/.test(a.k) ? a.k.slice(-1) : '', base = side ? a.k.slice(0, -1) : a.k, T = HO.D[kind] || {}; let e = T[a.k] || T[base];
  if (window.SND) SND[kind === 'hammer' ? 'tap' : 'cloth']();
  const none = () => tip(NAMES[a.k] + ' — 이 환자의 자료에 적힌 소견이 없습니다.');
  if (!e) { none(); return; }
  if (!isEntry(e)) { const q = e[HO.pose] || (HO.pose === 'stand' && e.sit); if (!q) { posture(Object.keys(e)); return; } e = q; }
  if (Array.isArray(e)) {
    const fit = e.filter((q) => !q.pose || q.pose.includes(HO.pose));
    if (!fit.length) { posture([...new Set(e.flatMap((q) => q.pose))]); return; }
    const key = kind + a.k + HO.pose, i = HO.turn[key] || 0; HO.turn[key] = i + 1; e = fit[i % fit.length]; HO.next = fit.length > 1 ? fit[(i + 1) % fit.length].n : '';
  } else { HO.next = ''; if (e.pose && !e.pose.includes(HO.pose)) { posture(e.pose); return; } }
  if (e.side && side && e.side !== side) { none(); return; }
  if (HO.stop && (e.pain || 0) >= 0.4) { say(HO.D.stop); return; }
  const left = side === 'L', pain = left && e.painL !== undefined ? e.painL : e.pain || 0, v = left && e.vL !== undefined ? e.vL : e.v;
  let deg = left && e.degL !== undefined ? e.degL : e.deg; if (HO.v && pain >= 0.4 && deg) deg *= 1 + 0.3 * HO.v.rec;
  const name = e.n ? (e.bySide ? (left ? '왼쪽 ' : '오른쪽 ') : '') + e.n : NAMES[a.k] + ' ' + { palp: '누르기', sens: '감각', force: '힘 검사', hammer: '반사', tape: '둘레', gonio: '' }[kind];
  const read = () => {
    ouch(pain); const text = (e.bySide && e[side]) || e.t;
    say(HO.v ? (pain ? visitLine() : '') : left && e.sayL ? e.sayL : e.say);
    note(name, HO.v ? visitText() : text); record(e, e.bySide ? side : e.part);
    if (!HO.v && v !== undefined) big(v + (e.u ? ' ' + e.u : '°'), name);
  };
  if (e.move || e.kick) HO.act = { e, side: side || 'R', deg, t: 0, up: e.move ? 0.9 : 0.10, hold: e.move ? e.hold || 1.3 : /Hold|Weak|clonus|heel|oneLeg|headUp/.test(e.kick) ? 1.6 : 0.05, down: e.move ? 0.9 : 0.35, read, told: false };
  else read();
};
function posture(list) {
  const key = list.join(); HO.wrong[key] = (HO.wrong[key] || 0) + 1;
  tip(HO.wrong[key] < 2 ? '이 자세에서는 할 수 없는 검사입니다. 알맞은 자세를 먼저 지시하세요.' : '이 검사는 ' + list.map((k) => NEED[k]).join(' 또는 ') + ' 자세에서 합니다.');
}
function big(v, n) { const b = el('ho-read'); b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = v; b.lastChild.textContent = n; b.style.display = 'block'; clearTimeout(HO.bigT); HO.bigT = setTimeout(() => { b.style.display = 'none'; }, 3600); }

// ── 움직임 ── k 는 0~1
function arms(H, a) { turn(H, 'LeftArm', 'x', a); turn(H, 'RightArm', 'x', a); }
const out = (s) => (s === 'Left' ? 1 : -1);
// 뼈를 몸 기준 방향으로 k 만큼 돌린다
function point(H, b, child, dir, k) { const o = at(H.B[b]), u = at(H.B[child]).sub(o).normalize(), w = V(...dir).applyQuaternion(H.g.quaternion).normalize(); aim(H.B[b], H.B[child], o.add(u.lerp(w, k))); }
function straight(H, s, k) { const e = at(H.B[s + 'ForeArm']), u = at(H.B[s + 'Hand']).sub(e).normalize(), w = e.clone().sub(at(H.B[s + 'Arm'])).normalize(); aim(H.B[s + 'ForeArm'], H.B[s + 'Hand'], e.clone().add(u.lerp(w, 0.92 * k))); }
const MOVE = {
  neckRot: (H, d) => { turn(H, 'Neck', 'y', d * 0.45); turn(H, 'Head', 'y', d * 0.55); },
  neckFlex: (H, d) => { turn(H, 'Neck', 'x', d * 0.5); turn(H, 'Head', 'x', d * 0.5); },
  trunk: (H, d) => { turn(H, 'Spine', 'x', d * 0.45); turn(H, 'Spine1', 'x', d * 0.32); turn(H, 'Spine2', 'x', d * 0.23); if (HO.pose === 'stand') arms(H, -d * 0.9); },
  slr: (H, d, s) => turn(H, s + 'UpLeg', 'x', -d),
  kneeExt: (H, d, s, k) => turn(H, s + 'Leg', 'x', HO.pose === 'sit' ? -82 * k : 0),
  kneeFlex: (H, d, s) => turn(H, s + 'Leg', 'x', d),
  shFlex: (H, d, s, k) => { turn(H, s + 'Arm', 'x', -d); straight(H, s, k); },
  shAbd: (H, d, s, k) => { turn(H, s + 'Arm', 'z', out(s) * d); straight(H, s, k); },
  shER: (H, d, s, k) => { turn(H, s + 'ForeArm', 'x', -55 * k); turn(H, s + 'Arm', 'y', (s === 'Left' ? 1 : -1) * d); },
  sh90ER: (H, d, s, k) => { point(H, s + 'Arm', s + 'ForeArm', [out(s), 0, 0.12], k); point(H, s + 'ForeArm', s + 'Hand', [out(s) * 0.08, Math.sin(d * R), Math.cos(d * R)], k); },
  sh90IR: (H, d, s, k) => { point(H, s + 'Arm', s + 'ForeArm', [out(s), 0, 0.12], k); point(H, s + 'ForeArm', s + 'Hand', [out(s) * 0.08, -Math.sin(d * R), Math.cos(d * R)], k); },
  hawkins: (H, d, s, k) => { point(H, s + 'Arm', s + 'ForeArm', [out(s) * 0.15, 0.02, 1], k); point(H, s + 'ForeArm', s + 'Hand', [-out(s) * Math.cos(d * R), -Math.sin(d * R), 0.12], k); },
  roos: (H, d, s, k) => ['Left', 'Right'].forEach((n) => { point(H, n + 'Arm', n + 'ForeArm', [out(n), 0.03 * Math.sin(HO.t * 6), -0.05], k); point(H, n + 'ForeArm', n + 'Hand', [out(n) * 0.08, 1, -0.05], k); }),
  shrug: (H, d, s) => turn(H, s + 'Shoulder', 'z', (s === 'Left' ? 1 : -1) * d),
  ultt: (H, d, s, k) => { turn(H, s + 'Arm', 'z', out(s) * d); straight(H, s, k); turn(H, 'Neck', 'z', out(s) * 12 * k); },
  elbowFlex: (H, d, s) => turn(H, s + 'ForeArm', 'x', -d),
  cfrt: (H, d, s, k) => { turn(H, 'Neck', 'x', 26 * k); turn(H, 'Head', 'x', 14 * k); turn(H, 'Head', 'y', d); },
  hipFlex: (H, d, s) => { turn(H, s + 'UpLeg', 'x', -d); turn(H, s + 'Leg', 'x', d * 1.05); },
  hipIR: (H, d, s, k) => { turn(H, s + 'UpLeg', 'x', -90 * k); turn(H, s + 'Leg', 'x', 90 * k); turn(H, s + 'UpLeg', 'z', (s === 'Left' ? 1 : -1) * d); },
  hipFadir: (H, d, s, k) => { turn(H, s + 'UpLeg', 'x', -d); turn(H, s + 'Leg', 'x', 95 * k); turn(H, s + 'UpLeg', 'y', (s === 'Left' ? -1 : 1) * 14 * k); turn(H, s + 'UpLeg', 'z', (s === 'Left' ? 1 : -1) * 14 * k); },
  hipFaber: (H, d, s, k) => { const o = s === 'Left' ? 'Right' : 'Left'; point(H, s + 'UpLeg', s + 'Leg', [out(s) * (0.35 + d / 100), -0.72, 0.62 - d / 140], k); const a = at(H.B[o + 'Leg']).sub(at(H.B[s + 'Leg'])).applyQuaternion(H.g.quaternion.clone().invert()); point(H, s + 'Leg', s + 'Foot', [a.x, a.y, a.z + 0.13], k); },
  hipAbd: (H, d, s) => turn(H, s + 'UpLeg', 'z', (s === 'Left' ? 1 : -1) * d),
  hipRoll: (H, d, s) => turn(H, s + 'UpLeg', 'y', (s === 'Left' ? 1 : -1) * d),
  kneeSlide: (H, d, s) => { turn(H, s + 'UpLeg', 'x', -d * 0.5); turn(H, s + 'Leg', 'x', d); },
  mcm: (H, d, s, k) => { turn(H, s + 'UpLeg', 'x', -80 * k); turn(H, s + 'Leg', 'x', d); turn(H, s + 'Leg', 'z', (s === 'Left' ? 1 : -1) * 8 * k * Math.sin(HO.t * 3)); },
  valgus: (H, d, s, k) => { turn(H, s + 'UpLeg', 'x', -14 * k); turn(H, s + 'Leg', 'x', 28 * k); turn(H, s + 'Leg', 'z', (s === 'Left' ? 1 : -1) * d); },
  ankleDF: (H, d, s, k) => turn(H, s + 'Foot', 'x', -(HO.pose === 'supine' ? 22 : 14) * k - d),
  anklePF: (H, d, s) => turn(H, s + 'Foot', 'x', d * 0.7),
  ankleInv: (H, d, s) => turn(H, s + 'Foot', 'z', (s === 'Left' ? -1 : 1) * d),
  press: (H, d) => { turn(H, 'Spine', 'x', d * 0.5); turn(H, 'Spine1', 'x', d * 0.3); turn(H, 'Neck', 'x', d * 0.2); },
  proneLift: (H, d) => ['Left', 'Right'].forEach((s) => turn(H, s + 'UpLeg', 'x', d)),
  ake: (H, d, s, k) => { turn(H, s + 'UpLeg', 'x', -90 * k); turn(H, s + 'Leg', 'x', d * k + 65 * k * (1 - clamp(k * 1.6 - 0.6, 0, 1))); },
};
const KICK = {
  knee: (H, s, k, e) => turn(H, s + 'Leg', 'x', -16 * k * e.amp),
  clonus: (H, s, k, e, t) => turn(H, s + 'Foot', 'x', -12 * k + Math.sin(t * 36) * 6 * k),
  shHold: (H, s, k) => turn(H, s + 'Arm', 'z', (s === 'Left' ? 1 : -1) * 45 * k),
  hipHold: (H, s, k) => turn(H, s + 'UpLeg', 'z', (s === 'Left' ? 1 : -1) * 14 * k),
  wristHold: (H, s, k) => { turn(H, s + 'ForeArm', 'x', -18 * k); turn(H, s + 'Hand', 'x', -28 * k); },
  headUp: (H, s, k) => { turn(H, 'Neck', 'x', 16 * k); turn(H, 'Head', 'x', 8 * k); },
  heel: (H, s, k) => { const o = s === 'Left' ? 'Right' : 'Left', a = 26 * k * Math.abs(Math.sin(HO.t * 3)); turn(H, o + 'Leg', 'x', 60 * k); turn(H, s + 'Foot', 'x', a); H.g.position.y += 0.13 * Math.sin(a * R); H.g.updateMatrixWorld(true); },
  oneLeg: (H, s, k) => { const o = s === 'Left' ? 'Right' : 'Left'; turn(H, o + 'UpLeg', 'x', -28 * k); turn(H, o + 'Leg', 'x', 62 * k); turn(H, 'Spine', 'z', Math.sin(HO.t * 4) * 4 * k); },
  ankle: (H, s, k, e) => turn(H, s + 'Foot', 'x', 17 * k * e.amp),
  elbow: (H, s, k, e) => turn(H, s + 'ForeArm', 'x', -15 * k * e.amp),
  elbowHold: (H, s, k) => turn(H, s + 'ForeArm', 'x', -38 * k),
  ankleHold: (H, s, k) => turn(H, s + 'Foot', 'x', -20 * k),
  ankleWeak: (H, s, k, e, t) => turn(H, s + 'Foot', 'x', -13 * k * Math.max(0, 1 - t * 0.9) + Math.sin(t * 34) * 1.6 * k),
  kneeHold: (H, s, k) => turn(H, s + 'Leg', 'x', -66 * k),
};
const FULL = (n) => (n === 'R' ? 'Right' : 'Left');
function gait(H, dt) {
  const w = HO.walk, W = HO.D.walk, rec = HO.v ? HO.v.rec : 0, mix = (a, b) => a + (b - a) * rec, v = mix(W.v, Math.max(W.v, 1.05)), k = mix(W.k, 1), lean = mix(W.lean || 0, 0) - (HO.D.lean || 0), last = Math.sin(w.ph);
  // 끝까지 가면 돌아선다
  const want = w.dir < 0 ? -Math.PI / 2 : Math.PI / 2, dy = want - w.yaw; w.yaw += clamp(dy, -2.6 * dt, 2.6 * dt);
  if (Math.abs(dy) < 0.5) { w.x += w.dir * v * dt; if (w.x < 0.75) w.dir = 1; if (w.x > 3.7) w.dir = -1; }
  // 아픈 다리로 디디는 시간을 짧게 (통증 회피 보행)
  const bad = W.limp && rec < 0.6 ? (W.limp === 'R' ? 1 : -1) * Math.cos(w.ph) : 0, stiff = W.stiff ? mix(W.stiff, 1) : 1;
  w.ph += dt * v / (0.60 * k) * Math.PI * (bad > 0 ? 1.5 : bad < 0 ? 0.75 : 1); const ph = w.ph;
  if (window.SND && last * Math.sin(ph) < 0) { SND.step(0.45); if (W.drop && rec < 0.5) SND.drag(); }
  H.g.position.set(w.x, 0, -1.55); H.g.quaternion.setFromAxisAngle(UNIT.y, w.yaw + (W.sway ? Math.sin(ph * 0.5) * W.sway * 2 : 0)); H.g.updateMatrixWorld(true);
  [['Left', 0], ['Right', Math.PI]].forEach(([s, o]) => {
    const a = Math.sin(ph + o), sw = Math.max(0, Math.cos(ph + o));             // 앞으로 나가는 동안 무릎을 굽힌다
    turn(H, s + 'UpLeg', 'x', -(a * 24 + 5) * k - (W.drop ? sw * 12 : 0)); turn(H, s + 'Leg', 'x', (6 + sw * 52 * stiff) * (0.55 + 0.45 * k)); turn(H, s + 'Foot', 'x', W.drop && rec < 0.5 ? 20 * sw - 4 : -sw * 6 - Math.max(0, a) * 4 + Math.max(0, -a) * 8);
    turn(H, s + 'Arm', 'x', a * 20 * k); turn(H, s + 'ForeArm', 'x', -10);
  });
  if (lean) { turn(H, 'Spine', 'x', lean * 0.5); turn(H, 'Spine1', 'x', lean * 0.5); turn(H, 'Neck', 'x', -lean * 0.5); }
  if (W.sway) turn(H, 'Spine', 'z', Math.sin(ph) * 60 * W.sway);
  if (bad > 0) { turn(H, 'Spine', 'z', (W.limp === 'R' ? 1 : -1) * 4 * bad); turn(H, 'Spine', 'x', 3 * bad); }
  // 보행기
  if (W.frame && rec < 0.6) ['Left', 'Right'].forEach((s) => { const q = s === 'Left' ? 1 : -1; const yq = new THREE.Quaternion().setFromAxisAngle(UNIT.y, w.yaw); reach(H, s, V(0.25 * q, 0.905, 0.30).applyQuaternion(yq).add(V(H.g.position.x, 0, H.g.position.z)), V(0.6 * q, 0, -1).applyQuaternion(yq)); });
  // 디딘 발이 바닥에 닿도록 몸 높이를 맞춘다
  const low = Math.min(at(H.B.LeftFoot).y, at(H.B.RightFoot).y); H.g.position.y = H.ankle - low; H.g.updateMatrixWorld(true);
}
function squat(H, k) {
  const y0 = at(H.B.LeftFoot), d = 96 * k; ['Left', 'Right'].forEach((s) => { turn(H, s + 'UpLeg', 'x', -d); turn(H, s + 'Leg', 'x', d * 1.18); turn(H, s + 'Foot', 'x', -d * 0.18); }); turn(H, 'Spine', 'x', 26 * k); arms(H, -88 * k);
  const y1 = at(H.B.LeftFoot); H.g.position.add(y0.sub(y1)); H.g.updateMatrixWorld(true);
}
function walker(on) {
  if (!on) { if (HO.walker) HO.walker.visible = false; return; }
  if (!HO.walker) {
    const g = HO.walker = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xa9b1b6, roughness: 0.4, metalness: 0.4 }), d = new THREE.MeshStandardMaterial({ color: 0x33383c, roughness: 0.8 });
    const bar = (a, b, r, mt) => { const u = V(...a), w = V(...b), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, u.distanceTo(w), 12), mt); c.position.copy(u).lerp(w, 0.5); c.quaternion.setFromUnitVectors(UNIT.y, w.sub(u).normalize()); c.castShadow = true; g.add(c); };
    [-1, 1].forEach((q) => { bar([0.27 * q, 0, 0.62], [0.25 * q, 0.86, 0.50], 0.013, m); bar([0.29 * q, 0, 0.16], [0.25 * q, 0.86, 0.28], 0.013, m); bar([0.25 * q, 0.87, 0.26], [0.25 * q, 0.87, 0.52], 0.019, d); bar([0.27 * q, 0.42, 0.56], [0.27 * q, 0.42, 0.22], 0.010, m); });
    bar([-0.26, 0.62, 0.535], [0.26, 0.62, 0.535], 0.012, m); bar([-0.265, 0.36, 0.57], [0.265, 0.36, 0.57], 0.012, m); HO.scene.add(g);
  }
  const g = HO.walker; g.visible = true; g.position.set(HO.H.g.position.x, 0, HO.H.g.position.z); g.quaternion.setFromAxisAngle(UNIT.y, HO.walk.yaw);
}
function animateBody(dt) {
  const H = HO.H, P = H.pose[HO.pose]; HO.t += dt;
  if (HO.tr < 1) {
    HO.tr = Math.min(1, HO.tr + dt / (still() ? 0.05 : HO.D.lean && !HO.v ? 2.0 : 1.3)); const k = ease(HO.tr), F = HO.from;
    H.bones.forEach((b, i) => b.quaternion.slerpQuaternions(F.q[i], P.q[i], k)); H.g.position.lerpVectors(F.p, P.p, k); H.g.quaternion.slerpQuaternions(F.r, P.r, k);
    if (HO.pose !== 'walk' && HO.pose !== 'squat' && F.pose !== 'walk' && F.pose !== 'squat' && F.pose !== 'stand' && HO.pose !== 'stand') H.g.position.y += Math.sin(k * Math.PI) * 0.10;    // 침대에서 몸을 돌릴 때 살짝 들린다
  } else { H.bones.forEach((b, i) => b.quaternion.copy(P.q[i])); H.g.position.copy(P.p); H.g.quaternion.copy(P.r); }
  H.g.updateMatrixWorld(true);
  if (HO.tr >= 1) {
    finishPose(dt);
    if (HO.tr >= 1 && HO.pose === 'walk') gait(H, dt); else if (HO.tr >= 1 && HO.pose === 'squat') squat(H, ease(Math.min(1, HO.sit / 1.1)) * (HO.v ? 1 : 0.9));
  }
  walker(HO.pose === 'walk' && HO.tr >= 1 && HO.walk && HO.D.walk.frame && !(HO.v && HO.v.rec >= 0.6));
  const a = HO.act;
  if (a) {
    a.t += dt; const u = a.t < a.up ? ease(a.t / a.up) : a.t < a.up + a.hold ? 1 : 1 - ease(Math.min(1, (a.t - a.up - a.hold) / a.down)), s = FULL(a.side);
    if (a.e.move) MOVE[a.e.move](H, a.deg * u, s, u); else KICK[a.e.kick](H, s, u, a.e, Math.max(0, a.t - a.up));
    if (!a.told && a.t >= a.up + (a.e.hold ? a.hold * 0.8 : 0)) { a.told = true; a.read(); }
    if (a.t > a.up + a.hold + a.down) { HO.act = null; if (HO.again) { HO.again = false; HO.apply(); } }
  }
  // 숨쉬기, 움찔, 표정
  if (!still()) turn(H, 'Spine2', 'x', Math.sin(HO.t * 1.5) * 0.7);
  if (HO.flinch > 0.01) { const f = HO.flinch, j = f * (still() ? 1 : 1 + 0.25 * Math.sin(HO.t * 22)); turn(H, 'Spine1', 'x', (HO.pose === 'prone' ? -3 : 5) * j); turn(H, 'Head', 'x', 7 * j); turn(H, 'LeftShoulder', 'z', 9 * j); turn(H, 'RightShoulder', 'z', -9 * j); HO.flinch *= Math.exp(-dt * 1.6); }
  HO.pain = Math.max(HO.ache, HO.pain - dt * 0.28); if (HO.pose !== 'prone') HO.ache = 0;
  HO.blink -= dt; if (HO.blink < -0.14) HO.blink = 2 + Math.random() * 3.5;
  const pain = clamp(HO.pain * 1.35, 0, 1), blink = HO.blink < 0 ? Math.sin(clamp(-HO.blink / 0.14, 0, 1) * Math.PI) * (1 - pain * 0.55) : 0;
  H.morph.forEach((o) => { const d = o.morphTargetDictionary, i = o.morphTargetInfluences; if (d.pain !== undefined) i[d.pain] = pain; if (d.blink !== undefined) i[d.blink] = blink; });
  const h = P.head; HO.pillow.visible = !!h && HO.tr > 0.55; if (h) { HO.pillow.position.set(h.x, BED.top + h.h * 0.5, h.z); HO.pillow.scale.set(1, h.h / 0.09, 1); }
}

// ── 걸어 다니기 ──
const free = (x, z) => x > 0.3 && x < 5.32 && z < -0.28 && z > -4.22 && !SOLID.some(([a, b, c, d]) => x > a - 0.2 && x < b + 0.2 && z > c - 0.2 && z < d + 0.2);
function move(dt) {
  const k = GAME.keys, P = GAME.player, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
  if (!f && !s) return;
  const v = 1.7 * dt / Math.hypot(f, s), y = GAME.yaw, nx = P.x + (-Math.sin(y) * f + Math.cos(y) * s) * v, nz = P.z + (-Math.cos(y) * f - Math.sin(y) * s) * v, ox = P.x, oz = P.z;
  const g = HO.H.g.position, up = HO.pose === 'walk' || HO.pose === 'stand' || HO.pose === 'squat', ok = (x, z) => free(x, z) && !(up && Math.hypot(x - g.x, z - g.z) < 0.42 && Math.hypot(x - g.x, z - g.z) < Math.hypot(P.x - g.x, P.z - g.z));
  if (ok(nx, P.z)) P.x = nx; if (ok(P.x, nz)) P.z = nz;
  if (window.SND) SND.walked(Math.hypot(P.x - ox, P.z - oz));
}
HO.frame = function (dt) {
  move(dt); animateBody(dt);
  const c = HO.cam, a = innerWidth / innerHeight, P = GAME.player; if (c.aspect !== a) { c.aspect = a; c.fov = a < 1 ? 74 : 60; c.updateProjectionMatrix(); }
  c.position.set(P.x, 1.56, P.z); c.rotation.set(GAME.pitch, GAME.yaw, 0, 'YXZ'); c.updateMatrixWorld();
  const t = HO.aim = target(); HO.ring.visible = !!t;
  if (t) { HO.ring.position.copy(t.p); HO.ring.quaternion.copy(c.quaternion); HO.ring.material.color.set(t.far ? 0x8a8f94 : 0x1d7f5f); }
  label();
  const r = GAME.renderer, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.shadowMap.needsUpdate = true; r.render(HO.scene, c); r.toneMapping = tm;
};
function label() {
  const t = HO.aim, tool = TOOLS.LIST[TOOLS.cur].id, m = tool === 'hand' ? MODES[HO.mode][1] : '', s = t ? NAMES[t.k] + (t.far ? ' · 더 가까이' : m ? ' · ' + m : '') : '';
  if (s !== HO.lab) { HO.lab = s; const b = el('ho-aim'); b.textContent = s; b.style.display = s ? 'block' : 'none'; }
}

// ── 화면 ──
function panel(on) {
  let b = el('ho-ui');
  if (!b) {
    b = document.createElement('div'); b.id = 'ho-ui';
    b.innerHTML = '<div id="ho-cmd"><h3></h3><div class="ho-poses">' + Object.keys(POSES).map((k) => '<button type="button" data-p="' + k + '"><kbd>' + POSES[k][0] + '</kbd>' + POSES[k][1] + '</button>').join('') + '</div>' +
      '<button type="button" id="ho-mode"></button><button type="button" id="ho-do"><kbd>Space</kbd>검사하기</button><button type="button" id="ho-exit"><kbd>E</kbd><span></span></button></div>' +
      '<div id="ho-log" role="log" aria-label="검사 기록"><h3>검사 기록</h3><ul></ul></div><div id="ho-say" role="status"></div><div id="ho-aim"></div><div id="ho-read"></div>';
    document.body.append(b);
    b.querySelectorAll('[data-p]').forEach((x) => x.addEventListener('click', () => { x.blur(); HO.command(x.dataset.p); }));
    el('ho-mode').addEventListener('click', () => { el('ho-mode').blur(); HO.nextMode(); }); el('ho-exit').addEventListener('click', HO.leave); el('ho-do').addEventListener('click', () => { el('ho-do').blur(); HO.apply(); });
  }
  const pi = el('pad-interact'); if (pi) { HO.padText = HO.padText || pi.innerHTML; pi.innerHTML = on ? '검사하기 <b>Space</b>' : HO.padText; pi.classList.toggle('ready', on); }
  b.style.display = on ? 'block' : 'none'; document.body.classList.toggle('handson', on);
  if (!on) ['ho-say', 'ho-read', 'ho-aim'].forEach((i) => { el(i).style.display = 'none'; }); HO.lab = '';
}
function draw() {
  if (!el('ho-ui')) return;
  el('ho-cmd').querySelector('h3').textContent = HO.p.name + ' (' + HO.p.sex + ', ' + HO.p.age + '세)' + (HO.v ? ' · ' + HO.v.label : '');
  document.querySelectorAll('#ho-cmd [data-p]').forEach((x) => { x.classList.toggle('on', x.dataset.p === HO.pose); x.hidden = x.dataset.p === 'squat' && !HO.D.squat; });
  el('ho-mode').innerHTML = '<kbd>Q</kbd>맨손: ' + MODES[HO.mode][1]; el('ho-exit').querySelector('span').textContent = HO.v ? '경과 화면으로' : '진료 창으로';
  const ul = el('ho-log').querySelector('ul'); ul.textContent = '';
  if (!HO.list.length) { const li = document.createElement('li'); li.textContent = '환자 몸을 가운데 점으로 겨누고 클릭(Space)하면 결과가 여기에 쌓입니다.'; ul.append(li); }
  HO.list.slice(0, 7).forEach(([n, t]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = n; li.append(b, ' ' + t); ul.append(li); });
}
HO._sites = () => sites(HO.H);                                   // 시험에서 겨눌 자리를 얻는다
HO.nextMode = function () { HO.mode = (HO.mode + 1) % MODES.length; TOOLS.select(0); HO.lab = ''; draw(); };
HO.key = function (e) {
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'KeyF') { e.preventDefault(); HO.leave(); } else if (e.code === 'Space') HO.apply(); else if (e.code === 'KeyQ') HO.nextMode();
  else { const k = Object.keys(POSES).find((n) => 'Key' + POSES[n][0] === e.code); if (k && !e.ctrlKey && !e.metaKey) HO.command(k); }
};
})();
window.HO = HO;
