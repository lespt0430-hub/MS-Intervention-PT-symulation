// rooms/exercise.js — ExerciseRoom : 운동치료실
//
// '운동치료실 내부도면' 기준. 안쪽 끝(z > ZONE.hydro.wallZ)은 수치료실로
// 떼어 냈으므로 이 실은 x 4.0~14.5 · z −11.0~3.2 를 쓴다.
//   · 바닥에 빨강·노랑 이중선 보행 트랙 + 그 위 천장의 곡선 슬링 트랙
//   · 앞 벽면 한 줄이 기구 라인 — 재활 계단 · 트레드밀 · 자전거 · 평행봉 · 팔 에르고미터
//   · 구분벽 쪽에 케이블 타워 · 짐볼 랙 · 소도구 선반
//   · 거울 벽에 무릎 폄 운동기구 · 덤벨 랙 · 늑목

// 바닥 컬러 요가 매트 3장의 자리. 파란 매트에는 짐볼과 환자(p16)가 올라가므로
// 매트를 그리는 쪽(buildProps)과 환자를 세우는 쪽이 같은 좌표를 봐야 한다 —
// 숫자를 두 군데 적어 두면 한쪽만 옮겼을 때 환자가 맨바닥에 앉는다.
const MAT_RED = [7.40, 2.60];
const MAT_BLUE = [9.30, 2.60];
const MAT_GREEN = [11.20, 2.60];
const MAT_H = 0.05;                     // 매트 두께

// p10 이 서는 천장 슬링 자리. 슬링 레일(타원, 중심 8.50/−1.10 · 반지름 약 3.15)
// 위에 있어야 로프가 바로 머리 위로 내려온다 — 환자와 로프를 따로 적어 두면
// 한쪽만 옮겼을 때 허공에 매달린 하네스가 된다. 그래서 여기 한 번만 적는다.
//
// p10 이 걷는 트레드밀 위 자리. 트레드밀 본체는 (7.00, −9.95)에 있고
// 벨트 윗면이 0.20m, 콘솔과 손잡이가 −z 쪽이라 환자는 −z 를 보고 걷는다.
// 벨트(z −10.58~−9.03) 안쪽에 서야 발이 기계에 묻히지 않는다.
//
// 원래는 천장 슬링 레일에 하네스를 매달아 세웠는데, 그 자리(6.15, 1.00)가
// 케이블 타워·짐볼 매트와 수치료실 문 사이의 좁은 목이라 사람 하나의
// 통행 금지 영역(±0.75)만으로 길이 막혔다. 발꿈치힘줄병증의 보행·부하
// 훈련은 트레드밀이 더 직접적인 장비이기도 하다.
const TREADMILL_P10 = [7.00, -9.70];
const TREADMILL_BELT_Y = 0.20;

// p21 이 서는 밴드 스테이션 자리. 타워를 거울 벽에 붙여 세우고 환자는
// 그 앞(−x)에 선다 — 기구와 사람을 따로 적어 두면 한쪽만 옮겼을 때
// 밴드를 허공에서 당기는 사람이 된다.
//
// 거울 벽은 이미 꽉 차 있다: 기능훈련실 유리벽과 문 z −9.7~−3.0, 거울 z −2.65~−0.45, 덤벨 랙 z −0.15~1.55,
// 늑목 z 0.85~3.15. 남은 곳은 거울 앞의 바닥뿐이라 벽걸이가 아니라
// 세워 두는 타워로 만들었다. 여기 서면 정면이 거울이라 자기 어깨 높이를
// 보면서 밴드를 당기게 된다 — 자세 재교육과 근력운동이 한자리에서 된다.
const BAND_P21 = [13.05, -1.55];    // 환자가 서는 자리
const BAND_TOWER = [14.05, -1.55];  // 타워(벽에 붙임)

function buildExerciseRoom() {
  const X = GAME.ZONE.exercise;

  buildWalkTrack(X.track);
  exerciseGear();
  buildBigMirror();
  buildProps();
  buildExercisePatients();
}

