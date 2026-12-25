// rooms/lab.js — 스포츠재활·운동검사실과 동작분석실
//
// 운동검사실은 도수치료실 복도 끝과 통증물리치료실 옆문, 두 곳에서 들어온다. 검사하면서 운동하는 방이다.
//   p33 계측 트레드밀 — 심전도 감시 + 보행 분석      p34 검사용 자전거 — 호흡가스 마스크를 쓴 운동부하검사
//   p35 등속성 근력 검사기 — 표면 근전도(EMG)        그 옆은 등속성 운동 장비
// 안쪽 문을 지나면 동작분석실이다. p36 균형 검사, 지면반력판이 든 보행로, 카메라 여덟 대가 있다.

const LAB = { anim: [], tex: {} };

LAB.box = (g, w, h, d, x, y, z, mat, r) => {
  const m = new THREE.Mesh(KIT.rbox(w, h, d, r === undefined ? 0.012 : r), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
};
LAB.rod = (g, a, b, r, mat) => {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat);
  m.position.copy(p).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; g.add(m); return m;
};
LAB.mats = () => ({
  white: KIT.std(0xeef1f2, { roughness: 0.42 }), dark: KIT.std(0x2b343b, { roughness: 0.6 }), navy: KIT.std(0x24476b, { roughness: 0.5 }),
  steel: KIT.steel(0xb7c0c5), pad: KIT.leather(0x2c3a47), rubber: KIT.std(0x1f2326, { roughness: 0.92 }),
});

