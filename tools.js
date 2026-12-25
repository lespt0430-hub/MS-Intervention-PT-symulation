// tools.js — 치료사의 손과 치료 도구 (1인칭)
//
// 화면 앞에 치료사의 손이 보이고, 숫자 키 1~9 · 마우스 휠 · 화면 아래 번호 버튼으로
// 쥐고 있는 도구를 바꾼다. 손은 치료사 원본 모델에서 떼어 촘촘하게 다듬은
// assets/humans/hand.glb (tools/make_hand.py) 이고, 손가락 뼈가 있어 도구마다 다르게
// 쥔다. 오른손 하나만 받아 왼손은 거울처럼 뒤집어 쓰므로 좌우가 어긋나지 않는다.
//
// 손은 방과 다른 장면에 두고 방을 다 그린 뒤에 덧그린다. 같은 장면에 두면
// 벽이나 침대에 다가섰을 때 손이 그 속으로 파묻힌다.
//
// '손 좌표' 규약: 손목이 원점, 손가락 끝이 -z, 손등이 +y. 오른손의 엄지는 -x 쪽.
// 도구는 전부 오른손 좌표에서 만든다.
const TOOLS = {
  cur: 0, ready: false, t: 0, swap: 1, next: 0, bob: 0,
  // view = [x, y, z, 오일러 x, y, z] — 카메라 앞 손목의 자리와 방향
  LIST: [
    { id: 'hand', name: '맨손', use: '촉진과 도수치료', grip: 0.16, two: true,
      view: [0.17, -0.20, -0.36, 0.42, 0.16, 0.10] },
    { id: 'gonio', name: '각도계', use: '관절가동범위 재기', grip: 0.86,
      view: [0.17, -0.19, -0.40, 0.35, 0.30, -0.95] },
    { id: 'hammer', name: '반사 망치', use: '깊은힘줄반사 검사', grip: 1.12,
      view: [0.19, -0.20, -0.40, 0.25, 0.30, -1.05] },
    { id: 'tape', name: '줄자', use: '둘레와 다리 길이 재기', grip: 0.92, two: true,
      view: [0.17, -0.18, -0.42, 0.25, 0.35, -0.75] },
    { id: 'us', name: '초음파', use: '초음파 치료 도자', grip: 1.0,
      view: [0.19, -0.19, -0.40, 0.10, 0.35, -0.95] },
    { id: 'tens', name: '전기치료', use: '전극 패드 부착', grip: 0.55,
      view: [0.16, -0.18, -0.38, 0.75, 0.35, -0.35] },
    { id: 'eswt', name: '충격파', use: '체외충격파 핸드피스', grip: 1.0,
      view: [0.19, -0.19, -0.42, 0.10, 0.35, -0.95] },
    { id: 'band', name: '탄력밴드', use: '저항운동', grip: 1.15, two: true,
      view: [0.18, -0.19, -0.42, 0.25, 0.35, -0.75] },
    { id: 'pack', name: '찜질팩', use: '온찜질과 냉찜질', grip: 0.42, two: true,
      view: [0.13, -0.215, -0.36, 0.25, 0.30, -2.5] },
  ],
};
window.TOOLS = TOOLS;

