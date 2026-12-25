// rooms/wards.js — 전기 · 운동 · 기능훈련 · 수 · 통증물리치료실과 운동검사실 · 동작분석실의 구운 방
//
// 도수치료실과 같은 방식이다. 벽·바닥·천장·치료대·붙박이 가구는 Blender 에서 빛까지 구워
// (tools/make_wards.py → assets/rooms/*.glb) 그림으로 입힌다. 환자·치료사·움직이는 기구만
// 실시간으로 그린다. 구운 방은 게임 좌표 그대로 만들었으므로 옮기지 않고 얹는다.
const WARDS = { ids: ['electro', 'exercise', 'func', 'hydro', 'wing', 'lab', 'motion', 'corridor'], nodes: {}, bedTop: 0.748, V: '6' };

WARDS.sky = () => KIT.cache('wardSky', () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#c9dfec'); g.addColorStop(0.55, '#eef1ea'); g.addColorStop(1, '#d9dfc8');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.filter = 'blur(4px)';
  x.fillStyle = 'rgba(196,200,200,.75)'; [[30, 84, 90, 120], [150, 104, 60, 90], [330, 74, 110, 130], [460, 100, 50, 90]].forEach((r) => x.fillRect(...r));
  for (let i = 0; i < 260; i++) { x.fillStyle = `hsla(${84 + Math.random() * 30},${14 + Math.random() * 14}%,${44 + Math.random() * 28}%,.5)`; x.beginPath(); x.arc(Math.random() * 512, 158 + Math.random() * 98, 5 + Math.random() * 15, 0, 7); x.fill(); }
  const t = RENDER.colorTex(c); t.flipY = false; return KIT.baked(t);   // glb 의 그림 좌표는 위아래가 반대다
});
WARDS.lamp = () => KIT.cache('wardLamp', () => {
  const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#fffaf1'; x.fillRect(0, 0, 4, 4);
  return KIT.baked(RENDER.colorTex(c));
});
// 낮은 화질에서는 그림을 반으로 줄여 그래픽 메모리를 아낀다
WARDS.shrink = function (t) {
  if (!RENDER.q || RENDER.q.reflect || !t || !t.image || t.image.width < 2048) return t;
  const c = document.createElement('canvas'); c.width = t.image.width / 2; c.height = t.image.height / 2;
  c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height);
  const n = t.clone(); n.source = new THREE.Source(c); n.needsUpdate = true; t.dispose(); return n;
};
WARDS.load = function (id) {
  const url = 'assets/rooms/' + id + '.glb?v=' + WARDS.V, get = () => new TX.GLTFLoader().loadAsync(url);
  return get().catch(get).then((r) => {
    const g = r.scene; g.userData.noBatch = true;
    g.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name || '';
      if (n === 'lamp') o.material = WARDS.lamp();
      else if (n === 'sky') o.material = WARDS.sky();
      else { const t = WARDS.shrink(o.material.map); t.anisotropy = RENDER.maxAniso || 4; o.material = KIT.baked(t); const k = { hydro: 0.88, wing: 0.90 }[id]; if (k) o.material.color.setScalar(k); }   // 창이 많은 방은 눈부시지 않게
      o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; o.updateMatrix();
    });
    WARDS.nodes[id] = g; GAME.scene.add(g);
  }).catch((e) => console.warn('[wards] ' + id + ' 방을 못 불러왔습니다', e));
};
function buildWards() {
  const Z = GAME.ZONE, W = GAME.ROOM.w / 2, D = GAME.ROOM.d / 2;
  // 사람과 기구의 그림자만 받는 투명한 바닥
  const shade = KIT.cache('wardShade', () => new THREE.ShadowMaterial({ opacity: 0.22, color: 0x14181c }));
  const P = Z.hydro.pool, y = 0.006;
  [[Z.manual.corrWall, Z.divM, -D, D], [Z.divM, Z.divE, -D, D], [Z.divE, W, -D, Z.hydro.wallZ], [Z.divE, P.cx - P.w / 2 - 0.2, Z.hydro.wallZ, D], [Z.wing.x0, Z.wing.x1, Z.wing.z0, Z.wing.z1], [Z.func.x0, Z.func.x1, Z.func.z0, Z.func.z1], [Z.lab.x0, Z.lab.x1, Z.lab.z0, Z.lab.z1], [Z.motion.x0, Z.motion.x1, Z.motion.z0, Z.motion.z1]].forEach(([x0, x1, z0, z1]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), shade);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; m.renderOrder = 1; GAME.scene.add(m);
  });
  WARDS.ready = Promise.all(WARDS.ids.map(WARDS.load)).then(() => { WARDS.done = true; });
  GAME.tickers.push(() => {
    const here = GAME.roomAt(GAME.player.x, GAME.player.z).replace(/\d+$/, ''), sees = window.MOTION && MOTION.SEES && MOTION.SEES[here];
    WARDS.ids.forEach((id) => { const g = WARDS.nodes[id]; if (g) g.visible = !sees || sees.includes(id); });
  });
}
// 구운 치료대 위에 눕는 환자. yaw 는 발끝이 향하는 쪽
WARDS.bed = function (patient, x, z, yaw, along) {
  const g = new THREE.Group(), headZ = -0.72;
  const fig = buildPatientFigure(patient); fig.position.set(0, WARDS.bedTop, headZ); g.add(fig);
  g.add(KIT.softPillow(0, WARDS.bedTop + 0.045, headZ - 0.05));
  const sh = new THREE.Mesh(KIT.cache('bedShade', () => new THREE.PlaneGeometry(0.77, 1.98)), KIT.cache('wardShade', () => new THREE.ShadowMaterial({ opacity: 0.22, color: 0x14181c })));
  sh.rotation.x = -Math.PI / 2; sh.position.y = WARDS.bedTop + 0.002; sh.receiveShadow = true; g.add(sh);
  g.position.set(x, 0, z); g.rotation.y = yaw; GAME.scene.add(g);
  const a = along === 'x';
  KIT.wallSolid(x, z, a ? 1.06 : 0.46, a ? 0.46 : 1.06);
  KIT.registerPatient(g, patient, x, z, a ? 1.25 : 0.80, a ? 0.95 : 1.28, 1.72);
  KIT.nameplate(g, [patient.name, patient.sex + ' · ' + patient.age + '세'], 0, 0.96, 1.30, 0, 0.54, { accent: KIT.REGION_COLOR[patient.region] });
  return g;
};
// 비어 있는 치료대 — 다음 환자를 맞을 수 있게 베개만 놓아 둔다
WARDS.freeBed = function (x, z, yaw) {
  const g = new THREE.Group(); g.add(KIT.softPillow(0, WARDS.bedTop + 0.045, -0.77));
  g.position.set(x, 0, z); g.rotation.y = yaw; GAME.scene.add(g); KIT.wallSolid(x, z, 0.46, 1.06);
};
