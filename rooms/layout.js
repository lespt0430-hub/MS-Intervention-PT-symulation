// rooms/layout.js — MainLayout : 외벽 · 바닥 · 천장 · 3구역 구분벽 · 간판 · 천장조명
//
// 전체 도면 기준. 26m × 19m 한 층을 벽으로 세 개의 실로 나눈다.
//   +x 쪽(출입구에서 보면 왼쪽) 운동치료실 | 가운데 전기치료실 | -x 쪽 도수치료실
// 출입문은 정면(-z) 한가운데 있고, 들어서면 전기치료실 중앙 복도가 정면으로 뻗는다.
// 좌우 실로는 중앙 복도 양옆의 목재 문선 개구부로 들어간다 — 도면의 동선 그대로다.

function buildLayout() {
  const { w, d, h } = GAME.ROOM;
  const Z = GAME.ZONE;
  const s = GAME.scene;

  buildFloor(w, d);
  buildCeiling(w, d, h);
  buildShell(w, d, h);
  buildZoneWalls();
  // 벽시계 — 어느 치료실에나 하나씩 걸려 있는 물건
  KIT.clock(Z.divM - 0.19, 2.25, -3.4, -Math.PI / 2);
  KIT.clock(Z.divE + 0.19, 2.55, -8.6, Math.PI / 2);

  // ── 실 입구 (목재 문선 + 검은 사인) ──
  // 도수치료실 — 벽이 x = divM 이므로 문선은 z축을 따라 열린다
  KIT.portal(Z.divM, Z.manual.entryZ, Math.PI / 2, 1.7,
    ['도수치료실', 'Manual Therapy'], { accent: KIT.ACCENT.manual });
  // 운동치료실 — 도면의 운동실 입구는 사람이 지나다니는 넓은 개구부다
  KIT.portal(Z.divE, Z.exercise.entryZ, Math.PI / 2, 3.2,
    ['운동치료실', 'Exercise Therapy'], { accent: KIT.ACCENT.exercise });
  // 수치료실 — 운동치료실 안쪽 끝에서 가로벽을 지나 들어간다
  KIT.portal(Z.hydro.entryX, Z.hydro.wallZ, 0, Z.hydro.entryW,
    ['수치료실', 'Hydrotherapy'], { accent: KIT.ACCENT.hydro });

  // 통증물리치료실 — 전기치료실 복도 끝 정면
  KIT.portal(0, d / 2 + 0.10, 0, Z.wing.entryW, ['통증물리치료실', 'Pain Physical Therapy'], { accent: KIT.ACCENT.wing });

  // 전기치료실 사인 — 베이가 시작되는 복도 위 천장에 건다. (안쪽 벽은 통증물리치료실 문이 쓴다)
  // 출입문으로 들어서면 복도 정면으로 바로 읽힌다.
  const eSign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.62, 0.16), KIT.wood());
  eSign.position.set(Z.electro.aisleCX, h - 0.36, -3.62);
  eSign.castShadow = true;
  s.add(eSign);
  const ePlate = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.56),
    printedMat(makeSignCanvas('전기치료실', 'Electrotherapy', KIT.ACCENT.electro, 640, 176),
      { roughness: 0.4, envMapIntensity: 1.0 }));
  ePlate.position.set(Z.electro.aisleCX, h - 0.36, -3.71);
  ePlate.rotation.y = Math.PI;
  s.add(ePlate);
}