// ── 화면 그림 ───────────────────────────────────────────────
// 화면마다 캔버스 한 장. 흐르는 선은 그림을 다시 그리지 않고 줄 하나를 옮겨 표현한다.
LAB.screen = function (kind) {
  const w = 768, h = 432, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const F = (s, wt) => KIT.signFont(s, wt || 600);
  const text = (t, x, y, s, col, al, wt) => { c.font = F(s, wt); c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const line = (col, lw, fn, x0, x1, step) => { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); for (let x = x0; x <= x1; x += step || 2) { const y = fn(x); x === x0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
  const head = (t, s) => { c.fillStyle = '#24476b'; c.fillRect(0, 0, w, 54); text(t, 22, 28, 27, '#fff', 'left', 700); text(s, w - 22, 28, 20, '#c9d8e6', 'right'); };
  const g = (v, m, s) => Math.exp(-((v - m) ** 2) / (2 * s * s));
  if (kind === 'ecg') {
    c.fillStyle = '#10181e'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,160,150,0.13)'; c.lineWidth = 1;
    for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const beat = (x) => { const v = (x % 96) / 96; return g(v, .2, .03) * 8 - g(v, .36, .011) * 8 + g(v, .39, .012) * 52 - g(v, .42, .012) * 14 + g(v, .64, .05) * 14; };
    [['II', 84], ['V2', 180], ['V5', 276]].forEach(([n, y], i) => { line('#7fe0a5', 2.6, (x) => y + 20 - beat(x + i * 9) * [1, .8, 1.15][i], 40, 590); text(n, 10, y - 24, 18, '#9fc7b4'); });
    [['심박수', '118', '#7fe0a5'], ['혈압', '164/86', '#f2c46d'], ['산소포화도', '97%', '#7fc4f2'], ['RPE', '13', '#e6ecef']].forEach(([a, b, col], i) => { text(a, 612, 38 + i * 100, 19, '#8fa3ad'); text(b, 612, 78 + i * 100, i === 1 ? 38 : 48, col, 'left', 800); });
    line('#7fc4f2', 2.4, (x) => 384 - Math.sin(x / 34) * 15, 40, 590);
  } else {
    c.fillStyle = '#f7f9fa'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#dfe6ea'; c.lineWidth = 1.5;
    if (kind === 'gait') {
      head('보행 분석', '시속 1.9 km · 평지');
      [['엉덩관절', 0], ['무릎', 1], ['발목', 2]].forEach(([n, i]) => {
        const y = 74 + i * 116; c.strokeRect(300, y, 446, 100); text(n, 312, y + 18, 18, '#5d7180');
        const f = [(v) => Math.cos(v * 6.28) * 28, (v) => g(v, .15, .07) * 16 + g(v, .73, .09) * 58 - 26, (v) => g(v, .45, .13) * 26 - g(v, .63, .05) * 38][i];
        line('#2f7fb8', 3.5, (x) => y + 58 - f((x - 300) / 446), 304, 742); line('#d9685e', 3.5, (x) => y + 60 - f(((x - 300) / 446)) * .84, 304, 742);
      });
      text('왼쪽', 660, 92, 17, '#2f7fb8'); text('오른쪽', 700, 92, 17, '#d9685e');
      // 발바닥 압력
      [[95, 0], [205, 1]].forEach(([x, k]) => [[0, 120, 34, 26, '#f2a65a'], [0, 138, 18, 14, '#d9483b'], [k ? -6 : 6, 190, 22, 48, '#8fcf9a'], [0, 262, 27, 34, '#f2d15a'], [0, 268, 14, 18, '#e8843c']].forEach(([dx, y, rx, ry, col]) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y, rx, ry, 0, 0, 7); c.fill(); }));
      text('발바닥 압력', 150, 336, 20, '#1d3040', 'center'); text('보폭 48 cm · 디딤기 67%', 150, 374, 19, '#5d7180', 'center');
    } else if (kind === 'emg') {
      head('표면 근전도 (EMG)', '한 발 무릎 폄');
      ['안쪽넓은근', '가쪽넓은근', '넙다리뒤근육', '큰볼기근'].forEach((n, i) => {
        const y = 100 + i * 84; c.strokeRect(176, y - 34, 570, 74); text(n, 164, y, 20, '#1d3040', 'right');
        const a = [27, 30, 10, 15][i]; let s = i * 91 + 7;
        line(['#2f7fb8', '#3f9d8f', '#c98a3a', '#8a6fc0'][i], 1.8, (x) => { s = (s * 16807) % 2147483647; const v = ((x - 176) / 142 + i * .06) % 1; return y + 3 + (s / 2147483647 - .5) * 2 * (3 + a * g(v, .42, .15)); }, 180, 742, 2);
      });
    } else if (kind === 'torque') {
      head('등속성 근력 검사', '60°/초 · 5회');
      c.strokeRect(60, 76, 430, 300);
      const y = (k) => (x) => 372 - g((x - 60) / 430, .45, .2) * k;
      line('#2f7fb8', 5, y(262), 64, 486); line('#d9685e', 5, y(207), 64, 486);
      text('왼쪽', 510, 104, 22, '#2f7fb8'); text('오른쪽', 510, 138, 22, '#d9685e');
      text('대칭지수', 510, 220, 22, '#5d7180'); text('79%', 510, 278, 72, '#d9685e', 'left', 800); text('목표 90% 이상', 510, 338, 21, '#5d7180');
      text('무릎 각도', 275, 402, 19, '#5d7180', 'center');
    } else if (kind === 'cpet') {
      head('운동부하 호흡가스검사', '자전거 · 매분 10 W 증가');
      c.strokeRect(60, 76, 430, 300);
      const V = (k, p) => (x) => { const v = (x - 60) / 430; return 366 - (v < .16 ? .16 : v) * k - Math.max(0, v - .62) * p; };
      line('#2f7fb8', 4.5, V(200, 0), 64, 486); line('#d9685e', 4.5, V(178, 150), 64, 486);
      c.setLineDash([7, 7]); c.strokeStyle = '#8a98a2'; c.lineWidth = 2; c.beginPath(); c.moveTo(327, 80); c.lineTo(327, 374); c.stroke(); c.setLineDash([]);
      text('환기역치', 318, 98, 19, '#5d7180', 'right'); text('산소섭취량', 510, 104, 22, '#2f7fb8'); text('이산화탄소배출량', 510, 138, 22, '#d9685e');
      text('부하', 510, 212, 22, '#5d7180'); text('50 W', 510, 262, 60, '#1d3040', 'left', 800); text('운동자각도 13', 510, 324, 24, '#5d7180');
      text('시간', 275, 402, 19, '#5d7180', 'center');
    } else if (kind === 'skeleton') {
      c.fillStyle = '#1b2329'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,170,180,.22)';
      for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(384 + i * 26, 270); c.lineTo(384 + i * 74, 432); c.stroke(); } for (let i = 0; i < 6; i++) { const y = 270 + i * i * 6.4; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      const man = (x, k) => { const P = { h: [0, -232], n: [0, -200], p: [0, -112], ls: [-20, -192], rs: [20, -192], le: [-20 - 22 * k, -150], re: [20 + 22 * k, -150], lw: [-14 + 30 * k, -118], rw: [22 + 40 * k, -122], lk: [18 * k, -60], rk: [-14 * k, -58], la: [30 * k, -4], ra: [-44 * k, -14] };
        const L2 = [['h', 'n'], ['n', 'p'], ['ls', 'rs'], ['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw'], ['p', 'lk'], ['lk', 'la'], ['p', 'rk'], ['rk', 'ra']];
        c.lineWidth = 4; L2.forEach(([a, b], i) => { c.strokeStyle = i > 8 || i === 5 || i === 6 ? '#e08a7c' : '#8fc3da'; c.beginPath(); c.moveTo(x + P[a][0], 372 + P[a][1]); c.lineTo(x + P[b][0], 372 + P[b][1]); c.stroke(); });
        Object.values(P).forEach(([a, b]) => { c.fillStyle = '#f4f6f7'; c.beginPath(); c.arc(x + a, 372 + b, 6, 0, 7); c.fill(); }); };
      [[190, -1], [384, .2], [580, 1]].forEach(([x, k]) => man(x, k)); text('3차원 동작 분석', 22, 32, 26, '#e6ecef', 'left', 700); text('카메라 8대 · 200 Hz', w - 22, 32, 20, '#9fb0ba', 'right');
    } else if (kind === 'balance') {
      head('균형 · 착지 검사', '왼발 서기 30초');
      [140, 100, 58].forEach((r, i) => { c.fillStyle = ['#e9eef1', '#d5e6da', '#a9d6b6'][i]; c.beginPath(); c.arc(200, 240, r, 0, 7); c.fill(); });
      c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(60, 240); c.lineTo(340, 240); c.moveTo(200, 100); c.lineTo(200, 380); c.stroke();
      c.strokeStyle = '#d9483b'; c.lineWidth = 3; c.beginPath();
      for (let t = 0; t < 60; t += .1) { const px = 212 + Math.sin(t * 1.3) * 34 + Math.sin(t * 3.7) * 18, py = 232 + Math.cos(t * 1.7) * 30 + Math.sin(t * 2.9) * 16; t ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      text('착지 힘 대칭', 390, 92, 22, '#5d7180');
      [['왼', 81, '#d9685e'], ['오른', 100, '#2f7fb8']].forEach(([n, v, col], i) => { c.fillStyle = col; c.fillRect(450, 116 + i * 58, v * 2.6, 40); text(n, 390, 137 + i * 58, 22, '#1d3040'); text(v + '%', 462, 137 + i * 58, 22, '#fff', 'left', 700); });
      text('안정화 시간', 390, 270, 22, '#5d7180'); text('왼 1.9초 · 오른 1.2초', 390, 312, 30, '#1d3040', 'left', 700); text('목표: 좌우 차이 10% 이내', 390, 364, 21, '#5d7180');
    }
  }
  return RENDER.colorTex(cv);
};
// 모니터 — 몸체 + 화면. sweep 을 주면 흰 줄이 화면을 훑는다
LAB.monitor = function (g, kind, w, x, y, z, yaw, pitch, sweep) {
  const M = LAB.mats(), m = new THREE.Group(), h = w * 432 / 768;
  LAB.box(m, w + 0.035, h + 0.035, 0.035, 0, 0, -0.019, M.dark, 0.01);
  const tex = LAB.tex[kind] || (LAB.tex[kind] = LAB.screen(kind));
  m.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), KIT.cache('labScreen:' + kind, () => new THREE.MeshBasicMaterial({ map: tex, color: 0xdedede }))));
  if (sweep) {
    const [a, b, y0, y1] = sweep;
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.012, h * (y1 - y0)), KIT.cache('labSweep', () => new THREE.MeshBasicMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.8 })));
    bar.position.set(0, h * (0.5 - (y0 + y1) / 2), 0.003); m.add(bar);
    LAB.anim.push((t) => { bar.position.x = w * (a - 0.5 + (b - a) * ((t * 0.22) % 1)); });
  }
  m.position.set(x, y, z); m.rotation.set(pitch || 0, yaw || 0, 0, 'YXZ'); g.add(m); return m;
};
// 바퀴 달린 장비대
LAB.cart = function (g, x, z, yaw, kind, sweep) {   // 카트 몸체는 구운 방에 있고 화면만 그린다
  const c = new THREE.Group();
  LAB.monitor(c, kind, 0.62, 0, 1.36, -0.05, 0, -0.10, sweep);
  c.position.set(x, 0, z); c.rotation.y = yaw; g.add(c); KIT.solid(x, z, 0.32, 0.30); return c;
};