// ── 손 ───────────────────────────────────────────────────────
TOOLS._hand = function (src) {
  const side = 'Right', model = TX.SkeletonUtils.clone(src);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = o.receiveShadow = false;
    if (o.material.name === 'PT_Hand') { o.material.color.setRGB(0.84, 0.70, 0.61); o.material.envMapIntensity = 0.85; }
    if (o.material.name === 'PT_Sleeve') { o.material.color.setRGB(0.018, 0.12, 0.14); o.material.bumpMap = HUMANS.surfaceMap('fabric'); o.material.bumpScale = 0.0009; }
  });

  // 모델 좌표 → 손 좌표
  model.updateMatrixWorld(true);
  const bone = (n) => boneOf(model, side + 'Hand' + n);
  const wrist = at(bone(''));
  const back = wrist.clone().sub(at(bone('Middle1'))).normalize();                 // +z = 손목 쪽
  const toPinky = at(bone('Pinky1')).sub(at(bone('Index1')));
  const x = toPinky;
  x.addScaledVector(back, -x.dot(back)).normalize();
  const y = new THREE.Vector3().crossVectors(back, x);
  const basis = new THREE.Matrix4().makeBasis(x, y, back).setPosition(wrist);
  const holder = new THREE.Group();
  holder.add(model);
  model.applyMatrix4(basis.clone().invert());
  holder.updateMatrixWorld(true);

  // 손가락 — 굽힘 0(폄)~1.2(꽉 쥠). 굽힘축은 언제나 손 좌표의 x축이라 뼈의
  // 로컬 축을 몰라도 된다.
  const s = 1;
  const joints = [];
  ['Index', 'Middle', 'Ring', 'Pinky'].forEach((f, i) => [1, 2, 3].forEach((n) => {
    const b = bone(f + n);
    if (b) joints.push({ b, axis: V(1, 0, 0), k: -[0.95, 1.25, 0.85][n - 1] * (1 + i * 0.05) });
  }));
  [1, 2, 3].forEach((n) => {
    const b = bone('Thumb' + n);
    if (b) joints.push({ b, axis: V([0.1, -0.3, -0.3][n - 1], -0.75 * s, 0.55 * s).normalize(), k: [0.42, 0.42, 0.5][n - 1] });
  });
  joints.forEach((j) => {
    const pq = new THREE.Quaternion();
    j.b.parent.getWorldQuaternion(pq);
    j.q0 = j.b.quaternion.clone();
    j.local = j.axis.clone().applyQuaternion(pq.invert());   // 부모 좌표에서 본 굽힘축
  });
  const q = new THREE.Quaternion();
  holder.userData.grip = (a) => joints.forEach((j) => {
    j.b.quaternion.copy(j.q0).premultiply(q.setFromAxisAngle(j.local, j.k * a));
  });
  return holder;
};