// ── 기구 ────────────────────────────────────────────────────
// 기구의 모양은 Blender 에서 만들어(tools/gear.py) 방과 함께 빛을 구웠다. 여기서는
// 부딪히는 자리와, 기구 위에 앉거나 선 사람의 그림자를 받을 면만 둔다.
function exerciseGear() {
  [[5.30, -10.40, 1.18, 0.55], [11.30, -10.10, 1.78, 0.72], [14.05, -10.45, 0.32, 0.34], [14.05, -9.67, 0.26, 0.30],   // 계단, 평행봉, 팔 에르고미터와 의자
    [7.40, -6.50, 1.20, 0.95], [12.80, -5.60, 0.45, 1.20], [4.63, -0.30, 0.55, 0.89], [4.35, -2.50, 0.35, 0.95],        // 매트 치료대, 리포머, 케이블 운동기, 짐볼 거치대
    [5.00, -1.20, 0.28, 0.28], [4.95, 0.85, 0.25, 0.25], [12.45, 2.75, 0.30, 0.30], [13.80, -8.30, 0.32, 0.84],         // 바닥의 짐볼, 무릎 운동기
    [7.00, -9.95, 0.45, 1.02], [8.15, -10.10, 0.45, 0.56], [13.95, -1.55, 0.26, 0.32],                                  // 트레드밀, 자전거, 밴드 기둥
    [14.15, 0.70, 0.35, 0.85], [4.30, 1.90, 0.25, 0.80], [8.60, -4.95, 0.22, 0.22], [7.85, 2.25, 0.22, 0.22], [12.30, -0.50, 0.22, 0.22]].forEach((q) => KIT.solid(...q));   // 아령대, 선반, 둥근 의자
  const shade = KIT.cache('wardShade', () => new THREE.ShadowMaterial({ opacity: 0.22, color: 0x14181c }));
  [[7.40, -6.50, 2.24, 1.74, 0.504], [12.80, -5.40, 0.58, 0.84, 0.579], [7.00, -9.95, 0.56, 1.50, 0.204], [11.30, -10.10, 3.10, 1.20, 0.066],
    [MAT_RED[0], MAT_RED[1], 1.66, 0.86, 0.054], [MAT_BLUE[0], MAT_BLUE[1], 1.96, 1.56, 0.054], [MAT_GREEN[0], MAT_GREEN[1], 1.66, 0.86, 0.054]].forEach(([x, z, w, d, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shade); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; m.renderOrder = 1; GAME.scene.add(m);
  });
}

// ── 보행 트랙 ────────────────────────────────────────────────
// 도면의 트랙은 직선 레인이 아니라 빨강·노랑 이중선으로 도색한 타원이다.
// 환자가 한 바퀴 돌며 걷는 용도라 실제 재활치료실의 바닥 풍경에 가깝다.
function buildWalkTrack(TRK) {
  const PX = 96;                             // m → px
  const cv = document.createElement('canvas');
  cv.width = Math.round(TRK.w * PX);
  cv.height = Math.round(TRK.d * PX);
  const tg = cv.getContext('2d');
  tg.clearRect(0, 0, cv.width, cv.height);   // 선 이외는 투명 — 바닥 재질이 비쳐야 도색으로 보인다

  const roundRectPath = (ctx, x, y, ww, hh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + ww, y, x + ww, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + ww, y, r);
    ctx.closePath();
  };
  tg.lineJoin = 'round';
  // 바깥에서 안으로: 빨강 → 노랑 → (보행 레인 1.5m) → 노랑 → 빨강
  [[0.12, '#c2453c'], [0.32, '#e0ae33'], [1.82, '#e0ae33'], [2.02, '#c2453c']].forEach(([inset, col]) => {
    tg.strokeStyle = col;
    tg.lineWidth = 0.07 * PX;
    roundRectPath(tg, inset * PX, inset * PX,
      (TRK.w - inset * 2) * PX, (TRK.d - inset * 2) * PX,
      Math.max(0.25, TRK.r - inset) * PX);
    tg.stroke();
  });

  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(TRK.w, TRK.d),
    new THREE.MeshStandardMaterial({
      map: RENDER.colorTex(cv), transparent: true, roughness: 0.30,
      metalness: 0, envMapIntensity: 1.2, depthWrite: false,
    })
  );
  track.rotation.x = -Math.PI / 2;
  track.position.set(TRK.cx, 0.008, TRK.cz);
  GAME.scene.add(track);
}