function buildLab() {
  const L = GAME.ZONE.lab, M = GAME.ZONE.motion;
  labShell(L, M);
  const g = new THREE.Group(); GAME.scene.add(g);
  labTreadmill(g, PATIENTS[32], -12.50, 14.70);
  labBike(g, PATIENTS[33], -9.00, 14.30);
  labDynamometer(g, PATIENTS[34], -12.40, 19.70);
  labDynoFree(g, -8.90, 19.90);
  labGym(g, L);

  KIT.therapist(-11.35, 14.10, -Math.PI * 0.62, 'stand', 'staff_kf');    // 보행 검사
  KIT.therapist(-8.02, 13.95, -Math.PI / 2, 'handson', 'staff_kf2');     // 운동부하검사
  KIT.therapist(-11.25, 18.93, -Math.PI * 0.72, 'stand', 'staff_km');    // 근전도 검사
  KIT.therapist(-7.55, 19.10, -Math.PI * 0.70, 'stand', 'staff_km2');    // 등속성 운동 준비
  if (!(window.MOTION && MOTION.still)) GAME.tickers.push(() => {
    if (GAME.player.z < L.z0 - 6 || GAME.player.x > L.x1 + 5) return;
    LAB.anim.forEach((f) => f(MOTION.t));
  });
}

