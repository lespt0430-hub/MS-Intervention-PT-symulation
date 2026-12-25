// motion.js — 사람 움직임 (숨쉬기 · 시선 · 보행 · 운동 · 치료사 손동작)
//
// 뼈의 회전축은 모델마다 달라 오일러 각을 직접 넣을 수 없다. 그래서 자세를 다 입힌 뒤
// '모델 좌표계의 축'을 부모 뼈 좌표로 바꿔 두고, 거기에 작은 회전을 덧씌운다.
// 멀리 있는 사람과 다른 방 사람은 계산하지 않는다. '동작 줄이기'를 켠 PC에서는 멈춘다.

const MOTION = { actors: [], t: 0, still: false };

// 자세가 끝난 뼈대에 덧씌우기용 손잡이를 단다.
// 부르는 시점에 model 이 아직 아무 데도 붙지 않아 월드 = 모델 좌표여야 한다.
MOTION.rig = function (model, bones) {
  const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  model.updateMatrixWorld(true);
  const parts = {}, q = new THREE.Quaternion();
  Object.keys(bones).forEach((k) => {
    const b = bones[k];
    if (!b) return;
    b.parent.getWorldQuaternion(q);
    const inv = q.clone().invert();
    parts[k] = {
      bone: b, base: b.quaternion.clone(),
      x: AX.x.clone().applyQuaternion(inv), y: AX.y.clone().applyQuaternion(inv), z: AX.z.clone().applyQuaternion(inv),
    };
  });
  const tmp = new THREE.Quaternion();
  return {
    model, bones, y0: model.position.y,
    // x: + 앞으로 숙임(몸통) / − 앞으로 들기(팔다리),  y: + 왼쪽으로 돌림,  z: + 왼쪽이 올라감
    set(name, x, y, z) {
      const p = parts[name];
      if (!p) return;
      p.bone.quaternion.copy(p.base);
      if (z) p.bone.quaternion.premultiply(tmp.setFromAxisAngle(p.z, z));
      if (y) p.bone.quaternion.premultiply(tmp.setFromAxisAngle(p.y, y));
      if (x) p.bone.quaternion.premultiply(tmp.setFromAxisAngle(p.x, x));
    },
    reset() {
      Object.keys(parts).forEach((k) => parts[k].bone.quaternion.copy(parts[k].base));
      model.position.y = this.y0;
    },
  };
};

// 운동치료실·수치료실에서 과제를 하는 환자
MOTION.TASK = {
  p7: 'kneeExt', p9: 'gaitSlow', p10: 'gait', p16: 'sway', p18: 'balance', p19: 'march',
  p33: 'gaitSlow', p34: 'pedal', p35: 'kneeExt', p36: 'balance',
  p20: 'elongate', p21: 'armRaise', p22: 'armRaise',
};