// ── 도구 모형 ────────────────────────────────────────────────
// 주먹 안의 막대 자리: x축을 따라 (0, -0.036, -0.088)
TOOLS._make = function (id) {
  const g = new THREE.Group();
  const M = (c, r, m) => KIT.std(c, { roughness: r === undefined ? 0.6 : r, metalness: m || 0 });
  const add = (geo, mat, x, y, z, rx, ry, rz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(m); return m;
  };
  const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 20);
  const GY = -0.036, GZ = -0.088, H = Math.PI / 2;
  function turned2(r, h, mat, edge) {
    const e = Math.min(edge || h * 0.38, h / 2, r), pts = [new THREE.Vector2(0, -h / 2)];
    for (let k = 0; k <= 6; k++) { const q = k / 6 * H; pts.push(new THREE.Vector2(r - e + Math.sin(q) * e, -h / 2 + e - Math.cos(q) * e)); }
    for (let k = 0; k <= 6; k++) { const q = k / 6 * H; pts.push(new THREE.Vector2(r - e + Math.cos(q) * e, h / 2 - e + Math.sin(q) * e)); }
    pts.push(new THREE.Vector2(0, h / 2));
    return add(new THREE.LatheGeometry(pts, 56), mat, 0, 0, 0, H);
  }
  const cable = (pts, c, r) => add(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2]))), 48, r || 0.0033, 12), M(c || 0x4a4a48, 0.55));
  // 돌려 깎은 몸통 — [축 위치, 반지름] 점들을 부드러운 곡선으로 이어 x축에 눕힌다.
  // 원기둥을 이어 붙이면 마디마다 각이 져서 장난감처럼 보인다.
  const turned = (pts, mat, n) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[1], p[0], 0)), false, 'centripetal');
    const prof = curve.getPoints(pts.length * 7).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
    const m = add(new THREE.LatheGeometry(prof, n || 40), mat, 0, GY, GZ, 0, 0, -H);
    m.material.side = THREE.DoubleSide;
    return m;
  };
  // 모서리가 둥근 판 — 모양을 그려 두께를 주고 가장자리를 여러 번 굴린다
  const plate = (sh, depth, bevel, mat) => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 28 });
    return add(geo, mat);
  };
  const pill = (x0, x1, r) => {
    const s = new THREE.Shape();
    s.moveTo(x0 + r, -r); s.lineTo(x1 - r, -r); s.absarc(x1 - r, 0, r, -H, H, false);
    s.lineTo(x0 + r, r); s.absarc(x0 + r, 0, r, H, H * 3, false);
    return s;
  };
  const ivory = () => M(0xf3f0e8, 0.34), grey = () => M(0xb9bdb8, 0.38), soft = (c) => M(c, 0.62);
  if (id === 'gonio') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d'); c.scale(2, 2);
    c.fillStyle = '#f6f8f4'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = c.fillStyle = '#33424a'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 2) {
      const a = d * Math.PI / 180, r = d % 30 === 0 ? 100 : d % 10 === 0 ? 106 : 112;
      c.lineWidth = d % 30 === 0 ? 2.2 : d % 10 === 0 ? 1.4 : 0.7;
      c.beginPath(); c.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); c.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); c.stroke();
      if (d % 30 === 0) c.fillText(d > 180 ? 360 - d : d, 128 + Math.cos(a) * 83, 128 + Math.sin(a) * 83);
    }
    c.lineWidth = 1; c.beginPath(); c.arc(128, 128, 66, 0, 7); c.stroke();
    const dial = new THREE.MeshStandardMaterial({ map: RENDER.colorTex(cv), roughness: 0.3 });
    const cx = -0.17;
    plate(pill(cx, 0.075, 0.0125), 0.0022, 0.0009, ivory()).position.set(0, GY, GZ - 0.001);
    const mv = plate(pill(-0.012, 0.165, 0.0115), 0.0022, 0.0009, M(0xe9cf98, 0.36));
    mv.position.set(cx, GY, GZ + 0.0085); mv.rotation.z = H * 1.22; mv.name = 'arm';
    const line = add(KIT.rbox(0.130, 0.0012, 0.0006, 0.0002), M(0x6b5a35, 0.6), 0, 0, 0);
    line.position.set(cx + Math.cos(H * 1.22) * 0.092, GY + Math.sin(H * 1.22) * 0.092, GZ + 0.0119); line.rotation.z = H * 1.22;
    turned2(0.044, 0.0046, ivory()).position.set(cx, GY, GZ + 0.0044);
    add(new THREE.CircleGeometry(0.0425, 72), dial, cx, GY, GZ + 0.0070);
    turned2(0.0068, 0.0075, KIT.steel(0xc9cdcd)).position.set(cx, GY, GZ + 0.0125);
  } else if (id === 'hammer') {
    turned([[-0.172, 0.0050], [-0.12, 0.0048], [-0.055, 0.0052], [-0.045, 0.0056]], KIT.steel(0xd0d4d4));
    turned([[-0.052, 0.0001], [-0.051, 0.0068], [-0.042, 0.0088], [-0.018, 0.0098], [0.012, 0.0088], [0.040, 0.0104], [0.056, 0.0092], [0.0615, 0.0001]], soft(0x3b4143));
    const sh = new THREE.Shape(); sh.moveTo(-0.029, 0.017); sh.quadraticCurveTo(0, 0.0215, 0.029, 0.017);
    sh.quadraticCurveTo(0.035, 0.0145, 0.0315, 0.0095); sh.lineTo(0.0085, -0.026); sh.quadraticCurveTo(0, -0.033, -0.0085, -0.026);
    sh.lineTo(-0.0315, 0.0095); sh.quadraticCurveTo(-0.035, 0.0145, -0.029, 0.017);
    const hd = plate(sh, 0.009, 0.0048, soft(0xbb5a40)); hd.position.set(-0.178, GY, GZ - 0.0045); hd.rotation.z = H;
    turned([[-0.171, 0.0001], [-0.1705, 0.0082], [-0.166, 0.0088], [-0.160, 0.0072], [-0.157, 0.0052]], KIT.steel(0xc4c8c8));
  } else if (id === 'tape') {
    const o = new THREE.Group(); g.add(o); o.position.set(-0.030, GY - 0.006, GZ - 0.012); o.rotation.z = 0;
    const body = turned2(0.029, 0.017, M(0xe3b551, 0.36), 0.006); g.remove(body); o.add(body);
    [1, -1].forEach((s) => { const b = turned2(0.0135, 0.0035, ivory(), 0.0012); g.remove(b); o.add(b); b.position.z = s * 0.0092; });
    add(KIT.rbox(0.010, 0.014, 0.013, 0.0025, 4), M(0xc7993a, 0.4), -0.055, GY + 0.006, GZ - 0.012);
  } else if (id === 'us') {
    turned([[-0.1185, 0.0245], [-0.1165, 0.0275], [-0.1085, 0.0284], [-0.1005, 0.0262], [-0.088, 0.0188], [-0.072, 0.0152], [-0.045, 0.0156], [-0.010, 0.0176], [0.028, 0.0166], [0.050, 0.0132], [0.060, 0.0078], [0.063, 0.0001]], ivory(), 56);
    turned([[-0.1225, 0.0001], [-0.1224, 0.0215], [-0.1210, 0.0236], [-0.1175, 0.0242]], KIT.steel(0xd9dcdc), 56);
    turned([[-0.0815, 0.0170], [-0.0805, 0.0176], [-0.0785, 0.0176], [-0.0775, 0.0162]], soft(0x7f9c90));
    add(KIT.rbox(0.020, 0.0035, 0.009, 0.0016, 4), soft(0x7f9c90), -0.030, GY + 0.0162, GZ);
    turned([[0.056, 0.0072], [0.066, 0.0066], [0.078, 0.0046], [0.080, 0.0036]], soft(0x55595a), 24);
    cable([[0.076, GY, GZ], [0.11, GY - 0.02, GZ + 0.03], [0.13, -0.12, 0.05], [0.12, -0.26, 0.2]]);
  } else if (id === 'tens') {
    [[-0.030, -0.128, 0.1], [0.030, -0.118, -0.12]].forEach(([x, z, r], i) => {
      const s = 0.0245, q = 0.009, sh = new THREE.Shape();
      sh.moveTo(-s + q, -s); sh.lineTo(s - q, -s); sh.quadraticCurveTo(s, -s, s, -s + q); sh.lineTo(s, s - q); sh.quadraticCurveTo(s, s, s - q, s);
      sh.lineTo(-s + q, s); sh.quadraticCurveTo(-s, s, -s, s - q); sh.lineTo(-s, -s + q); sh.quadraticCurveTo(-s, -s, -s + q, -s);
      const pad = plate(sh, 0.0012, 0.0008, M(0xcdb48d, 0.8)); pad.position.set(x, -0.046, z); pad.rotation.set(-H + 0.35, 0, r);
      const col = i ? 0xb2503f : 0x45494a;
      add(KIT.rbox(0.013, 0.006, 0.018, 0.0026, 4), soft(col), x, -0.0425, z + 0.018, 0.35, r);
      cable([[x, -0.045, z + 0.026], [x * 0.5, -0.075, -0.04], [0.02, -0.14, 0.05], [0.03, -0.26, 0.2]], col, 0.0021);
    });
  } else if (id === 'eswt') {
    turned([[-0.080, 0.0215], [-0.076, 0.0228], [-0.050, 0.0212], [-0.020, 0.0206], [0.015, 0.0222], [0.048, 0.0218], [0.066, 0.0180], [0.074, 0.0100], [0.076, 0.0001]], M(0xe6e3db, 0.32), 56);
    turned([[-0.116, 0.0158], [-0.112, 0.0172], [-0.095, 0.0192], [-0.082, 0.0212], [-0.079, 0.0208]], KIT.steel(0xc6caca), 56);
    turned([[-0.147, 0.0001], [-0.1465, 0.0072], [-0.144, 0.0094], [-0.136, 0.0106], [-0.122, 0.0136], [-0.114, 0.0156]], soft(0x5f7a70), 48);
    turned([[-0.0725, 0.0224], [-0.0715, 0.0240], [-0.0675, 0.0240], [-0.0665, 0.0222]], soft(0x7f9c90), 56);
    add(KIT.rbox(0.026, 0.004, 0.011, 0.0018, 4), soft(0x7f9c90), -0.028, GY + 0.0205, GZ);
    turned([[0.070, 0.0098], [0.082, 0.0092], [0.094, 0.0074], [0.096, 0.0062]], soft(0x55595a), 28);
    cable([[0.092, GY, GZ], [0.13, GY - 0.02, GZ + 0.03], [0.14, -0.12, 0.05], [0.13, -0.26, 0.2]], 0x55534e, 0.0062);
  } else if (id === 'pack') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'); c.fillStyle = '#d9b48c'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#c99a6c'; c.fillRect(0, 26, 64, 12);
    for (let i = 0; i < 64; i += 4) { c.fillStyle = 'rgba(150,120,85,.13)'; c.fillRect(i, 0, 1, 64); c.fillRect(0, i, 64, 1); }
    TOOLS._cloth = new THREE.MeshStandardMaterial({ map: RENDER.colorTex(cv, 4, 3), roughness: 0.95 });
  }
  return g;
};