// ── 방 ──────────────────────────────────────────────────────
// 벽·바닥·천장·창·붙박이장은 구운 방(assets/rooms/lab.glb, motion.glb)에 있다. 여기서는 기구와 사람만 놓는다.
LAB.live = (o) => { o.userData.noBatch = true; return o; };

function labShell(L, M) {
  const s = GAME.scene, h = GAME.ROOM.h, K = LAB.mats();
  // 통증물리치료실과 나누는 벽, 동작분석실과 나누는 벽
  KIT.wallRun({ axis: 'z', at: L.x1, from: L.z0, to: L.z1, openings: [{ c: L.doorZ, w: L.doorW }], skirt: false, mat: KIT.std(0xdbdcd8, { roughness: 0.9, envMapIntensity: 0.7 }) });
  KIT.wallRun({ axis: 'x', at: (L.z1 + M.z0) / 2, from: L.x0, to: L.x1, openings: [{ c: M.doorX, w: M.doorW }], skirt: false });
  const lab = ['스포츠재활·운동검사실', 'Sports Rehab & Exercise Testing'];
  KIT.portal(L.x1, L.doorZ, Math.PI / 2, L.doorW, lab, { accent: KIT.ACCENT.lab });
  KIT.portal(L.corrX, L.z0 - 0.10, 0, L.corrW, lab, { accent: KIT.ACCENT.lab });
  KIT.portal(M.doorX, (L.z1 + M.z0) / 2, 0, M.doorW, ['동작분석실', 'Motion Analysis Laboratory'], { accent: '#5a6fa8' });
  KIT.wallSolid(L.x1 - 0.40, 20.90, 0.26, 2.02); KIT.wallSolid(L.x1 - 0.44, 17.30, 0.30, 0.95);   // 붙박이장, 대기 의자

  const g = new THREE.Group(); s.add(g);
  LAB.monitor(g, 'gait', 1.75, -12.50, 2.12, L.z0 + 0.13, 0, 0, [0.392, 0.970, 0.17, 0.95]);
  LAB.monitor(g, 'cpet', 1.60, -9.20, 2.12, L.z0 + 0.13, 0, 0);
  LAB.monitor(g, 'torque', 1.60, L.x0 + 0.13, 2.12, 19.60, Math.PI / 2, 0);
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.00), printedMat(makeTextCanvas(['운동 복귀 기준', '근력 대칭 90% 이상', '점프 대칭 90% 이상', '착지 자세 · 심리 준비'], 640, 440, { bg: '#fbfcfc', color: '#1d3040', accent: '#e06a62', fontSize: 50 })));
  chart.position.set(-9.10, 1.95, L.z1 - 0.10); chart.rotation.y = Math.PI; s.add(chart);

  // 응급 카트와 자동심장충격기 — 운동부하검사 자리 가까이
  KIT.solid(-7.45, L.z0 + 0.36, 0.36, 0.30);
  KIT.plant(L.x0 + 0.50, L.z0 + 0.50); KIT.plant(L.x1 - 0.55, L.z1 - 0.50, -1); KIT.clock(L.x1 - 0.19, 2.25, 16.35, -Math.PI / 2);
}

// 운동하는 자리 — 아령 거치대, 벤치, 짐볼, 매트
function labGym(g, L) {   // 모양은 구운 방(tools/gear.py)에 있다
  [[-11.60, L.z1 - 0.42, 1.20, 0.28], [-13.85, 23.30, 0.28, 0.66], [-14.35, 21.25, 0.325, 0.325], [-14.25, 24.55, 0.275, 0.275]].forEach((q) => KIT.solid(...q));
}