// ── 바닥 ─────────────────────────────────────────────────────
// 병원 리놀륨 시트. 광택면은 매끈하고(러프 0.11) 이음선 홈은 무광이다.
// 노멀맵이 스펙클 알갱이와 홈을 실제 요철로 만들어 준다.
function buildFloor(w, d) {
  const floorMat = RENDER.pbrMaterial(
    (fx) => {
      fx.fillStyle = '#8a8b89'; fx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) {     // 넓은 얼룩 — 단색 바닥이 플라스틱처럼 보이는 걸 막는다
        const g = fx.createRadialGradient(Math.random() * 512, Math.random() * 512, 0,
          Math.random() * 512, Math.random() * 512, 60 + Math.random() * 110);
        g.addColorStop(0, 'rgba(140,142,142,0.20)');
        g.addColorStop(1, 'rgba(150,152,152,0)');
        fx.fillStyle = g; fx.fillRect(0, 0, 512, 512);
      }
      for (let i = 0; i < 2600; i++) {   // 스펙클
        const g = 150 + Math.floor(Math.random() * 50);
        fx.fillStyle = 'rgba(' + g + ',' + (g - 1) + ',' + (g - 4) + ',' + (0.25 + Math.random() * 0.5) + ')';
        fx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
      }
      for (let i = 0; i < 500; i++) {    // 어두운 점
        fx.fillStyle = 'rgba(84,88,92,' + (0.12 + Math.random() * 0.2) + ')';
        fx.fillRect(Math.random() * 512, Math.random() * 512, 1.3, 1.3);
      }
      fx.strokeStyle = 'rgba(90,94,98,0.14)'; fx.lineWidth = 1.5;
      [[0, 0], [256, 256], [256, 0], [0, 256]].forEach(([x, y]) => fx.strokeRect(x, y, 256, 256));
      // 시공 자국 — 광택 바닥은 왁스 결이 길게 남는다. 이게 있어야 반사가
      // 균일한 흰 판이 아니라 '닦아 놓은 바닥'으로 읽힌다.
      fx.strokeStyle = 'rgba(255,255,255,0.05)'; fx.lineWidth = 6;
      for (let i = 0; i < 14; i++) {
        const y = Math.random() * 512;
        fx.beginPath(); fx.moveTo(0, y); fx.lineTo(512, y + (Math.random() - 0.5) * 26); fx.stroke();
      }
    },
    {
      // envMapIntensity 1.7 + 러프 0.11은 바닥이 통째로 하얗게 타서
      // 얼룩·이음선이 전부 사라졌다. 반사를 줄이고 살짝 거칠게 잡는다.
      size: [512, 512], repeat: [w / 4, d / 4], normalStrength: 1.1, normalScale: 0.5,
      rough: { base: 0.42, dark: 0.66 }, envMapIntensity: 0.9,
      height: (hx) => {
        hx.fillStyle = '#808080'; hx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2600; i++) {
          const v = 128 + Math.floor((Math.random() - 0.5) * 46);
          hx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
          hx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1.6);
        }
        hx.strokeStyle = '#5e5e5e'; hx.lineWidth = 2;
        [[0, 0], [256, 256], [256, 0], [0, 256]].forEach(([x, y]) => hx.strokeRect(x, y, 256, 256));
      },
    }
  );
  const floor = new THREE.Mesh(floorGeometry(w, d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.position.y = -0.03;        // 구운 방(rooms/wards.js) 바닥 밑에 깔린다
  GAME.scene.add(floor);
}

// 바닥판 — 수치료실의 전신 풀 자리는 도려낸다.
//
// 풀을 바닥에 앉히려면(수면이 바닥 높이) 그 아래가 실제로 비어 있어야 한다.
// 바닥판 한 장으로 덮어 두면 수조 벽·바닥이 판 밑에 가려 아무것도 안 보이고,
// 풀은 바닥에 그려 놓은 파란 사각형이 되어 버린다.
//
// PlaneGeometry 대신 구멍 뚫린 Shape 을 쓰되, UV 는 PlaneGeometry 와
// 똑같이 0..1 로 다시 씌운다. ShapeGeometry 의 기본 UV 는 미터 좌표라
// 재질의 repeat 값이 그대로 먹지 않는다(타일이 26×19배로 늘어난다).
function floorGeometry(w, d) {
  const P = GAME.ZONE.hydro.pool;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -d / 2);
  shape.lineTo(w / 2, -d / 2);
  shape.lineTo(w / 2, d / 2);
  shape.lineTo(-w / 2, d / 2);
  shape.closePath();

  // 판은 XY 평면에서 만들어 -90° 눕힌다 → 판의 +y 가 월드 -z 다.
  const x0 = P.cx - P.w / 2, x1 = P.cx + P.w / 2;
  const y0 = -(P.cz + P.d / 2), y1 = -(P.cz - P.d / 2);
  const hole = new THREE.Path();
  hole.moveTo(x0, y0);
  hole.lineTo(x0, y1);
  hole.lineTo(x1, y1);
  hole.lineTo(x1, y0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + d / 2) / d);
  }
  uv.needsUpdate = true;
  return geo;
}