// 보이지 않는 사람은 그리지 않는다. 뼈로 움직이는 사람은 three.js 가 스스로 걸러 내지 못해,
// 벽 너머나 등 뒤에 있는 마흔 명까지 매번 그리게 된다. 방끼리 보이는 관계도 함께 따진다.
MOTION.SEES = {
  lab: ['lab', 'motion', 'wing', 'corridor', 'electro', 'manual'], motion: ['motion', 'lab', 'corridor', 'wing', 'electro'], wing: ['wing', 'lab', 'motion', 'electro', 'corridor'],
  corridor: ['corridor', 'manual', 'electro', 'lab', 'motion', 'exercise'], manual: ['manual', 'corridor', 'electro', 'lab'], electro: ['electro', 'corridor', 'exercise', 'func', 'hydro', 'wing', 'lab'],
  exercise: ['exercise', 'func', 'hydro', 'electro', 'corridor'], hydro: ['hydro', 'exercise', 'func', 'electro'], func: ['func', 'exercise', 'hydro', 'electro'],
};
MOTION.hidden = function (P, at) {           // 몸의 왼쪽 끝부터 오른쪽 끝까지 다섯 곳이 모두 벽에 가리면 안 보이는 것이다
  const W = RENDER.walls; if (!W || !W.length) return false;
  const R = MOTION._ray || (MOTION._ray = new THREE.Ray()), hit = MOTION._hit || (MOTION._hit = new THREE.Vector3());
  const dx = at.x - P.x, dz = at.z - P.z, L = Math.hypot(dx, dz); if (L < 2) return false;
  for (let k = -2; k <= 2; k++) {
    const x = at.x - dz / L * k * 0.55, z = at.z + dx / L * k * 0.55;
    R.origin.set(P.x, 1.6, P.z); R.direction.set(x - P.x, -0.4, z - P.z); const D = R.direction.length(); R.direction.divideScalar(D);
    if (!W.some((b) => R.intersectBox(b, hit) && hit.distanceTo(R.origin) < D - 0.5)) return false;
  }
  return true;
};
MOTION.cull = function () {
  const all = GAME.renderer.shadowMap.needsUpdate, P = GAME.player, here = GAME.roomAt(P.x, P.z), F = MOTION._F || (MOTION._F = { f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(new THREE.Vector3(), 1.35) }), c = GAME.camera;
  c.updateMatrixWorld(); F.f.setFromProjectionMatrix(F.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
  const mirror = here === 'exercise' && RENDER.q.reflect;       // 거울에는 등 뒤 사람도 비친다
  const q = MOTION._q || (MOTION._q = { x: 1e9, z: 1e9, n: 0 }), jump = Math.hypot(q.x - P.x, q.z - P.z) > 0.35; if (jump) { q.x = P.x; q.z = P.z; } q.n++;
  MOTION.actors.forEach((a, i) => {
    if (!a.at) { a.at = a.rig.bones.Hips.getWorldPosition(new THREE.Vector3()); a.room = GAME.roomAt(a.at.x, a.at.z); }
    const kind = a.room.replace(/\d+$/, '');
    let on = true;                       // 다른 방 사람은 아래에서 벽에 가렸는지로 가린다
    if (on && kind === 'manual' && here !== a.room) on = Math.abs(P.z - a.at.z) < (/^manual/.test(here) ? 3.4 : 9);
    if (on && !(mirror && kind === 'exercise')) { F.s.center.copy(a.at); on = F.f.intersectsSphere(F.s); }
    if (on && here !== a.room && !(mirror && kind === 'exercise')) { if (jump || a.behind === undefined || (i + q.n) % 8 === 0) a.behind = MOTION.hidden(P, a.at); on = !a.behind; } else a.behind = undefined;
    a.rig.model.visible = all || on;
  });
};
MOTION.add = function (rig, id, stance, staff) {
  MOTION.actors.push({
    rig, id, stance: stance || 'lying', staff: !!staff,
    task: staff ? null : MOTION.TASK[id], phase: (MOTION.actors.length * 1.7) % 6.28,
    yaw: 0, act: 1, pos: null, ready: false,
  });
};

// 보행 한 주기. s 는 위상(라디안), limp 는 저는 쪽('R'|'L'|null), k 는 보폭 배율
MOTION.gait = function (rig, s, k, limp) {
  ['Right', 'Left'].forEach((side, i) => {
    const p = s + i * Math.PI, lame = limp && limp[0] === side[0];
    const amp = k * (lame ? 0.62 : 1);
    const swing = Math.max(0, Math.cos(p));
    // 자세표의 보행 자세(한 발 앞)를 지우지 않고 그 위에 흔든다
    rig.set(side + 'UpLeg', -Math.sin(p) * 0.40 * amp, 0, 0);
    rig.set(side + 'Leg', swing * 0.85 * amp + 0.06, 0, 0);
    rig.set(side + 'Foot', -swing * 0.12, 0, 0);
    if (!rig.rail) rig.set(side + 'Arm', Math.sin(p) * 0.34 * k, 0, 0);   // 난간을 잡은 팔은 흔들지 않는다
  });
  rig.model.position.y = rig.y0 - 0.012 + Math.abs(Math.cos(s)) * 0.016 * k;
  rig.set('Spine1', limp ? 0.05 : 0.02, Math.sin(s) * 0.05 * k,
    limp ? Math.max(0, Math.sin(s + (limp === 'R' ? 0 : Math.PI))) * 0.10 * (limp === 'R' ? -1 : 1) : 0);
};

MOTION.squat = function (rig, a) {
  ['Right', 'Left'].forEach((s) => {
    rig.set(s + 'UpLeg', -a, 0, 0); rig.set(s + 'Leg', a * 2, 0, 0); rig.set(s + 'Foot', -a, 0, 0);
  });
  rig.set('Spine', a * 0.55, 0, 0);
  const b = rig.bones;
  if (!rig.legLen) {
    const p = (o) => o.getWorldPosition(new THREE.Vector3());
    rig.legLen = p(b.RightUpLeg).distanceTo(p(b.RightLeg)) + p(b.RightLeg).distanceTo(p(b.RightFoot));
  }
  rig.model.position.y = rig.y0 - rig.legLen * (1 - Math.cos(a));
};

// 자전거 — 골반에서 페달 위 발목까지를 두 마디로 풀어 허벅지와 종아리 각을 구한다
MOTION.pedalAngle = (t) => t * 5.2;
MOTION.pedal = function (r, t) {
  const c = r.pedal, b = r.bones;
  if (!c) return;
  if (!r.len) {
    r.model.updateMatrixWorld(true);
    const p = (o) => o.getWorldPosition(new THREE.Vector3()), base = new THREE.Vector3();
    r.model.parent.parent.getWorldPosition(base);
    const h = p(b.RightUpLeg);
    r.len = { a: h.distanceTo(p(b.RightLeg)), b: p(b.RightLeg).distanceTo(p(b.RightFoot)), y: h.y - base.y, z: h.z - base.z };
  }
  const L = r.len;
  ['Left', 'Right'].forEach((side, i) => {
    const q = MOTION.pedalAngle(t) + i * Math.PI;
    const dy = L.y - (c.cy + Math.cos(q) * c.r + 0.10), dz = c.cz + Math.sin(q) * c.r - 0.10 - L.z;
    const d = Math.min(Math.hypot(dy, dz), L.a + L.b - 0.004);
    const hip = Math.atan2(dz, dy) + Math.acos(Math.min(1, (L.a * L.a + d * d - L.b * L.b) / (2 * L.a * d)));
    const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L.a * L.a + L.b * L.b - d * d) / (2 * L.a * L.b))));
    r.set(side + 'UpLeg', -hip, 0, 0); r.set(side + 'Leg', knee, 0, 0); r.set(side + 'Foot', hip - knee, 0, 0);
  });
};