// ── 대형 벽거울 ──────────────────────────────────────────────
// 환자가 자기 자세를 보며 운동하는 용도라 실제로 이만큼 크다.
function buildBigMirror() {
  const s = GAME.scene;
  const MIR_W = 2.2, MIR_H = 2.2, MIR_Y = 1.35;
  const MIR_X = GAME.ROOM.w / 2 - 0.12;
  const MIR_Z = -1.55;   // 밴드 운동 자리 앞. 나머지 벽은 기능훈련실이 보이는 유리벽이다

  // 프레임은 테두리 4개로 짠다. 판 하나로 두면 그 판이 거울면을 덮어버린다.
  const frameMat = KIT.std(0x8fa5b2, { metalness: 0.6, roughness: 0.35, envMapIntensity: 1.2 });
  [[0, (MIR_H + 0.1) / 2, MIR_W + 0.2, 0.10], [0, -(MIR_H + 0.1) / 2, MIR_W + 0.2, 0.10],
   [(MIR_W + 0.1) / 2, 0, 0.10, MIR_H + 0.2], [-(MIR_W + 0.1) / 2, 0, 0.10, MIR_H + 0.2]].forEach(([oz, oy, fz, fy]) => {
    const barMesh = new THREE.Mesh(KIT.sbox(0.05, fy, fz), frameMat);
    barMesh.position.set(MIR_X + 0.01, MIR_Y + oy, MIR_Z + oz);
    s.add(barMesh);
  });
  if (RENDER.q.reflect && window.TX && TX.Reflector) {
    RENDER.buildWallMirror(s, MIR_W, MIR_H, MIR_X, MIR_Y, MIR_Z, -Math.PI / 2);
  } else {
    // 낮음·보통 등급은 실제 반사를 못 쓴다. 이때 금속값만 높이면 반사할 환경이
    // 어두워 거울이 통째로 검은 칠판이 된다 — 밝은 유리면으로 흉내 낸다.
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(MIR_W, MIR_H),
      KIT.std(0xcfdae1, {
        metalness: 0.45, roughness: 0.10, envMapIntensity: 2.6,
        emissive: 0x3d4b55, emissiveIntensity: 0.45,
      }));
    mirror.position.set(MIR_X, MIR_Y, MIR_Z);
    mirror.rotation.y = -Math.PI / 2;
    s.add(mirror);
  }
  // 거울 하부 바
  const barreMat = KIT.steel(0xc8d2d8);
  const barre = new THREE.Mesh(KIT.scyl(0.028, 0.028, MIR_W, 10), barreMat);
  barre.rotation.x = Math.PI / 2;
  barre.position.set(MIR_X - 0.16, 0.92, MIR_Z);
  s.add(barre);
  [-0.8, 0.8].forEach((oz) => {
    const brk = new THREE.Mesh(KIT.sbox(0.16, 0.04, 0.04), barreMat);
    brk.position.set(MIR_X - 0.09, 0.92, MIR_Z + oz);
    s.add(brk);
  });
}

// ── 소도구 ───────────────────────────────────────────────────
function buildProps() {
  const s = GAME.scene;

  // 벽 포스터 — 구분벽 한 장, 수치료실 구분벽 한 장
  const poster = (lines, bg, col) => new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95),
    printedMat(makeTextCanvas(lines, 512, 320, { bg, color: col, border: col, fontSize: 62 })));
  const p1 = poster(['바른 자세', '건강한 척추'], '#eaf4ea', '#2e6b3e');
  p1.position.set(GAME.ZONE.divE + 0.18, 1.9, -9.80);
  p1.rotation.y = Math.PI / 2;
  const p2 = poster(['오늘의 운동', '내일의 건강'], '#fdf2e9', '#a04000');
  p2.position.set(8.70, 1.9, GAME.ZONE.hydro.wallZ - 0.18);
  p2.rotation.y = Math.PI;
  GAME.scene.add(p1, p2);
}

