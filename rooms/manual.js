// rooms/manual.js — ManualRoom : 도수치료실 (독립된 방 다섯 개 + 안쪽 복도)
//
// 방은 Blender 로 빛까지 구운 한 벌(assets/rooms/clinic.glb)을 다섯 번 놓는다.
// 형상과 그림을 함께 쓰므로 방이 다섯이어도 파일과 그림은 한 벌이다.
// 구운 방의 좌표 → 게임: x = CLINIC.x0 + x,  z = 방 중심 + 1.95 + z
const CLINIC = { x0: -14.36, bedTop: 0.748, doorDz: 0.675, rooms: [] };

// 구운 그림은 이미 빛과 톤이 정리된 색이다. 게임이 화면 전체에 다시 거는 톤매핑(ACES)을
// 미리 거꾸로 풀어 두어, 어느 화질에서든 구운 색 그대로 나오게 한다.
KIT.baked = function (map) {
  const m = new THREE.MeshBasicMaterial({ map });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.bakeExp = { value: 0.6 / GAME.renderer.toneMappingExposure };
    sh.fragmentShader = 'uniform float bakeExp;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
        const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
        vec3 y = clamp(inverse(outM) * min(diffuseColor.rgb, vec3(0.90)), 0.0, 0.92);
        vec3 A = 1.0 - 0.983729 * y, B = 0.0245786 - 0.4329510 * y, C = -(0.000090537 + 0.238081 * y);
        diffuseColor.rgb = max(inverse(inM) * ((-B + sqrt(B * B - 4.0 * A * C)) / (2.0 * A)), 0.0) * bakeExp;
      }`);
  };
  m.customProgramCacheKey = () => 'baked';
  return m;
};
KIT.loadClinic = () => KIT._clinic || (KIT._clinic = new TX.GLTFLoader().loadAsync('assets/rooms/clinic.glb').then((r) => r.scene).catch(() => null));

function buildManualRoom() {
  const M = GAME.ZONE.manual, d = GAME.ROOM.d;
  // 복도 쪽 벽 — 방마다 문이 하나씩 뚫린다
  KIT.wallRun({
    axis: 'z', at: M.corrWall, from: -d / 2, to: d / 2, t: 0.16,
    openings: M.roomZ.map((z) => ({ c: z + CLINIC.doorDz, w: 1.05, h: 2.12 })),
  });
  // 방 사이의 틈은 걸을 수 없게 막아 둔다
  const mid = (CLINIC.x0 + M.corrWall) / 2, hx = (M.corrWall - CLINIC.x0) / 2;
  M.roomZ.forEach((z) => [-1, 1].forEach((k) => KIT.wallSolid(mid, z + k * 2.07, hx, 0.24)));
  buildManualCorridor();

  // 배정: 목뼈·어깨관절·허리뼈·엉덩관절 — 도수치료 적응증인 환자를 넣는다.
  const roster = [
    { p: PATIENTS[0], side: 1 },    // p1  목통증 — 가동성 결핍
    { p: PATIENTS[1], side: -1 },   // p2  오십견
    { p: PATIENTS[3], side: 1 },    // p4  급성 허리통증
    { p: PATIENTS[4], side: -1 },   // p5  엉덩관절 FAI
    { p: PATIENTS[12], side: 1 },   // p13 목인성 두통 — 위목뼈 도수기법·C1-2 SNAG
  ];
  roster.forEach((r, i) => buildManualBay(r.p, i + 1, M.roomZ[i], r.side));

  // 창밖 — 흐린 하늘과 나무
  const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 144);
  gr.addColorStop(0, '#cfe3ef'); gr.addColorStop(0.6, '#f3f2e6'); gr.addColorStop(1, '#dfe2cb'); x.fillStyle = gr; x.fillRect(0, 0, 256, 144); x.filter = 'blur(3px)';
  for (let i = 0; i < 130; i++) { x.fillStyle = `hsla(${84 + Math.random() * 30},${14 + Math.random() * 14}%,${46 + Math.random() * 28}%,.5)`; x.beginPath(); x.arc(Math.random() * 256, 72 + Math.random() * 72, 4 + Math.random() * 12, 0, 7); x.fill(); }
  const sky = KIT.baked(RENDER.colorTex(c)), lamp = KIT.baked(null); lamp.map = KIT.cache('lampTex', () => { const q = document.createElement('canvas'); q.width = q.height = 4; const w = q.getContext('2d'); w.fillStyle = '#fffaf1'; w.fillRect(0, 0, 4, 4); return RENDER.colorTex(q); });
  const shade = new THREE.ShadowMaterial({ opacity: 0.24, color: 0x14181c });
  M.roomZ.forEach((cz) => {
    const g = new THREE.Group(); g.position.set(CLINIC.x0, 0.006, cz + 1.95); g.userData.noBatch = true; g.userData.cz = cz; GAME.scene.add(g); CLINIC.rooms.push(g);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.6), sky); out.position.set(-0.10, 1.6, -1.95); out.rotation.y = Math.PI / 2; g.add(out);
    [[1.40, 1.05], [1.40, 2.85], [3.50, 1.05], [3.50, 2.85], [5.60, 1.95]].forEach(([a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), lamp); m.rotation.x = Math.PI / 2; m.position.set(a, 2.738, -b); g.add(m); });
    [[3.3, 0.004, -1.95, 6.5, 3.8], [2.46, CLINIC.bedTop + 0.002, -1.95, 1.98, 0.77]].forEach(([a, y, z, w, h]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), shade); m.rotation.x = -Math.PI / 2; m.position.set(a, y, z); m.receiveShadow = true; g.add(m); });
  });
  KIT.loadClinic().then((src) => {
    if (!src) { console.warn('[manual] 구운 방을 못 불러왔습니다'); return; }
    let mat = null;
    src.traverse((o) => { if (!o.isMesh) return; const t = o.material.map; if (t) t.anisotropy = RENDER.maxAniso || 4; mat = mat || KIT.baked(t); o.material = mat; });
    CLINIC.rooms.forEach((g) => g.add(src.clone()));
    CLINIC.ready = true;
  });
  // 치료대 위 천장형 슬링과 벽 걸이 — 한 벌을 다섯 방이 함께 쓴다 (tools/gear.py 의 g_sling)
  new TX.GLTFLoader().loadAsync('assets/rooms/sling.glb?v=' + WARDS.V).then((r) => {
    r.scene.traverse((o) => { if (!o.isMesh) return; const t = WARDS.shrink(o.material.map); t.anisotropy = RENDER.maxAniso || 4; o.material = KIT.baked(t); });
    CLINIC.rooms.forEach((g) => { const q = r.scene.clone(); q.position.set(2.46, 0, -1.95); g.add(q); });
  }).catch((e) => console.warn('[manual] 슬링을 못 불러왔습니다', e));
  // 복도에서 멀면 방을 그리지 않는다
  GAME.tickers.push(() => {
    const P = GAME.player, far = P.x > GAME.ZONE.divM + 3 || P.z > d / 2 + 4;
    CLINIC.rooms.forEach((g) => { g.visible = !far && Math.abs(P.z - g.userData.cz) < (P.x < M.corrWall ? 3 : 9); });
  });
}

// 방 하나. cz = 방 중심 z, side = 치료사가 서는 쪽(+1 이면 +z 쪽)
function buildManualBay(patient, num, cz, side) {
  const M = GAME.ZONE.manual, s = GAME.scene, X = (x) => CLINIC.x0 + x, dz = cz + CLINIC.doorDz;
  // ── 환자 (머리쪽 -x 창가, 발끝 +x) ── 치료대는 구운 방에 들어 있다
  const g = new THREE.Group(), headZ = -0.72;
  const fig = buildPatientFigure(patient); fig.position.set(0, CLINIC.bedTop, headZ); g.add(fig);
  g.add(KIT.softPillow(0, CLINIC.bedTop + 0.045, headZ - 0.05));
  g.position.set(M.bedX, 0, cz); g.rotation.y = Math.PI / 2; s.add(g);
  KIT.solid(M.bedX, cz, 1.05, 0.44);
  KIT.registerPatient(g, patient, M.bedX, cz, 1.25, 0.95, 1.72);
  KIT.nameplate(g, [patient.name, patient.sex + ' · ' + patient.age + '세'], 0, 0.96, 1.30, 0, 0.54, { accent: KIT.REGION_COLOR[patient.region] });

  KIT.therapist(M.bedX - 0.50, cz + side * 0.74, side > 0 ? Math.PI : 0, 'handson');
  // 구운 가구의 자리 — 붙박이장, 치료기 카트, 보호자 의자, 둥근 의자
  KIT.wallSolid(X(4.05), cz - 1.70, 1.02, 0.28); KIT.wallSolid(X(4.72), cz + 1.53, 0.28, 0.24); KIT.wallSolid(X(0.71), cz + 1.42, 0.27, 0.28); KIT.wallSolid(X(3.72), cz + 0.93, 0.17, 0.17);
  KIT.portal(M.corrWall, dz, Math.PI / 2, 1.05, null, { h: 2.12, t: 0.36 });

  // ── 문 앞 실명 사인 (복도 쪽) ──
  // 예전에는 환자 이름표에 '도수 N실'을 같이 적었는데, 방 이름은 들어가기 전에
  // 문에서 읽어야 한다. 벽 바깥(복도 쪽 x = corrWall + …)에 붙여야 보인다.
  // 눈높이(1.68m) 문 옆 사인 — 실제 병원도 방 이름은 문 옆에 붙인다.
  // 문 위(2.3m)에 달면 복도가 좁아 고개를 들어야 읽힌다.
  const roomSign = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.22),
    printedMat(makeSignCanvas('도수 ' + num + '실', 'Manual Therapy ' + num, KIT.ACCENT.manual || '#3f8fa8', 640, 176),
      { roughness: 0.4, envMapIntensity: 1.1 }));
  // 문선에 가리지 않도록 문 중심에서 1.10m 떨어뜨린다.
  roomSign.position.set(M.corrWall + 0.185, 1.68, dz + 1.10);
  roomSign.rotation.y = Math.PI / 2;
  s.add(roomSign);
  // 문 위 번호 — 복도 끝에서 방을 셀 때 쓰는 보조 표시 (목재 헤더 위)
  const doorPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.18),
    printedMat(makeTextCanvas([String(num).padStart(2, '0')], 200, 140, { border: '#6f7d60', color: '#6f7d60', fontSize: 88 }),
      { roughness: 0.45, envMapIntensity: 1.0 }));
  doorPlate.position.set(M.corrWall + 0.165, 2.52, dz);
  doorPlate.rotation.y = Math.PI / 2;
  s.add(doorPlate);
}

// ── 복도 ─────────────────────────────────────────────────────
// 도면의 복도에는 린넨 수납장과 화분이 있고, 끝에서 전기치료실로 이어진다.
function buildManualCorridor() {
  const Z = GAME.ZONE, M = Z.manual;
  const s = GAME.scene;
  const d = GAME.ROOM.d;

  // 벽·바닥·천장·창·붙박이장·대기 의자는 구운 방(tools/make_wards.py 의 r_corridor)에 들어 있다. 여기서는 부딪히는 자리만 막는다
  KIT.wallSolid(Z.divM - 0.38, -9.35, 0.24, 1.22);                      // 붙박이장
  [6.50, -0.40].forEach((z) => KIT.wallSolid(Z.divM - 0.44, z, 0.30, 0.92));   // 대기 의자
  KIT.plant(M.corrWall + 0.62, -d / 2 + 0.55);
  KIT.plant(Z.divM - 0.55, d / 2 - 0.55, -1);                          // 안쪽 끝은 운동검사실로 가는 문이라 옆 구석에 둔다

  // 복도 벽 안내 사인 — 어느 방향이 몇 번 방인지
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42),
    printedMat(makeTextCanvas(['도수치료실 01–05', '→ 안쪽 방향'], 512, 200, { border: '#6f7d60', fontSize: 52 }),
      { roughness: 0.5, envMapIntensity: 1.0 }));
  guide.position.set(Z.divM - 0.19, 1.65, M.entryZ + 1.9);
  guide.rotation.y = -Math.PI / 2;
  s.add(guide);

  // 손소독제 스탠드 (복도 입구)
  const san = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8), KIT.steel());
  pole.position.y = 0.55;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 10), KIT.steel(0x9aa6ad));
  base.position.y = 0.02;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.1), KIT.std(0xf4f6f8, { roughness: 0.4 }));
  box.position.y = 1.16;
  san.add(pole, base, box);
  san.position.set(Z.divM - 0.42, 0, M.entryZ - 1.25);
  s.add(san);
  KIT.solid(Z.divM - 0.42, M.entryZ - 1.25, 0.18, 0.18);
}
