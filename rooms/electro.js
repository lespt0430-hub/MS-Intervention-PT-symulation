// rooms/electro.js — ElectroRoom : 전기치료실 (중앙 복도 + 양옆 커튼 베이)
//
// '전기치료실 내부도면' 기준.
//   · 가운데를 복도가 관통하고 양옆으로 치료 베드가 줄지어 선다
//   · 베이와 베이 사이는 천장 레일에 걸린 크림색 커튼으로 나뉜다
//   · 베드마다 이동식 전기치료기 카트가 한 대씩 붙는다
//   · 두 베이는 특수치료 베이다 — 간헐적 목뼈 견인과 고출력 레이저(HILT)
//   · 복도 앞쪽(출입문 쪽)은 접수 데스크가 있는 대기 구역이다

function buildElectroRoom() {
  const Z = GAME.ZONE, E = Z.electro;
  const s = GAME.scene;
  const d = GAME.ROOM.d;

  // ── 베이 8칸 (좌 4 · 우 4) ──
  // 배정: 누워서 전기·한랭 치료를 받는 환자. 도면처럼 발끝이 복도를 향한다.
  // device: 그 베이에 붙는 기기. 'laser'·'ctrac' 은 전기치료기 카트를 대신한다.
  const roster = {
    'L0': { p: PATIENTS[2] },                        // p3  손목터널증후군
    'L1': { p: PATIENTS[13], device: 'ctrac' },      // p14 목뼈 신경뿌리병증 — 간헐적 목뼈 견인
    'L2': { p: PATIENTS[7], device: 'laser' },       // p8  ACL 재건 후 — 무릎에 고출력 레이저
    'L3': { p: PATIENTS[14] },                       // p15 허리뼈 신경뿌리병증 (견인은 최신 지침에서 내려가 기기를 뺐다)
    'R0': { p: PATIENTS[16] },                       // p17 MCL 삠 — 급성기 한랭·전기치료
    'R1': { p: PATIENTS[5] },                        // p6  엉덩관절 골관절염
    'R2': { p: PATIENTS[22] },                       // p23 돌림근띠 힘줄병증
    'R3': { p: PATIENTS[10] },                       // p11 발목 삠 — 급성기 (충격파는 적응증이 아니라 뺐다)
  };
  let num = 1;
  ['L', 'R'].forEach((col) => {
    const bx = col === 'L' ? E.bankL : E.bankR;
    const yaw = col === 'L' ? Math.PI / 2 : -Math.PI / 2;   // 발끝이 복도(중앙)를 향한다
    const aisleSide = col === 'L' ? 1 : -1;                 // 복도가 있는 x 방향
    E.bayZ.forEach((cz, i) => {
      const r = roster[col + i] || {};
      buildElectroBay(r.p, r.p ? num++ : 0, bx, cz, yaw, aisleSide, r.device);
    });
  });

  // ── 베이 칸막이 커튼 ──
  // 베이 사이 경계마다 한 폭씩. 외벽에서 복도 직전까지 가린다.
  ['L', 'R'].forEach((col) => {
    // 커튼은 바깥 벽에서 복도 직전까지 — 베드 중심에서 복도 쪽으로 0.2m 민 자리
    const cx = col === 'L' ? E.bankL + 0.20 : E.bankR - 0.20;
    const edges = E.bayZ.map((z) => z - E.bayHD).concat([E.bayZ[E.bayZ.length - 1] + E.bayHD]);
    edges.forEach((z) => {
      KIT.curtainPanel({ x: cx, z, yaw: 0, w: 2.5, h: 2.25, y: 1.42 });
    });
  });

  // ── 치료사 ──
  // 도면처럼 환자 곁에서 전극을 붙이거나 상태를 확인한다.
  KIT.therapist(E.bankL + 0.30, E.bayZ[0] + 1.00, Math.PI, 'handson');
  KIT.therapist(E.bankR - 0.30, E.bayZ[1] - 1.00, 0, 'handson');
  KIT.therapist(E.bankL + 0.20, E.bayZ[2] - 1.00, 0, 'handson');   // 레이저 베이
  // 견인 베이 둘 — 견인력을 올리는 동안 환자 옆을 지킨다
  KIT.therapist(E.bankL + 0.35, E.bayZ[1] + 0.95, Math.PI, 'handson');   // 목뼈 견인
  KIT.therapist(E.bankL + 0.35, E.bayZ[3] + 0.95, Math.PI, 'handson');   // 허리뼈 신경뿌리병증 베이
  KIT.therapist(E.bankR - 0.35, E.bayZ[0] + 0.95, Math.PI, 'handson');   // MCL 급성기 베이
  // 발목 삠 베이 — 치료대 옆 발목 곁에 선다. 발끝(복도) 쪽에 세우면 이름표를 가린다
  KIT.therapist(E.bankR - 0.70, E.bayZ[3] - 0.95, 0, 'handson');

  // 특수치료 안내 — 복도에서 어느 베이가 무엇인지 읽힌다
  const spec = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.60),
    printedMat(makeTextCanvas(['특수치료 베이', '② 목뼈견인   ③ 레이저'], 512, 200,
      { bg: '#22506b', color: '#ffffff', fontSize: 54 }),
      { roughness: 0.35, envMapIntensity: 1.1 }));
  spec.position.set(-1.10, 2.86, E.bayZ[1] - 0.05);
  spec.rotation.y = Math.PI;
  // 천장 속이라 달지 않는다 — 안내는 접수 직원이 한다

  // ── 접수·대기 구역 (출입문 쪽) ──
  buildElectroFront();

  // 안쪽 끝의 온습포기와 린넨 선반은 구운 방에 들어 있다
  KIT.wallSolid(-3.05, d / 2 - 1.15, 0.72, 0.32); KIT.wallSolid(3.05, d / 2 - 1.15, 0.72, 0.32);
}