// ── 동작분석실 ───────────────────────────────────────────────
function buildMotionLab() {
  const M = GAME.ZONE.motion, L = GAME.ZONE.lab, s = GAME.scene, h = GAME.ROOM.h, K = LAB.mats(), g = new THREE.Group(); s.add(g);
  KIT.wallSolid(M.x0 + 0.32, 27.00, 0.26, 0.92);        // 붙박이장
  const tz = 29.70;
  labTrack(g, -14.00, tz);
  labBalance(g, PATIENTS[35], -12.60, 27.40);
  KIT.therapist(-11.62, 27.40, -Math.PI / 2, 'handson', 'staff_kf2');
  labJump(g, -10.60, tz);
  LAB.monitor(g, 'gait', 1.75, -11.60, 2.12, M.z1 - 0.13, Math.PI, 0, [0.392, 0.970, 0.17, 0.95]);
  LAB.monitor(g, 'balance', 1.60, -12.60, 2.12, M.z0 + 0.13, 0, 0);
  // 조작대 — 화면 두 장 앞에 검사자가 선다
  const c = new THREE.Group(); LAB.box(c, 1.70, 0.045, 0.66, 0, 0.94, 0, K.white, 0.012); [-0.78, 0.78].forEach((x) => LAB.box(c, 0.05, 0.92, 0.56, x, 0.46, 0, K.dark, 0.01));
  LAB.monitor(c, 'skeleton', 0.66, -0.38, 1.27, -0.12, 0.10, -0.06); LAB.monitor(c, 'gait', 0.66, 0.38, 1.27, -0.12, -0.10, -0.06); LAB.box(c, 0.42, 0.018, 0.14, 0, 0.972, 0.16, K.dark, 0.005);
  c.position.set(-9.35, 0, M.z0 + 0.50); g.add(c); KIT.solid(-9.35, M.z0 + 0.50, 0.88, 0.36);
  KIT.therapist(-9.35, M.z0 + 1.25, Math.PI, 'stand', 'staff_km2');
  // 카메라 여덟 대 — 천장 레일에 달려 보행로 가운데를 본다
  const ring = KIT.std(0x9a3f38, { roughness: 0.3 });
  [M.z0 + 0.45, M.z1 - 0.45].forEach((z) => { LAB.rod(g, [M.x0 + 0.5, h - 0.16, z], [M.x1 - 0.5, h - 0.16, z], 0.022, K.steel); [-13.6, -11.0, -8.2, -5.4].forEach((x) => {
    const q = new THREE.Group(); LAB.box(q, 0.11, 0.11, 0.14, 0, 0, 0, K.dark, 0.02); LAB.rod(q, [0, 0.05, 0], [0, 0.17, 0], 0.012, K.steel);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.010, 8, 20), ring); r.position.z = 0.072; q.add(r); q.position.set(x, h - 0.36, z); q.lookAt(-9.8, 0.9, tz); s.add(q);
  }); });
  KIT.plant(M.x1 - 0.55, M.z1 - 0.50); KIT.clock(-11.15, 2.45, M.z0 + 0.12, 0);
}
// 점프 상자와 높이뛰기 측정대
function labJump(g, fx, tz) {
  const M = LAB.mats(), f = new THREE.Group();
  LAB.box(f, 1.30, 0.020, 0.72, 0, 0.012, 0, M.dark, 0.004); [-0.31, 0.31].forEach((s) => LAB.box(f, 0.58, 0.024, 0.62, s, 0.016, 0, KIT.std(0x9fb0ba, { roughness: 0.5, metalness: 0.3 }), 0.004));
  f.position.set(fx, 0, tz); g.add(f);
  const x = -5.10, z = 31.60, bx = KIT.std(0xd2b083, { roughness: 0.8 });
  LAB.box(g, 0.75, 0.45, 0.52, x - 1.7, 0.225, z, bx, 0.02); LAB.box(g, 0.60, 0.16, 0.42, x - 1.7, 0.53, z, M.pad, 0.03); KIT.solid(x - 1.7, z, 0.42, 0.32);
  LAB.rod(g, [x, 0, z], [x, 2.55, z], 0.028, M.steel); const vb = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.04, 28), M.dark); vb.position.set(x, 0.02, z); g.add(vb);
  const vane = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.008, 0.022), KIT.std(0xe06a62, { roughness: 0.5 }), 20), m4 = new THREE.Matrix4();
  for (let i = 0; i < 20; i++) { m4.setPosition(x - 0.13, 2.02 + i * 0.026, z); vane.setMatrixAt(i, m4); } g.add(vane); KIT.solid(x, z, 0.30, 0.30);
}

// 이름표 받침 — 환자 앞쪽 옆에 선다
function labPlate(g, patient, x, z, yaw) {
  const p = new THREE.Group(), M = LAB.mats();
  LAB.rod(p, [0, 0, 0], [0, 0.92, 0], 0.02, M.steel);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 20), M.dark); b.position.y = 0.013; p.add(b);
  KIT.nameplate(p, [patient.name, patient.sex + ' · ' + patient.age + '세'], 0, 1.02, 0.03, 0, 0.60, { accent: KIT.REGION_COLOR[patient.region] });
  p.position.set(x, 0, z); p.rotation.y = yaw; g.add(p);
}
// 환자를 세우고 뼈 손잡이를 돌려준다
function labPatient(patient, x, y, z, yaw, stance, hw, hd) {
  const g = new THREE.Group();
  window.HUMANS && (HUMANS.lastRig = null);
  g.add(buildPatientFigure(patient, { stance }));
  g.position.set(x, y, z); g.rotation.y = yaw; GAME.scene.add(g);
  KIT.registerPatient(g, patient, x, z, hw, hd, 2.0);
  g.updateMatrixWorld(true);
  return window.HUMANS && HUMANS.lastRig;
}
const labPos = (b) => b.getWorldPosition(new THREE.Vector3());
// 뼈에 붙는 작은 물건 (전극·반사 표식)
function labStick(bone, pos, geo, mat) {
  const m = new THREE.Mesh(geo, mat); m.position.copy(pos); GAME.scene.add(m); m.updateMatrixWorld(true); bone.attach(m); return m;
}

