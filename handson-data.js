// handson-data.js — '직접 검사' 환자별 자료
//
// 읽는 값(t)은 patients*.js 의 examResults 에 적힌 소견만 옮겼다. 거기에 없는 값은 지어내지 않고
// 비워 둔다 (화면에는 '준비된 소견이 없습니다'로 나온다). deg 는 몸을 움직여 보이는 크기이고,
// 화면에 숫자로 나오는 것은 v 뿐이다.
//   pain 0~1   그 자극에 대한 통증 (자극성·성격·경과에 따라 다시 조절된다)
//   ex/part    진료 창의 어느 검사에 쌓이는가. EXAMS 에 적힌 part 가 다 모이면 그 검사를 한 것으로 기록한다
const HANDSON = {};

HANDSON.p1 = {
  start: 'sit', face: 1, flinch: 0.8, irr: 1,
  hello: '이쪽으로 앉으면 될까요? 목은 살살 부탁드려요.',
  later: '선생님, 이제 고개 돌리는 게 훨씬 편해요.',
  EXAMS: { c_arom: ['rr', 'lr', 'ext', 'flex'], c_palpation: ['trap', 'spin'], c_seg_mob: ['pa'], c_neuro: ['sens', 'ref', 'mmt'], spurling: ['sp'], obs_gait: ['walk'] },
  gonio: { neck: [
    { part: 'rr', ex: 'c_arom', pose: ['sit'], n: '목 오른쪽 돌림', v: 50, move: 'neckRot', deg: -50, pain: 0.55, t: '50°에서 멈춤. 오른쪽 목에 평소 통증이 재현됨.', say: '아… 네, 거기까지예요. 오른쪽 목이 당기면서 아파요.' },
    { part: 'lr', ex: 'c_arom', pose: ['sit'], n: '목 왼쪽 돌림', v: 70, move: 'neckRot', deg: 70, pain: 0, t: '70°. 통증 없음.', say: '이쪽은 잘 돌아가요.' },
    { part: 'ext', ex: 'c_arom', pose: ['sit'], n: '목 폄', v: 40, move: 'neckFlex', deg: -40, pain: 0.45, t: '40°에서 오른쪽 목 국소 통증.', say: '위를 보면 뻐근하게 아파요.' },
    { part: 'flex', ex: 'c_arom', pose: ['sit'], n: '목 굽힘', move: 'neckFlex', deg: 42, pain: 0, t: '정상 범위. 통증 없음.', say: '숙이는 건 괜찮아요.' },
  ] },
  hammer: { elbow: { part: 'ref', ex: 'c_neuro', kick: 'elbow', amp: 1, t: '팔 깊은힘줄반사 정상, 양쪽 대칭.' } },
  palp: {
    trapR: { part: 'trap', ex: 'c_palpation', pain: 0.6, t: '오른쪽 위등세모근·어깨올림근에 압통과 근긴장.', say: '아, 거기요! 거기가 제일 뭉쳤어요.' },
    neck: { prone: { part: 'pa', ex: 'c_seg_mob', pain: 0.55, t: 'C4-5, C5-6 분절을 뒤에서 앞으로 누르면 국소 통증이 재현되고 움직임이 적음.', say: '아, 거기 누르니까 평소 아픈 데가 아파요.' },
      sit: { part: 'spin', ex: 'c_palpation', pain: 0.2, t: '가시돌기 압통은 경미함.', say: '거기는 조금만 아파요.' } },
  },
  sens: { hand: { part: 'sens', ex: 'c_neuro', t: '팔과 손의 감각 정상, 양쪽 대칭.', say: '네, 양쪽 똑같이 느껴져요.' }, elbow: { part: 'sens', ex: 'c_neuro', t: '팔과 손의 감각 정상, 양쪽 대칭.', say: '네, 양쪽 똑같이 느껴져요.' } },
  force: {
    head: { part: 'sp', ex: 'spurling', pose: ['sit'], n: '스펄링 검사', t: '음성. 팔로 뻗치는 통증이 재현되지 않음.', say: '팔로 내려가는 건 없어요.' },
    elbow: { part: 'mmt', ex: 'c_neuro', kick: 'elbowHold', t: '팔 근력 정상.', say: '힘은 잘 들어가요.' },
    hand: { part: 'mmt', ex: 'c_neuro', kick: 'elbowHold', t: '팔 근력 정상.', say: '힘은 잘 들어가요.' },
  },
  walk: { v: 0.85, k: 0.85, t: '보행 특이소견 없음.' },
};

HANDSON.p33 = {
  start: 'sit', face: 0.6, flinch: 0.4, irr: 1,
  hello: '허허, 앉아 있으면 아무렇지도 않아요. 천천히 봐 주세요.',
  later: '요즘은 공원을 쉬지 않고 더 멀리 걷습니다, 선생님.',
  EXAMS: { l_arom: ['flex', 'ext'], l_palpation: ['lum'], l_seg_mob: ['pa'], l_neuro: ['ref', 'sens', 'mmt'], l_saddle: ['sad'], slr: ['R', 'L'], obs_gait: ['walk'] },
  gonio: {
    lumbar: [
      { part: 'flex', ex: 'l_arom', pose: ['stand'], n: '허리 굽힘', move: 'trunk', deg: 62, pain: 0, t: '정상 범위이고 편안함. 다리 저림이 사라짐.', say: '이렇게 숙이면 오히려 편합니다.' },
      { part: 'ext', ex: 'l_arom', pose: ['stand'], n: '허리 폄', v: 10, move: 'trunk', deg: -10, hold: 2.6, pain: 0.5, t: '10°에서 멈춤. 30초 유지하면 양쪽 종아리 저림이 재현되고, 숙이면 사라짐. (유지 시간은 줄여서 보여 줌)', say: '아이고, 젖히고 있으니 양쪽 종아리가 저려 옵니다.' },
    ],
    thigh: [{ pose: ['supine'], bySide: true, ex: 'slr', n: '다리 곧게 올리기', v: 75, move: 'slr', deg: 75, pain: 0, t: '75°까지 음성. 다리로 뻗치는 통증 없음.', say: '허벅지 뒤만 조금 당깁니다.' }],
  },
  hammer: { ankle: { part: 'ref', ex: 'l_neuro', pose: ['sit', 'prone'], kick: 'ankle', amp: 0.3, t: '양쪽 발꿈치힘줄 반사 감소, 좌우 대칭.' } },
  palp: {
    lumbar: { prone: { part: 'pa', ex: 'l_seg_mob', pain: 0.15, t: 'L3-S1 움직임 감소, 가벼운 뻐근함. 다리 증상은 재현되지 않음.', say: '조금 뻐근한 정도예요. 다리는 안 저립니다.' },
      sit: { part: 'lum', ex: 'l_palpation', pain: 0.2, t: '양쪽 허리 척주세움근 긴장. 국소 압통은 가벼움.', say: '거기는 조금 뻐근합니다.' } },
    foot: { t: '양쪽 발등동맥 맥박 정상. 발목위팔지수는 기기 검사이므로 진료 창에서 확인하세요.', say: '맥은 잘 뛰지요?' },
  },
  sens: { foot: { part: 'sens', ex: 'l_neuro', t: '안정 시 감각 정상. (걷고 난 직후에는 오른쪽 L5 감각이 잠시 둔해짐)', say: '앉아 있을 땐 똑같이 느껴집니다.' }, shin: { part: 'sens', ex: 'l_neuro', t: '안정 시 감각 정상. (걷고 난 직후에는 오른쪽 L5 감각이 잠시 둔해짐)', say: '앉아 있을 땐 똑같이 느껴집니다.' },
    pelvis: { part: 'sad', ex: 'l_saddle', t: '안장 부위 감각 정상, 배뇨·배변 변화 없음.', say: '그쪽은 이상 없습니다. 소변도 잘 봅니다.' } },
  force: { foot: { part: 'mmt', ex: 'l_neuro', kick: 'ankleHold', t: '오른쪽 엄지발가락 폄 4+/5.', say: '오른쪽 발가락 힘이 조금 빠지는 것 같습니다.' } },
  walk: { v: 0.5, k: 0.62, lean: 15, t: '짧은 보폭으로 상체를 숙이고 걷는다. 양발 간격이 약간 넓고, 3분 뒤부터 느려진다. (시간은 줄여서 보여 줌)', tire: 8, say: '이제 종아리가 저리고 무겁네요. 잠깐 앉아도 되겠습니까?' },
  prone: { after: 5, say: '엎드려 있으니 다리가 저려 옵니다.' },
};

HANDSON.p35 = {
  start: 'sit', face: 0.75, flinch: 0.45, irr: 1,
  hello: '네, 준비됐습니다! 오른쪽 무릎입니다.',
  later: '점프하고 착지할 때 확실히 덜 아픕니다!',
  EXAMS: { k_arom: ['ext', 'flex'], k_mmt: ['q'], patellar_mob: ['R', 'L'], pfp_squat: ['sq'], obs_gait: ['walk'] },
  gonio: {
    knee: [
      { part: 'ext', ex: 'k_arom', pose: ['sit', 'supine'], n: '무릎 폄', v: 0, move: 'kneeExt', deg: 0, pain: 0, t: '0°. 정상.', say: '끝까지 펴집니다.' },
      { part: 'flex', ex: 'k_arom', pose: ['prone'], n: '무릎 굽힘', v: 142, move: 'kneeFlex', deg: 142, pain: 0.12, t: '142°. 정상. 끝범위에서 힘줄이 당김.', say: '끝에서 무릎 밑이 살짝 당깁니다.' },
    ],
    thigh: [{ pose: ['supine'], n: '능동 무릎 폄 (넙다리뒤근육 길이)', v: 25, move: 'ake', deg: 25, pain: 0, t: '능동 무릎 폄 25° 부족. 양쪽 넙다리뒤근육 단축.', say: '허벅지 뒤가 많이 당깁니다.' }],
  },
  palp: { knee: { pose: ['sit', 'supine'], bySide: true, ex: 'patellar_mob', R: '무릎뼈 가동성은 정상, 압박 통증 없음. 무릎뼈 아래 끝 힘줄 부착부에 한 점 압통.', L: '왼쪽은 압통 없음.', pain: 0.6, painL: 0, say: '윽, 네. 딱 거기 한 점입니다.', sayL: '왼쪽은 멀쩡합니다!' } },
  tape: { thigh: { t: '무릎뼈 위 10 cm 둘레: 오른쪽이 왼쪽보다 1.5 cm 가늚.', say: '오른쪽이 더 가늘어졌습니까?' } },
  force: { knee: { part: 'q', ex: 'k_mmt', pose: ['sit'], side: 'R', kick: 'kneeHold', pain: 0.4, t: '넙다리네갈래근 5/5. 폄 저항에서 무릎뼈 아래 통증 4/10. 도수근력검사로는 결손이 드러나지 않으므로 등속성 검사로 확인.', say: '힘은 들어가는데 무릎뼈 밑이 아픕니다. 4점 정도요.' } },
  squat: { part: 'sq', ex: 'pfp_squat', pain: 0.5, t: '깊은 스쿼트에서 무릎뼈 아래 끝 통증. 무릎뼈 뒤나 둘레의 퍼진 통증은 아님.', say: '깊이 내려가면 무릎뼈 바로 밑이 아픕니다.' },
  walk: { v: 1.15, k: 1.0, t: '평지 보행 정상. 가벼운 뜀걸음에서는 오른쪽 착지 소리가 작고 무릎을 덜 굽힘.' },
};