MOTION.step = function (a, dt, t) {
  const r = a.rig, near = a.dist < 2.4;
  const breath = Math.sin(t * 1.5 + a.phase);
  // 말을 걸러 다가오면 하던 운동을 멈추고 쳐다본다 (트레드밀은 계속 걷는다)
  // 스포츠재활·운동검사실은 검사가 진행 중이라 말을 걸어도 멈추지 않는다
  const go = near && !/^p3[3-6]$/.test(a.id) ? 0 : 1;
  a.act += (go - a.act) * Math.min(1, dt * 2.2);
  const w = a.act, s = t * 1.5 + a.phase;

  let sp = 0, sz = 0;
  if (a.staff) {
    if (a.stance === 'handson') {
      const m = Math.sin(t * 2.6 + a.phase);        // 가동술 리듬
      r.set('RightArm', m * 0.035, 0, 0); r.set('LeftArm', m * 0.035, 0, 0);
      sp = m * 0.012;
    } else sz = Math.sin(t * 0.5 + a.phase) * 0.022;   // 서 있는 치료사는 천천히 체중을 옮긴다
  } else if (a.task === 'gait') MOTION.gait(r, t * 4.6, 0.9, null);
  else if (a.task === 'gaitSlow') MOTION.gait(r, t * 2.5, 0.5, null);
  else if (a.task === 'kneeExt') {
    const e = (0.5 - 0.5 * Math.cos(s)) * w;
    r.set('RightLeg', -e * 1.15, 0, 0);
  } else if (a.task === 'pedal') MOTION.pedal(r, t);
  else if (a.task === 'march') {
    const u = Math.sin(s * 0.8);
    ['Right', 'Left'].forEach((side, i) => {
      const e = Math.max(0, i ? -u : u) * w;
      r.set(side + 'UpLeg', -e * 0.9, 0, 0); r.set(side + 'Leg', e * 1.2, 0, 0);
    });
  } else if (a.task === 'balance') sz = Math.sin(t * 1.9 + a.phase) * 0.045 * w;
  else if (a.task === 'sway') sz = Math.sin(t * 1.1 + a.phase) * 0.03 * w;
  else if (a.task === 'elongate') { sp = -0.05 * (0.5 - 0.5 * Math.cos(s)) * w; }
  else if (a.task === 'armRaise') {
    const e = (0.5 - 0.5 * Math.cos(s)) * w;
    r.set('RightArm', -e * 1.05, 0, 0); r.set('LeftArm', -e * 0.35, 0, 0);
  }
  if (a.task !== 'gait' && a.task !== 'gaitSlow') {
    r.set('Spine1', sp - breath * 0.012, 0, sz);
    r.set('Spine2', -breath * 0.010, 0, -sz * 0.4);
  }

  // 시선 — 앞쪽 가까이에 있으면 학생을 본다
  let want = Math.sin(t * 0.31 + a.phase) * 0.07;
  if (near && !(a.staff && a.stance === 'handson')) {
    const v = MOTION._v.set(GAME.player.x, 1.5, GAME.player.z);
    r.model.worldToLocal(v);
    const h = MOTION._h;
    r.bones.Head.getWorldPosition(h); r.model.worldToLocal(h);
    const yaw = Math.atan2(v.x - h.x, v.z - h.z);
    if (Math.abs(yaw) < 1.7) want = Math.max(-0.75, Math.min(0.75, yaw));
  }
  if (r.mask) want = 0;                                   // 마스크 호스가 이어져 있어 고개를 돌리지 않는다
  a.yaw += (want - a.yaw) * Math.min(1, dt * 3);
  r.set('Neck', breath * 0.008, a.yaw * 0.4, 0);
  r.set('Head', breath * 0.006, a.yaw * 0.6, 0);
};