// ── 계측 트레드밀 (보행 분석 + 심전도) ───────────────────────
function labTreadmill(g, patient, x, z) {
  const M = LAB.mats(), t = new THREE.Group();          // 로컬 +z 가 앞(걷는 방향)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#23282c'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#343b41'; for (let i = 0; i < 8; i++) c.fillRect(0, i * 32, 64, 3); c.fillStyle = '#cfd8dc'; c.fillRect(0, 0, 64, 5);
  const bt = RENDER.colorTex(cv); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1, 1.6);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.96), printedMat(bt, { roughness: 0.9 })); belt.rotation.x = -Math.PI / 2; belt.rotation.z = Math.PI; belt.position.y = 0.176; belt.receiveShadow = true; t.add(belt);
  LAB.anim.push((s) => { bt.offset.y = -(s * 0.42) % 1; });
  t.position.set(x, 0, z); t.rotation.y = Math.PI; g.add(t);
  KIT.solid(x, z, 0.55, 1.10);
  const r = labPatient(patient, x, 0.18, z + 0.10, Math.PI, 'treadmill', 0.85, 1.25);
  labPlate(g, patient, x - 0.88, z - 1.02, Math.PI);
  LAB.cart(g, x + 1.02, z + 0.98, Math.PI * 1.12, 'ecg', [0.052, 0.768, 0.02, 0.98]);
  if (!r) return;
  r.rail = true;
  // 반사 표식과 심전도 선
  const ball = new THREE.SphereGeometry(0.016, 10, 8), sm = KIT.cache('labMarker', () => new THREE.MeshStandardMaterial({ color: 0xf2f4f5, emissive: 0x8d9498, roughness: 0.3 }));
  [['Right', 1], ['Left', -1]].forEach(([s, k]) => [['UpLeg', 0.10], ['Leg', 0.085], ['Foot', 0.055]].forEach(([n, o]) => { const b = r.bones[s + n], p = labPos(b); p.x += k * o; labStick(b, p, ball, sm); }));
  const ch = labPos(r.bones.Spine2), wire = new THREE.CatmullRomCurve3([new THREE.Vector3(ch.x + 0.06, ch.y - 0.04, ch.z - 0.15), new THREE.Vector3(x + 0.36, 0.98, z - 0.02), new THREE.Vector3(x + 0.62, 0.70, z + 0.42), new THREE.Vector3(x + 0.98, 0.52, z + 0.86)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 28, 0.006, 6), M.dark));
}

// ── 검사용 자전거 ───────────────────────────────────────────
function labBike(g, patient, x, z) {
  const M = LAB.mats(), b = new THREE.Group(), CY = 0.36, CZ = 0.20;
  LAB.monitor(b, 'ecg', 0.30, 0, 1.34, 0.52, Math.PI, -0.5);
  const crank = LAB.live(new THREE.Group()); crank.position.set(0, CY, CZ); b.add(crank);
  [[1, 1], [-1, -1]].forEach(([s, k]) => { LAB.box(crank, 0.022, 0.18, 0.03, s * 0.085, k * 0.085, 0, M.steel, 0.004); });
  const ped = [1, -1].map((s) => LAB.live(LAB.box(b, 0.095, 0.022, 0.13, s * 0.14, CY, CZ, M.dark, 0.006)));
  b.position.set(x, 0, z); g.add(b); KIT.solid(x, z, 0.36, 0.72);
  const r = labPatient(patient, x, 0, z - 0.14, 0, 'bike', 0.85, 1.0);
  labPlate(g, patient, x + 0.80, z + 0.62, 0);
  LAB.cart(g, x - 0.98, z - 0.62, 0.62, 'ecg', [0.052, 0.768, 0.02, 0.98]);
  LAB.cart(g, x - 1.02, z + 0.42, 1.05, 'cpet');
  const spin = (t) => { const a = MOTION.pedalAngle(t); crank.rotation.x = a; ped.forEach((p, i) => { const q = a + i * Math.PI; p.position.y = CY + Math.cos(q) * 0.17; p.position.z = CZ + Math.sin(q) * 0.17; }); };
  if (!window.MOTION) return;
  spin(0); LAB.anim.push(spin);
  if (!r) return;
  r.pedal = { cy: CY, cz: CZ + 0.14, r: 0.17 };         // 환자 원점 기준
  MOTION.pedal(r, 0);
  labMask(g, r, new THREE.Vector3(x - 0.80, 0.98, z + 0.44));
}