// ── 천장 ─────────────────────────────────────────────────────
// 600×600 미네랄울 흡음 타일 — 미세 타공을 넣으면 흰 판이 즉시 천장으로 읽힌다.
function buildCeiling(w, d, h) {
  const ceilDraw = (g, S, dark) => {
    g.fillStyle = dark ? '#808080' : '#eeefec'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = 12 + Math.random() * (S - 24), y = 12 + Math.random() * (S - 24);
      g.fillStyle = dark ? 'rgba(40,40,40,0.85)' : 'rgba(160,163,164,0.50)';
      g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill();
    }
    if (!dark) {
      for (let i = 0; i < 500; i++) {
        g.fillStyle = 'rgba(196,199,200,' + Math.random() * 0.22 + ')';
        g.fillRect(Math.random() * S, Math.random() * S, 1.5, 1.5);
      }
    }
    g.strokeStyle = dark ? '#303030' : '#cfd2d1';
    g.lineWidth = 5; g.strokeRect(0, 0, S, S);
  };
  const ceilMat = RENDER.pbrMaterial(
    (g, S) => ceilDraw(g, S, false),
    { size: [256, 256], repeat: [w / 0.6, d / 0.6], normalStrength: 1.6, normalScale: 0.7,
      rough: { base: 0.95, dark: 1.0 }, envMapIntensity: 0.5,
      height: (g, S) => ceilDraw(g, S, true) }
  );
  // 천장은 색상값 자체는 밝은데(#f4f7f8) 아래를 향한 면이라 빛을 거의 못 받아
  // 화면에서는 잿빛으로 죽어 있었다 — 방 전체가 무겁게 눌려 보이던 원인이다.
  // 실제 흡음 천장은 아래 등기구가 쏘아 올린 빛을 되받아 꽤 밝다.
  // 그 되받은 빛을 약한 자체발광으로 대신한다 (광원을 늘리지 않으니 공짜다).
  ceilMat.emissive = new THREE.Color(0xf1f0ec);
  ceilMat.emissiveIntensity = 0.34;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.y = h;
  GAME.scene.add(ceil);
}