// 두 손 사이에 걸리는 것 (밴드·줄자의 띠·찜질팩) — 카메라 좌표에 바로 둔다
TOOLS._between = function (id) {
  if (id === 'pack') {
    const g = new THREE.Group();
    [0, 1].forEach((i) => {
      const W = 0.225, D = 0.13, geo = new THREE.BoxGeometry(W, 0.03, D, 48, 6, 28), p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) / (W / 2), v = p.getZ(k) / (D / 2), h = p.getY(k) / 0.015;
        const edge = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)) * Math.max(0, 1 - Math.pow(Math.abs(v), 5)), 0.42);
        const quilt = 0.80 + 0.20 * Math.pow(Math.abs(Math.sin((u + 1) * 2 * Math.PI)), 0.6);
        p.setY(k, h * (0.0016 + 0.0118 * edge * quilt));
        const pull = 1 - 0.018 * (1 - Math.abs(h)); p.setX(k, p.getX(k) * pull);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, TOOLS._cloth);
      m.position.set(0, -0.158 + i * 0.023, -0.45 - i * 0.004); m.rotation.x = 0.30; g.add(m);
    });
    return g;
  }
  if (id !== 'band' && id !== 'tape') return null;
  const w = id === 'band' ? 0.052 : 0.013, sag = id === 'band' ? 0.030 : 0.012, len = 0.27;
  const geo = new THREE.PlaneGeometry(len, w, 64, 6), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (len / 2); p.setY(i, p.getY(i) * (id === 'band' ? 0.55 + 0.45 * (1 - u * u) : 1) - sag * (1 - u * u)); }
  geo.computeVertexNormals();
  let mat;
  if (id === 'tape') {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 44;
    const c = cv.getContext('2d'); c.fillStyle = '#fbf6e6'; c.fillRect(0, 0, 1024, 44); c.fillStyle = '#2b2b2b'; c.font = 'bold 20px sans-serif';
    for (let i = 0; i < 150; i++) c.fillRect(i * 6.83, 0, 1.4, i % 5 ? 9 : i % 10 ? 14 : 20);
    for (let i = 1; i < 15; i++) c.fillText(i, i * 68.3 - 6, 40);
    mat = new THREE.MeshStandardMaterial({ map: RENDER.colorTex(cv), roughness: 0.7, side: THREE.DoubleSide });
  } else mat = new THREE.MeshStandardMaterial({ color: 0xc4574a, roughness: 0.55, side: THREE.DoubleSide, transparent: true, opacity: 0.93 });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(0, id === 'band' ? -0.150 : -0.152, -0.470);
  return m;
};