HANDSON.p29 = {
  start: 'sit', face: 1, flinch: 1.3, irr: 1.25, lean: 24, limit: 4,
  hello: '아이고, 앉아 있는 것도 힘들어요. 그냥 땡겨 주시면 돼요.',
  later: '그때 큰 병원에 보내 주셔서 다행이에요.',
  stop: '아, 그만요! 하면 할수록 다리가 더 저려요!',
  EXAMS: { l_arom: ['all'], l_palpation: ['lum'], l_neuro: ['ref', 'sens', 'mmt'], l_saddle: ['sad'], slr: ['R', 'L'], obs_gait: ['walk'] },
  gonio: {
    lumbar: [{ part: 'all', ex: 'l_arom', pose: ['stand', 'sit'], n: '허리 움직임', move: 'trunk', deg: 9, pain: 0.95, t: '모든 방향이 심하게 제한됨. 반복 검사는 하지 않음.', say: '아악! 안 돼요, 못 움직여요!' }],
    thigh: [{ pose: ['supine'], bySide: true, ex: 'slr', n: '다리 곧게 올리기', v: 30, vL: 40, move: 'slr', deg: 30, degL: 40, pain: 0.9, R: '오른쪽 30°에서 양성.', L: '왼쪽 40°에서 양성.', say: '으악, 다리까지 쫙 뻗쳐요!' }],
  },
  hammer: { ankle: { part: 'ref', ex: 'l_neuro', pose: ['sit'], kick: 'ankle', amp: 0, t: '발꿈치힘줄 반사 양쪽 소실.' } },
  palp: { lumbar: { part: 'lum', ex: 'l_palpation', pain: 0.8, t: 'L4-5·L5-S1 압통, 척주세움근 경련.', say: '아야! 거기예요, 거기!' }, foot: { t: '양쪽 발등동맥 맥박 정상.', say: '발은 왜요?' } },
  sens: { foot: { part: 'sens', ex: 'l_neuro', t: '양쪽 L5·S1 감각 저하.', say: '양쪽 다 남의 살 같아요.' }, shin: { part: 'sens', ex: 'l_neuro', t: '양쪽 L5·S1 감각 저하.', say: '양쪽 다 남의 살 같아요.' },
    pelvis: { part: 'sad', ex: 'l_saddle', t: '안장 부위(S2-4) 감각이 양쪽 모두 저하. 어젯밤부터 배뇨 시작이 어렵고 잔뇨감이 있음. (검사 이유를 설명하고 동의를 구한 뒤 시행)', say: '그러고 보니… 거기가 둔해요. 소변도 어젯밤부터 잘 안 나와요.' } },
  force: { foot: { part: 'mmt', ex: 'l_neuro', kick: 'ankleWeak', t: '양쪽 발등굽힘 3+/5, 발바닥굽힘 4-/5.', say: '힘을 주는데도 발목이 안 버텨요.' } },
  walk: { v: 0.45, k: 0.5, lean: 20, drop: 1, sway: 0.05, t: '양쪽 발목이 약해 발을 끌고 휘청거림. 발끝·발뒤꿈치 걷기는 양쪽 모두 불가.', tire: 5, say: '다리에 힘이 빠져서 더는 못 걷겠어요.' },
  refuse: { prone: '허리가 안 펴져서 엎드리질 못하겠어요.' },
};