// ── 호흡가스 마스크 ─────────────────────────────────────────
// 코끝을 피부 꼭짓점에서 찾아 그 자리에 씌운다. 사람이 바뀌어도 얼굴에 맞는다.
function labMask(g, r, to) {
  const hy = labPos(r.bones.Head).y, v = new THREE.Vector3(), P = [];
  r.model.updateMatrixWorld(true);
  r.model.traverse((o) => {
    if (!o.isSkinnedMesh || !/PT_Skin/.test(o.material.name)) return;
    o.skeleton.update(); const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); if (v.y > hy) P.push(v.clone()); }
  });
  if (!P.length) return;
  const nose = P.reduce((a, b) => (b.z > a.z ? b : a)), ring = P.filter((p) => Math.abs(p.y - nose.y) < 0.02);
  const hx = Math.max(...ring.map((p) => Math.abs(p.x - nose.x))), bz = Math.min(...ring.map((p) => p.z));
  const cup = KIT.cache('maskCup', () => new THREE.MeshStandardMaterial({ color: 0x6fa9c4, roughness: 0.35, transparent: true, opacity: 0.88 }));
  const m = new THREE.Group(); m.position.set(nose.x, nose.y - 0.022, nose.z - 0.012); GAME.scene.add(m);
  const c = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), cup); c.scale.set(0.041, 0.050, 0.040); m.add(c);
  const port = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.045, 20), LAB.mats().white); port.rotation.x = Math.PI / 2 + 0.35; port.position.set(0, -0.012, 0.048); m.add(port);
  const st = KIT.std(0x2f4654, { roughness: 0.9 }), dz = nose.z - bz;
  [[0.018, 0.30], [-0.010, -0.08]].forEach(([y, tilt]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), st); t.scale.set(hx + 0.007, dz / 2 + 0.002, 0.10); t.rotation.x = Math.PI / 2 + tilt; t.position.set(0, y + 0.02, -dz / 2 + 0.004); m.add(t); });
  m.updateMatrixWorld(true); r.bones.Head.attach(m); r.mask = true;
  const a = new THREE.Vector3(nose.x, nose.y - 0.055, nose.z + 0.055), mid = a.clone().lerp(to, 0.5); mid.y -= 0.26; mid.z += 0.10;
  const hose = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(-0.03, -0.07, 0.06)), mid, to]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hose, 40, 0.011, 10), KIT.std(0xd8dfe2, { roughness: 0.5 })));
}

// 트레드밀·자전거·등속성 검사기의 몸체는 구운 방(tools/gear.py)에 있다. 여기서는 움직이는 부분만 그린다.
// ── 등속성 근력 검사기 + 근전도 ──────────────────────────────
function labDynoChair(g, x, z) { KIT.solid(x, z, 0.60, 0.72); }
// 회전축 머리와 지렛대. kn 은 무릎 자리
function labDynoHead(g, kn) {
  const M = LAB.mats(), hx = kn.x + 0.27; KIT.solid(hx + 0.2, kn.z, 0.22, 0.24);
  const arm = LAB.live(new THREE.Group()); LAB.box(arm, 0.035, 0.40, 0.045, -0.06, -0.18, 0, M.steel, 0.006); LAB.box(arm, 0.23, 0.115, 0.075, -0.20, -0.33, -0.075, M.pad, 0.032);
  arm.position.set(hx, kn.y, kn.z); g.add(arm); return arm;
}
// 등속성 운동 장비 — 다음 사람을 위해 지렛대가 천천히 시험 운전 중이다
function labDynoFree(g, x, z) {
  labDynoChair(g, x, z);
  const arm = labDynoHead(g, new THREE.Vector3(x + 0.10, 0.70, z - 0.36));
  LAB.anim.push((t) => { arm.rotation.x = 0.62 - Math.cos(t * 0.9) * 0.60; });
  LAB.cart(g, x + 1.12, z + 0.72, Math.PI * 1.14, 'torque');
}
function labDynamometer(g, patient, x, z) {
  const M = LAB.mats(); labDynoChair(g, x, z);
  const r = labPatient(patient, x, 0, z + 0.06, Math.PI, 'dyno', 0.95, 1.05);
  labPlate(g, patient, x - 0.92, z - 0.92, Math.PI);
  LAB.cart(g, x + 1.12, z + 0.72, Math.PI * 1.14, 'emg', [0.235, 0.965, 0.14, 0.99]);
  if (!r) return;
  const kn = labPos(r.bones.RightLeg), arm = labDynoHead(g, kn);     // 오른 무릎에 축을 맞춘다. 돌아선 사람의 오른쪽은 +x
  const follow = () => { const k = labPos(r.bones.RightLeg), a = labPos(r.bones.RightFoot); arm.rotation.x = Math.atan2(-(a.z - k.z), -(a.y - k.y)); };
  follow(); LAB.anim.push(follow);
  // 전극 — 넙다리 앞 아래쪽 두 쌍, 장딴지 한 쌍
  const up = labPos(r.bones.RightUpLeg), an = labPos(r.bones.RightFoot), geo = new THREE.CylinderGeometry(0.019, 0.019, 0.008, 18), wm = KIT.std(0xf7f8f8, { roughness: 0.5 }), P = [];
  [[0.80, 0.035], [0.87, 0.035], [0.74, -0.03], [0.81, -0.03]].forEach(([f, sx]) => { const p = up.clone().lerp(kn, f); p.y += 0.076; p.x += sx; P.push(labStick(r.bones.RightUpLeg, p, geo, wm)); });
  [[0.30], [0.40]].forEach(([f]) => { const p = kn.clone().lerp(an, f); p.x += 0.056; const m = labStick(r.bones.RightLeg, p, geo, wm); m.rotateZ(Math.PI / 2); });
  const e = labPos(P[0]), wire = new THREE.CatmullRomCurve3([e, new THREE.Vector3(e.x + 0.12, e.y + 0.10, e.z + 0.10), new THREE.Vector3(x + 0.62, 0.72, z + 0.30), new THREE.Vector3(x + 1.08, 0.52, z + 0.64)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 28, 0.005, 6), KIT.std(0x3f8fa8, { roughness: 0.6 })));
}