// ── 준비 ─────────────────────────────────────────────────────
TOOLS.init = function () {
  TOOLS._bar();
  // 손을 못 받아도 번호 버튼과 진료는 그대로 쓸 수 있다
  new TX.GLTFLoader().load('assets/humans/hand.glb' + ((window.HUMANS && HUMANS.VER) || ''), (g) => TOOLS._start(g.scene), undefined, () => {});
};

TOOLS._start = function (src) {
  TOOLS.scene = new THREE.Scene();
  TOOLS.scene.environment = GAME.scene.environment;
  TOOLS.scene.environmentIntensity = 1.0;
  const key = new THREE.DirectionalLight(0xfff0dc, 1.5); key.position.set(-0.6, 1.2, 0.5);
  TOOLS.scene.add(key);
  TOOLS.cam = new THREE.PerspectiveCamera(50, 1, 0.02, 4);
  TOOLS.rig = new THREE.Group(); TOOLS.scene.add(TOOLS.rig);
  TOOLS.R = TOOLS._hand(src);
  // 왼손 = 오른손을 좌우로 뒤집은 것. 자리도 오른손 자리를 그대로 뒤집어 쓴다
  TOOLS.L = TOOLS._hand(src);
  const mirror = new THREE.Group(); mirror.scale.x = -1; mirror.add(TOOLS.L);
  TOOLS.rig.add(TOOLS.R, mirror);
  TOOLS.held = {};
  TOOLS.ready = true;
  TOOLS._wear(TOOLS.cur);
};