// ── 환자·치료사 ──────────────────────────────────────────────
// 도면처럼 기구마다 환자와 치료사가 짝을 이룬다.
// 배정 기준은 질환 부위 — 무릎·발목·족부는 실제로 운동·보행 훈련을 한다.
function buildExercisePatients() {
  // p7 반달연골 — 매트 베드에 앉아 운동 (앉는 면 0.50).
  // 앉은 자세는 무릎부터 아래가 앞으로 내려간다. 베드 한가운데 앉히면
  // 종아리가 매트 속에 파묻혀 다리가 무릎에서 잘려 보인다 —
  // 반드시 가장자리에 걸터앉히고 다리가 바깥(+z)으로 나오게 한다.
  exerciseStation(PATIENTS[6], 7.40, -5.85, 0, 'sit');
  KIT.therapist(6.40, -5.05, 2.25, 'handson');   // 이름표(오른쪽)를 가리지 않게 왼쪽 앞에 선다

  // p9 무릎넙다리통증은 수치료실 보행 풀로 옮겼다 (rooms/hydro.js).
  // 부하를 덜어 걷는 과제라 물속 트레드밀이 바로 그 목적의 장비다.

  // p10 발꿈치힘줄 — 트레드밀 위에서 보행·부하 훈련.
  // 콘솔과 손잡이가 −z 쪽이라 그쪽을 보고 걷는다. 벨트 윗면만큼 띄운다.
  // 걷는 자세(STANCES.walk)라야 러닝머신 위에 서 있기만 한 사람으로 안 보인다.
  exerciseStation(PATIENTS[9], TREADMILL_P10[0], TREADMILL_P10[1], Math.PI, 'walk', TREADMILL_BELT_Y);
  // 치료사는 벨트 뒤쪽(+z) 바닥에 서서 뒤에서 본다 — 옆은 계단·자전거가
  // 붙어 있어 사람이 들어갈 자리가 없고, 보행 관찰은 원래 뒤에서 한다.
  KIT.therapist(TREADMILL_P10[0], TREADMILL_P10[1] + 0.95, Math.PI, 'handson');

  // p12 발바닥근막염 — 리포머 캐리지(높이 0.53)에 걸터앉는다.
  // 여기도 마찬가지로 종아리가 기구에 묻히지 않도록 옆으로 다리를 낸다.
  // 거울 벽(+x) 쪽으로 물려 p7 과 간격을 벌렸다 — 셋이 z −5~−6.5 한 줄에
  // 나란히 앉아 있으면 실이 넓어져도 붐벼 보인다.
  // 거울(+x)을 마주 보고 캐리지 가장자리에 걸터앉는다 — 자세를 보며 하는
  // 기구라 거울을 등지면 기구를 놓은 뜻이 없다.
  exerciseStation(PATIENTS[11], 13.05, -5.60, Math.PI / 2, 'sit', 0.03);
  KIT.therapist(13.05, -4.40, Math.PI, 'handson');

  // p16 허리 불안정성 — 짐볼에 앉아 몸통 협응 운동.
  // 이 범주의 A등급 중재가 몸통 근력·지구력·협응 운동인데, 불안정한 면에
  // 앉는 것 자체가 그 훈련이라 매트 테이블보다 짐볼이 맞다.
  // 매트가 z = 2.60 이라 +z 를 보면 코앞이 수치료실 벽이다. −z(실 안쪽)를 보게
  // 돌려야 다가오는 학생과 마주 본다. 매트 두께만큼 띄운다.
  exerciseStation(PATIENTS[15], MAT_BLUE[0], MAT_BLUE[1], Math.PI, 'sit', MAT_H);
  // 치료사는 정면을 막지 않도록 비스듬히 옆에 선다 — 앞을 막으면 학생이
  // 환자에게 다가설 자리가 없어진다. 환자 쪽으로 몸을 튼다.
  KIT.therapist(MAT_BLUE[0] + 1.05, MAT_BLUE[1] - 0.65, -1.02, 'handson');

  // p18 만성 발목 불안정성 — 평행봉 사이 워블보드 위에 선다.
  // 발판(0.06) + 보드 상판(0.12) 만큼 띄워야 발이 판에 얹힌다.
  // 봉을 따라(−x 쪽) 서게 해서 다가오는 학생을 마주본다.
  exerciseStation(PATIENTS[17], 11.30, -10.10, -Math.PI / 2, 'stand', 0.18, 0.62, Math.PI / 2);   // 이름표는 통로(+z)를 본다
  KIT.therapist(10.05, -10.10, Math.PI / 2, 'handson');   // 평행봉 안에서 마주 보고 지킨다 — 봉 밖에 서면 이름표를 가린다

  // p20 척추측만증 — 늑목 앞 초록 매트. 슈로트식 자가교정은 붙잡을 것이
  // 있어야 골반을 고정한 채 몸통만 펼 수 있어서, 늑목(11.00, 수치료실 벽)
  // 바로 앞자리가 그대로 훈련 자리가 된다. 매트 두께만큼 띄운다.
  // 치료사는 매트 바깥쪽(+x)에 세운다 — 안쪽(−x)에 세우면 파란 매트 p16 의
  // 치료사와 20cm 거리라 두 사람이 겹쳐 한 덩어리로 보인다.
  exerciseStation(PATIENTS[19], MAT_GREEN[0], MAT_GREEN[1], Math.PI, 'stand', MAT_H, -0.62);   // 옆자리 p16 의 치료사와 겹치지 않게 이름표를 반대쪽에 둔다
  KIT.therapist(MAT_GREEN[0] + 1.10, MAT_GREEN[1] + 0.12, -Math.PI / 2, 'handson');

  // p21 가슴문증후군 — 거울 북쪽 끝의 밴드 타워 앞.
  // 이 환자의 중재는 "낮은 무게·높은 반복"으로 내려앉은 어깨이음뼈를
  // 떠받치는 것이라, 중량 기구가 아니라 탄성밴드가 맞는 도구다. 옆 덤벨
  // 랙과 나란히 두면 "이 환자에게는 저쪽이 아니라 이쪽"이 눈에 보인다.
  // 정면이 거울이라 자기 어깨 높이를 보면서 당기게 된다.
  //
  // 빨간 매트(7.40, 2.60)에 세웠다가 옮겼다. 그 자리는 운동치료실에서
  // 수치료실 문으로 가는 유일한 통로 위라, 사람 한 명(통행 금지 ±0.75)과
  // 치료사를 세우면 문 앞 구역이 통째로 섬이 되어 표민아·문가영에게
  // 걸어갈 수 없게 된다. node test/reach.mjs 가 이것을 잡아 준다.
  exerciseStation(PATIENTS[20], BAND_P21[0], BAND_P21[1], Math.PI / 2, 'stand');
  KIT.therapist(BAND_P21[0] - 0.95, BAND_P21[1], Math.PI / 2, 'handson');

  // p22 SLAP(투구 어깨) — 케이블 타워 앞. 돌림근띠·어깨가슴 강화를
  // 저항 케이블로 하는 자리라 기구가 곧 중재를 설명한다.
  // 타워(4.35, −0.30)를 마주 보게 세운다.
  exerciseStation(PATIENTS[21], 5.60, -0.30, -Math.PI / 2, 'stand');
  KIT.therapist(5.60, 0.85, Math.PI, 'handson');
}