// 베이 한 칸. patient가 없으면 정돈된 빈 베드만 놓는다.
// device 를 주면 전기치료기 카트 대신 그 기기를 붙인다.
function buildElectroBay(patient, num, bx, cz, yaw, aisleSide, device) {
  const s = GAME.scene;
  if (patient) WARDS.bed(patient, bx, cz, yaw, 'x');

  // 기기는 구운 방에 들어 있다(tools/gear.py). 부딪히는 자리만 막는다
  if (device === 'laser') KIT.solid(bx + aisleSide * 0.55, cz + 0.86, 0.23, 0.26);
  else if (device === 'ctrac') KIT.solid(bx - aisleSide * 0.64, cz + 0.62, 0.20, 0.20);
  else KIT.solid(bx + aisleSide * 0.95, cz + 0.72, 0.24, 0.26);
}

// ── 접수 데스크 · 대기 구역 ──────────────────────────────────
function buildElectroFront() {
  const Z = GAME.ZONE, E = Z.electro;
  const s = GAME.scene;
  const d = GAME.ROOM.d;
  const frontZ = -d / 2;

  // 데스크와 의자는 구운 방에 들어 있다
  KIT.wallSolid(2.90, frontZ + 1.5, 0.45, 1.25);

  // ── 접수 직원 ──
  // 데스크 뒤(+x)에 앉아 −x 쪽 대기 구역을 마주본다. 앉은 자세의 기준 좌면은
  // 0.56m 인데 이 의자는 0.48m 이라 그만큼 내려 앉힌다.
  const front = KIT.therapist(3.45, frontZ + 1.5, -Math.PI / 2, 'sit');
  front.position.y = -0.08;

  // 전산 처리용 키보드 — 손이 놓이는 자리에 둔다. 모니터만 있으면
  // 앉아서 화면만 보고 있는 사람으로 읽힌다.
  const kbd = new THREE.Mesh(KIT.sbox(0.40, 0.02, 0.15),
    KIT.std(0x2f3b42, { roughness: 0.5 }));
  kbd.position.set(2.78, 1.0, frontZ + 1.5);
  kbd.rotation.y = -Math.PI / 2;
  s.add(kbd);

  // 말 걸기 등록 — 학생이 처음 들어와 "어디부터 가지?" 할 때의 안내 창구.
  // 인원수는 배치와 어긋나면 안 되므로 실제 배정과 같이 적는다
  // (전기치료실 인원은 roster, 통증물리치료실 인원은 wing.js 를 따른다).
  KIT.registerDesk(2.90, frontZ + 1.5, 0.9, 1.3, {
    name: '유가람', role: '접수 물리치료사',
    lines: [
      '어서 오세요. 실습 오셨죠? 접수 도와드릴게요. 가운 입으시고 바로 들어가시면 됩니다.',
      '오늘 환자분은 모두 서른여섯 분이세요. 여기 전기치료실에 여덟 분, 오른쪽 도수치료실에 다섯 분, 왼쪽 운동치료실에 여덟 분, 유리벽 너머 기능훈련실에 세 분, 운동치료실 안쪽 수치료실에 두 분, 복도 끝 통증물리치료실에 여섯 분, 통증물리치료실과 도수치료실에서 이어지는 스포츠재활·운동검사실에 세 분, 그 안쪽 동작분석실에 한 분 계십니다.',
      '순서는 정해 두지 않았어요. 환자분 앞에 서서 E 를 누르시면 문진부터 시작됩니다.',
      '진행은 문진 → 이학적 검사 → 진단 → 치료계획 순서예요. 검사는 필요한 것만 고르세요. 안 해도 될 검사를 많이 넣으면 점수가 깎입니다.',
      '문진과 검사를 어느 정도 하셔야 진단 단계가 열려요. 나가셨다 돌아오셔도 하시던 데서 이어집니다.',
      '모든 환자가 물리치료 대상은 아니에요. 치료를 멈추고 의뢰해야 하는 분도 계시니 위험 신호를 꼭 물어보세요.',
      '서른여섯 분 다 보시면 종합 성적표가 열려요. 급하게 안 하셔도 되니 한 분씩 꼼꼼히 보세요.',
    ],
  });

  // 대기 의자는 구운 방에 들어 있다
  KIT.wallSolid(-3.32, frontZ + 2.15, 0.34, 1.15);

  // 화분 — 출입문(폭 2.2m, x -1.1~1.1) 앞을 막지 않도록 양옆 구석으로 뺀다
  KIT.plant(-2.40, frontZ + 0.45);
  KIT.plant(2.05, frontZ + 0.45, -1);

  // 정수기 — 예전 자리(x -3.55, z -6.2)는 도수치료실 개구부(z -6.75~-5.05)
  // 정면이라 문을 통째로 막았다. 대기 벤치 옆 앞쪽 구석으로 옮긴다.
  // (접수 데스크 뒤로 보내면 직원 쪽이라 대기 환자가 못 쓴다)
  KIT.waterPurifier(-3.46, frontZ + 0.48, Math.PI / 2);

  // 휠체어 (출입문 옆)
  const wc = new THREE.Group();
  const wcMat = KIT.std(0x2c3e50, { roughness: 0.5 });
  [-0.28, 0.28].forEach((xx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 18), wcMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(xx, 0.28, 0.05);
    wheel.castShadow = true;
    wc.add(wheel);
    const hub = new THREE.Mesh(KIT.scyl(0.045, 0.045, 0.04, 10), KIT.steel(0x9aa6ad));
    hub.rotation.z = Math.PI / 2;
    hub.position.set(xx, 0.28, 0.05);
    wc.add(hub);
    const caster = new THREE.Mesh(new THREE.SphereGeometry(0.06, 22, 16), wcMat);
    caster.position.set(xx * 0.8, 0.06, -0.32);
    wc.add(caster);
    const handle = new THREE.Mesh(KIT.scyl(0.018, 0.018, 0.14, 8), wcMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(xx * 0.7, 1.06, 0.24);
    wc.add(handle);
  });
  const wcSeat = new THREE.Mesh(KIT.sbox(0.48, 0.05, 0.42), KIT.std(0x1f6e8c, { roughness: 0.8 }));
  wcSeat.position.set(0, 0.5, -0.05);
  const wcBack = new THREE.Mesh(KIT.sbox(0.48, 0.5, 0.05), KIT.std(0x1f6e8c, { roughness: 0.8 }));
  wcBack.position.set(0, 0.78, 0.19);
  wc.add(wcSeat, wcBack);
  // 운동치료실 개구부(z -6.8 ~ -3.6)도, 출입문 앞도 막지 않는 구석 자리
  // 정수기 자리를 비켜 대기 벤치 옆으로 (구석은 정수기가 쓴다)
  wc.position.set(-2.28, 0, frontZ + 2.3);
  wc.rotation.y = 1.2;
  s.add(wc);
  KIT.solid(-2.28, frontZ + 2.3, 0.42, 0.42);

  // 안내 게시판 — 도수치료실 구분벽(−x)에 건다.
  // 예전에는 frontZ + 5.2 였는데, 실 깊이를 19m→22m 로 늘리자 frontZ 가 같이
  // 밀려 판이 도수치료실 개구부(z −6.75~−5.05) 한가운데를 가로막았다.
  // 개구부는 entryZ 로 고정돼 있어 frontZ 를 따라오지 않는다 — 그래서 이제는
  // 앞쪽 구석의 정수기 옆에 붙여, 깊이를 또 바꿔도 문을 막을 일이 없게 한다.
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05),
    printedMat(makeTextCanvas(['진료 안내', '① 접수  ② 전기치료', '③ 도수·운동치료'], 512, 320,
      { bg: '#eef4f7', color: '#22506b', border: '#2c5f7c', fontSize: 54 })));
  board.position.set(Z.divM + 0.19, 1.85, frontZ + 2.15);
  board.rotation.y = Math.PI / 2;
  s.add(board);

}
