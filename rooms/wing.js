// rooms/wing.js — 통합진료실 (전기치료실 복도 끝에 새로 낸 실)
//
// 환자 9명(p24~p32)이 있다. 안쪽 벽을 따라 다섯 자리, 앞쪽 벽을 따라 네 자리를 두고
// 가운데로 폭 2m 통로를 낸다. 실 이름을 '응급·의뢰' 라고 쓰면 답을 알려 주는 셈이라
// 일부러 '통합진료실' 로 부르고, 의뢰해야 하는 환자를 다른 환자와 섞어 앉혔다.
//
// 오래된 세 실과 달리 원목 바닥·천 커튼·나무 벽으로 따뜻하게 꾸몄다.

function buildWing() {
  const W = GAME.ZONE.wing;
  if (!W) return;
  const h = GAME.ROOM.h;
  buildWingShell(W, h);

  const P = (id) => PATIENTS.find((p) => p.id === id);
  // 자리: [환자, x, 줄(back|front), 자세]. 자세가 없으면 침대에 눕는다.
  [
    ['p28', 0.00, 'back', 'sit'], ['p25', 3.60, 'back'], ['p29', 7.10, 'back'],
    ['p30', 10.60, 'back'], ['p27', 14.10, 'back'],
    ['p24', 3.60, 'front', 'sit'], ['p32', 7.10, 'front'],
    ['p31', 10.60, 'front', 'stand'], ['p26', 14.10, 'front', 'sit'],
  ].forEach(([id, x, row, stance]) => {
    const patient = P(id);
    if (!patient) return;
    const z = row === 'back' ? W.backZ : W.frontZ;
    const yaw = row === 'back' ? Math.PI : 0;      // 발끝(얼굴)이 통로를 본다
    if (stance) wingSeat(patient, x, z, yaw, stance);
    else WARDS.bed(patient, x, z, yaw, 'z');
  });

  // 천 커튼 칸막이 — 안쪽 줄은 자리마다, 앞쪽 줄은 문 양옆을 빼고 세운다
  [1.80, 5.35, 8.85, 12.35].forEach((x) => wingDrape(x, W.z1 - 1.30, 2.40));
  [5.35, 8.85, 12.35].forEach((x) => wingDrape(x, W.z0 + 1.25, 2.10));

  // 치료사 — 인공관절 환자 무릎 곁, 햄스트링 환자 곁
  KIT.therapist(3.60 + 0.86, W.backZ - 0.35, -Math.PI / 2, 'handson');
  KIT.therapist(14.10 - 0.86, W.backZ - 0.25, Math.PI / 2, 'handson');

  // 기기 대기 자리 — 충격파는 앞벽 왼쪽 구석에 세워 둔다
  KIT.solid(-2.60, W.z0 + 0.55, 0.32, 0.34);
  KIT.plant(1.75, W.z0 + 0.55, -1);
  KIT.plant(W.x0 + 0.45, W.z1 - 0.50);
}

// ── 바닥 · 천장 · 외벽 ──────────────────────────────────────
function buildWingShell(W, h) {
  const s = GAME.scene;
  const w = W.x1 - W.x0, cx = (W.x0 + W.x1) / 2, d = W.z1 - W.z0, cz = (W.z0 + W.z1) / 2;

  const title = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.56),
    printedMat(makeSignCanvas('통합진료실', 'Integrated Clinic', KIT.ACCENT.wing, 640, 176),
      { roughness: 0.45, envMapIntensity: 1.0 }));
  title.position.set(0, h - 0.62, W.z1 - 0.24);
  title.rotation.y = Math.PI;
  s.add(title);

  KIT.clock(-1.75, 2.6, W.z0 + 0.09, 0);
}

// ── 천 커튼 칸막이 ─────────────────────────────────────────
function wingDrape(x, z, len) {
  KIT.curtainPanel({ x, z, yaw: Math.PI / 2, w: len, h: 2.25, y: 1.42 });
  KIT.wallSolid(x, z, 0.16, len / 2 + 0.12);
}

// ── 앉거나 선 자리 ───────────────────────────────────────────
function wingSeat(patient, x, z, yaw, stance) {
  exerciseStation(patient, x, z, yaw, stance, 0);
  const g = new THREE.Group();
  if (stance === 'sit') {
    const pad = KIT.leather(0x2f4a68), steel = KIT.steel(0xa8b3ba);
    const seat = new THREE.Mesh(KIT.rbox(0.62, 0.10, 0.56, 0.03), pad);
    seat.position.set(0, 0.45, -0.10);
    const back = new THREE.Mesh(KIT.rbox(0.58, 0.62, 0.08, 0.03), pad);
    back.position.set(0, 0.92, -0.42); back.rotation.x = -0.10;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 12), steel);
    post.position.set(0, 0.23, -0.10);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.05, 24), steel);
    base.position.set(0, 0.03, -0.10);
    [seat, back].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    g.add(seat, back, post, base);
  } else {
    // 서 있는 환자 옆 안전 손잡이
    const steel = KIT.steel(0xb7c0c5);
    [-0.46, 0.46].forEach((sx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.3, 10), steel);
      bar.rotation.x = Math.PI / 2; bar.position.set(sx, 0.92, -0.05);
      g.add(bar);
      [-0.55, 0.45].forEach((oz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.92, 8), steel);
        p.position.set(sx, 0.46, oz);
        g.add(p);
      });
    });
  }
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  GAME.scene.add(g);
}