// 기구 앞에 선/앉은 환자 한 명. 침대와 똑같이 진료 판정에 등록한다.
function exerciseStation(patient, x, z, yaw, stance, yLift, plateX, plateYaw) {
  const px = plateX || 0.62;   // 이름표를 세우는 쪽
  const g = new THREE.Group();
  g.add(buildPatientFigure(patient, { stance }));

  // 바닥 안내 표지 — 넓은 실에서 누가 누구인지 알려주는 단서.
  // 표기는 세 치료실 모두 '이름 (성별, 나이)' 한 줄로 통일한다.
  const sexAge = patient.sex + ' · ' + patient.age + '세';
  KIT.nameplate(g, [patient.name, sexAge], px, 1.02, 0.30, plateYaw || 0, 0.64,
    { accent: KIT.REGION_COLOR[patient.region] });
  const postMat = KIT.steel(0xa8b3ba);
  const post = new THREE.Mesh(KIT.scyl(0.022, 0.022, 0.92, 8), postMat);
  post.position.set(px, 0.46, 0.30);
  const base = new THREE.Mesh(KIT.scyl(0.17, 0.19, 0.03, 14), KIT.std(0x8d979e, { roughness: 0.45, metalness: 0.5 }));
  base.position.set(px, 0.015, 0.30);
  g.add(post, base);

  g.position.set(x, yLift || 0, z);
  g.rotation.y = yaw;
  GAME.scene.add(g);
  KIT.registerPatient(g, patient, x, z, 0.75, 0.75, 2.05);
}