TOOLS._wear = function (i) {
  const t = TOOLS.LIST[i];
  Object.values(TOOLS.held).forEach((h) => { h.tool.visible = false; if (h.mid) h.mid.visible = false; });
  if (!TOOLS.held[t.id]) {
    const h = TOOLS.held[t.id] = { tool: TOOLS._make(t.id), mid: TOOLS._between(t.id) };
    TOOLS.R.add(h.tool);
    if (h.mid) TOOLS.rig.add(h.mid);
  }
  const h = TOOLS.held[t.id];
  if (t.id === 'gonio') h.tool.scale.setScalar(0.72);
  h.tool.visible = true; if (h.mid) h.mid.visible = true;
  const put = (hand, v) => { hand.position.set(v[0], v[1], v[2]); hand.rotation.set(v[3], v[4], v[5]); hand.userData.grip(t.grip); };
  put(TOOLS.R, t.view);
  TOOLS.L.visible = !!t.two;
  if (t.two) put(TOOLS.L, t.view);
};

// ── 바꾸기 ───────────────────────────────────────────────────
TOOLS.select = function (i) {
  const n = TOOLS.LIST.length;
  i = ((i % n) + n) % n;
  if (i === TOOLS.cur) { TOOLS._label(); return; }
  TOOLS.cur = i; TOOLS.swap = 0; TOOLS.worn = false;
  TOOLS._label();
};

TOOLS._label = function () {
  const t = TOOLS.LIST[TOOLS.cur];
  document.querySelectorAll('#tool-bar button').forEach((b, i) => {
    b.classList.toggle('on', i === TOOLS.cur); b.setAttribute('aria-pressed', String(i === TOOLS.cur));
    if (i === TOOLS.cur) { const p = b.parentNode; p.scrollLeft = b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2; }
  });
  document.getElementById('tool-name').innerHTML = '<b>' + t.name + '</b> ' + t.use;
};

