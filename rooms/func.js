// rooms/func.js — 기능훈련실 (운동치료실 오른쪽 벽 너머, 유리벽으로 이어진 실)
//
// 계단 · 높이가 다른 의자 · 조리대 · 장보기 선반 · 손 기능 탁자로 일상 동작을 연습하는 곳이다.
// 방과 도구의 모양은 구운 방(assets/rooms/func.glb)에 있고, 여기서는 유리벽과 문, 사람, 부딪히는 자리만 둔다.
// 의뢰해야 하는 환자가 침대 쪽 방에 몰리지 않도록 한 명(p31)을 이 방에 섞었다. 손을 쓰는 탁자와는 떨어뜨려 놓는다.
function buildFuncRoom() {
  const F = GAME.ZONE.func, P = (id) => PATIENTS.find((p) => p.id === id);
  funcGlass(F);

  exerciseStation(P('p25'), 17.20, -2.62, Math.PI, 'sit', 0);              // 높이가 다른 의자 셋 가운데 중간
  exerciseStation(P('p32'), 18.72, -5.95, -Math.PI / 2, 'stand', 0);       // 계단 난간 옆
  exerciseStation(P('p31'), 18.60, -8.92, -0.35, 'stand', 0);              // 조리대 앞
  KIT.therapist(17.98, -3.72, -0.70, 'handson');

  // 의자 줄, 장보기 선반, 계단, 조리대, 손 기능 탁자와 둥근 의자
  [[17.20, -2.50, 1.50, 0.30], [19.75, -2.42, 0.82, 0.30], [19.75, -6.00, 0.55, 1.28], [18.80, -9.62, 1.74, 0.34],
    [16.30, -7.30, 0.50, 0.50], [16.30, -8.05, 0.22, 0.22], [17.06, -7.30, 0.22, 0.22]].forEach((q) => KIT.wallSolid(...q));
  KIT.plant(15.02, -2.62, -1);
  KIT.clock(F.x1 - 0.09, 2.92, -5.95, -Math.PI / 2);
}

// ── 유리벽과 문 ─────────────────────────────────────────────
function funcGlass(F) {
  const s = GAME.scene, x = F.x0, [g0, g1] = F.glass, len = g1 - g0, cz = (g0 + g1) / 2, h = F.top - F.sill, cy = (F.top + F.sill) / 2;
  const alu = KIT.cache('funcAlu', () => KIT.std(0xc9d0d3, { roughness: 0.38, metalness: 0.45 }));
  const glass = KIT.cache('funcGlass', () => new THREE.MeshStandardMaterial({ color: 0xdcebee, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 }));
  const bar = (bx, by, bz, px, py, pz) => { const m = new THREE.Mesh(KIT.rbox(bx, by, bz, 0.006), alu); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; s.add(m); };
  const pane = (w, ph, px, py, pz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ph), glass); m.rotation.y = Math.PI / 2; m.position.set(px, py, pz); m.renderOrder = 3; m.userData.noBatch = true; s.add(m); };
  bar(0.20, 0.05, len + 0.06, x, F.sill, cz); bar(0.16, 0.05, len + 0.06, x, F.top, cz);
  const n = 3, k = len / n;
  for (let i = 0; i <= n; i++) bar(i % n ? 0.06 : 0.16, h, 0.045, x, cy, g0 + i * k);
  for (let i = 0; i < n; i++) pane(k - 0.045, h - 0.05, x, cy, g0 + (i + 0.5) * k);
  // 문턱을 없앤 미닫이 유리문 — 기능훈련실 쪽으로 열어 둔 채다
  const dz = F.doorZ - F.doorW / 2 - 0.78, dx = x + 0.13, dh = 2.26;
  pane(1.36, dh - 0.12, dx, dh / 2 + 0.02, dz);
  [-0.70, 0.70].forEach((o) => bar(0.035, dh, 0.05, dx, dh / 2 + 0.02, dz + o));
  bar(0.035, 0.09, 1.36, dx, 0.065, dz); bar(0.035, 0.06, 1.36, dx, dh - 0.01, dz);
  bar(0.06, 0.07, F.doorW * 2 + 0.20, dx, 2.34, F.doorZ - F.doorW / 2 + 0.02);
  KIT.portal(x, F.doorZ, -Math.PI / 2, F.doorW, null, { accent: KIT.ACCENT.func });
  // 이름은 유리 위에 크게 — 운동치료실 어디서나 읽힌다
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.46), printedMat(makeSignCanvas('기능훈련실', 'Functional Training', KIT.ACCENT.func, 640, 144), { roughness: 0.45, envMapIntensity: 1.0 }));
  sign.position.set(x - 0.075, 2.94, F.doorZ - 0.35); sign.rotation.y = -Math.PI / 2; s.add(sign);
}