// ── 나머지 32명 ──
// 소견 글(t)을 적지 않은 항목은 환자 자료(examResults)의 글을 그대로 보여 준다.
// 한 검사를 여러 번에 나누어 하는 경우에만 그 자료의 해당 부분을 짧게 옮겨 적었다.
// EXAMS(다 모으면 기록되는 조각)는 항목에서 저절로 만들어진다.
{
  const SIT = ['sit'], SUP = ['supine'], PRO = ['prone'], STA = ['stand'], SS = ['sit', 'supine'];
  const clean = (s) => { s = String(s).replace(/\*\*/g, ''); if (s.length < 130) return s; const c = s.split('. '); let o = c[0]; for (let i = 1; i < c.length && (o + c[i]).length < 120; i++) o += '. ' + c[i]; return o.endsWith('.') ? o : o + '.'; };
  const add = (id, D) => {
    const p = PATIENTS.find((x) => x.id === id), res = p.examResults, E = {}; let n = 0;
    const put = (ex, k) => { const a = E[ex] || (E[ex] = []); if (!a.includes(k)) a.push(k); };
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      if (o.ex || o.t !== undefined) {
        if (o.ex) { if (o.t === undefined && !(o.R && o.L)) o.t = clean(res[o.ex]); if (o.bySide) { put(o.ex, 'R'); put(o.ex, 'L'); } else { if (!o.part) o.part = 'k' + (++n); put(o.ex, o.part); } }
        return;
      }
      Object.values(o).forEach(walk);
    };
    ['gonio', 'hammer', 'palp', 'sens', 'force', 'tape', 'squat'].forEach((k) => walk(D[k]));
    D.walk = Object.assign({ v: 0.95, k: 0.9 }, D.walk); if (!D.walk.t) D.walk.t = clean(res.obs_gait);
    if (res.obs_gait) put('obs_gait', 'walk');
    HANDSON[id] = Object.assign({ start: 'sit', face: 0.8, flinch: 0.7, irr: { high: 1.2, moderate: 1, low: 0.85 }[p.correctIrritability] || 1 }, D, { EXAMS: E });
  };
  // 목 움직임 네 방향
  const neck = (rr, lr, ext, flex) => [
    Object.assign({ ex: 'c_arom', pose: SIT, n: '목 오른쪽 돌림', v: rr[0], move: 'neckRot', deg: -(rr[0] || 70), pain: rr[1], t: rr[2], say: rr[3] }),
    Object.assign({ ex: 'c_arom', pose: SIT, n: '목 왼쪽 돌림', v: lr[0], move: 'neckRot', deg: lr[0] || 70, pain: lr[1], t: lr[2], say: lr[3] }),
    Object.assign({ ex: 'c_arom', pose: SIT, n: '목 폄', v: ext[0], move: 'neckFlex', deg: -(ext[0] || 45), pain: ext[1], t: ext[2], say: ext[3] }),
  ].concat(flex ? [{ ex: 'c_arom', pose: SIT, n: '목 굽힘', move: 'neckFlex', deg: 42, pain: flex[0], t: flex[1], say: flex[2] }] : []);
  const same = (say) => say || '양쪽 똑같아요.';

  add('p2', {
    face: 0.95, flinch: 1.1, hello: '왼쪽 어깨예요. 갑자기 올리지만 말아 주세요.', later: '이제 머리도 혼자 감아요. 밤에도 덜 깨고요.', stop: '아이고, 그만요. 어깨가 욱신욱신해요.', limit: 6,
    gonio: { shoulder: [
      { side: 'L', ex: 'sh_arom', pose: SIT, n: '왼쪽 어깨 굽힘', v: 95, move: 'shFlex', deg: 95, pain: 0.6, t: '왼쪽 굽힘 95°. 끝범위 통증.', say: '여기까지예요. 더는 안 올라가요.' },
      { side: 'L', ex: 'sh_arom', pose: SIT, n: '왼쪽 어깨 벌림', v: 80, move: 'shAbd', deg: 80, pain: 0.65, t: '왼쪽 벌림 80°. 끝범위 통증.', say: '옆으로는 더 안 돼요, 아파요.' },
      { side: 'L', ex: 'sh_arom', pose: SIT, n: '왼쪽 어깨 가쪽돌림', v: 20, move: 'shER', deg: 20, pain: 0.7, t: '왼쪽 가쪽돌림 20° (오른쪽 80°).', say: '아야, 이게 제일 안 돌아가요.' }] },
    palp: { shoulder: [{ side: 'L', ex: 'sh_palpation', pain: 0.25, n: '왼쪽 어깨 촉진', say: '어디라고 콕 집기는 어려워요. 전체가 뻐근해요.' }, { side: 'L', ex: 'sh_glide', pose: SUP, pain: 0.45, n: '왼쪽 어깨 관절 활주', say: '속이 꽉 막힌 느낌이에요.' }] },
    force: { shoulder: [{ side: 'L', ex: 'sh_mmt', pose: SIT, kick: 'shHold', n: '왼쪽 어깨 근력', pain: 0.35, say: '힘은 들어가는데 움직이는 게 안 돼요.' }, { side: 'L', ex: 'sh_prom', pose: SUP, n: '왼쪽 어깨 수동 움직임', move: 'shFlex', deg: 100, pain: 0.7, say: '선생님이 올려도 거기서 걸려요!' }],
      head: { ex: 'c_screen_sh', pose: SIT, n: '목 선별검사', say: '목은 괜찮아요.' } },
  });
  add('p3', {
    face: 0.6, flinch: 0.4, hello: '오른손이요. 밤마다 저려서 깨요.', later: '밤에 안 깨고 자니까 살 것 같아요.',
    gonio: { wrist: { ex: 'w_arom', n: '손목 움직임', say: '움직이는 건 잘 돼요.' } },
    hammer: { wrist: { side: 'R', ex: 'tinel_w', n: '손목 정중신경 두드리기', pain: 0.35, say: '어, 손가락으로 찌릿 전기가 와요!' } },
    palp: { wrist: [{ side: 'R', ex: 'carpal_comp', n: '손목굴 압박', pain: 0.35, say: '누르고 계시니까 저려 와요.' }, { side: 'R', ex: 'phalen', n: '손목 굽혀 유지하기', pain: 0.35, say: '밤에 저린 거랑 똑같아요.' }], hand: { side: 'R', ex: 'thenar', n: '엄지두덩 보기와 근력', say: '엄지 힘이 조금 약해진 것 같아요.' } },
    sens: { hand: [{ side: 'R', ex: 'swmt', n: '모노필라멘트 감각', say: '가운뎃손가락은 잘 모르겠어요.' }, { side: 'R', ex: 'two_pd', n: '두 점 구별', say: '두 개로 느껴져요.' }] },
    force: { hand: { side: 'R', ex: 'grip_pinch', n: '악력과 집는 힘', say: '예전보다 힘이 안 들어가요.' }, head: { ex: 'c_screen_w', n: '목 선별검사', say: '목은 안 아파요.' } },
  });
  add('p4', {
    flinch: 0.9, lean: 6, hello: '허리 숙이는 것만 좀 조심해 주세요.', later: '이제 박스 들 때도 겁이 안 납니다.',
    gonio: { lumbar: [
      { ex: 'l_arom', pose: STA, n: '허리 굽힘', move: 'trunk', deg: 38, pain: 0.65, t: '손끝이 바닥에서 30cm에서 멈춤. 통증 재현.', say: '윽, 거기까지요!' },
      { ex: 'l_arom', pose: STA, n: '허리 폄', move: 'trunk', deg: -14, pain: 0.25, t: '가벼운 제한, 끝범위 불편감.', say: '뒤로는 조금 불편한 정도예요.' }],
      thigh: { bySide: true, ex: 'slr', pose: SUP, n: '다리 곧게 올리기', v: 70, move: 'slr', deg: 70, pain: 0, say: '다리로 뻗치지는 않아요.' } },
    hammer: { knee: { part: 'ref', ex: 'l_neuro', pose: SIT, n: '무릎힘줄 반사', kick: 'knee', amp: 1, t: '반사(무릎·발목) 정상.' }, ankle: { part: 'ref', ex: 'l_neuro', pose: ['sit', 'prone'], n: '발꿈치힘줄 반사', kick: 'ankle', amp: 1, t: '반사(무릎·발목) 정상.' } },
    palp: { lumbar: { prone: { ex: 'l_seg_mob', pain: 0.55, n: '허리 분절 누르기', say: '아, 거기 눌리니까 아파요.' }, sit: { ex: 'l_palpation', pain: 0.4, n: '허리 촉진', say: '오른쪽이 딱딱하게 뭉쳤죠?' } }, foot: { ex: 'l_pulse', n: '발등동맥 맥박', say: '맥이요? 괜찮은가요?' } },
    sens: { foot: { part: 'sens', ex: 'l_neuro', n: '다리 감각', t: '다리 감각 정상.', say: same() }, shin: { part: 'sens', ex: 'l_neuro', n: '다리 감각', t: '다리 감각 정상.', say: same() }, pelvis: { ex: 'l_saddle', n: '안장 부위 감각 확인', say: '거기는 이상 없어요. 화장실도 잘 가고요.' } },
    force: { foot: { part: 'mmt', ex: 'l_neuro', n: '다리 근력', kick: 'ankleHold', t: '다리 근력(L2-S1) 정상.', say: '힘은 멀쩡합니다.' }, lumbar: { ex: 'prone_instability', pose: PRO, n: '엎드린 불안정성 검사', pain: 0.3, say: '다리 들어도 똑같은데요.' } },
    walk: { v: 0.8, k: 0.8, lean: 6 },
  });
  add('p5', {
    face: 0.6, flinch: 0.5, hello: '오른쪽 사타구니 앞쪽이요. 깊이 굽히면 집혀요.', later: '방향 바꿀 때 집히는 느낌이 많이 줄었어요.',
    gonio: { hip: [
      { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 굽힘', v: 110, move: 'hipFlex', deg: 110, pain: 0.45, t: '굽힘 110°. 끝범위에서 샅고랑부위 집힘.', say: '끝에서 앞쪽이 콕 집혀요.' },
      { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 안쪽돌림', v: 15, move: 'hipIR', deg: 15, pain: 0.5, t: '안쪽돌림 15° (왼쪽 35°), 통증.', say: '아, 이쪽으로 돌리면 바로 걸려요.' }] },
    palp: { hip: { side: 'R', ex: 'h_palpation', pain: 0.35, n: '샅고랑부위 촉진', say: '깊이 누르면 거기 맞아요.' } },
    force: { hip: [{ side: 'R', ex: 'fadir', pose: SUP, n: 'FADIR 검사', move: 'hipFadir', deg: 90, pain: 0.6, say: '바로 그거예요, 축구할 때 아픈 거.' }, { side: 'R', ex: 'faber', pose: SUP, n: 'FABER 검사', move: 'hipFaber', deg: 45, pain: 0.35, say: '사타구니 쪽이 당기면서 아파요.' }, { side: 'R', ex: 'h_mmt', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', pain: 0.15, say: '옆으로 버티는 게 좀 약하네요.' }], lumbar: { ex: 'l_screen_h', n: '허리 선별검사', say: '허리는 괜찮습니다.' } },
    walk: { v: 1.1, k: 1 },
  });
  add('p6', {
    hello: '왼쪽 사타구니가 아파서 걷기가 힘들어요.', later: '시장까지 안 쉬고 다녀왔어요.', flinch: 0.7,
    gonio: { hip: [
      { side: 'L', ex: 'h_arom', pose: SUP, n: '왼쪽 엉덩관절 굽힘', v: 100, move: 'hipFlex', deg: 100, pain: 0.45, t: '왼쪽 굽힘 100°. 끝범위 샅고랑부위 통증.', say: '아이고, 거기서 뻑뻑해요.' },
      { side: 'L', ex: 'h_arom', pose: SUP, n: '왼쪽 엉덩관절 안쪽돌림', v: 10, move: 'hipIR', deg: 10, pain: 0.55, t: '왼쪽 안쪽돌림 10° (오른쪽 30°).', say: '안으로는 거의 안 돌아가요.' },
      { side: 'L', ex: 'h_arom', pose: SUP, n: '왼쪽 엉덩관절 벌림', v: 25, move: 'hipAbd', deg: 25, pain: 0.2, t: '왼쪽 벌림 25°.', say: '벌리는 것도 뻣뻣하네요.' }] },
    palp: { hip: { side: 'L', ex: 'h_palpation', pain: 0.2, n: '엉덩관절 둘레 촉진', say: '조금 아픈 정도예요.' } },
    force: { hip: [{ side: 'L', ex: 'h_mmt', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', pain: 0.25, say: '왼쪽은 힘이 영 없네요.' }, { side: 'L', ex: 'faber', pose: SUP, n: 'FABER 검사', move: 'hipFaber', deg: 28, pain: 0.5, say: '사타구니가 아파요.' }, { side: 'L', ex: 'h_prom', pose: SUP, n: '수동 움직임과 끝느낌', move: 'hipFlex', deg: 105, pain: 0.45, say: '더는 안 가요, 선생님.' }], lumbar: { ex: 'l_screen_h', n: '허리 선별검사', say: '허리는 안 아파요.' } },
    walk: { v: 0.6, k: 0.7, limp: 'L', sway: 0.05, say: '오래 걸으면 욱신거려요.' },
  });
  add('p7', {
    face: 0.7, flinch: 0.5, hello: '오른쪽 무릎 안쪽입니다. 가끔 뭐가 걸려요.', later: '산에 다시 다닙니다. 내려올 때도 괜찮아요.',
    gonio: { knee: [
      { side: 'R', ex: 'k_arom', pose: PRO, n: '오른쪽 무릎 굽힘', v: 125, move: 'kneeFlex', deg: 125, pain: 0.3, t: '굽힘 125°. 끝범위 안쪽 불편감.', say: '끝에서 안쪽이 불편해요.' },
      { side: 'R', ex: 'k_arom', pose: SS, n: '오른쪽 무릎 폄', v: -3, move: 'kneeExt', deg: 0, pain: 0.1, t: '폄 -3°. 끝범위 뻣뻣함.', say: '끝까지 쭉은 안 펴지네요.' }] },
    palp: { knee: [{ side: 'R', ex: 'jointline', pose: SS, n: '관절선 촉진', pain: 0.55, say: '아, 거기요. 안쪽 뒤쪽.' }, { side: 'R', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '조금 부은 것 같긴 해요.' }, { side: 'R', ex: 'patellar_mob', pose: SUP, n: '무릎뼈 활주', say: '그건 안 아파요.' }] },
    force: { knee: [{ side: 'R', ex: 'mcmurray', pose: SUP, n: '맥머레이 검사', move: 'mcm', deg: 95, pain: 0.55, say: '지금 덜컥했죠? 그거예요!' }, { side: 'R', ex: 'lachman', pose: SUP, n: '라크만 검사', say: '그건 괜찮아요.' }, { side: 'R', ex: 'valgus_varus', pose: SUP, n: '외반·내반 스트레스 검사', pain: 0.1, say: '살짝 불편한 정도입니다.' }, { side: 'R', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.2, say: '왼쪽만큼은 힘이 안 들어가네요.' }] },
    squat: { ex: 'pfp_squat', pain: 0.5, say: '깊이 앉으면 안쪽이 아파요.' }, walk: { v: 0.95, k: 0.92 },
  });
  add('p8', {
    flinch: 1, hello: '왼쪽 무릎이요. 자꾸 빠질 것 같아서 무서워요.', later: '이제 무릎이 빠질 것 같은 느낌은 없어요.',
    gonio: { knee: [
      { side: 'L', ex: 'k_arom', pose: PRO, n: '왼쪽 무릎 굽힘', v: 120, move: 'kneeFlex', deg: 120, pain: 0.35, t: '왼쪽 굽힘 120°. 삼출로 인한 제한.', say: '물 찬 것처럼 꽉 차요.' },
      { side: 'L', ex: 'k_arom', pose: SS, n: '왼쪽 무릎 폄', v: -5, move: 'kneeExt', deg: 4, pain: 0.25, t: '왼쪽 폄 -5°. 삼출로 인한 제한.', say: '다 안 펴져요.' }] },
    palp: { knee: [{ side: 'L', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '아직 많이 부었죠?' }, { side: 'L', ex: 'jointline', pose: SS, n: '관절선 촉진', pain: 0.25, say: '안쪽이 조금 아파요.' }, { side: 'L', ex: 'patellar_mob', pose: SUP, n: '무릎뼈 활주', say: '둥둥 떠 있는 것 같아요.' }] },
    force: { knee: [{ side: 'L', ex: 'lachman', pose: SUP, n: '라크만 검사', pain: 0.3, say: '어, 지금 앞으로 밀렸어요!' }, { side: 'L', ex: 'ant_drawer_k', pose: SUP, n: '앞쪽 당김 검사', pain: 0.25, say: '그 느낌이에요, 밀리는 거.' }, { side: 'L', ex: 'valgus_varus', pose: SUP, n: '외반·내반 스트레스 검사', pain: 0.3, say: '안쪽이 살짝 벌어지는 느낌이에요.' }, { side: 'L', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.25, say: '힘을 주는데 안 들어가요.' }] },
    walk: { v: 0.7, k: 0.72, limp: 'L', stiff: 0.6 },
  });
  add('p9', {
    face: 0.55, flinch: 0.35, hello: '계단 내려갈 때 무릎 앞이 아파요. 오른쪽이 더요.', later: '계단이 이제 안 무서워요. 달리기도 다시 해요.',
    gonio: { knee: { ex: 'k_arom', pose: PRO, n: '무릎 굽힘', move: 'kneeFlex', deg: 138, say: '구부릴 때 사각사각 소리가 나요.' }, thigh: { ex: 'muscle_length_k', pose: SUP, n: '다리 뒤 근육 길이', v: 65, move: 'slr', deg: 65, pain: 0.1, say: '뒤가 많이 당겨요.' } },
    palp: { knee: [{ ex: 'patellar_mob', pose: SUP, n: '무릎뼈 활주', pain: 0.25, say: '누르면 좀 불편해요.' }, { ex: 'patellar_tilt', pose: SUP, n: '무릎뼈 기울임', say: '바깥쪽이 팽팽한 느낌이에요.' }, { ex: 'jointline', pose: SS, n: '관절선 촉진', say: '거기는 안 아파요.' }] },
    force: { knee: [{ ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.2, say: '힘주면 앞이 살짝 아파요.' }, { ex: 'lachman', pose: SUP, n: '라크만 검사', say: '아무렇지 않아요.' }], hip: { side: 'R', ex: 'hip_strength_k', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', say: '금방 힘이 빠져요.' } },
    squat: { ex: 'pfp_squat', pain: 0.45, say: '네, 무릎뼈 뒤가 아파요. 이거예요.' }, walk: { v: 1.05, k: 1, t: '달리기 관찰에서 오른쪽 입각기에 골반이 내려가는 경향. 뒤발 착지, 보폭이 크고 케이던스가 낮음(162spm).' },
  });
  add('p10', {
    face: 0.55, flinch: 0.4, hello: '오른쪽 아킬레스 쪽이요. 뛰기 시작할 때가 제일 아파요.', later: '10km를 뛰고도 다음 날 괜찮았어요.',
    gonio: { ankle: { bySide: true, ex: 'a_arom', pose: SUP, n: '발목 발등굽힘', v: 5, vL: 12, move: 'ankleDF', deg: 5, degL: 12, pain: 0.1, painL: 0, R: '오른쪽 발등굽힘 5° (무릎 폄).', L: '왼쪽 발등굽힘 12°.', say: '종아리가 뻣뻣해요.', sayL: '왼쪽은 편해요.' } },
    palp: { ankle: [{ side: 'R', ex: 'a_palpation', pose: ['prone', 'sit'], n: '발꿈치힘줄 촉진', pain: 0.55, say: '아, 거기 두꺼워진 데요.' }, { side: 'R', ex: 'arc_sign', pose: PRO, n: '아크 징후', pain: 0.3, say: '발목 움직이니까 아픈 데도 같이 움직이네요.' }], shin: { side: 'R', ex: 'thompson', pose: PRO, n: '톰프슨 검사', kick: 'ankle', amp: 1.2, say: '발이 저절로 움직이네요.' } },
    force: { ankle: { ex: 'ant_drawer_a', pose: SUP, n: '발목 앞쪽 당김 검사', say: '흔들리지 않아요.' }, foot: { side: 'R', ex: 'heel_raise', pose: STA, n: '한 발 뒤꿈치 들기', kick: 'heel', pain: 0.5, say: '열두 번이 한계예요, 아파서요.' } },
    walk: { v: 1.15, k: 1 },
  });
  add('p11', {
    flinch: 1.1, limit: 6, stop: '아, 잠깐만요. 발목이 욱신거려요.', hello: '오른쪽 발목이요. 만지면 아파요.', later: '점프하고 착지해도 괜찮아요!',
    gonio: { ankle: [
      { side: 'R', ex: 'a_arom', pose: SUP, n: '발등굽힘', v: 5, move: 'ankleDF', deg: 5, pain: 0.35, t: '발등굽힘 5°. 부종성 제한.', say: '부어서 안 올라가요.' },
      { side: 'R', ex: 'a_arom', pose: SUP, n: '발바닥굽힘', v: 30, move: 'anklePF', deg: 30, pain: 0.3, t: '발바닥굽힘 30°.', say: '이 정도까지예요.' },
      { side: 'R', ex: 'a_arom', pose: SUP, n: '안쪽번짐', move: 'ankleInv', deg: 8, pain: 0.65, t: '안쪽번짐은 통증으로 제한.', say: '아! 그쪽은 안 돼요!' }] },
    palp: { ankle: [{ side: 'R', ex: 'ottawa', n: '오타와 발목 규칙 촉진', pain: 0.1, say: '뼈는 안 아파요. 네 걸음은 걸을 수 있어요.' }, { side: 'R', ex: 'a_palpation', n: '인대 촉진', pain: 0.65, say: '아야, 앞쪽 거기요!' }], shin: { side: 'R', ex: 'thompson', pose: PRO, n: '톰프슨 검사', kick: 'ankle', amp: 0.8, say: '그건 괜찮아요.' } },
    force: { ankle: [{ side: 'R', ex: 'ant_drawer_a', pose: SUP, n: '발목 앞쪽 당김 검사', pain: 0.55, say: '으, 아프고 헐거워요.' }, { side: 'R', ex: 'talar_tilt', pose: SUP, n: '목말뼈 기울임 검사', move: 'ankleInv', deg: 9, pain: 0.55, say: '아, 살살요!' }], foot: { side: 'R', ex: 'a_mmt', pose: SS, n: '발목 근력', kick: 'ankleHold', pain: 0.35, say: '바깥으로 버티면 아파요.' } },
    tape: { ankle: { bySide: true, ex: 'figure8', n: '8자 둘레', v: 54.5, vL: 52, u: 'cm', R: '오른쪽 54.5cm.', L: '왼쪽 52cm. 오른쪽과 2.5cm 차이.', say: '많이 부었죠?' } },
    walk: { v: 0.65, k: 0.68, limp: 'R' },
  });
  add('p12', {
    face: 0.75, flinch: 0.6, hello: '오른쪽 발뒤꿈치 안쪽이요. 아침이 제일 무서워요.', later: '아침에 그냥 걸어요. 신기해요.',
    gonio: { ankle: { side: 'R', ex: 'gastroc_length', pose: SUP, n: '발등굽힘 (무릎 폄)', v: 3, move: 'ankleDF', deg: 3, pain: 0.1, say: '종아리가 너무 당겨요.' }, foot: { side: 'R', ex: 'f_arom', pose: SS, n: '엄지발가락 폄', v: 45, pain: 0.35, say: '발바닥이 당기면서 아파요.' } },
    hammer: { ankle: { side: 'R', ex: 'tinel_foot', n: '발목굴 두드리기', say: '찌릿한 건 없어요.' } },
    palp: { foot: { side: 'R', ex: 'f_palpation', n: '발바닥근막 부착부 촉진', pain: 0.65, say: '악, 거기! 딱 거기예요.' } },
    force: { foot: [{ side: 'R', ex: 'windlass', pose: STA, n: '윈들러스 검사', pain: 0.55, say: '발가락 젖히니까 뒤꿈치가 아파요.' }, { side: 'R', ex: 'heel_raise_f', pose: STA, n: '뒤꿈치 들기', kick: 'heel', pain: 0.2, say: '할 수는 있는데 불편해요.' }] },
    walk: { v: 0.8, k: 0.8, limp: 'R' },
  });
  add('p13', {
    flinch: 0.7, hello: '오른쪽 뒷목부터 눈 뒤까지 아파요. 살살 부탁드려요.', later: '두통약 안 먹은 지 꽤 됐어요.',
    gonio: { neck: neck([60, 0.5, '오른쪽 돌림 60°. 두통 재현.', '아, 이렇게 돌리면 머리가 아파 와요.'], [75, 0, '왼쪽 돌림 75°.', '이쪽은 괜찮아요.'], [45, 0.45, '폄 45°. 두통 재현.', '위를 보면 눈 뒤가 지끈해요.'], [0, '굽힘 정상.', '숙이는 건 괜찮아요.']), head: { side: '', ex: 'cfrt', pose: SUP, n: '목 굽힘-돌림 검사 (오른쪽)', v: 25, move: 'cfrt', deg: -25, pain: 0.5, say: '거기서 딱 막혀요. 평소 두통이에요.' } },
    hammer: { elbow: { part: 'ref', ex: 'c_neuro', kick: 'elbow', amp: 1, t: '팔 깊은힘줄반사 정상.' } },
    palp: { neck: { prone: { ex: 'c_seg_mob', n: '위목뼈 분절 누르기', pain: 0.5, say: '아, 누르니까 두통이 와요!' }, sit: { ex: 'c_palpation', n: '뒤통수밑근육 촉진', pain: 0.5, say: '거기가 늘 뭉쳐 있어요.' }, supine: { ex: 'sharp_purser', n: '가로인대 안정성 확인', say: '이상한 느낌은 없어요.' } } },
    sens: { hand: { part: 'sens', ex: 'c_neuro', t: '팔 감각 정상.', say: same() } },
    force: { hand: { part: 'mmt', ex: 'c_neuro', kick: 'elbowHold', t: '팔 근력 정상.', say: '힘은 괜찮아요.' }, head: [{ ex: 'spurling', pose: SIT, n: '스펄링 검사', say: '팔로는 안 가요.' }, { ex: 'ccft', pose: SUP, n: '깊은목굽힘근 검사', say: '목 앞이 금방 떨려요.' }, { ex: 'nfme', pose: SUP, n: '목 굽힘근 지구력', kick: 'headUp', say: '더는 못 들고 있겠어요.' }] },
    walk: { v: 1, k: 0.95 },
  });
  add('p14', {
    face: 0.9, flinch: 1.1, limit: 5, stop: '아이고, 그만합시다. 팔이 너무 저려요.', hello: '왼팔이 엄지까지 저려요. 고개 젖히는 건 진짜 조심해 주세요.', later: '핸들 오래 잡아도 이제 안 저립니다.',
    gonio: { neck: neck([70, 0, '오른쪽 돌림 70°.', '이쪽은 돌아갑니다.'], [45, 0.65, '왼쪽 돌림 45°. 팔 저림 재현.', '으, 엄지까지 저려요!'], [30, 0.7, '폄 30°. 팔 저림 재현.', '젖히면 팔로 쫙 내려가요!'], [0, '굽힘 정상.', '숙이면 괜찮아요.']) },
    hammer: { elbow: { side: 'L', part: 'ref', ex: 'c_neuro', kick: 'elbow', amp: 0.35, t: '왼쪽 위팔노근 반사 감소(1+, 오른쪽 2+).' } },
    palp: { neck: { prone: { ex: 'c_seg_mob', n: '목뼈 분절 누르기', pain: 0.6, say: '거기 누르면 팔까지 와요!' }, sit: { ex: 'c_palpation', n: '목 주변 촉진', pain: 0.4, say: '왼쪽이 단단하죠?' } } },
    sens: { hand: { side: 'L', part: 'sens', ex: 'c_neuro', t: '왼쪽 엄지·검지 가쪽 감각 저하.', say: '엄지랑 검지가 둔해요.' } },
    force: { hand: { side: 'L', part: 'mmt', ex: 'c_neuro', kick: 'wristHold', t: '왼쪽 손목폄근 4/5.', say: '힘이 자꾸 풀립니다.' }, elbow: { side: 'L', ex: 'ultt', pose: SUP, n: '정중신경 긴장검사', move: 'ultt', deg: 80, pain: 0.6, say: '저려요, 저려! 고개 기울이니 더하네요.' },
      head: [{ ex: 'spurling', pose: SIT, n: '스펄링 검사', pain: 0.75, say: '으악, 손가락까지 전기가 와요!' }, { ex: 'distraction', pose: SUP, n: '목 견인 검사', say: '아… 지금은 편하네요.' }] },
    walk: { v: 0.95, k: 0.9 },
  });
  add('p15', {
    face: 0.9, flinch: 1.1, lean: 8, limit: 5, stop: '아, 그만요. 다리가 계속 당겨요.', hello: '허리보다 오른쪽 다리가 더 힘들어요.', later: '다리 저린 건 거의 없어졌어요. 일도 나갑니다.',
    gonio: { lumbar: [
      { ex: 'l_arom', pose: STA, n: '허리 굽힘', v: 40, move: 'trunk', deg: 32, pain: 0.7, t: '40°에서 오른쪽 다리 증상 악화(말초화).', say: '숙이면 발등까지 저려요!' },
      { ex: 'l_arom', pose: STA, n: '허리 폄', move: 'trunk', deg: -14, pain: 0.2, t: '폄 시 다리 증상이 무릎 위로 올라옴(중심화 경향).', say: '어, 젖히니까 발 쪽은 덜 저려요.' }],
      thigh: { bySide: true, ex: 'slr', pose: SUP, n: '다리 곧게 올리기', v: 40, vL: 70, move: 'slr', deg: 40, degL: 70, pain: 0.7, painL: 0, R: '오른쪽 40°에서 익숙한 다리 방사통·저림 재현.', L: '왼쪽 70° 음성.', say: '으, 종아리 바깥까지 당겨요!', sayL: '왼쪽은 괜찮아요.' } },
    hammer: { ankle: { part: 'ref', ex: 'l_neuro', pose: ['sit', 'prone'], n: '발꿈치힘줄 반사', kick: 'ankle', amp: 1, t: '발꿈치힘줄 반사 정상(2+). 무릎힘줄 반사 정상.' } },
    palp: { lumbar: { prone: { ex: 'l_seg_mob', n: '허리 분절 누르기', pain: 0.6, say: '거기 누르면 다리로 와요!' }, sit: { ex: 'l_palpation', n: '허리 촉진', pain: 0.4, say: '오른쪽이 뭉쳤어요.' } }, foot: { ex: 'l_pulse', n: '발등동맥 맥박', say: '맥은 괜찮죠?' } },
    sens: { foot: { side: 'R', part: 'sens', ex: 'l_neuro', n: '발등 감각', t: '오른쪽 발등·엄지발가락 사이 감각 저하.', say: '거기가 남의 살 같아요.' }, pelvis: { ex: 'l_saddle', n: '안장 부위 감각 확인', say: '거기는 정상이에요. 소변도 잘 보고요.' } },
    force: { foot: { side: 'R', part: 'mmt', ex: 'l_neuro', n: '엄지발가락 폄 근력', kick: 'ankleWeak', t: '오른쪽 긴엄지폄근 4/5.', say: '엄지발가락이 못 버텨요.' }, lumbar: { ex: 'centralization', pose: PRO, n: '엎드려 반복 폄', move: 'press', deg: -26, hold: 2, pain: 0.2, say: '몇 번 하니까 발 저린 게 종아리 위로 올라왔어요.' }, thigh: { side: 'L', ex: 'crossed_slr', pose: SUP, n: '반대쪽 다리 올리기', v: 60, move: 'slr', deg: 60, pain: 0.6, say: '왼쪽을 드는데 오른쪽 다리가 저려요!' } },
    walk: { v: 0.7, k: 0.75, lean: 8, limp: 'R' },
  });
  add('p16', {
    face: 0.5, flinch: 0.4, hello: '허리가 자꾸 삐끗해요. 움직이는 건 다 돼요.', later: '환자 옮길 때도 허리가 버텨 줘요.',
    gonio: { lumbar: [
      { ex: 'l_arom', pose: STA, n: '허리 굽힘', move: 'trunk', deg: 88, pain: 0.2, t: '손바닥이 바닥에 닿을 만큼 과다한 범위. 끝범위 통증.', say: '숙이는 건 잘 돼요. 올라올 때가 문제예요.' },
      { ex: 'aberrant_motion', pose: STA, n: '굽혔다 올라올 때', move: 'trunk', deg: 60, pain: 0.35, say: '아, 방금 덜컥 걸렸어요.' }],
      thigh: { bySide: true, ex: 'slr', pose: SUP, n: '다리 곧게 올리기', v: 80, move: 'slr', deg: 80, say: '다리는 안 저려요.' } },
    hammer: { knee: { part: 'ref', ex: 'l_neuro', pose: SIT, n: '무릎힘줄 반사', kick: 'knee', amp: 1, t: '깊은힘줄반사 정상.' } },
    palp: { lumbar: { prone: { ex: 'l_seg_mob', n: '허리 분절 누르기', pain: 0.4, say: '거기가 헐거운 느낌이에요.' }, sit: { ex: 'l_palpation', n: '허리 촉진', pain: 0.15, say: '조금 아파요.' } } },
    sens: { foot: { part: 'sens', ex: 'l_neuro', n: '다리 감각', t: '다리 감각 정상.', say: same() }, pelvis: { ex: 'l_saddle', n: '안장 부위 감각 확인', say: '이상 없어요.' } },
    force: { foot: { part: 'mmt', ex: 'l_neuro', n: '다리 근력', kick: 'ankleHold', t: '다리 근력 정상.', say: '힘은 좋아요.' }, lumbar: { ex: 'prone_instability', pose: PRO, n: '엎드린 불안정성 검사', move: 'proneLift', deg: 14, pain: 0.3, say: '다리를 드니까 눌러도 안 아파요!' } },
    walk: { v: 1.05, k: 1 },
  });
  add('p17', {
    face: 0.75, flinch: 0.7, hello: '오른쪽 무릎 안쪽이에요. 옆으로 밀면 벌어지는 것 같아요.', later: '옆으로 힘을 줘도 벌어지는 느낌이 없어요.',
    gonio: { knee: [
      { side: 'R', ex: 'k_arom', pose: PRO, n: '오른쪽 무릎 굽힘', v: 110, move: 'kneeFlex', deg: 110, pain: 0.35, t: '굽힘 0~110°. 끝범위 안쪽 당김.', say: '안쪽이 당겨요.' },
      { side: 'R', ex: 'k_arom', pose: SS, n: '오른쪽 무릎 폄', v: 0, move: 'kneeExt', deg: 0, pain: 0, t: '폄 완전 가능.', say: '펴는 건 돼요.' }] },
    palp: { knee: [{ side: 'R', ex: 'jointline', pose: SS, n: '안쪽 곁인대·관절선 촉진', pain: 0.55, say: '아, 안쪽 위요. 거기가 제일 아파요.' }, { side: 'R', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '속까지 부은 것 같지는 않아요.' }] },
    force: { knee: [{ side: 'R', ex: 'valgus_varus', pose: SUP, n: '외반·내반 스트레스 검사', move: 'valgus', deg: 9, pain: 0.6, say: '으, 벌어져요! 안쪽이 아파요.' }, { side: 'R', ex: 'lachman', pose: SUP, n: '라크만 검사', say: '그건 단단해요.' }, { side: 'R', ex: 'mcmurray', pose: SUP, n: '맥머레이 검사', move: 'mcm', deg: 90, say: '걸리는 건 없어요.' }, { side: 'R', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.2, say: '아파서 힘을 다 못 주겠어요.' }] },
    walk: { v: 0.7, k: 0.72, limp: 'R', stiff: 0.7 },
  });
  add('p18', {
    face: 0.5, flinch: 0.35, hello: '오른쪽 발목이요. 또 접질릴까 봐 겁나요.', later: '구두 신고도 한 번도 안 접질렸어요.',
    gonio: { ankle: { bySide: true, ex: 'a_arom', pose: SUP, n: '발목 발등굽힘', v: 8, vL: 14, move: 'ankleDF', deg: 8, degL: 14, R: '오른쪽 발등굽힘 8° (무릎 편 상태).', L: '왼쪽 발등굽힘 14°.', say: '앞이 막히는 느낌이에요.', sayL: '왼쪽은 잘 돼요.' } },
    palp: { ankle: [{ side: 'R', ex: 'a_palpation', n: '인대 촉진', pain: 0.2, say: '살짝 아픈 정도예요.' }, { side: 'R', ex: 'a_prom', pose: SUP, n: '목말뼈 뒤쪽 활주', move: 'ankleDF', deg: 8, say: '뻑뻑하네요.' }] },
    force: { ankle: [{ side: 'R', ex: 'ant_drawer_a', pose: SUP, n: '발목 앞쪽 당김 검사', pain: 0.15, say: '헐렁하죠? 늘 그래요.' }, { side: 'R', ex: 'talar_tilt', pose: SUP, n: '목말뼈 기울임 검사', move: 'ankleInv', deg: 16, pain: 0.1, say: '접질릴 때 그 느낌이에요.' }],
      foot: [{ bySide: true, ex: 'a_mmt', pose: SS, n: '가쪽번짐 근력', kick: 'ankleHold', R: '오른쪽 종아리근 4/5.', L: '왼쪽 5/5.', say: '몇 번 하면 힘이 빠져요.', sayL: '왼쪽은 튼튼해요.' }, { side: 'R', ex: 'heel_raise', pose: STA, n: '한 발 뒤꿈치 들기', kick: 'heel', say: '오른쪽이 먼저 지쳐요.' }], shin: { side: 'R', ex: 'balance_test', pose: STA, n: '한 발 서기', kick: 'oneLeg', say: '어, 흔들려요. 눈 감으면 금방 넘어질 것 같아요.' } },
    walk: { v: 1.05, k: 1 },
  });
  add('p19', {
    face: 0.55, flinch: 0.4, hello: '오른쪽 엉덩관절이 빠질 것 같아요. 유연성은 좋아요.', later: '한 다리로 서도 안 흔들려요.',
    gonio: { hip: [
      { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 굽힘', v: 130, move: 'hipFlex', deg: 125, t: '굽힘 130°. 과다한 범위.', say: '더 가도 돼요.' },
      { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 안쪽돌림', v: 60, move: 'hipIR', deg: 60, t: '안쪽돌림 60°. 과다한 범위.', say: '원래 이만큼 돌아가요.' },
      { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 벌림', v: 60, move: 'hipAbd', deg: 55, pain: 0.1, t: '벌림 60°. 과다한 범위.', say: '벌리는 건 문제없어요.' }] },
    palp: { hip: { side: 'R', ex: 'h_palpation', pain: 0.4, n: '엉덩관절 앞쪽 촉진', say: '앞쪽 깊은 데가 아파요.' } },
    force: { hip: [{ side: 'R', ex: 'dial_test', pose: SUP, n: '다이얼 검사', move: 'hipRoll', deg: 40, pain: 0.1, say: '발이 바깥으로 툭 떨어지네요.' }, { side: 'R', ex: 'fadir', pose: SUP, n: 'FADIR 검사', move: 'hipFadir', deg: 100, pain: 0.1, say: '집히는 느낌은 없어요.' }, { side: 'R', ex: 'h_mmt', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', pain: 0.1, say: '생각보다 힘이 없네요.' }, { side: 'R', ex: 'trendelenburg', pose: STA, n: '트렌델렌부르크 검사', kick: 'oneLeg', pain: 0.15, say: '골반이 자꾸 떨어져요.' }], lumbar: { ex: 'l_screen_h', n: '허리 선별검사', say: '허리는 괜찮아요.' } },
    walk: { v: 1.05, k: 1, sway: 0.03 },
  });
  add('p20', {
    face: 0.4, flinch: 0.3, hello: '안녕하세요… 엄마가 꼭 받아 보라고 하셨어요.', later: '운동 매일 했어요. 거울 볼 때 기분이 나아졌어요.',
    gonio: { back: [
      { ex: 'adams', pose: STA, n: '애덤스 앞굽힘 검사', move: 'trunk', deg: 80, say: '숙이면 오른쪽 등이 튀어나온대요.' },
      { ex: 'scoliometer', pose: STA, n: '몸통회전각', v: 12, move: 'trunk', deg: 80, say: '12도면 많이 휜 거예요?' }], thigh: { ex: 's_muscle_len', pose: SUP, n: '다리 뒤 근육 길이', v: 70, move: 'slr', deg: 70, pain: 0.05, say: '조금 당겨요.' } },
    hammer: { knee: { part: 'n1', ex: 's_neuro', pose: SIT, n: '무릎힘줄 반사', kick: 'knee', amp: 1, t: '깊은힘줄반사 대칭.' } },
    palp: { back: { ex: 's_palpation', n: '등뼈 촉진', say: '아프지는 않아요.' } },
    sens: { foot: { part: 'n2', ex: 's_neuro', n: '다리 감각', t: '감각 정상.', say: same() }, belly: { part: 'n3', ex: 's_neuro', pose: SUP, n: '배반사', t: '배반사 좌우 대칭.', say: '아, 간지러워요.' } },
    force: { back: { ex: 's_endurance', pose: PRO, n: '몸통 폄근 지구력', move: 'press', deg: -14, hold: 2, say: '힘들어요… 이제 못 버티겠어요.' } },
    tape: { pelvis: { ex: 'leg_length', pose: SUP, n: '다리 길이', say: '다리 길이는 같은 거죠?' } }, walk: { v: 1.05, k: 1 },
  });
  add('p21', {
    face: 0.75, flinch: 0.6, hello: '오른팔 전체가 저려요. 팔 들고 있는 게 제일 힘들어요.', later: '드라이를 끝까지 해도 팔이 안 저려요.',
    gonio: { neck: neck([75, 0, '오른쪽 돌림 75°. 팔 저림 재현 없음.', '목 돌리는 건 괜찮아요.'], [undefined, 0, '거의 정상. 팔 저림 재현 없음.', '이쪽도 괜찮아요.'], [55, 0, '폄 55°. 팔 저림 재현 없음.', '팔은 안 저려요.']) },
    hammer: { elbow: { part: 'ref', ex: 'c_neuro', kick: 'elbow', amp: 1, t: '깊은힘줄반사 정상·대칭.' } },
    palp: { trap: [{ side: 'R', ex: 'supraclav', n: '빗장위 부위 누르기', pain: 0.55, say: '아, 새끼손가락까지 저려요!' }, { side: 'R', ex: 'first_rib', n: '첫째 갈비뼈 활주', pain: 0.2, say: '오른쪽이 꽉 막힌 느낌이에요.' }], neck: { ex: 'c_palpation', n: '목갈비근 촉진', pain: 0.4, say: '목 옆이 딱딱하죠?' } },
    sens: { hand: { side: 'R', part: 'sens', ex: 'c_neuro', t: '오른쪽 4·5지와 아래팔 안쪽 감각 경도 저하.', say: '새끼손가락 쪽이 둔해요.' } },
    force: { hand: { side: 'R', part: 'mmt', ex: 'c_neuro', t: '손 내재근(뼈사이근·새끼두덩) 4/5, 나머지 정상.', say: '손가락 벌리는 힘이 약해요.' }, head: [{ ex: 'spurling', pose: SIT, n: '스펄링 검사', say: '이건 안 저려요.' }, { ex: 'distraction', pose: SUP, n: '목 견인 검사', pain: 0.25, say: '당기니까 오히려 더 저린데요.' }],
      shoulder: [{ side: 'R', ex: 'roos', pose: SIT, n: '루스 검사', move: 'roos', deg: 90, hold: 2.6, pain: 0.55, say: '더는 못 하겠어요. 손이 하얘졌어요.' }, { side: 'R', ex: 'cyriax', pose: SIT, n: '어깨 들어 올려 받치기', move: 'shrug', deg: 14, hold: 2, say: '아, 이러면 저린 게 풀려요.' }], elbow: { side: 'R', ex: 'ultt', pose: SUP, n: '자신경 긴장검사', move: 'ultt', deg: 80, pain: 0.45, say: '새끼손가락 쪽으로 저려요.' } },
    walk: { v: 1.05, k: 1 },
  });
  add('p22', {
    face: 0.55, flinch: 0.45, hello: '오른쪽 어깨 뒤쪽 깊은 데입니다.', later: '공을 던져도 팔이 안 죽습니다!',
    gonio: { shoulder: [
      { side: 'R', part: 'er', ex: 'sh_arom', pose: SUP, n: '오른쪽 가쪽돌림', v: 128, move: 'sh90ER', deg: 110, t: '가쪽돌림 오른쪽 128°, 왼쪽 106°. 던지는 팔이 과다.', say: '뒤로는 많이 젖혀집니다.' },
      { side: 'R', part: 'ir', ex: 'sh_arom', pose: SUP, n: '오른쪽 안쪽돌림', v: 45, move: 'sh90IR', deg: 45, pain: 0.2, t: '안쪽돌림 오른쪽 45°, 왼쪽 68°.', say: '뒤가 뻣뻣해서 안 내려갑니다.' },
      { side: 'R', ex: 'gird', pose: SUP, n: '안쪽돌림 결손 계산', v: 23, move: 'sh90IR', deg: 45, pain: 0.2, say: '왼쪽이랑 차이가 많이 나네요.' }] },
    palp: { shoulder: [{ side: 'R', ex: 'sh_palpation', n: '어깨 촉진', pain: 0.4, say: '뒤쪽 깊은 데, 네, 거기요.' }, { side: 'R', ex: 'sh_glide', pose: SUP, n: '어깨 관절 활주', say: '뒤로는 잘 안 밀리네요.' }] },
    force: { shoulder: [{ side: 'R', ex: 'obrien', pose: SIT, n: '오브라이언 검사', move: 'shFlex', deg: 90, pain: 0.55, say: '엄지 내리면 속이 아픕니다. 올리면 괜찮고요.' }, { side: 'R', ex: 'sh_mmt', pose: SIT, n: '어깨 근력', kick: 'shHold', pain: 0.15, say: '버티는 힘이 왼쪽만 못합니다.' }, { side: 'R', ex: 'biceps_load2', pose: SUP, n: '이두근 부하 검사 II', move: 'sh90ER', deg: 95, pain: 0.55, say: '윽, 던질 때 아픈 게 이겁니다.' }, { side: 'R', ex: 'apprehension', pose: SUP, n: '불안감 검사', move: 'sh90ER', deg: 90, say: '빠질 것 같지는 않습니다.' }, { side: 'R', ex: 'scap_assist', pose: SIT, n: '어깨뼈 보조검사', move: 'shAbd', deg: 140, say: '잡아 주시니까 덜 아픕니다!' }], head: { ex: 'c_screen_sh', n: '목 선별검사', say: '목은 괜찮습니다.' } },
    walk: { v: 1.15, k: 1 },
  });
  add('p23', {
    face: 0.7, flinch: 0.55, hello: '오른쪽 어깨요. 옆으로 들 때 콕콕 찔러요.', later: '천장 일도 쉬엄쉬엄 다시 합니다.',
    gonio: { shoulder: [
      { side: 'R', ex: 'sh_arom', pose: SIT, n: '오른쪽 어깨 벌림', v: 165, move: 'shAbd', deg: 150, pain: 0.45, t: '벌림 165°. 60~120°에서 통증(통증호 양성).', say: '중간에서 콕 찌르고 다 올라가면 괜찮아요.' },
      { side: 'R', ex: 'sh_arom', pose: SIT, n: '오른쪽 어깨 굽힘', v: 160, move: 'shFlex', deg: 150, pain: 0.15, t: '굽힘 160°.', say: '앞으로는 올라갑니다.' },
      { side: 'R', ex: 'sh_arom', pose: SIT, n: '오른쪽 어깨 가쪽돌림', v: 80, move: 'shER', deg: 75, pain: 0.05, t: '가쪽돌림 80°. 큰 제한 없음.', say: '이건 괜찮아요.' }] },
    palp: { shoulder: { side: 'R', ex: 'sh_palpation', n: '큰결절 촉진', pain: 0.45, say: '거기요, 어깨 끝.' } },
    force: { shoulder: [{ side: 'R', ex: 'hawkins', pose: SIT, n: '호킨스 검사', move: 'hawkins', deg: 45, pain: 0.55, say: '아, 그거예요. 똑같이 아파요.' }, { side: 'R', ex: 'neer', pose: SIT, n: '니어 검사', move: 'shFlex', deg: 150, pain: 0.45, say: '끝에서 바깥쪽이 아파요.' }, { side: 'R', ex: 'empty_can', pose: SIT, n: '빈 캔 검사', move: 'shAbd', deg: 80, pain: 0.45, say: '아프긴 한데 버틸 수는 있어요.' }, { side: 'R', ex: 'sh_mmt', pose: SIT, n: '어깨 근력', kick: 'shHold', pain: 0.35, say: '아파서 힘이 덜 들어가요.' }, { side: 'R', ex: 'scap_assist', pose: SIT, n: '어깨뼈 보조검사', move: 'shAbd', deg: 140, pain: 0.2, say: '밀어 주시니까 덜 아픈데요?' }], head: { ex: 'c_screen_sh', n: '목 선별검사', say: '목은 상관없는 것 같아요.' } },
    walk: { v: 1, k: 0.95 },
  });
  add('p24', {
    face: 0.7, flinch: 0.5, hello: '오른쪽 팔꿈치 바깥쪽이에요. 팬 들 때 제일 아파요.', later: '오븐 팬을 한 손으로 들어요.',
    gonio: { elbow: { side: 'R', ex: 'e_arom', pose: SIT, n: '팔꿈치 움직임', move: 'elbowFlex', deg: 80, pain: 0.1, say: '손목을 꺾으면 바깥이 당겨요.' } },
    palp: { elbow: { side: 'R', ex: 'e_palpation', n: '가쪽위관절융기 촉진', pain: 0.6, say: '아야! 딱 거기예요.' } },
    force: { hand: [{ side: 'R', ex: 'cozen', pose: SIT, n: '코젠 검사', kick: 'wristHold', pain: 0.55, say: '팬 들 때랑 똑같아요!' }, { side: 'R', ex: 'maudsley', pose: SIT, n: '모즐리 검사', kick: 'wristHold', pain: 0.45, say: '가운뎃손가락만 버텨도 아파요.' }, { side: 'R', ex: 'w_ext_mmt', pose: SIT, n: '손목 폄근 근력', kick: 'wristHold', pain: 0.3, say: '아파서 힘을 못 주겠어요.' }, { ex: 'grip_pf', n: '통증 없는 악력', say: '오른쪽은 절반도 못 쥐겠어요.' }], elbow: [{ side: 'R', ex: 'mill', pose: SIT, n: '밀 검사', pain: 0.45, say: '쭉 당기면서 아파요.' }, { side: 'R', ex: 'e_stab', pose: SIT, n: '팔꿈치 안정성', say: '흔들리지는 않아요.' }], head: { ex: 'c_screen_e', n: '목 선별검사', say: '목은 안 아파요.' } },
    walk: { v: 1.05, k: 1 },
  });
  add('p25', {
    face: 0.85, flinch: 0.7, hello: '수술한 무릎이 뻣뻣해요. 천천히 해 주세요.', later: '보행기 없이 텃밭에 나갔어요.', limit: 6, stop: '아이고, 좀 쉬었다 합시다.',
    gonio: { knee: [
      { side: 'R', ex: 'k_arom', pose: SIT, n: '오른쪽 무릎 폄', v: -8, move: 'kneeExt', deg: 0, pain: 0.35, t: '폄 부족 -8°. 능동 폄 지체 10°.', say: '다 안 펴져요.' },
      { side: 'R', ex: 'k_arom', pose: SUP, n: '오른쪽 무릎 굽힘', v: 78, move: 'kneeSlide', deg: 78, pain: 0.55, t: '굽힘 78°.', say: '거기까지요, 터질 것 같아요.' },
      { side: 'R', ex: 'k_prom', pose: SUP, n: '오른쪽 무릎 수동 굽힘', v: 86, move: 'kneeSlide', deg: 86, pain: 0.6, say: '아이고, 아파요!' }] },
    palp: { knee: [{ side: 'R', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '아직 부어 있지요?' }, { side: 'R', ex: 'patellar_mob', pose: SUP, n: '무릎뼈 활주', pain: 0.25, say: '뻑뻑하네요.' }], shin: { side: 'R', ex: 'obs_swelling', n: '봉합부와 종아리 확인', say: '종아리는 안 아파요.' } },
    force: { knee: [{ side: 'R', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.35, say: '다리에 힘이 안 들어가요.' }, { side: 'R', ex: 'valgus_varus', pose: SUP, n: '외반·내반 안정성', say: '흔들리지는 않네요.' }], hip: { side: 'R', ex: 'hip_strength_k', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', say: '이것도 힘드네요.' } },
    walk: { v: 0.5, k: 0.55, limp: 'R', stiff: 0.45, lean: 8, frame: true },
  });
  add('p26', {
    face: 0.85, flinch: 0.7, lean: 14, hello: '등 가운데가 아파요. 숙이는 게 무서워요.', later: '허리를 좀 더 펴고 다녀요. 덜 무섭고요.',
    gonio: { back: { ex: 't_arom', pose: ['sit', 'stand'], n: '등 폄', move: 'trunk', deg: -8, pain: 0.2, say: '펴는 건 조금 아픈 정도예요.' } },
    palp: { back: { ex: 't_palpation', n: '등뼈 촉진', pain: 0.2, say: '거기 누르면 조금 아파요.' }, lumbar: { ex: 't_palpation', part: 'k1', n: '등허리 경계 촉진', pain: 0.2, say: '거기요. 두드리면 울려요.' } },
    hammer: { knee: { part: 'n1', ex: 't_neuro', pose: SIT, n: '무릎힘줄 반사', kick: 'knee', amp: 1, t: '다리 반사 정상.' } },
    sens: { foot: { part: 'n2', ex: 't_neuro', n: '다리 감각', t: '다리 감각 정상.', say: same('다 똑같이 느껴져요.') }, pelvis: { part: 'n4', ex: 't_neuro', n: '안장 부위 감각 확인', t: '안장 부위 감각 정상.', say: '거기는 이상 없어요.' } },
    force: { foot: { part: 'n3', ex: 't_neuro', n: '다리 근력', kick: 'ankleHold', t: '다리 근력 정상.', say: '다리 힘은 있어요.' }, back: { ex: 't_ext_endur', pose: PRO, n: '등 폄근 지구력 (배에 쿠션)', move: 'press', deg: -8, hold: 2, pain: 0.2, say: '아이고, 금방 힘이 빠지네요.' }, shin: { ex: 't_balance', pose: STA, n: '한 발 서기', kick: 'oneLeg', say: '어머, 넘어질 것 같아요!' } },
    tape: { chest: { ex: 't_breath', n: '가슴우리 확장', v: 2.5, u: 'cm', say: '숨을 크게 쉬기가 힘들어요.' } },
    walk: { v: 0.55, k: 0.6, lean: 14, say: '넘어질까 봐 천천히 걸어요.' },
  });
  add('p27', {
    face: 0.55, flinch: 0.45, hello: '오른쪽 허벅지 뒤요. 언제부터 뛸 수 있어요?', later: '전력으로 뛰어도 안 당겨요!',
    gonio: { thigh: { bySide: true, ex: 'th_length', pose: SUP, n: '능동 무릎 폄 검사', v: -34, vL: -14, move: 'ake', deg: 34, degL: 14, pain: 0.4, painL: 0, R: '능동 무릎 폄 오른쪽 -34°.', L: '능동 무릎 폄 왼쪽 -14°.', say: '거기서 확 당겨요.', sayL: '왼쪽은 잘 펴져요.' } },
    palp: { thigh: { side: 'R', ex: 'th_palpation', pose: PRO, n: '허벅지 뒤 촉진', pain: 0.45, say: '거기요, 한 뼘쯤 아파요.' }, pelvis: { ex: 'avulsion_scr', pose: PRO, n: '궁둥뼈결절 확인', say: '거기는 안 아파요.' } },
    force: { thigh: [{ side: 'R', part: 'm1', ex: 'th_mmt', pose: PRO, n: '무릎 굽힘 근력 (90°)', move: 'kneeFlex', deg: 90, pain: 0.1, t: '무릎 굽힘 90°에서 4+/5.', say: '이건 버틸 만해요.' }, { side: 'R', part: 'm2', ex: 'th_mmt', pose: PRO, n: '무릎 굽힘 근력 (15°)', move: 'kneeFlex', deg: 15, pain: 0.45, t: '15° 굽힘(늘어난 길이)에서 4-/5와 통증 4/10.', say: '펴진 데서 버티면 아파요.' }], lumbar: { ex: 'l_screen_th', n: '허리 선별검사', say: '허리는 멀쩡해요.' }, neck: { ex: 'slump_th', pose: SIT, n: '슬럼프 검사', say: '고개 숙여도 똑같은데요.' } },
    walk: { v: 1.15, k: 0.95 },
  });
  add('p28', {
    face: 0.7, flinch: 0.45, hello: '오른쪽 턱이요. 크게 벌리면 아파요.', later: '하품을 편하게 해요.',
    palp: { jaw: [{ side: 'R', ex: 'jaw_palpation', n: '깨물근·관자근 촉진', pain: 0.5, say: '아, 거기 누르니까 관자놀이까지 아파요.' }, { side: 'R', ex: 'joint_sound', n: '턱관절 소리 확인', say: '지금 딱 소리 났죠?' }] },
    sens: { jaw: { ex: 'cranial', n: '얼굴 감각과 뇌신경', say: same() } },
    force: { jaw: [{ ex: 'jaw_load', n: '설압자 물기', say: '관절 쪽은 안 아파요.' }, { ex: 'jaw_acc', pose: SUP, n: '턱관절 아래쪽 견인', say: '어, 시원해요.' }], head: { ex: 'c_screen_j', n: '위쪽 목뼈 확인', pain: 0.2, say: '뒤통수 밑이 뻐근해요.' } },
    tape: { jaw: { ex: 'mouth_open', n: '통증 없는 입벌림', v: 31, u: 'mm', pain: 0.3, say: '여기까지는 안 아파요.' } },
    walk: { v: 1.05, k: 1 },
  });
  add('p30', {
    face: 0.8, flinch: 0.8, limit: 2, stop: '그만 누르세요. 종아리가 터질 것 같아요.', hello: '왼쪽 종아리가 뭉쳤어요. 시원하게 주물러 주세요.', later: '바로 병원에 보내 주셔서 다행이었습니다.',
    gonio: { ankle: { side: 'L', ex: 'a_rom_c', pose: SS, n: '왼쪽 발등굽힘', v: 5, move: 'ankleDF', deg: 5, pain: 0.3, say: '깁스 풀고부터 뻣뻣합니다.' } },
    palp: { shin: [{ side: 'L', ex: 'calf_skin', n: '종아리 피부 온도', say: '왼쪽이 뜨끈하죠?' }, { side: 'L', ex: 'pitting', n: '함요부종 확인', pain: 0.2, say: '누른 자국이 그대로 남네요.' }, { side: 'L', ex: 'calf_palpation', n: '깊은정맥 주행 촉진 (가볍게)', pain: 0.55, say: '윽, 뒤쪽 깊은 데가 아파요.' }], foot: { ex: 'distal_pulse', n: '발 맥박', say: '맥은 뛰지요?' }, chest: { ex: 'pe_screen', n: '숨참·가슴 통증 확인', say: '숨은 안 차고 가슴도 안 아파요.' } },
    force: { lumbar: { ex: 'l_screen_c', n: '허리 선별검사', say: '허리는 괜찮아요.' } },
    tape: { shin: { bySide: true, ex: 'calf_girth', n: '종아리 둘레', v: '37.0', vL: 41.5, u: 'cm', R: '오른쪽 37.0 cm.', L: '왼쪽 41.5 cm. 오른쪽과 4.5 cm 차이.', say: '왼쪽이 확실히 굵네요.' } },
    walk: { v: 0.65, k: 0.68, limp: 'L' },
  });
  add('p31', {
    face: 0.45, flinch: 0.3, hello: '목이 뻣뻣해서 왔지. 손 둔한 건 나이 탓이고.', later: '큰 병원에 가 보길 잘했소.',
    gonio: { neck: neck([45, 0.05, '오른쪽 돌림 45°.', '뻣뻣하지, 뭐.'], [42, 0.05, '왼쪽 돌림 42°.', '이쪽도 비슷하오.'], [25, 0.1, '폄 25°. 제한.', '위를 보기가 힘들어.'], [0.3, '굽힘 끝에서 등줄기로 전기가 흐르는 느낌(Lhermitte 양성).', '어이쿠, 등으로 전기가 지나가네!']) },
    hammer: { elbow: { part: 'r1', ex: 'c_neuro', kick: 'elbow', amp: 0.3, t: '위팔두갈래근 반사 저하.' }, knee: { part: 'r2', ex: 'c_neuro', pose: SIT, n: '무릎힘줄 반사', kick: 'knee', amp: 2.2, t: '무릎·발꿈치힘줄 반사 항진(3+).', say: '다리가 저 혼자 튀네.' }, ankle: { part: 'r2', ex: 'c_neuro', pose: ['sit', 'prone'], n: '발꿈치힘줄 반사', kick: 'ankle', amp: 2, t: '무릎·발꿈치힘줄 반사 항진(3+).', say: '발이 툭 튀는구먼.' } },
    palp: { neck: { ex: 'c_palpation', n: '목 주변 촉진', pain: 0.1, say: '시원하구먼.' } },
    sens: { hand: { part: 'sens', ex: 'c_neuro', t: '양쪽 손가락 감각 둔화.', say: '장갑 낀 것 같소.' } },
    force: { hand: [{ part: 'mmt', ex: 'c_neuro', n: '손 근력', t: '양손 뼈사이근 4/5.', say: '손가락에 힘이 안 모여.' }, { ex: 'c_hand', n: '10초 쥐었다 펴기', say: '손이 빨리 안 펴지네.' }], head: { ex: 'spurling', pose: SIT, n: '스펄링 검사', say: '팔로 가는 건 없소.' }, foot: { ex: 'c_umn', pose: SS, n: '병적 반사와 간대성경련', kick: 'clonus', say: '발이 덜덜 떨리네?' } },
    walk: { v: 0.6, k: 0.65, stiff: 0.45, sway: 0.05, say: '다리가 뻣뻣해서 넘어질까 조심하지.' },
  });
  add('p32', {
    face: 0.75, flinch: 0.6, hello: '오른쪽 엉덩이 옆이요. 그쪽으로 눕지를 못해요.', later: '옆으로 누워서 자요. 살 것 같아요.',
    gonio: { hip: { side: 'R', ex: 'h_arom', pose: SUP, n: '오른쪽 엉덩관절 벌림', v: 35, move: 'hipAbd', deg: 35, pain: 0.3, say: '끝에서 옆이 아파요.' } },
    palp: { hip: { side: 'R', ex: 'h_palpation', n: '큰돌기 촉진', pain: 0.6, say: '아야, 거기요! 딱 거기!' } },
    force: { hip: [{ side: 'R', ex: 'h_mmt', pose: SUP, n: '엉덩관절 벌림 근력', kick: 'hipHold', pain: 0.5, say: '버티니까 옆이 아파요.' }, { side: 'R', ex: 'faber', pose: SUP, n: 'FABER 검사', move: 'hipFaber', deg: 42, pain: 0.45, say: '사타구니 말고 엉덩이 옆이요.' }, { side: 'R', ex: 'fadir', pose: SUP, n: 'FADIR 검사', move: 'hipFadir', deg: 90, pain: 0.35, say: '안으로 모으면 옆이 당겨요.' }, { side: 'R', ex: 'h_prom', pose: SUP, n: '수동 움직임', move: 'hipFlex', deg: 118, pain: 0.1, say: '구부리는 건 괜찮아요.' }, { side: 'R', ex: 'trendelenburg', pose: STA, n: '30초 한 발 서기', kick: 'oneLeg', pain: 0.5, say: '아, 이제 옆이 아파 와요.' }], lumbar: { ex: 'l_screen_h', n: '허리 선별검사', say: '허리는 괜찮아요.' } },
    walk: { v: 0.9, k: 0.88, limp: 'R', sway: 0.03 },
  });
  add('p34', {
    face: 0.65, flinch: 0.5, hello: '오른쪽 무릎이요. 자꾸 움직이면 더 닳는 거 아니에요?', later: '운동하니까 오히려 덜 아파요. 계단도 다녀요.',
    gonio: { knee: [
      { side: 'R', ex: 'k_arom', pose: SS, n: '오른쪽 무릎 폄', v: -3, move: 'kneeExt', deg: 2, pain: 0.1, t: '폄 -3°. 끝범위 뻣뻣함.', say: '끝이 뻣뻣해요.' },
      { side: 'R', ex: 'k_arom', pose: PRO, n: '오른쪽 무릎 굽힘', v: 125, move: 'kneeFlex', deg: 125, pain: 0.2, t: '굽힘 125°. 끝범위 뻣뻣함과 마찰음.', say: '구부리면 뚝뚝 소리가 나요.' }] },
    palp: { knee: [{ side: 'R', ex: 'jointline', pose: SS, n: '관절선 촉진', pain: 0.4, say: '안쪽, 네, 거기가 아파요.' }, { side: 'R', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '저녁이면 좀 부어요.' }, { side: 'R', ex: 'patellar_mob', pose: SUP, n: '무릎뼈 활주', say: '갈리는 느낌이 나요.' }] },
    force: { knee: [{ side: 'R', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근 근력', kick: 'kneeHold', pain: 0.2, say: '오른쪽이 약하네요.' }, { side: 'R', ex: 'valgus_varus', pose: SUP, n: '외반·내반 스트레스 검사', pain: 0.1, say: '조금 헐거운가요?' }, { side: 'R', ex: 'lachman', pose: SUP, n: '라크만 검사', say: '괜찮아요.' }], hip: { side: 'R', ex: 'hip_strength_k', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', say: '옆으로 드는 게 힘들어요.' } },
    squat: { ex: 'pfp_squat', pain: 0.4, say: '더 앉으면 안쪽이 아파요.' }, walk: { v: 0.8, k: 0.82, limp: 'R' },
  });
  add('p36', {
    face: 0.45, flinch: 0.35, hello: '왼쪽 무릎이요. 저 이제 뛰어도 돼요?', later: '검사 다 통과하고 복귀했어요!',
    gonio: { knee: { side: 'L', ex: 'k_arom', pose: PRO, n: '왼쪽 무릎 굽힘', v: 138, move: 'kneeFlex', deg: 138, say: '끝에서 조금 당겨요.' } },
    palp: { knee: [{ side: 'L', ex: 'k_effusion', pose: SUP, n: '삼출 확인', say: '이제 안 부어요.' }, { side: 'L', ex: 'jointline', pose: SS, n: '관절선 촉진', say: '안 아파요.' }] },
    force: { knee: [{ side: 'L', ex: 'lachman', pose: SUP, n: '라크만 검사', say: '단단하죠?' }, { side: 'L', ex: 'pivot_shift', pose: SUP, n: '축이동 검사', say: '밀리는 느낌 없어요.' }, { side: 'L', ex: 'k_mmt', pose: SIT, n: '넙다리네갈래근·넙다리뒤근육 근력', kick: 'kneeHold', say: '힘은 거의 돌아온 것 같은데요?' }], hip: { side: 'L', ex: 'hip_strength_k', pose: SUP, n: '엉덩관절 근력', kick: 'hipHold', say: '조금 약한가요?' } },
    tape: { thigh: { side: 'L', ex: 'obs_posture', n: '넙다리 둘레', say: '아직 왼쪽이 가늘어요.' } },
    squat: { ex: 'pfp_squat', say: '아프지는 않아요. 오른쪽에 힘이 더 가긴 해요.' }, walk: { v: 1.15, k: 1 },
  });
}

window.HANDSON = HANDSON;