MOTION.start = function () {
  MOTION.still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  MOTION._v = new THREE.Vector3(); MOTION._h = new THREE.Vector3();
  if (MOTION.still) return;
  let odd = 0;
  GAME.tickers.push((dt) => {
    MOTION.t += dt;
    // 커튼이 공조 바람에 조금씩 흔들린다
    (KIT.curtains || []).forEach((m, i) => { m.rotation.x = Math.sin(MOTION.t * 0.7 + i * 1.3) * 0.010 + Math.sin(MOTION.t * 1.9 + i) * 0.004; });
    const low = RENDER.q && RENDER.q.ceilingCount === 0;   // 낮은 화질: 가까운 사람만, 두 프레임에 한 번
    if (low && (odd ^= 1)) return;
    const step = low ? dt * 2 : dt, reach = low ? 5 : 10;
    if (GAME.camera && GAME.renderer) MOTION.cull();
    MOTION.actors.forEach((a) => {
      if (!a.ready) {
        a.ready = true;
        a.pos = a.rig.bones.Hips.getWorldPosition(new THREE.Vector3());
        // 팔다리가 경계구 밖으로 나가도 사라지지 않게 여유를 준다
        a.rig.model.traverse((m) => { if (m.isSkinnedMesh && m.boundingSphere) m.boundingSphere.radius += 0.3; });
      }
      a.dist = Math.hypot(a.pos.x - GAME.player.x, a.pos.z - GAME.player.z);
      if (a.dist > reach) return;
      MOTION.step(a, step, MOTION.t);
    });
  });
};

window.MOTION = MOTION;