const TOOL_ICONS = {
  hand: 'M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V13c0 4.500-2 7-5.500 7S6.500 18 4.500 14c-.8-1.700 1-2.700 2.200-1.300L8 14',
  gonio: 'M4 18h16M4 18 15 6M11 18a7 7 0 0 0-2.300-5.200',
  hammer: 'M5 20 13 10M9.500 6.500l7 5.500 3-5-5-4z',
  tape: 'M15 10a5 5 0 1 0-5 5h11v4H10M10 10h.01M14 15v2M18 15v2',
  us: 'M4 20l7-7M9.500 11.500l3 3 2.500-2.500-3-3zM15 5a6 6 0 0 1 4 4M14 8a3 3 0 0 1 2 2',
  tens: 'M4 5h6v6H4zM14 5h6v6h-6zM7 11c0 5 5 3 5 9M17 11c0 5-5 3-5 9',
  eswt: 'M3 14l8-5 3 4-8 5zM15 9l2 3M17.500 6.500a7 7 0 0 1 2.500 5M20 4a10 10 0 0 1 2 5',
  band: 'M3 9c5 5 13 5 18 0v5c-5 5-13 5-18 0z',
  pack: 'M4 13h16v6H4zM8 10c-1.500-1.500 1.500-3 0-5M12 10c-1.500-1.500 1.500-3 0-5M16 10c-1.500-1.500 1.500-3 0-5',
};
TOOLS._bar = function () {
  const bar = document.getElementById('tool-bar');
  bar.innerHTML = TOOLS.LIST.map((t, i) => '<button type="button" title="' + t.name + ' — ' + t.use + '" aria-label="' + (i + 1) + '번 ' + t.name + '">'
    + '<i>' + (i + 1) + '</i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + TOOL_ICONS[t.id] + '"/></svg><span>' + t.name + '</span></button>').join('');
  bar.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { TOOLS.select(i); b.blur(); }));
  document.addEventListener('keydown', (e) => {
    if (UI.isModalOpen() || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m) TOOLS.select(+m[1] - 1);
  });
  let last = 0;
  GAME.renderer.domElement.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (UI.isModalOpen() || Math.abs(e.deltaY) < 4 || performance.now() - last < 140) return;
    last = performance.now();
    TOOLS.select(TOOLS.cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  TOOLS._label();
};

// ── 매 프레임 — 방을 그린 화면 위에 손만 덧그린다 ───────────
TOOLS.frame = function (dt) {
  if (!TOOLS.ready) return;
  TOOLS.t += dt;
  // 바꿀 때: 내렸다가(0~0.5) 새 도구를 쥐고 올라온다(0.5~1)
  if (TOOLS.swap < 1) {
    TOOLS.swap = Math.min(1, TOOLS.swap + dt / 0.34);
    if (TOOLS.swap >= 0.5 && !TOOLS.worn) { TOOLS._wear(TOOLS.cur); TOOLS.worn = true; }
  }
  const P = GAME.player, moved = Math.hypot(P.x - (TOOLS.px || P.x), P.z - (TOOLS.pz || P.z));
  TOOLS.px = P.x; TOOLS.pz = P.z;
  const walk = Math.min(1, moved / Math.max(dt, 0.001) / 3);
  TOOLS.sway = (TOOLS.sway || 0) + (walk - (TOOLS.sway || 0)) * Math.min(1, dt * 8);
  TOOLS.bob += dt * 8 * TOOLS.sway;
  TOOLS.poke = Math.max(0, (TOOLS.poke || 0) - dt * 2.6);                 // 환자에게 대는 동작 (handson.js)
  const dip = Math.sin(TOOLS.swap * Math.PI) * 0.24, poke = Math.sin(TOOLS.poke * Math.PI) * 0.07;
  const cam = TOOLS.cam, a = window.innerWidth / window.innerHeight;
  if (cam.aspect !== a) { cam.aspect = a; cam.updateProjectionMatrix(); }
  // 좁은 화면(세로 휴대폰)에서는 손을 가운데로 모으고 조금 멀리 둔다
  const narrow = Math.max(0, 1.25 - a), two = TOOLS.L.visible;
  TOOLS.rig.position.set(Math.cos(TOOLS.bob) * 0.006 * TOOLS.sway - (two ? 0 : narrow * 0.06),
    0.050 - dip + Math.sin(TOOLS.t * 1.5) * 0.0016 - Math.abs(Math.sin(TOOLS.bob)) * 0.010 * TOOLS.sway + poke * 0.35, -0.085 - poke - narrow * (two ? 0.42 : 0.16));
  const r = GAME.renderer, auto = r.autoClear;
  r.autoClear = false;
  r.clearDepth();
  r.render(TOOLS.scene, cam);
  r.autoClear = auto;
};