// ── 외피: 외벽 · 걸레받이 · 창 · 출입문 · 정면 간판 ──────────
function buildShell(w, d, h) {
  const s = GAME.scene;

  // 벽 — 상단 도장 + 하단 웨인스코팅(보호 패널)
  const WALL_TILE = 4;
  const bandTop = 512 * (1 - 1.1 / h);
  const wallDraw = (g, W, H, dark) => {
    g.fillStyle = dark ? '#8a8a8a' : '#dbdcd8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      const a = Math.random() * (dark ? 0.5 : 0.3);
      g.fillStyle = dark ? 'rgba(120,120,120,' + a + ')' : 'rgba(190,193,193,' + a + ')';
      g.fillRect(Math.random() * W, Math.random() * bandTop, 2.2, 2.2);
    }
    g.fillStyle = dark ? '#8f8f8f' : '#8ea0ae'; g.fillRect(0, bandTop, W, H - bandTop);
    for (let x = 0; x < W; x += 128) {
      g.strokeStyle = dark ? '#303030' : 'rgba(60,78,94,0.20)';
      g.lineWidth = dark ? 3 : 2;
      g.beginPath(); g.moveTo(x, bandTop + 10); g.lineTo(x, H - 8); g.stroke();
    }
    g.fillStyle = dark ? '#d8d8d8' : '#c9cfd2'; g.fillRect(0, bandTop - 8, W, 11);
    if (dark) return;
    const lo = g.createLinearGradient(0, H, 0, H - H * 0.12);
    lo.addColorStop(0, 'rgba(38,46,54,0.22)'); lo.addColorStop(1, 'rgba(38,46,54,0)');
    g.fillStyle = lo; g.fillRect(0, H - H * 0.12, W, H * 0.12);
    const hi = g.createLinearGradient(0, 0, 0, H * 0.09);
    hi.addColorStop(0, 'rgba(38,46,54,0.12)'); hi.addColorStop(1, 'rgba(38,46,54,0)');
    g.fillStyle = hi; g.fillRect(0, 0, W, H * 0.09);
  };
  const wallMat = RENDER.pbrMaterial(
    (g, W, H) => wallDraw(g, W, H, false),
    { size: [1024, 512], repeat: [w / WALL_TILE, 1], normalStrength: 1.3, normalScale: 0.6,
      rough: { base: 0.88, dark: 0.5 }, envMapIntensity: 0.85,
      height: (g, W, H) => wallDraw(g, W, H, true) }
  );
  // 짧은 벽은 같은 텍셀 밀도를 유지하려면 반복 횟수가 달라야 한다.
  const wallMatShort = wallMat.clone();
  ['map', 'normalMap', 'roughnessMap'].forEach((k) => {
    const t = wallMat[k].clone();
    t.repeat.set(d / WALL_TILE, 1);
    t.needsUpdate = true;
    wallMatShort[k] = t;
  });

  const mkWall = (ww, x, z, ry, mat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, h), mat);
    m.position.set(x, h / 2, z); m.rotation.y = ry;
    m.receiveShadow = true;
    s.add(m);
  };
  // 앞벽과 창은 모두 구운 방에 있다. 여기서 또 세우면 창밖을 가린다
  // 안쪽 벽은 가운데에 통증물리치료실 문이 나므로 칸막이벽 방식으로 세운다
  KIT.wallRun({ axis: 'x', at: d / 2 + 0.10, from: -w / 2, to: w / 2,
    openings: [{ c: GAME.ZONE.lab.corrX, w: GAME.ZONE.lab.corrW }, { c: 0, w: GAME.ZONE.wing.entryW }] });
  mkWall(d, -w / 2, 0, Math.PI / 2, wallMatShort);

  // 걸레받이
  const skirtMat = KIT.std(0x5d666d, { roughness: 0.45, metalness: 0.05 });
  [[d, -w / 2 + 0.02, 0, Math.PI / 2]].forEach(([ww, x, z, ry]) => {
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.15), skirtMat);
    sk.position.set(x, 0.075, z); sk.rotation.y = ry;
    s.add(sk);
  });

  // ── 창 ──
  // 창밖 풍경 한 장을 만들어 모든 창이 공유한다.
  const gcv = document.createElement('canvas');
  gcv.width = 512; gcv.height = 256;
  const gg = gcv.getContext('2d');
  const grad = gg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#bcdcf0'); grad.addColorStop(0.5, '#e6f1f2'); grad.addColorStop(0.78, '#fbf0d8');
  gg.fillStyle = grad; gg.fillRect(0, 0, 512, 256);
  gg.filter = 'blur(1.5px)';
  gg.fillStyle = 'rgba(214,200,180,0.75)';
  [[20, 128, 84, 90], [300, 118, 96, 100], [420, 140, 70, 80]].forEach(([x, y, bw, bh]) => gg.fillRect(x, y, bw, bh));
  gg.fillStyle = '#b9c98f'; gg.fillRect(0, 214, 512, 42);
  // 나무 — 작은 잎 뭉치를 여러 겹 겹치면 공처럼 보이지 않는다
  [[60, 150, 58], [178, 168, 46], [262, 140, 62], [392, 160, 52], [486, 146, 54]].forEach(([tx, ty, tr]) => {
    gg.fillStyle = '#7c6248'; gg.fillRect(tx - 4, ty, 8, 80);
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * tr, up = Math.sin(a) * q;
      const k = 0.5 - up / tr * 0.5;
      gg.fillStyle = 'rgba(' + Math.round(104 + k * 74) + ',' + Math.round(138 + k * 62) + ',' + Math.round(74 + k * 34) + ',0.8)';
      gg.beginPath(); gg.arc(tx + Math.cos(a) * q, ty + up * 0.85, 4 + Math.random() * 7, 0, 7); gg.fill();
    }
  });
  gg.filter = 'none';
  const glassTex = RENDER.colorTex(gcv);
  // 창밖은 실내보다 훨씬 밝다. emissive라야 형광등에 눌리지 않는다.
  // 창은 실내보다 두세 스톱 밝아야 '바깥'으로 읽힌다. 블룸 임계값을 넘겨
  // 창틀 주변에 옅은 빛번짐이 생기면서 실내 대비가 살아난다.
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 1.35, roughness: 1,
  });
  const frameMat = KIT.std(0xc7a77c, { roughness: 0.65 });
  const mullMat = KIT.std(0xf5eee0, { roughness: 0.6 });

  // 창 하나 — 벽면 안쪽으로 5cm 들어간 자리에 붙인다. yaw는 창이 바라보는 방향.
  const mkWindow = (x, z, yaw) => {
    const g = new THREE.Group();
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), glassMat);
    g.add(win);
    [[2.6, 0.08, 0, 0.71], [2.6, 0.08, 0, -0.71], [0.08, 1.5, 1.3, 0], [0.08, 1.5, -1.3, 0]].forEach(([bw, bh, ox, oy]) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.09), frameMat);
      f.position.set(ox, oy, 0.005);
      g.add(f);
    });
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, 0.06), mullMat);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.06), mullMat);
    mv.position.z = 0.01; mh.position.z = 0.01;
    g.add(mv, mh);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.16), mullMat);
    sill.position.set(0, -0.68, 0.06);
    g.add(sill);
    // 양옆 천 커튼 — 얇은 상자라 가구와 함께 묶여 그려진다
    [-1, 1].forEach((k) => {
      const c = new THREE.Mesh(KIT.cache('drape', () => new THREE.BoxGeometry(0.46, 1.72, 0.05)), curtainMaterial(0.46, 1.72));
      c.position.set(k * 1.20, -0.04, 0.11);
      g.add(c);
    });
    const rod = new THREE.Mesh(KIT.cache('rod', () => new THREE.CylinderGeometry(0.014, 0.014, 2.95, 8)), KIT.wood());
    rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.84, 0.11);
    g.add(rod);
    g.position.set(x, 1.9, z);
    g.rotation.y = yaw;
    s.add(g);
  };

  // 정면(-z): 출입문 좌우. 안쪽(+z): 전 구역. 좌우 외벽: 각 실 창가.
  GAME.addWindow = mkWindow;
  // 안쪽 벽 너머에는 통증물리치료실과 운동검사실이 있어 창이 없다. 도수 룸의 창은 구운 방에 들어 있다.
  // 출입문은 구운 방의 유리 미닫이문이다

  // 정면 간판 — 도면의 검은 사인. 들어와서 뒤를 돌면 읽힌다.
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 1.28),
    printedMat(makeSignCanvas('광주보건대학교 부속 물리치료실',
      'Gwangju Health University · Physical Therapy Center', '#4a7fb0', 1280, 222),
      { roughness: 0.7 })
  );
  // 글자 앞에 대학 마크 — 화면 오른쪽 위와 같은 그림이다
  sign.position.set(0, 2.92, -d / 2 + 0.12);
  s.add(sign);
  KIT.uiSign(sign);
}