// ── 균형판 ─────────────────────────────────────
function labBalance(g, patient, x, z) {
  const M = LAB.mats(), t = new THREE.Group();
  LAB.box(t, 1.02, 0.13, 1.02, 0, 0.065, 0, M.white, 0.04);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.41, 0.045, 48), M.navy); disc.position.y = 0.150; disc.receiveShadow = true; t.add(LAB.live(disc));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.004, 6, 48), M.white); ring.rotation.x = Math.PI / 2; ring.position.y = 0.174; t.add(ring);
  [-0.47, 0.47].forEach((s) => { LAB.rod(t, [s, 0.12, -0.44], [s, 1.02, -0.44], 0.022, M.steel); LAB.rod(t, [s, 1.02, -0.44], [s, 1.02, 0.12], 0.022, M.steel); LAB.rod(t, [s, 1.02, 0.12], [s, 0.12, 0.26], 0.022, M.steel); });
  t.position.set(x, 0, z); g.add(t); KIT.solid(x, z, 0.55, 0.55);
  labPatient(patient, x, 0.173, z, 0, 'oneleg', 0.75, 0.85);
  labPlate(g, patient, x - 0.86, z + 0.62, 0);
  LAB.anim.push((s) => { disc.rotation.x = Math.sin(s * 1.9) * 0.02; disc.rotation.z = Math.sin(s * 1.3) * 0.02; });
}

// ── 인조잔디 레인 ───────────────────────────────────────────
function labTrack(g, x0, z) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#4f8a4c'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { c.strokeStyle = ['rgba(120,175,95,.5)', 'rgba(45,95,50,.5)', 'rgba(150,190,110,.3)'][i % 3]; const x = Math.random() * 256, y = Math.random() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.random() * 4 - 2, y - 5); c.stroke(); }
  const tx = RENDER.colorTex(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; const len = 8.4; tx.repeat.set(len / 1.1, 1);
  const cx = x0 + len / 2, W = 1.10, M = LAB.mats();
  const turf = new THREE.Mesh(new THREE.BoxGeometry(len, 0.014, W), printedMat(tx, { roughness: 1, envMapIntensity: 0.3 })); turf.position.set(cx, 0.007, z); turf.receiveShadow = true; g.add(turf);
  const wm = KIT.std(0xf4f6f4, { roughness: 0.95 });
  [-1, 1].forEach((s) => LAB.box(g, len, 0.003, 0.05, cx, 0.0155, z + s * (W / 2 - 0.05), wm, 0));
  [0.4, 2.3, 4.2, 6.1, 8.0].forEach((o) => LAB.box(g, 0.05, 0.003, W - 0.1, x0 + o, 0.0156, z, wm, 0));
  // 구간 기록기 두 쌍
  [x0 + 0.4, x0 + 8.0].forEach((x) => [-1, 1].forEach((s) => {
    const zz = z + s * (W / 2 + 0.12); LAB.rod(g, [x, 0, zz], [x, 1.0, zz], 0.014, M.dark); LAB.box(g, 0.06, 0.16, 0.05, x, 1.04, zz, M.navy, 0.01);
    [0, 2.1, 4.2].forEach((a) => LAB.rod(g, [x, 0.16, zz], [x + Math.cos(a) * 0.13, 0.005, zz + Math.sin(a) * 0.13], 0.008, M.dark));
  }));
  // 낮은 허들과 콘
  const cone = new THREE.ConeGeometry(0.075, 0.18, 18), om = KIT.std(0xe8843c, { roughness: 0.7 });
  [[x0 + 8.4, z - 0.75], [x0 + 8.4, z + 0.75], [x0 - 0.25, z - 0.75]].forEach(([x, zz]) => { const m = new THREE.Mesh(cone, om); m.position.set(x, 0.09, zz); m.castShadow = true; g.add(m); });
}