// ── 3구역 구분벽 ─────────────────────────────────────────────
// 도면의 세 실은 천장까지 올라간 벽으로 완전히 나뉜다.
// 각 벽에는 개구부가 하나씩 있고, 그 자리에 layout이 목재 문선을 세운다.
function buildZoneWalls() {
  const { d, h } = GAME.ROOM;
  const Z = GAME.ZONE;

  // 도수치료실 | 전기치료실
  KIT.wallRun({
    axis: 'z', at: Z.divM, from: -d / 2, to: d / 2,
    openings: [{ c: Z.manual.entryZ, w: 1.7 }],
  });
  // 전기치료실 | 운동치료실
  KIT.wallRun({
    axis: 'z', at: Z.divE, from: -d / 2, to: d / 2,
    openings: [{ c: Z.exercise.entryZ, w: 3.2 }],
  });
  // 운동치료실 | 수치료실 — 운동실 안쪽 끝을 가로로 막는다.
  // 수치료실은 습기·염소 냄새를 가둬야 해서 실제로도 완전히 분리된 실이다.
  KIT.wallRun({
    axis: 'x', at: Z.hydro.wallZ, from: Z.divE, to: GAME.ROOM.w / 2,
    openings: [{ c: Z.hydro.entryX, w: Z.hydro.entryW }],
  });

  // 구분벽 상단 목재 몰딩 — 도면의 벽은 상부에 오크 띠가 둘러져 있다
  [Z.divM, Z.divE].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(Z.wallT + 0.06, 0.12, d), KIT.wood());
    cap.position.set(x, h - 0.28, 0);
    GAME.scene.add(cap);
  });
  const hCap = new THREE.Mesh(
    new THREE.BoxGeometry(GAME.ROOM.w / 2 - Z.divE, 0.12, Z.wallT + 0.06), KIT.wood());
  hCap.position.set((Z.divE + GAME.ROOM.w / 2) / 2, h - 0.28, Z.hydro.wallZ);
  GAME.scene.add(hCap);
}

