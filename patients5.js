// patients5.js — 추가 환자 10명 (p23~p32)
//
// 앞의 22명은 모두 "치료하면 되는" 환자였다. 여기서는 두 가지를 더한다.
//   ① 흔한데 빠져 있던 질환 — 돌림근띠 힘줄병증, 팔꿈치 가쪽 힘줄병증, 무릎 인공관절 수술 후,
//      뼈엉성증(골다공증) 압박골절, 넙다리뒤근육 손상, 턱관절 장애, 볼기근 힘줄병증
//   ② 치료를 멈추고 의뢰해야 하는 환자 — p29 말총증후군(즉시 응급), p30 깊은정맥혈전증 의심
//      (당일), p31 퇴행성 목척수병증(조속한 전문의 의뢰)
//
// 근거등급 표기: 지침이 등급을 준 항목은 그 등급을, 지침이 없거나 등급 체계가 다른 항목은
// 권고 강도를 A/B/C 로 옮겨 적었다. 어느 쪽인지는 각 환자의 cpgRef 와 note 에 밝혀 둔다.

(function () {
  // 문진 항목: id, 라벨, 환자의 대답, 낱말, 추가 속성(re·q·why·intent)
  const H = (id, label, answer, keywords, more) => Object.assign({ id, label, keywords: keywords || [], answer }, more);
  // 중재: 처방 정답표를 함께 적으면 RX.plans 에 등록한다
  let PID = '';
  const T = (id, name, grade, recommended, note, plan) => {
    if (plan) RX.plans[PID + ':' + id] = plan;
    return { id, name, grade, recommended, note };
  };
  const DX = (list) => list.map((name, i) => ({ id: 'dx' + (i + 1), name }));
  const add = (p) => { PATIENTS.push(p); };

  // 여러 환자가 함께 쓰는 처방 — 의뢰 환자의 안전 교육과 응급 의뢰
  const EDU_SAFETY = (tip) => ({ proto: 'education',
    best: { content: 'self_monitor', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' },
    ok: { frame: ['biopsychosocial'], method: ['verbal'], reinforce: ['once'] }, tip });

  // ── p23. 돌림근띠 힘줄병증 ─────────────────────────────────
  PID = 'p23';
  add({
    id: 'p23', name: '한동식', age: 56, sex: '남', job: '실내 도장공', side: 'R',
    chiefComplaint: '팔을 옆으로 들 때마다 어깨가 콕콕 찔러요',
    region: 'shoulder',
    colors: { blanket: 0xcfe0ea, skin: 0xe2b48e, hair: 0x4a4541 },
    persona: `[인적사항] 한동식, 56세 남성, 실내 도장공(천장·벽 롤러 작업 25년). 오른손잡이.
[주호소] 오른쪽 어깨 바깥쪽 통증. 팔을 옆으로 들어 60~120도 사이에서 찌르듯 아프다.
[현병력] 4개월 전 큰 아파트 현장을 맡아 하루 9시간씩 천장을 칠한 뒤 서서히 시작됐다. 다친 적은 없다.
[통증] 가만히 있으면 1점, 팔을 들 때 5점. 오른쪽으로 누우면 6점까지 올라 한두 번 깬다. 팔을 내리면 1~2분 안에 가라앉는다.
[적신호] 발열·체중감소·야간 발한 없음. 팔 저림·목 통증 없음. 갑자기 팔이 안 올라간 적 없음.
[과거력] 고혈압 약 복용. 어깨 주사나 수술 이력 없음. 초음파에서 "힘줄이 두꺼워졌고 끊어지진 않았다"고 들음.
[치료력] 소염제 2주, 온찜질. 그때뿐이었다.
[목표] 현장 일을 줄이지 않고 천장 작업을 계속하는 것. 수술 이야기가 나올까 봐 걱정한다.
[성격·말투] 무뚝뚝하지만 물으면 정확히 답하는 존댓말. "일을 쉴 수는 없습니다"를 자주 말한다.`,
    extra: {
      nrs: '팔 들 때 5점, 가만있으면 1점입니다.', quality: '콕콕 찌르듯이 아픕니다.', meds: '혈압약 먹습니다. 소염제는 2주 먹다 끊었고요.', comorbid: '고혈압 있습니다. 약으로 조절됩니다.',
      goal: '일 안 쉬고 천장 칠하는 거, 그거면 됩니다.', concern: '수술하라고 할까 봐 그게 걱정입니다.', weakness: '힘이 아예 빠지진 않는데 아파서 오래 못 듭니다.', exercise: '운동은 따로 안 합니다. 일이 운동이죠.',
    },
    keyHistory: [
      H('onset', '발병 시기·양상 (4개월 전, 천장 작업량 증가 뒤 서서히)', '넉 달 전쯤 큰 현장을 맡아서 하루 종일 천장을 칠했거든요. 그 뒤로 슬슬 아프기 시작했습니다.', ['언제', '시작']),
      H('location', '통증 위치 (어깨 바깥쪽)', '오른쪽 어깨 바깥쪽이요. 팔뚝 위쪽까지 좀 내려옵니다. 목은 안 아픕니다.', ['어디', '위치']),
      H('aggravating', '악화 요인 (옆으로 들기 60~120°, 천장 작업)', '팔을 옆으로 들 때요. 중간쯤에서 제일 아프고 다 올리면 오히려 덜합니다. 천장 칠할 때가 제일 힘듭니다.', ['언제 아프', '동작']),
      H('nightpain', '야간통 (환측으로 누울 때)', '오른쪽으로 누우면 아파서 한두 번 깹니다. 반대로 누우면 괜찮고요.', ['밤', '잠']),
      H('radiating', '팔 저림·목 증상 (없음 — 목뼈 연관통 배제)', '저린 건 없습니다. 손끝까지 내려가지도 않고요.', ['저림', '저리']),
      H('trauma', '외상력 (없음 — 급성 파열 배제)', '떨어지거나 부딪힌 적은 없습니다. 갑자기 팔이 안 올라간 적도 없고요.', ['다친', '외상']),
      H('imaging', '영상 검사 (초음파 — 비후, 파열 없음)', '초음파 찍었는데 힘줄이 두꺼워졌고 끊어진 건 아니라고 했습니다.', ['초음파', '검사']),
      H('work', '직업 부하 (머리 위 작업 하루 9시간)', '25년째 도장 일을 합니다. 요즘은 하루 아홉 시간, 절반은 천장입니다.', ['직업', '일']),
    ],
    requiredExams: ['sh_arom', 'sh_prom', 'sh_mmt', 'hawkins', 'empty_can', 'c_screen_sh', 'dash'],
    relatedExams: ['neer', 'sh_palpation', 'scap_dysk', 'scap_assist', 'post_cap_len', 'pain_scale', 'obs_posture', 'speed'],
    examResults: {
      obs_posture: '양쪽 어깨가 앞으로 말리고 등뼈 뒤굽음이 약간 증가. 오른쪽 어깨뼈 아래각이 조금 떠 있음.', obs_gait: '정상.', obs_swelling: '부종·변형 없음. 가시아래근 위축 없음.', vital: '혈압 134/84 (복약 중), 맥박 72회/분.',
      pain_scale: '안정 1/10, 벌림 시 5/10, 환측으로 누울 때 6/10.',
      sh_arom: '굽힘 160°, 벌림 165°이며 **벌림 60~120°에서 통증(painful arc 양성)**. 가쪽돌림 80°, 안쪽돌림 T12. 큰 제한은 없음.',
      sh_prom: '모든 방향 거의 정상, 끝느낌 정상. **수동 범위가 보존되어 유착성 관절낭염과 구별된다.**',
      sh_mmt: '벌림 4/5(통증), 가쪽돌림 4/5(통증). 휴대용 근력계로 건측의 약 78%. 버티지 못하고 떨어지는 현상은 없음.',
      sh_palpation: '큰결절의 가시위근 힘줄 부착부 압통.', neer: '양성 — 끝범위에서 어깨 바깥쪽 통증.', hawkins: '**양성** — 안쪽돌림에서 평소 통증 재현.', empty_can: '**양성(통증)** — 약화는 가벼움. 팔을 유지할 수 있음.', speed: '음성.', apprehension: '음성.',
      sh_glide: '뒤쪽 활주가 약간 감소. 나머지 정상.', c_screen_sh: '목 움직임으로 어깨 통증이 변하지 않음. Spurling 음성, 신경학적 정상 — 목뼈 연관통 배제.', dash: 'SPADI 42/100, DASH 34/100 — 중등도 장애. 추적 지표로 사용.',
      obrien: '엄지 아래 자세에서 어깨 위 통증이 있으나 손바닥을 위로 해도 비슷함 (음성).', crank: '음성.', biceps_load2: '음성.', comp_rot: '음성.', relocation: '음성.', gird: '안쪽돌림이 건측보다 10° 적으나 총 돌림호 차이는 5° 이내.',
      post_cap_len: '오른쪽 수평모음이 건측보다 8° 제한 — 뒤쪽 어깨 조직 긴장.', scap_dysk: '팔을 내릴 때 오른쪽 어깨뼈 안쪽 모서리가 살짝 들림.', scap_assist: '**어깨뼈를 도와주면 벌림 통증이 5점에서 3점으로 줄어듦** — 어깨뼈 조절 훈련에 반응할 가능성.', kinetic_chain: '한발 스쿼트·몸통 돌림 양호.', kjoc: '던지기 선수용 설문이라 해당 없음.',
    },
    diagnosisOptions: DX(['돌림근띠(회전근개) 힘줄병증 (rotator cuff tendinopathy)', '돌림근띠 전층 파열', '유착관절주머니염 (동결견)', '석회성 힘줄염 급성기', '목뼈 신경뿌리병증 C5', '봉우리빗장관절 관절염', '관절오목테두리 상부 파열 (SLAP)', '어깨 앞쪽 불안정증', '위팔두갈래근 긴갈래 힘줄 파열', '오목위팔관절 골관절염', '어깨위신경 포착증후군', '류마티스 다발근통', '폐첨부 종양(Pancoast)에 의한 어깨 통증', '심근허혈에 의한 연관통']),
    correctDx: 'dx1', partialDx: [], correctStage: 'chronic', partialStage: [],
    stageNote: '4개월째 이어진 과사용성 힘줄병증이다. 12주를 넘었으므로 만성이며, 소염보다 부하 적응이 목표가 된다.',
    correctIrritability: 'moderate', partialIrritability: ['low'],
    irritabilityNote: '유발 시 5~6점이지만 팔을 내리면 1~2분 안에 가라앉고 안정 시 1점이다. 야간통이 자세에 따라 나타나므로 중간으로 본다.',
    dxExplanation: '돌림근띠 힘줄병증이 정답. 근거: ①벌림 60~120° 통증호와 Hawkins 양성 ②저항 벌림·가쪽돌림에서 통증 동반 약화 ③**수동 범위 보존** → 동결견 배제 ④팔을 유지할 수 있고 외상이 없음 → 전층 파열 가능성 낮음 ⑤목 움직임과 무관 → 신경뿌리병증 배제. 초음파의 "비후"는 정상인에게도 흔해 그것만으로 진단하지 않는다.',
    treatments: [
      T('t1', '돌림근띠 점진적 부하 운동 (등척성 → 등장성)', 'A', true, '2025년 지침: 운동을 포함한 능동 재활이 일차 중재다(A). 특정 운동이 우월하지 않으므로 견딜 수 있는 부하를 꾸준히 올리는 것이 핵심이다.', { proto: 'strength', best: { target: 'rc', mode: 'isotonic', load: 'l40', volume: 'v3x15', rest: 'r60', sched: 'w35', progress: 'pain_rule' }, ok: { target: ['ext_rot'], mode: ['isometric', 'eccentric'], load: ['l60'], volume: ['v3x10', 'iso10'], sched: ['w23'], progress: ['rep_rule'] }, tip: '통증이 4~5점을 넘지 않고 다음 날 아침 원래대로 돌아오는 부하에서 시작해 점차 올린다. 12주 이상을 내다본다.' }),
      T('t2', '어깨뼈 조절 훈련 (앞톱니근·아래등세모근)', 'A', true, '능동 재활(A)에 포함된다. 어깨뼈 보조 검사에서 통증이 줄어든 환자라 우선 넣을 이유가 있다.', { proto: 'motor_control', best: { target: 'scap', feedback: 'tactile', intensity: 'mid', volume: 'h10x10', progress: 'to_function', sched: 'daily' }, ok: { feedback: ['mirror'], intensity: ['low'], volume: ['h5x10x3'], sched: ['w35'] }, tip: '어깨뼈를 "고정"하는 것이 아니라 팔을 올릴 때 위쪽돌림을 만들어 주는 훈련이다. 롤러 작업 자세로 옮겨 간다.' }),
      T('t3', '머리 위 작업량 조절과 통증 관리 교육', 'C', true, '2025년 지침: 통증 관리와 활동 조절을 포함한 개별 교육을 제공하여야 한다(C). 일을 그만두는 것이 아니라 천장 작업을 나누고 연장봉·발판을 쓰게 한다.', { proto: 'education', best: { content: 'load_mgmt', frame: 'reassure_active', method: 'verbal_written', behavior: 'load_mgmt', reinforce: 'each_visit' }, ok: { content: ['ergonomic', 'exercise_why'], frame: ['biopsychosocial'], method: ['demo'], behavior: ['ergonomic', 'goal_setting'] }, tip: '"힘줄이 닳았다"가 아니라 "갑자기 늘어난 부하에 적응할 시간이 필요하다"로 설명한다. 하루 천장 작업을 나누고 총량을 단계적으로 되돌린다.' }),
      T('t4', '도수치료 병행 (어깨·등뼈 가동술, 단기)', 'B', true, '2025년 지침: 운동에 더해 단기 통증 감소 목적으로 쓸 수 있다(B). 단독으로 이어 가지 않는다.', { proto: 'joint_mob', best: { target: 'gh_post', grade: 'g3', position: 'end', dose: 'osc30', response: 'reassess', sched: 'w23_4' }, ok: { target: ['thoracic'], grade: ['g2'], position: ['mid'], dose: ['osc60'], sched: ['w12_8'] }, tip: '뒤쪽 어깨 긴장에 맞춰 짧게 쓰고, 시술 직후 통증이 줄어든 틈에 운동을 한다.' }),
      T('t5', '실제 작업 동작 훈련 (롤러 작업 자세·단계적 복귀)', 'C', true, '직무 요구에 맞춘 기능 훈련. 근력이 회복돼도 천장 자세로 옮기지 않으면 재발한다.', { proto: 'gait_train', best: { task: 'overhead', assist: 'independent', load: 'fwb', volume: 'v3x10', sched: 'w23' }, ok: { task: ['carry'], volume: ['v10min'], sched: ['w35'] }, tip: '빈 롤러 → 젖은 롤러 → 연속 작업 시간 순으로 올린다. 통증 기준은 운동과 같다.' }),
      T('t6', '치료용 초음파', 'X', false, '2025년 지침: 석회화가 없는 돌림근띠 힘줄병증에 초음파를 쓰지 않아야 한다(B등급 반대).'),
      T('t7', '체외충격파 (석회화 없는 힘줄병증)', 'X', false, '2025년 지침에서 충격파는 석회성 힘줄병증에만 고려 대상이다(C). 이 환자의 초음파에는 석회가 없다.'),
      T('t8', '스테로이드 주사를 첫 치료로 의뢰', 'X', false, '2025년 지침: 첫 치료로 쓰지 않도록 한다(C등급 반대). 단기 통증은 줄 수 있지만 충분한 운동치료를 먼저 한다.'),
      T('t9', '팔걸이 착용과 2~4주 완전 휴식', 'X', false, '파열이 없는 과사용성 힘줄병증에 고정은 근력과 가동성만 떨어뜨린다.'),
      T('t10', '봉우리밑 감압술을 위한 즉시 수술 의뢰', 'X', false, '운동치료를 충분히 하지 않은 상태에서 수술을 권할 근거가 없다.'),
      T('t11', '비탄력·탄력 테이핑 단독 관리', 'D', false, '2025년 지침에서 근거가 상충한다(D). 단독으로 쓸 근거는 없다.'),
      T('t12', '온찜질만 매일 시행', 'X', false, '이미 해 봤고 효과가 없었다. 부하 적응 없이 열만 가하는 관리는 경과를 바꾸지 못한다.'),
    ],
    cpgRef: 'Rotator Cuff Tendinopathy Diagnosis, Nonsurgical Medical Care, and Rehabilitation: A Clinical Practice Guideline (JOSPT 2025)',
  });

  // ── p24. 팔꿈치 가쪽 힘줄병증 ───────────────────────────────
  PID = 'p24';
  add({
    id: 'p24', name: '고은실', age: 44, sex: '여', job: '제과점 운영 (제빵사)', side: 'R',
    chiefComplaint: '반죽하거나 팬을 들면 팔꿈치 바깥쪽이 아파요',
    region: 'elbow',
    colors: { blanket: 0xf0dccb, skin: 0xf1c9a6, hair: 0x3a271c },
    persona: `[인적사항] 고은실, 44세 여성, 동네 제과점을 혼자 운영. 오른손잡이.
[주호소] 오른쪽 팔꿈치 바깥쪽 통증. 반죽을 치대거나 오븐 팬을 들 때, 병뚜껑을 돌릴 때 아프다.
[현병력] 9주 전 명절 대목에 반죽량을 두 배로 늘린 뒤 시작됐다. 넘어지거나 부딪힌 적 없음.
[통증] 안정 시 0~1점, 팬을 들 때 6점. 일을 마치면 30분쯤 욱신거리다 가라앉는다. 밤에 깨지는 않는다.
[적신호] 발열·부기·관절 잠김 없음. 손 저림 없음. 목 통증 없음.
[과거력] 특별한 질환 없음. 2년 전 같은 쪽이 한 달쯤 아팠다가 저절로 나았다.
[치료력] 약국 보호대(팔꿈치 스트랩)를 차면 일할 때 조금 낫다. 주변에서 "뼈주사 맞으면 바로 낫는다"고 해서 고민 중이다.
[목표] 가게 문을 닫지 않고 일하는 것.
[성격·말투] 싹싹하고 말이 빠른 존댓말.`,
    extra: {
      nrs: '팬 들 때는 6점이고요, 가만있으면 거의 안 아파요.', quality: '찌릿하면서 욱신거려요.', meds: '약은 안 먹어요.', comorbid: '다른 병은 없어요.', goal: '가게 문 안 닫고 일하는 거예요.',
      concern: '다들 주사 맞으면 바로 낫는다던데, 맞아도 될지 모르겠어요.', sleep: '자다가 깨지는 않아요.', swelling: '붓지는 않았어요.', trauma: '넘어지거나 부딪힌 적은 없어요.', easing: '스트랩을 차거나 손바닥을 위로 해서 들면 좀 나아요.',
    },
    keyHistory: [
      H('onset', '발병 시기·양상 (9주 전, 반죽량 증가 뒤)', '9주쯤 됐어요. 명절 대목이라 반죽을 두 배로 했는데 그 뒤로 아프기 시작했어요.', ['언제', '시작']),
      H('location', '통증 위치 (팔꿈치 가쪽위관절융기)', '여기, 팔꿈치 바깥쪽 튀어나온 뼈 바로 앞이요. 아래팔로 조금 내려와요.', ['어디', '위치']),
      H('aggravating', '악화 요인 (쥐기·손목 폄 동작)', '팬 들 때, 반죽 치댈 때, 병뚜껑 돌릴 때요. 손에 힘을 꽉 주면 아파요.', ['언제 아프', '동작']),
      H('radiating', '손 저림·목 증상 (없음)', '손 저린 건 없어요. 목도 안 아프고요.', ['저림', '저리']),
      H('mechanical', '잠김·걸림 (없음 — 관절 안 병변 배제)', '걸리거나 잠기는 느낌은 없어요. 굽혔다 폈다는 다 돼요.', ['걸리', '잠기']),
      H('history', '과거력 (2년 전 같은 부위, 저절로 회복)', '2년 전에도 한 달쯤 아팠는데 그때는 그냥 나았어요.', ['예전', '전에']),
      H('prior_tx', '현재 관리 (스트랩 사용, 주사 고민)', '병원은 아직이고 약국에서 스트랩을 사서 차요. 일할 때는 좀 낫더라고요.', ['치료', '주사']),
      H('work', '직업 부하 (하루 반죽·팬 들기)', '새벽 다섯 시부터 반죽하고 팬을 하루에 백 번은 들어요. 혼자 해서 쉴 수가 없어요.', ['직업', '일']),
    ],
    requiredExams: ['e_palpation', 'cozen', 'maudsley', 'grip_pf', 'e_arom', 'c_screen_e', 'prtee'],
    relatedExams: ['mill', 'radial_nt', 'e_stab', 'w_ext_mmt', 'sh_screen_e', 'pain_scale', 'obs_swelling'],
    examResults: {
      obs_posture: '어깨가 앞으로 말린 자세. 팔꿈치 운반각 좌우 대칭.', obs_gait: '정상.', obs_swelling: '부종·발적 없음.', vital: '혈압 116/74, 맥박 70회/분.', pain_scale: '안정 0~1/10, 팬 들 때 6/10.',
      e_arom: '팔꿈치 굽힘·폄·엎침·뒤침 정상. 손목 굽힘 끝범위에서 가쪽 당김.', e_palpation: '**가쪽위관절융기 바로 먼쪽(짧은노쪽손목폄근 부착부) 압통 뚜렷.** 노뼈머리와 아래팔 중간의 압통은 없음.',
      cozen: '**양성** — 저항 손목 폄에서 평소 통증 재현.', maudsley: '**양성** — 가운뎃손가락 저항 폄에서 통증.', mill: '양성 — 손목 굽힘·엎침 신장에서 통증.',
      grip_pf: '**통증 없는 악력 우 14 kg / 좌 29 kg (48%)**. 최대 악력은 우 26 kg.', w_ext_mmt: '손목 폄근 4/5(통증). 손가락 폄 힘 자체는 정상.', radial_nt: '노신경 긴장검사에서 아래팔 당김만 있고 증상 재현·좌우 차이 없음 (음성).',
      e_stab: '안쪽·가쪽 곁인대 안정. 뒤가쪽 돌림 불안정 검사 음성.', c_screen_e: '목 움직임·Spurling으로 증상 변화 없음. C6-7 신경학적 정상.', sh_screen_e: '오른쪽 어깨뼈 아래등세모근 4/5, 어깨 가쪽돌림근 4+/5.', prtee: 'PRTEE 48/100, PSFS 평균 4.0/10.',
    },
    diagnosisOptions: DX(['팔꿈치 가쪽 힘줄병증 (lateral elbow tendinopathy)', '노신경굴 증후군 (뒤뼈사이신경 포착)', '목뼈 신경뿌리병증 C6-7', '팔꿈치 안쪽 힘줄병증 (골프 엘보)', '노뼈머리 골절', '팔꿈치 골관절염', '뒤가쪽 돌림 불안정증', '박리뼈연골염 (osteochondritis dissecans)', '팔꿈치머리 윤활주머니염', '드퀘르뱅 힘줄윤활막염', '류마티스 관절염', '팔꿈치굴 증후군 (자신경 포착)', '화농성 관절염']),
    correctDx: 'dx1', partialDx: [], correctStage: 'subacute', partialStage: ['chronic'],
    stageNote: '9주째로 6~12주의 아급성에 해당한다. 부하를 계속 받고 있어 관리하지 않으면 만성으로 넘어가기 쉬운 시점이다.',
    correctIrritability: 'moderate', partialIrritability: ['low'],
    irritabilityNote: '유발 시 6점, 일을 마친 뒤 30분쯤 이어지지만 야간통과 안정통은 없다. 중간 정도로 본다.',
    dxExplanation: '팔꿈치 가쪽 힘줄병증이 정답. 근거: ①가쪽위관절융기 먼쪽 압통 ②Cozen·Maudsley·Mill 양성 ③**통증 없는 악력이 반대쪽의 48%** ④반죽량이 갑자기 늘어난 뒤 발생. 노신경굴 증후군은 압통이 아래팔 중간에 있고 신경 긴장검사가 양성이어야 하며, 목뼈 병변은 목 움직임에 반응해야 한다.',
    treatments: [
      T('t1', '손목 폄근 저항운동 (등척성 → 등장성 점진 부하)', 'B', true, '2022년 지침: 손목 폄근 저항운동을 권고한다(B). 회복의 중심이 되는 중재다.', { proto: 'strength', best: { target: 'w_ext', mode: 'isometric', load: 'l40', volume: 'iso10', rest: 'r60', sched: 'daily', progress: 'pain_rule' }, ok: { mode: ['eccentric', 'isotonic'], load: ['rpe', 'l60'], volume: ['v3x15', 'v3x10'], sched: ['w35'], progress: ['rep_rule'] }, tip: '자극성이 중간이므로 등척성 유지로 시작하고, 통증이 안정되면 아령을 이용한 등장성·원심성으로 넘어간다.' }),
      T('t2', '팔꿈치 이동을 동반한 가동술 (MWM — 가쪽 활주 + 쥐기)', 'B', true, '2022년 지침: 팔꿈치 국소 관절가동술·도수교정을 권고한다(B). 시행 직후 통증 없는 악력이 늘어나는지로 반응을 확인한다.', { proto: 'mwm', best: { target: 'e_lat', criteria: 'painfree', dose: 'r3x10', overpressure: 'no', home: 'belt', sched: 'w23' }, ok: { target: ['radial_head'], dose: ['r3x6'], overpressure: ['yes'], home: ['clinic'] }, tip: '아래팔을 가쪽으로 활주시킨 채 쥐게 한다. 통증이 바로 줄지 않으면 방향과 힘을 바꾼다. 통증을 참고 반복하는 기법이 아니다.' }),
      T('t3', '운동 + 도수치료 복합 프로그램의 부하 관리 교육', 'B', true, '복합 중재(B)의 일부. 한 번에 드는 팬 수, 손바닥을 위로 해서 드는 방법, 기계 반죽으로 바꿀 양을 정한다.', { proto: 'education', best: { content: 'load_mgmt', frame: 'reassure_active', method: 'demo', behavior: 'load_mgmt', reinforce: 'each_visit' }, ok: { content: ['ergonomic', 'prognosis'], frame: ['biopsychosocial'], method: ['verbal_written'], behavior: ['ergonomic', 'goal_setting'] }, tip: '주사는 단기에는 빠르지만 장기 경과와 재발에서 불리하다는 점을 함께 설명해 스스로 정하게 한다.' }),
      T('t4', '드라이니들링 (폄근 부위, 단기 통증 감소)', 'B', true, '2022년 지침에서 권고(B). 침습적 기법이므로 국내 시행 자격과 기관 규정을 확인한다.', { proto: 'dry_needling', best: { target: 'w_ext', depth: 'deep', ltr: 'until_ltr', dwell: 'immediate', after: 'stretch_ex', sched: 'w1' }, ok: { depth: ['superficial'], ltr: ['single'], dwell: ['d10'], sched: ['w2'] }, tip: '노신경 깊은가지 주행을 피한다. 시행 뒤 바로 저항운동으로 이어 간다.' }),
      T('t5', '어깨뼈·어깨 근력 운동 (몸쪽 사슬)', 'C', true, '2022년 지침: 어깨와 어깨뼈 근육 결손이 있을 때 더할 수 있다(C). 아래등세모근 4/5가 확인된 환자다.', { proto: 'strength', best: { target: 'scap', mode: 'isotonic', load: 'l40', volume: 'v3x15', rest: 'r60', sched: 'w23', progress: 'rep_rule' }, ok: { load: ['l60'], volume: ['v3x10'], sched: ['w35'], progress: ['pain_rule'] }, tip: '팔꿈치에만 매달리지 말고 반죽할 때 힘을 나누어 받을 몸쪽 근육을 함께 키운다.' }),
      T('t6', '작업 중 팔꿈치 스트랩 (즉각적 통증 완화용)', 'F', true, '2022년 지침: 즉각적인 통증 감소 목적의 단기 사용은 전문가 의견(F), 장기 효과는 근거가 상충한다(D). 일할 때만 쓴다.', { proto: 'orthosis', best: { device: 'e_strap', position: 'functional', wear: 'day_task', period: 'p2w', combine: 'with_ex' }, ok: { period: ['p1_3m'] }, tip: '이미 도움을 느낀 환자다. 근복 위에 채우고 운동과 병행하며, 통증 없는 악력이 회복되면 끊는다.' }),
      T('t7', '치료용 초음파 단독', 'D', false, '근거가 상충한다(D). 단독으로 쓸 이유가 없다.'),
      T('t8', '스테로이드 음파영동', 'X', false, '2022년 지침에서 사용하지 않도록 한다(C 반대).'),
      T('t9', '스테로이드 주사 우선 의뢰', 'X', false, '단기 통증은 줄지만 장기 결과와 재발에서 불리한 것으로 알려져 있다. 운동치료를 먼저 한다.'),
      T('t10', '깊은 마찰 마사지 단독 프로그램', 'D', false, '2022년 지침에서 근거가 상충한다(D).'),
      T('t11', '팔꿈치 석고 고정 3주', 'X', false, '골절이 아니다. 고정은 힘줄의 부하 적응을 막고 뻣뻣함만 남긴다.'),
      T('t12', '통증을 참고 하는 최대 부하 쥐기 훈련', 'X', false, '자극성이 중간인 시기에 고통스러운 최대 쥐기는 증상을 오래 끈다. 통증 반응을 기준으로 올린다.'),
    ],
    cpgRef: 'Lateral Elbow Pain and Muscle Function Impairments (JOSPT CPG 2022)',
  });

  // ── p25. 무릎 인공관절 수술 후 ──────────────────────────────
  PID = 'p25';
  add({
    id: 'p25', name: '남궁순', age: 71, sex: '여', job: '은퇴 (텃밭 가꾸기)', side: 'R',
    chiefComplaint: '인공관절 수술하고 무릎이 뻣뻣해서 잘 안 굽혀져요',
    region: 'knee',
    colors: { blanket: 0xd9e4d2, skin: 0xe9c09c, hair: 0xb9b4ae },
    persona: `[인적사항] 남궁순, 71세 여성. 남편과 둘이 산다. 텃밭을 가꾼다.
[주호소] 12일 전 오른쪽 무릎 인공관절 전치환술을 받았다. 무릎이 뻣뻣하고 다리에 힘이 안 들어간다.
[현병력] 10년 넘은 무릎 골관절염으로 수술. 수술은 순조로웠고 입원 중 보행기로 걷기 시작했다. 봉합은 잘 아물고 있다.
[통증] 가만히 있으면 3점, 굽힐 때 6점. 밤에 욱신거려 한 번 깬다. 얼음을 대면 낫다.
[적신호] 열 없음. 상처에서 진물 없음. 종아리가 따로 아프거나 숨이 찬 적 없음. 의사가 혈전 예방약을 처방해 먹고 있다.
[과거력] 고혈압, 골다공증 전 단계.
[기능] 보행기로 집 안을 걷는다. 화장실 변기에서 일어날 때 팔로 민다. 계단은 못 오른다.
[목표] 봄에 텃밭에 나가는 것, 계단을 오르는 것. "너무 굽히면 기계가 빠지지 않느냐"고 걱정한다.
[성격·말투] 느긋하고 정이 많은 말투, 존댓말. 아프면 운동을 멈춰야 한다고 믿는다.`,
    extra: {
      nrs: '가만있으면 3점, 굽힐 때는 6점은 돼요.', quality: '욱신욱신하고 뻐근해요.', comorbid: '혈압이 있어요. 뼈도 좀 약하다고 하고요.', goal: '봄 되면 텃밭에 나가고 싶어요. 계단도 오르고요.', easing: '얼음 대고 다리 올려 두면 좀 나아요.',
      weakness: '다리를 쭉 펴고 들려면 힘이 잘 안 들어가요.', course: '날마다 조금씩은 나아지는 것 같아요.', exercise: '병원에서 알려 준 걸 하루 두어 번 하는데, 아프면 그만둬요.',
    },
    keyHistory: [
      H('onset', '수술 시기·종류 (12일 전 전치환술)', '열이틀 전에 오른쪽 무릎 인공관절 수술을 했어요. 관절염을 10년 넘게 앓았거든요.', ['언제', '수술'], { re: [/언제|(무슨|어떤|받은|받으신)\s*수술|수술(은|을)?\s*(언제|받)/], q: '언제, 어떤 수술을 받으셨어요?' }),
      H('wound', '상처·감염 징후 (열·진물 없음)', '열은 안 났고 상처도 깨끗하대요. 진물도 없고요.', ['상처', '열'], { re: [/상처|진물|고름|수술\s*부위|열(이|은|도|나)|발열/], q: '수술 부위에서 진물이 나거나 열이 난 적은 없으세요?', why: '인공관절 감염은 놓치면 안 되는 합병증입니다.' }),
      H('dvt', '혈전 징후 (종아리 통증·호흡곤란 없음, 예방약 복용)', '종아리가 따로 아프거나 숨찬 적은 없어요. 피 안 굳게 하는 약은 먹고 있어요.', ['종아리', '숨'], { re: [/종아리|숨|호흡|혈전|가슴/], q: '종아리가 유난히 붓고 아프거나 숨이 찬 적은 없으세요?', why: '무릎 수술 후에는 깊은정맥혈전증을 반드시 선별합니다.' }),
      H('aggravating', '악화 요인 (굽힐 때, 일어설 때)', '굽힐 때가 제일 아파요. 변기에서 일어날 때도 힘들고요.', ['언제 아프', '동작']),
      H('nightpain', '야간 증상 (한 번 깸)', '밤에 욱신거려서 한 번쯤 깨요. 얼음 대고 다시 자요.', ['밤', '잠']),
      H('function', '기능 제한 (보행기, 계단 불가)', '집 안에서는 보행기 잡고 걸어요. 계단은 아직 엄두도 못 내요.', ['불편', '걷기']),
      H('meds', '복용약 (진통제·혈전 예방약·혈압약)', '진통제하고 피 안 굳는 약, 혈압약을 먹어요.', ['약']),
      H('concern', '걱정 (굽히면 빠질까 봐 — 운동 회피)', '너무 굽히면 기계가 빠지는 거 아니에요? 그래서 겁이 나요.', ['걱정', '무서']),
    ],
    requiredExams: ['k_arom', 'k_prom', 'k_mmt', 'k_effusion', 'obs_swelling', 'obs_gait', 'vital'],
    relatedExams: ['pain_scale', 'hip_strength_k', 'patellar_mob', 'ikdc', 'muscle_length_k', 'obs_posture'],
    examResults: {
      obs_posture: '서 있을 때 오른쪽 무릎을 약간 굽히고 체중을 왼쪽에 싣는다.', obs_gait: '보행기 보행. 오른쪽 디딤기가 짧고 **입각기에 무릎이 완전히 펴지지 않음(굽힌 채 걷기)**.', obs_swelling: '무릎 둘레 우 +4 cm. **봉합부 깨끗하고 진물·확산되는 발적 없음. 종아리 둘레 차 1 cm, 국소 압통 없음** — 감염·깊은정맥혈전증 의심 소견 없음.', vital: '체온 36.7℃, 혈압 132/78, 맥박 78회/분, 산소포화도 98%.', pain_scale: '안정 3/10, 굽힘 시 6/10.',
      k_arom: '**폄 부족 -8°, 굽힘 78°**. 능동 폄 지체(extensor lag) 10°.', k_prom: '폄 -5°, 굽힘 86°. 끝범위에서 부종과 통증으로 멈춤.', k_mmt: '**넙다리네갈래근 3/5** — 다리 곧게 올릴 때 지체. 넙다리뒤근육 4-/5.', hip_strength_k: '오른쪽 벌림근 4-/5, 폄근 4-/5.', k_effusion: '2+ (수술 후 예상 범위).',
      jointline: '수술 부위 전반의 압통이라 관절선 단독 판정은 의미 없음.', mcmurray: '반달연골이 제거된 상태라 시행하지 않음.', thessaly: '수술 후 급성기라 시행하지 않음.', lachman: '인공관절 삽입 상태라 시행하지 않음.', ant_drawer_k: '시행하지 않음 — 인공관절.', pivot_shift: '시행하지 않음 — 인공관절.', valgus_varus: '폄·30° 굽힘에서 안쪽·가쪽 모두 안정.', pfp_squat: '수술 초기라 시행하지 않음.', patellar_tilt: '부종으로 판정 제한.', patellar_mob: '무릎뼈 위아래 활주 감소 — 굽힘·폄 제한에 기여.', muscle_length_k: '장딴지·넙다리뒤근육 단축으로 폄 제한에 기여.', step_down: '근력 부족으로 안전하지 않아 보류.', hop_test: '금기 — 수술 초기.', ikdc: 'KOOS JR 47/100. 30초 의자 일어서기 5회(팔 사용), TUG 24초(보행기).', akps: '해당 없음 — KOOS JR 사용.', acl_rsi: '해당 없음.',
    },
    diagnosisOptions: DX(['무릎 인공관절 전치환술 후 급성기 — 가동성·넙다리네갈래근 결손', '인공관절 감염', '깊은정맥혈전증', '관절섬유증 (arthrofibrosis)', '인공관절 해리', '인공관절 주위 골절', '무릎뼈 힘줄 파열', '넙다리신경 손상', '복합부위통증증후군', '무릎넙다리 불안정', '종아리신경 마비', '재발성 관절혈종', '허리뼈 신경뿌리병증 L4']),
    correctDx: 'dx1', partialDx: [], correctStage: 'acute', partialStage: [],
    stageNote: '수술 후 12일로 급성기다. 이 시기에는 부종·통증 조절과 함께 폄·굽힘 회복, 넙다리네갈래근 활성화를 서두른다.',
    correctIrritability: 'moderate', partialIrritability: ['high'],
    irritabilityNote: '굽힐 때 6점, 안정 시 3점, 밤에 한 번 깬다. 수술 후 예상되는 반응이므로 운동을 멈출 정도는 아니다.',
    dxExplanation: '합병증이 없는 무릎 인공관절 수술 후 급성기가 정답이다. 핵심 결손은 폄 -8°, 굽힘 78°, 넙다리네갈래근 3/5다. **먼저 배제할 것**은 감염(열·진물·확산 발적)과 깊은정맥혈전증(종아리 국소 압통·둘레 차 3 cm 초과)이며 이 환자는 모두 음성이다. 관절섬유증은 12일째에 붙일 진단이 아니다.',
    treatments: [
      T('t1', '무릎 폄·굽힘 가동범위 운동 (능동·능동보조)', 'B', true, '2026년 지침 개정판: 수술 후 가동범위 운동을 시행하여야 한다. 폄 회복이 보행을 좌우하므로 폄을 뒤로 미루지 않는다.', { proto: 'rom_ex', best: { target: 'tf_flex', assist: 'aarom', range: 'to_onset', volume: 'v10x3', sched: 'tid' }, ok: { target: ['tf_ext'], assist: ['active'], volume: ['hold', 'v20'], sched: ['daily'] }, tip: '수건 받치고 발뒤꿈치 끌기로 굽힘을, 발목 밑 받침으로 폄을 하루 여러 번 나눠 한다. 견딜 만한 당김은 괜찮다고 알려 준다.' }),
      T('t2', '넙다리네갈래근 신경근전기자극 (고강도, 매일)', 'B', true, '2026년 지침 개정판: 고강도 신경근전기자극을 하루 1회 이상 시행하여야 한다. 수술 직후의 넙다리네갈래근 억제를 이기는 데 쓴다.', { proto: 'nmes', best: { target: 'quad', wave: 'sym_bi', freq: 'f50', pw: 'p400', duty: 'd1_5', amp: 'max_tol', reps: 'r15', posture: 'isometric', sched: 'daily' }, ok: { wave: ['asym_bi', 'russian'], freq: ['f80', 'f35'], pw: ['p250', 'p600'], duty: ['d1_3'], amp: ['mvic10'], reps: ['r10', 'r30'], posture: ['functional'], sched: ['w35'] }, tip: '눈에 보이는 수축으로는 부족하다. 견딜 수 있는 최대 강도로 올리고 환자가 함께 힘을 주게 한다.' }),
      T('t3', '점진적 근력 운동 (넙다리네갈래근·엉덩관절)', 'A', true, '2026년 지침 개정판: 고강도 근력 훈련과 운동을 수술 후 초기부터 점진적으로 시행하여야 한다.', { proto: 'strength', best: { target: 'quad', mode: 'closed_chain', load: 'rpe', volume: 'v3x10', rest: 'r60', sched: 'w23', progress: 'rep_rule' }, ok: { target: ['hip_post'], mode: ['isotonic', 'isometric'], load: ['l40', 'l60', 'bw'], volume: ['v3x15'], sched: ['w35', 'daily'], progress: ['pain_rule'] }, tip: '앉았다 일어서기·미니 스쿼트처럼 쓰임새가 분명한 동작으로 시작한다. 부종과 통증이 다음 날까지 늘지 않으면 부하를 올린다.' }),
      T('t4', '보행·균형 훈련 (보행기 → 지팡이 → 독립)', 'A', true, '2026년 지침 개정판: 운동 기능 훈련(균형·보행·동작 대칭성)을 시행하여야 한다. TUG 24초로 낙상 위험이 높다.', { proto: 'gait_train', best: { task: 'gait', assist: 'aid', load: 'fwb', volume: 'v10min', sched: 'w35' }, ok: { assist: ['parallel'], load: ['pwb'], volume: ['distance', 'v3x10'], sched: ['w23', 'daily'] }, tip: '입각기에 무릎을 펴고 뒤꿈치부터 닿게 한다. 체중을 좌우 고르게 싣는 연습을 의자에서 일어날 때부터 한다.' }),
      T('t5', '냉치료 (통증·부종 조절)', 'B', true, '2026년 지침 개정판: 초기 통증 관리를 위해 냉치료를 교육하고 적용하여야 한다.', { proto: 'cryo', best: { agent: 'icepack', time: 't15', combine: 'compress_elev', sched: 'tid' }, ok: { agent: ['cryo_cuff'], time: ['t10'], combine: ['motion'], sched: ['q2h', 'post_ex'] }, tip: '운동 직후와 밤에 다리를 올리고 적용한다. 봉합부에 젖은 얼음이 직접 닿지 않게 한다.' }),
      T('t6', '회복 경과·합병증 신호 교육', 'B', true, '인공관절은 굽힌다고 빠지지 않는다는 점, 운동 중 견딜 만한 통증은 정상이라는 점, 열·진물·종아리 통증·호흡곤란이 있으면 바로 연락할 것을 알린다.', { proto: 'education', best: { content: 'self_monitor', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' }, ok: { content: ['prognosis', 'exercise_why', 'stay_active'], method: ['demo', 'verbal'], behavior: ['load_mgmt'] }, tip: '두려움 때문에 운동을 멈추는 환자다. "텃밭에 나가기"를 목표로 걸고 주마다 확인한다.' }),
      T('t7', '지속적 수동운동 기구 (CPM)', 'X', false, '2026년 지침 개정판: 합병증 없는 인공관절 수술 후 CPM을 사용하지 않아야 한다. 능동 운동 시간을 빼앗는다.'),
      T('t8', '베개를 오금에 받치고 편하게 쉬기', 'X', false, '편하지만 굽힘구축을 만든다. 받치려면 발목 밑에 받친다. 수술 직후 며칠 부종을 줄이려고 무릎을 굽혀 올려 두는 것과는 다르다. 이 환자는 12일째이고 폄이 부족하다.'),
      T('t9', '무릎 고정 보조기 상시 착용', 'X', false, '2026년 지침 개정판에서 보조기의 일상적 사용은 권고되지 않는다. 가동범위 회복을 늦춘다.'),
      T('t10', '통증이 없어질 때까지 체중부하 금지', 'X', false, '수술 직후부터 체중부하 보행이 표준이다. 미루면 근력과 폐·혈관 합병증이 나빠진다.'),
      T('t11', '강한 수동 꺾기로 굽힘 90° 강제', 'X', false, '방어 수축과 부종을 늘려 역효과가 난다. 봉합부와 폄 장치에도 위험하다.'),
      T('t12', '수술 무릎에 단파 투과열', 'X', false, '금속 삽입물이 있는 부위의 단파·극초단파 투과열은 금기다.'),
    ],
    cpgRef: 'Physical Therapist Management of Total Knee Arthroplasty: Clinical Practice Guideline Revision (APTA · PTJ 2026)',
  });

  // ── p26. 뼈엉성증 척추 압박골절 ─────────────────────────────
  PID = 'p26';
  add({
    id: 'p26', name: '봉금자', age: 74, sex: '여', job: '은퇴 (전 봉제공)', side: 'C',
    chiefComplaint: '허리를 굽히거나 일어날 때 등이 너무 아파요',
    region: 'thoracic',
    colors: { blanket: 0xe4d9ea, skin: 0xe6bd9b, hair: 0xcfcac5 },
    persona: `[인적사항] 봉금자, 74세 여성. 혼자 산다. 젊을 때 봉제공으로 일했다.
[주호소] 등 한가운데(등허리 경계) 통증. 자세를 바꿀 때 날카롭게 아프다.
[현병력] 7주 전 김치통을 들다가 "뚝" 하는 느낌과 함께 시작됐다. 정형외과에서 12번 등뼈 압박골절(안정형)로 진단받고 보조기를 찼다. 의사가 물리치료를 시작해도 된다고 했다.
[통증] 가만히 앉아 있으면 2점, 일어나거나 굽힐 때 5점. 처음 8점에서 많이 줄었다. 누우면 편하다.
[적신호] 다리 저림·힘 빠짐 없음. 대소변 문제 없음. 열·체중감소·암 병력 없음(병원에서 다른 원인은 아니라고 들음).
[과거력] 골밀도 T-score -3.1. 골다공증 주사를 한 달 전에 시작. 키가 젊을 때보다 5 cm 줄었다. 3년 전 손목 골절. 작년에 두 번 넘어졌다.
[기능] 바닥에 앉지 못하고 머리 감기가 힘들다. 넘어질까 봐 외출을 줄였다.
[목표] 혼자 장 보러 다니는 것.
[성격·말투] 걱정이 많고 조심스러운 존댓말. "또 부러질까 봐" 움직이지 않으려 한다.`,
    extra: {
      nrs: '일어날 때 5점, 앉아 있으면 2점이에요. 처음엔 8점이었어요.', quality: '일어날 때 뜨끔하고, 평소엔 뻐근해요.', goal: '혼자 장 보러 다니고 싶어요.', easing: '누우면 편해요.', course: '처음보다는 많이 나아졌어요.', comorbid: '골다공증이 있어요.',
      exercise: '무서워서 운동은 안 해요. 산책도 줄였고요.', weakness: '다리에 힘이 빠지거나 하진 않아요.',
    },
    keyHistory: [
      H('onset', '발병 (7주 전 김치통 들다가 — 저에너지 골절)', '7주 전에 김치통을 들다가 뚝 하더니 그때부터 아팠어요.', ['언제', '시작']),
      H('aggravating', '악화 요인 (굽히기·자세 바꾸기)', '굽히거나 누웠다 일어날 때 제일 아파요.', ['언제 아프', '동작']),
      H('redflag', '신경·전신 적신호 (없음)', '다리 저리거나 힘 빠지는 건 없어요. 대소변도 괜찮고, 열나거나 살 빠진 것도 없어요.', ['저림', '대소변', '체중']),
      H('imaging', '영상·골밀도 (T12 안정형 압박골절, T-score -3.1)', '등뼈 12번이 눌렸다고 했어요. 안정적이라 수술은 안 해도 된대요. 골밀도는 마이너스 3.1이래요.', ['엑스레이', '골밀도'], { re: [/엑스\s*레이|x-?ray|ct|mri|골밀도|검사|사진|영상/i] }),
      H('falls', '낙상력 (1년에 두 번)', '작년에 두 번 넘어졌어요. 욕실에서 한 번, 길에서 한 번요.', ['넘어'], { re: [/넘어(지|진|졌)|낙상/], q: '최근 1년 사이 넘어진 적이 있으세요?', why: '다음 골절을 막으려면 낙상 위험을 먼저 알아야 합니다.' }),
      H('history', '골절력·키 감소 (손목 골절, 5 cm)', '3년 전에 손목이 부러졌었어요. 키도 5센티쯤 줄었고요.', ['예전', '골절', '키'], { re: [/예전|전에|골절|부러|키(가|는|도)|과거/], q: '예전에 뼈가 부러진 적이나 키가 줄어든 느낌이 있으세요?', why: '이전 골절과 키 감소는 다음 골절의 강한 예측 인자입니다.' }),
      H('meds', '골다공증 치료 (주사 시작)', '한 달 전부터 골다공증 주사를 맞아요. 칼슘하고 비타민 D도 먹고요.', ['약', '주사']),
      H('concern', '두려움 (또 부러질까 봐 활동 회피)', '또 부러질까 봐 겁이 나서 잘 안 움직여요.', ['걱정', '무서']),
    ],
    requiredExams: ['t_neuro', 't_palpation', 't_kyphosis', 't_ext_endur', 't_balance', 't_perf', 'obs_posture'],
    relatedExams: ['t_arom', 't_height', 't_trunk_len', 't_breath', 't_frax', 't_fes', 'pain_scale', 'obs_gait', 'vital'],
    examResults: {
      obs_posture: '**등뼈 뒤굽음 증가, 머리가 앞으로 나온 자세**. 벽에 섰을 때 뒤통수-벽 거리 6 cm.', obs_gait: '느리고 보폭이 짧음. 보행속도 0.72 m/s.', obs_swelling: '피부 이상 없음.', vital: '혈압 128/74, 맥박 74회/분, 체온 36.4℃. 기립성 저혈압 없음.', pain_scale: '앉은 자세 2/10, 자세 바꿀 때 5/10.',
      t_arom: '폄은 가볍게 가능하고 통증 2/10. **굽힘은 골절 예방을 위해 끝범위까지 검사하지 않음.**', t_palpation: 'T12 가시돌기 압통이 가볍게 남아 있음(두드림 통증 2/10). 주변 척주세움근 긴장.', t_neuro: '다리 근력·감각·반사 정상, 바닥굽힘반사 정상, 안장 부위 감각 정상.', t_kyphosis: '뒤굽음각 54° (경사계 측정).', t_height: '젊을 때보다 5 cm 감소.', t_ext_endur: '**등 폄근 지구력 — 배에 쿠션을 받친 엎드린 자세에서 9초.** 뚜렷한 저하.', t_trunk_len: '작은가슴근·엉덩관절 굽힘근 단축.', t_balance: '**한발서기 우 4초·좌 3초, 4단계 균형검사 3단계 실패.**', t_perf: '**30초 의자 일어서기 7회, TUG 15.2초** — 낙상 고위험.', t_breath: '가슴우리 확장 2.5 cm (감소).', t_frax: 'T-score -3.1, 최근 척추골절·손목 골절 병력 — 재골절 위험 매우 높음. 병원에서 약물치료 중.', t_fes: 'FES-I 단축형 21/28 — 넘어짐에 대한 두려움 높음.',
    },
    diagnosisOptions: DX(['뼈엉성증(골다공증)성 T12 안정형 압박골절 — 회복기', '전이성 척추 종양에 의한 병적 골절', '다발골수종', '척추 감염 (척추뼈 골수염)', '불안정 방출골절 (신경 압박 동반)', '등뼈 추간판탈출증', '쇼이어만 후만증', '강직척추염', '허리뼈 척추관협착증', '근육성 등통증 (근막통증)', '대동맥류에 의한 연관통', '갈비뼈 골절', '췌장 질환에 의한 연관통']),
    correctDx: 'dx1', partialDx: [], correctStage: 'subacute', partialStage: [],
    stageNote: '골절 후 7주. 뼈가 붙어 가는 시기로 아급성에 해당하며, 보호 위주에서 폄근 강화·균형 훈련으로 옮겨 갈 때다.',
    correctIrritability: 'moderate', partialIrritability: ['low'],
    irritabilityNote: '자세를 바꿀 때 5점이지만 금방 가라앉고 누우면 편하다. 처음 8점에서 줄어드는 중이다.',
    dxExplanation: '뼈엉성증성 안정형 압박골절의 회복기가 정답. 근거: ①가벼운 들기에서 생긴 저에너지 골절 ②T-score -3.1과 손목 골절 병력, 키 5 cm 감소 ③신경학적 정상 ④누우면 편하고 점차 호전. 누워도 줄지 않는 야간통, 체중감소, 암 병력이 있다면 전이암이나 감염을 먼저 의심해야 한다.',
    treatments: [
      T('t1', '등 폄근 점진적 저항운동', 'B', true, '골다공증 물리치료 지침(2022)과 국제 합의: 척추 폄근을 포함한 점진적 저항운동을 권한다. 뒤굽음과 척추 부하를 줄인다.', { proto: 'strength', best: { target: 'ext', mode: 'isometric', load: 'bw', volume: 'v3x10', rest: 'r60', sched: 'w23', progress: 'rep_rule' }, ok: { target: ['scap'], mode: ['isotonic'], load: ['l40', 'rpe'], volume: ['iso10', 'v3x15'], sched: ['w35', 'daily'], progress: ['pain_rule'] }, tip: '바로 누워 어깨뼈로 바닥 누르기부터 시작해 쿠션을 받친 엎드려 폄으로 올린다. 허리를 굽히는 방향의 운동은 넣지 않는다.' }),
      T('t2', '균형·낙상 예방 훈련', 'B', true, '작년에 두 번 넘어졌고 TUG 15.2초다. 다음 골절을 막는 가장 직접적인 방법이다.', { proto: 'balance', best: { base: 'double_firm', vision: 'eyes_open', task: 'reach', volume: 'v10min', sched: 'w35_6' }, ok: { base: ['single_firm'], task: ['static'], volume: ['v30x3'], sched: ['daily_4w'] }, tip: '싱크대를 잡을 수 있는 곳에서 시작한다. 발 간격을 줄이고 손 뻗기를 더하며 한 번에 한 가지씩만 어렵게 한다.' }),
      T('t3', '척추 보호 동작 훈련 (엉덩관절 경첩·통나무 돌아눕기)', 'B', true, '굽히고 비트는 부하를 피하면서 일상을 이어 가게 한다. "움직이지 말라"가 아니라 "이렇게 움직이라"가 핵심이다.', { proto: 'gait_train', best: { task: 'lift', assist: 'independent', load: 'fwb', volume: 'v3x10', sched: 'w23' }, ok: { task: ['sit_stand', 'bed_mob'], volume: ['v10min'], sched: ['daily', 'w35'] }, tip: '물건을 몸에 붙이고 엉덩관절에서 접는다. 침대에서는 통나무처럼 굴러 옆으로 일어난다. 장보기는 바퀴 달린 가방으로 바꾼다.' }),
      T('t4', '체중부하 유산소 운동 (걷기)', 'B', true, '골다공증 물리치료 지침(2022): 체중부하 운동을 저항운동과 함께 한다. 외출을 줄인 악순환을 끊는다.', { proto: 'aerobic', best: { mode: 'walk', intensity: 'i40', time: 't10', sched: 'w5' }, ok: { intensity: ['rpe'], time: ['t30'], sched: ['w35'] }, tip: '10분씩 나눠 시작해 30분까지 늘린다. 물속 운동이나 자전거는 뼈 자극이 적어 이것을 대신하지 못한다.' }),
      T('t5', '재골절 예방·활동 지속 교육', 'B', true, '골절이 붙고 있고 운동이 안전하다는 점, 약물치료를 이어 가야 한다는 점, 집 안 낙상 요인을 없애는 방법을 다룬다.', { proto: 'education', best: { content: 'stay_active', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' }, ok: { content: ['self_monitor', 'exercise_why'], method: ['demo', 'verbal'], behavior: ['ergonomic'] }, tip: '"부러질까 봐" 멈춘 환자에게 금지 목록만 주면 더 움직이지 않는다. 할 수 있는 동작을 먼저 준다.' }),
      T('t6', '가슴·어깨 앞쪽 스트레칭 (폄 방향)', 'C', true, '뒤굽음 자세에서 짧아진 가슴 근육을 늘려 폄근 운동의 자세를 돕는 보조 중재다.', { proto: 'stretch', best: { target: 'pec', type: 'static', intensity: 'mild', hold: 'h30', reps: 'r3', sched: 'daily' }, ok: { target: ['iliopsoas'], intensity: ['painfree'], reps: ['r5'], sched: ['tid', 'w35'] }, tip: '바로 누워 팔을 벌리는 자세가 안전하다. 문틀에 매달려 강하게 늘리지 않는다.' }),
      T('t7', '윗몸일으키기 등 몸통 굽힘 근력운동', 'X', false, '척추 앞쪽에 압박 부하가 몰려 새 골절 위험을 높인다. 이 환자에게 가장 피해야 할 운동이다.'),
      T('t8', '추력 도수교정 (등뼈·허리뼈)', 'X', false, '골다공증성 골절 부위의 추력 교정은 금기다.'),
      T('t9', '앉아서 발끝 잡기 스트레칭', 'X', false, '끝범위 굽힘을 반복시키므로 피한다.'),
      T('t10', '통증이 없어질 때까지 침상 안정', 'X', false, '뼈와 근육이 더 빠지고 폐 합병증·낙상 위험이 커진다.'),
      T('t11', '경성 보조기 6개월 상시 착용', 'X', false, '초기 통증 조절용이다. 오래 차면 폄근이 약해지므로 줄여 나간다.'),
      T('t12', '등허리 기계적 견인', 'X', false, '골절·심한 골다공증에서 견인은 금기다.'),
    ],
    cpgRef: 'Physical Therapist Management of Patients With Suspected or Confirmed Osteoporosis (APTA Geriatrics CPG 2022)',
  });

  // ── p27. 넙다리뒤근육 손상 ──────────────────────────────────
  PID = 'p27';
  add({
    id: 'p27', name: '차민혁', age: 23, sex: '남', job: '육상 단거리 선수 (대학)', side: 'R',
    chiefComplaint: '전력 질주하다가 허벅지 뒤가 찢어지는 느낌이 났어요',
    region: 'thigh',
    colors: { blanket: 0xcadfd8, skin: 0xe3b189, hair: 0x15110e },
    persona: `[인적사항] 차민혁, 23세 남성, 대학 육상부 100 m 선수.
[주호소] 오른쪽 허벅지 뒤 통증.
[현병력] 8일 전 연습 경기에서 60 m쯤 전력 질주하다 허벅지 뒤에서 "툭" 하는 느낌이 들어 바로 멈췄다. 다음 날 멍이 들었다.
[통증] 가만히 있으면 1점, 빨리 걷거나 다리를 뻗으면 4점. 밤에는 안 깬다.
[적신호] 다리 저림 없음. 앉을 때 엉덩이뼈가 심하게 아프지는 않음. 허리 통증 없음.
[과거력] 1년 전 같은 쪽을 다쳐 3주 쉬고 바로 복귀한 적이 있다. 그때 재활운동은 거의 안 했다.
[목표] 7주 뒤 전국대회 출전. "이번 주부터 뛰어도 되죠?"라고 묻는다.
[성격·말투] 조급하고 자신감 있는 말투, 존댓말. 통증을 줄여 말하는 경향이 있다.`,
    extra: {
      nrs: '빨리 걸으면 4점이요. 가만있으면 1점이고요.', quality: '당기면서 찌르는 느낌이에요.', meds: '약은 안 먹어요.', comorbid: '없어요. 건강해요.', goal: '7주 뒤에 전국대회가 있어요. 거기 나가야 돼요.', concern: '또 다칠까 봐 걱정이긴 해요. 근데 대회가 더 급해요.',
      sleep: '잠은 잘 자요.', swelling: '다음 날 허벅지 뒤에 멍이 크게 들었어요.', easing: '천천히 걸으면 괜찮아요.', course: '걷는 건 많이 나아졌어요.',
    },
    keyHistory: [
      H('mechanism', '손상 기전 (전력 질주 중 "툭" — 고속 달리기형)', '전력으로 뛰다가 60미터쯤에서 허벅지 뒤가 툭 했어요. 바로 멈췄고요.', ['어떻게', '순간'], { re: [/어떻게\s*(다치|하다|시작)|순간|상황|기전|뛰다|다치(신|셨|던)/] }),
      H('onset', '시기 (8일 전)', '8일 됐어요.', ['언제', '며칠'], { re: [/언제\s*(다|부터|시작|아프|그)|며칠|얼마나\s*(됐|되)/], q: '다치신 지 며칠 되셨어요?' }),
      H('location', '통증 위치 (허벅지 뒤 중간 바깥쪽)', '허벅지 뒤 가운데에서 약간 바깥쪽이요. 엉덩이뼈 쪽은 아니에요.', ['어디', '위치']),
      H('aggravating', '악화 요인 (빠른 보행·다리 뻗기)', '빨리 걷거나 계단 두 칸씩 오를 때요. 다리를 앞으로 쭉 뻗어도 당겨요.', ['언제 아프', '동작']),
      H('radiating', '저림·허리 증상 (없음 — 신경 원인 배제)', '저린 건 없어요. 허리도 안 아파요.', ['저림', '허리'], { re: [/저리|저림|허리|뻗|감각/] }),
      H('history', '재손상 (1년 전 같은 쪽 — 최대 위험요인)', '1년 전에 같은 데를 다쳤어요. 3주 쉬고 바로 뛰었어요.', ['예전', '전에']),
      H('prior_tx', '이전 재활 (거의 하지 않음)', '그때는 재활은 거의 안 하고 마사지만 받았어요.', ['재활', '치료'], { re: [/재활|치료|관리/] }),
      H('timeline', '복귀 목표 시점 (7주 뒤 대회)', '7주 뒤가 전국대회예요. 이번 주부터 뛰어도 되죠?', ['대회', '복귀'], { intent: 'goal', re: [/목표|대회|복귀|시합|언제\s*까지|돌아가/], q: '언제까지 어떤 수준으로 돌아가야 하나요?', why: '복귀 시점보다 복귀 기준을 먼저 합의해야 재손상을 막습니다.' }),
    ],
    requiredExams: ['th_palpation', 'th_length', 'th_mmt', 'slump_th', 'th_gait', 'l_screen_th', 'fash'],
    relatedExams: ['th_arom', 'avulsion_scr', 'th_trunk', 'th_hhd', 'pain_scale', 'obs_swelling', 'obs_gait'],
    examResults: {
      obs_posture: '골반 앞기울임 증가.', obs_gait: '평지 보행 정상. 빠르게 걸으면 오른쪽 보폭이 짧아짐.', obs_swelling: '**허벅지 뒤 중간~아래에 멍** 9×6 cm, 만져지는 결손 없음.', vital: '혈압 118/70, 맥박 58회/분.', pain_scale: '안정 1/10, 빠른 보행 4/10.',
      th_arom: '무릎 굽힘·폄 정상. 엉덩관절 굽힘 끝범위에서 당김.', th_palpation: '**넙다리두갈래근 긴갈래 근육-힘줄 이음부 압통, 길이 7 cm.** 궁둥뼈결절에서 12 cm 아래. 결손 없음.', avulsion_scr: '궁둥뼈결절 압통 없음, 엎드려 무릎 굽힘 유지 가능 — **몸쪽 힘줄 파열·박리 의심 소견 없음.**',
      th_length: '**능동 무릎 폄 검사 우 -34° / 좌 -14°** (20° 차). 수동 다리곧게올림 우 62° / 좌 84°.', th_mmt: '무릎 굽힘 90° 4+/5, **15° 굽힘(늘어난 길이)에서 4-/5와 통증 4/10.**', th_hhd: '무릎 굽힘 근력 우/좌 = 71% (휴대용 근력계, 15°).', slump_th: '음성 — 목 움직임으로 허벅지 통증이 변하지 않음. 신경 긴장에 의한 통증이 아님.', th_trunk: '한발 다리들기(브리지) 우 12회 / 좌 25회. 몸통 조절 저하.', th_gait: '가벼운 조깅은 통증 3/10으로 가능, 속도를 올리면 5/10.', l_screen_th: '허리 움직임으로 증상 변화 없음, 신경학적 정상.', fash: 'FASH 52/100.',
    },
    diagnosisOptions: DX(['넙다리뒤근육(햄스트링) 손상 — 넙다리두갈래근 긴갈래, 2도', '몸쪽 넙다리뒤근육 힘줄 완전 파열·궁둥뼈결절 박리', '허리뼈 신경뿌리병증 S1 (연관통)', '몸쪽 넙다리뒤근육 힘줄병증', '깊은볼기증후군', '넙다리뼈 피로골절', '모음근 손상', '넙다리네갈래근 타박상', '구획증후군', '깊은정맥혈전증', '넙다리뒤근육 3도 (근복 완전 파열)', '반막모양근 윤활주머니염', '엉치엉덩관절 통증']),
    correctDx: 'dx1', partialDx: [], correctStage: 'acute', partialStage: [],
    stageNote: '수상 8일. 급성기지만 통증이 빠르게 가라앉고 있어 이미 부하를 시작할 때다. 쉬는 기간이 길수록 유리하지 않다.',
    correctIrritability: 'low', partialIrritability: ['moderate'],
    irritabilityNote: '안정 시 1점, 유발 시 4점이며 멈추면 곧 가라앉는다. 자극성은 낮은 편이라 통증 4점 안쪽의 부하를 바로 시작할 수 있다.',
    dxExplanation: '넙다리두갈래근 긴갈래의 2도 손상이 정답. 근거: ①고속 질주 중 급성 발생 ②근육-힘줄 이음부 압통 7 cm ③늘어난 길이에서 통증과 근력 저하(71%) ④능동 무릎 폄 20° 차이. 궁둥뼈결절 압통과 결손이 없어 힘줄 박리는 가능성이 낮고, Slump 음성으로 신경 원인을 배제한다. **가장 큰 재손상 위험은 1년 전의 같은 부위 손상이다.**',
    treatments: [
      T('t1', '원심성·늘어난 길이 부하 운동 (노르딕·다이버·엉덩관절 경첩)', 'B', true, '2022년 지침: 신장·근력·안정화·점진적 달리기에 원심성 훈련을 더하도록 권고한다(B). A등급은 노르딕 운동의 예방 효과에 대한 것이다. 늘어난 길이에서 약한 것이 이 환자의 핵심 결손이다.', { proto: 'strength', best: { target: 'ham', mode: 'eccentric', load: 'rpe', volume: 'v3x6', rest: 'r180', sched: 'w23', progress: 'pain_rule' }, ok: { mode: ['isotonic'], load: ['l60', 'bw', 'l80'], volume: ['v3x10'], rest: ['r60'], sched: ['w35'], progress: ['rep_rule'] }, tip: '통증 4점 이하에서 일찍 시작한다. 짧은 길이 → 늘어난 길이, 두 다리 → 한 다리로 올린다.' }),
      T('t2', '점진적 달리기 프로그램 (조깅 → 가속 → 최고속도)', 'B', true, '고속 달리기에서 다쳤으므로 고속 달리기로 준비시켜야 한다. 기준을 채울 때마다 속도를 올린다.', { proto: 'gait_train', best: { task: 'run', assist: 'independent', load: 'fwb', volume: 'distance', sched: 'w23' }, ok: { task: ['sprint'], volume: ['v3x10'], sched: ['w35'] }, tip: '통증 없이 할 수 있는 속도의 구간 달리기로 시작해 50% → 75% → 90% 이상으로 나눈다. 마지막 단계의 최고속도 노출을 건너뛰지 않는다.' }),
      T('t3', '몸통·골반 조절과 민첩성 훈련', 'B', true, '2022년 지침: 점진적 민첩성·몸통 안정화를 근력·유연성 운동에 더하면 재손상을 줄이는 데 도움이 된다.', { proto: 'motor_control', best: { target: 'trunk', feedback: 'verbal', intensity: 'mid', volume: 'h10x10', progress: 'to_function', sched: 'w35' }, ok: { target: ['glute'], feedback: ['mirror', 'tactile'], intensity: ['low'], volume: ['h30x3', 'h5x10x3'], sched: ['daily'] }, tip: '질주 자세에서 골반이 앞으로 기울면 넙다리뒤근육이 더 늘어난다. 브리지에서 달리기 자세로 이어 간다.' }),
      T('t4', '기준 기반 복귀 계획 교육 (재손상 위험 설명)', 'B', true, '날짜가 아니라 근력 대칭·통증 없는 최고속도·유연성 회복을 기준으로 복귀한다. 지난번 실패의 원인을 짚는다.', { proto: 'education', best: { content: 'load_mgmt', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' }, ok: { content: ['exercise_why', 'self_monitor'], method: ['demo'], behavior: ['load_mgmt'] }, tip: '7주 뒤 대회는 가능할 수 있지만 약속하지 않는다. 주마다 통과할 기준을 함께 적어 둔다.' }),
      T('t5', '넙다리뒤근육 유연성 운동 (통증 범위 안)', 'C', true, '20° 차이가 확인된 결손. 부하 운동을 돕는 역할이며 단독으로는 재손상을 막지 못한다.', { proto: 'stretch', best: { target: 'ham', type: 'static', intensity: 'mild', hold: 'h30', reps: 'r3', sched: 'daily' }, ok: { type: ['dynamic', 'pnf'], intensity: ['painfree'], reps: ['r5'], sched: ['tid', 'w35'] }, tip: '초기에는 강하게 늘리지 않는다. 골반을 세우고 엉덩관절에서 접는 자세를 지킨다.' }),
      T('t6', '2~3주 완전 휴식 뒤 바로 훈련 복귀', 'X', false, '1년 전에 실패한 방법이다. 늦은 부하 시작과 준비 없는 복귀는 회복을 늦추고 재손상을 부른다.'),
      T('t7', '통증이 심할 만큼 강한 정적 신장', 'X', false, '초기 근섬유 회복을 방해한다.'),
      T('t8', '마사지와 물리적 인자만으로 관리', 'X', false, '편해질 수는 있어도 근력 결손을 고치지 못한다. 지난번에도 이렇게만 했다.'),
      T('t9', '최대 강도 플라이오메트릭 즉시 시작', 'X', false, '늘어난 길이의 근력이 71%인 상태에서는 이르다. 기준을 채운 뒤 단계적으로 넣는다.'),
      T('t10', '스테로이드 주사 의뢰', 'X', false, '급성 근육 손상에 일상적으로 권할 근거가 없다.'),
      T('t11', '무릎 고정 부목 3주', 'X', false, '완전 파열이나 박리가 아니다. 고정은 위축과 유착을 만든다.'),
      T('t12', '치료용 초음파', 'X', false, '근육 손상 회복을 앞당긴다는 근거가 부족하다.'),
    ],
    cpgRef: 'Hamstring Strain Injury in Athletes (JOSPT CPG 2022) + SONAFE Clinical Practice Guideline (JOSPT 2026)',
  });

  // ── p28. 턱관절 장애 ───────────────────────────────────────
  PID = 'p28';
  add({
    id: 'p28', name: '윤채린', age: 31, sex: '여', job: '콜센터 상담원', side: 'R',
    chiefComplaint: '입을 크게 벌리거나 씹을 때 턱이 아파요',
    region: 'jaw',
    colors: { blanket: 0xf0d5de, skin: 0xf5d0b2, hair: 0x2a1a14 },
    persona: `[인적사항] 윤채린, 31세 여성, 콜센터 상담원. 하루 7시간 통화.
[주호소] 오른쪽 턱과 관자놀이 통증. 하품하거나 고기를 씹을 때 아프다.
[현병력] 5개월 전 업무 평가 기간에 서서히 시작. 다친 적 없음. 아침에 턱이 뻐근하다.
[통증] 안정 시 2점, 씹을 때 5점. 오후로 갈수록 심하다.
[소리] 입을 벌릴 때 가끔 "딱" 소리가 난다. 입이 안 다물어지거나 안 벌어진 채 멈춘 적은 없다.
[적신호] 열·얼굴 부기·체중감소 없음. 얼굴 감각 이상 없음. 시력 변화 없음.
[치과] 치과에서 충치·잇몸 문제는 없다고 했고, 이를 가는 흔적이 있다고 했다. "뼈를 깎아 교합을 맞추자"는 말을 다른 곳에서 들어 겁이 난다.
[심리·사회] 스트레스가 많고 수면이 5~6시간. 긴장하면 이를 악문다. 목과 어깨도 뭉친다.
[목표] 통화할 때 턱에 신경 쓰지 않는 것, 하품을 편하게 하는 것.
[성격·말투] 조곤조곤하고 예민한 존댓말. 걱정을 많이 한다.`,
    extra: {
      nrs: '씹을 때 5점, 가만있으면 2점쯤이요.', quality: '뻐근하고 묵직해요. 하품할 때는 찌릿하고요.', meds: '아플 때 진통제를 가끔 먹어요.', comorbid: '다른 병은 없어요.', goal: '통화할 때 턱에 신경 안 쓰고 싶어요.', concern: '교합을 깎아야 한다는 말을 들어서 너무 무서워요.',
      easing: '따뜻한 수건을 대면 좀 풀려요.', trauma: '다친 적은 없어요.', headache: '관자놀이 쪽이 자주 아파요. 일이 많은 날 더요.', course: '좋아졌다 나빠졌다 해요. 바쁠 때 심하고요.',
    },
    keyHistory: [
      H('onset', '발병 (5개월 전, 스트레스 시기에 서서히)', '다섯 달 전쯤, 업무 평가 때문에 정신없을 때부터요. 서서히 아파졌어요.', ['언제', '시작']),
      H('location', '통증 위치 (오른쪽 턱·관자놀이)', '오른쪽 귀 앞이랑 볼, 관자놀이까지 아파요.', ['어디', '위치']),
      H('aggravating', '악화 요인 (씹기·하품·장시간 통화)', '질긴 거 씹을 때, 하품할 때요. 통화를 오래 해도 아파요.', ['언제 아프', '동작']),
      H('mechanical', '소리·잠김 (딱 소리 있음, 잠김 없음)', '벌릴 때 가끔 딱 소리가 나요. 입이 안 벌어지거나 안 다물어진 적은 없어요.', ['소리', '걸리']),
      H('parafunction', '이갈이·이 악물기 (있음)', '긴장하면 이를 꽉 물고 있어요. 치과에서 이 가는 흔적도 있대요.', ['이갈이', '악물'], { re: [/이갈이|이를?\s*(갈|악|꽉)|악물|턱에\s*힘|습관/], q: '평소 이를 악물거나 자면서 이를 가는 습관이 있으세요?', why: '턱 근육 과부하의 주된 원인이라 자가관리 교육의 표적이 됩니다.' }),
      H('redflag', '적신호 (열·부기·감각 이상 없음)', '열나거나 얼굴이 부은 적은 없어요. 얼굴 감각도 괜찮고요.', ['열', '붓', '감각']),
      H('neck', '목 증상 동반 (목·어깨 뭉침)', '목이랑 어깨도 늘 뭉쳐 있어요.', ['목', '어깨'], { re: [/(^|\s)목(이|도|은|에|과|,|\s)|어깨/], q: '목이나 어깨도 같이 불편하세요?', why: '위쪽 목뼈와 턱은 통증을 주고받으므로 함께 평가합니다.' }),
      H('stress', '스트레스·수면 (5~6시간)', '스트레스가 많아요. 잠은 대여섯 시간밖에 못 자고요.', ['스트레스', '잠'], { re: [/스트레스|긴장|수면|잠(은|을|이)|몇\s*시간/], q: '요즘 스트레스나 수면은 어떠세요?', why: '만성 턱관절 통증의 경과를 좌우하는 요인입니다.' }),
    ],
    requiredExams: ['mouth_open', 'jaw_dev', 'jaw_palpation', 'joint_sound', 'jaw_load', 'c_screen_j', 'cranial'],
    relatedExams: ['jaw_acc', 'jaw_excur', 'jaw_habit', 'jfls', 'psych_j', 'pain_scale', 'obs_posture'],
    examResults: {
      obs_posture: '머리가 앞으로 나온 자세. 통화 때 턱을 앞으로 내미는 습관.', obs_gait: '정상.', obs_swelling: '얼굴 부기·비대칭 없음.', vital: '혈압 112/72, 맥박 76회/분, 체온 36.5℃.', pain_scale: '안정 2/10, 씹을 때 5/10.',
      mouth_open: '**통증 없는 입벌림 31 mm, 최대 41 mm(통증)**, 도와주면 45 mm까지 부드럽게 늘어남 — 근육성 제한 양상.', jaw_dev: '벌릴 때 오른쪽으로 살짝 치우쳤다가 가운데로 돌아옴(deviation). 한쪽으로 치우친 채 끝나지 않음.', jaw_excur: '가쪽 운동 좌우 8 mm, 앞으로 내밀기 6 mm. 제한 없음.', joint_sound: '오른쪽 턱관절에서 벌릴 때 딱 소리(재현됨). 갈리는 소리 없음. 소리와 통증은 함께 나타나지 않음.',
      jaw_palpation: '**오른쪽 깨물근·관자근 압통에서 평소 통증 재현.** 턱관절 가쪽 압통은 가벼움.', jaw_load: '왼쪽으로 설압자를 물 때 오른쪽 턱관절 통증 없음 — 관절보다 근육이 주된 원인.', jaw_acc: '아래쪽 견인 정상, 가볍게 시원함을 느낌.', c_screen_j: '위쪽 목뼈 C1-2 오른쪽 돌림 약간 제한, 뒤통수밑근 압통. 팔 증상 없음.', cranial: '삼차신경 감각, 얼굴 근육, 청력 모두 정상.', jaw_habit: '검사 중에도 이를 맞대고 있음. 혀·볼 안쪽에 이 자국.', jfls: 'JFLS-8 평균 3.1/10.', psych_j: 'GAD-7 9점(가벼운 불안), PHQ-9 6점.',
    },
    diagnosisOptions: DX(['턱관절 장애 — 근육성 통증 우세 (씹기근육 근통)', '정복되지 않는 관절원반 변위 (닫힌 잠김)', '턱관절 퇴행성 관절염', '삼차신경통', '거대세포동맥염', '치아 감염·치수염', '귀 감염 (중이염)', '턱관절 골절', '긴장형 두통', '침샘 종양·감염', '류마티스 관절염의 턱관절 침범', '파상풍', '편두통']),
    correctDx: 'dx1', partialDx: [], correctStage: 'chronic', partialStage: [],
    stageNote: '5개월째 오르내리는 통증이라 만성이다. 조직 손상보다 근육 과부하와 스트레스 같은 유지 요인이 치료의 표적이 된다.',
    correctIrritability: 'moderate', partialIrritability: ['low'],
    irritabilityNote: '씹을 때 5점, 안정 시 2점이고 오후에 쌓인다. 도수치료와 운동은 할 수 있으나 처음부터 강하게 하지 않는다.',
    dxExplanation: '근육성 통증이 우세한 턱관절 장애가 정답. 근거: ①깨물근·관자근 촉진에서 평소 통증 재현 ②도와주면 입이 45 mm까지 부드럽게 벌어짐 ③관절 부하 검사 음성. 딱 소리는 정상인에게도 흔하고 통증과 함께 나타나지 않으므로 치료 대상이 아니다. **잠김이 있고 도와줘도 벌어지지 않으면 정복되지 않는 원반 변위를, 50세 이상에서 새로 생긴 관자놀이 통증과 시력 변화가 있으면 거대세포동맥염을 의심한다.**',
    treatments: [
      T('t1', '감독하의 턱 운동과 스트레칭 (조절된 벌림)', 'A', true, 'BMJ 2023 지침의 강한 권고: 감독하의 턱 운동·스트레칭.', { proto: 'motor_control', best: { target: 'jaw_ctrl', feedback: 'mirror', intensity: 'low', volume: 'h10x10', progress: 'to_function', sched: 'daily' }, ok: { feedback: ['tactile', 'verbal'], volume: ['h5x10x3'], sched: ['w35'] }, tip: '혀끝을 입천장에 대고 거울을 보며 가운데로 벌린다. 통증 없는 범위에서 짧게 자주 한다.' }),
      T('t2', '씹기근육 유발점 도수치료', 'A', true, 'BMJ 2023 지침의 강한 권고: 유발점 도수치료.', { proto: 'stm', best: { target: 'masseter', technique: 'trigger', pressure: 'p_light', dose: 'd60', after: 'stretch_ex', sched: 'w12' }, ok: { target: ['temporalis'], technique: ['mfr'], pressure: ['p_mid'], dose: ['d3'], sched: ['w23'] }, tip: '입 바깥에서 먼저 한다. 입 안 기법은 설명과 동의를 구하고 장갑을 착용한다. 시행 뒤 바로 벌림 운동을 붙인다.' }),
      T('t3', '치료사가 돕는 턱관절 가동술', 'A', true, 'BMJ 2023 지침의 강한 권고: 치료사 보조 관절가동술.', { proto: 'joint_mob', best: { target: 'tmj_inf', grade: 'g2', position: 'resting', dose: 'osc30', response: 'reassess', sched: 'w12_8' }, ok: { target: ['tmj_ant'], grade: ['g1', 'g3'], position: ['mid'], dose: ['sustain'], sched: ['w23_4'] }, tip: '아래쪽 견인으로 관절을 편하게 한 뒤 통증 없는 벌림이 늘었는지 바로 잰다.' }),
      T('t4', '감독하의 자세 운동 (목·어깨 포함)', 'A', true, 'BMJ 2023 지침의 강한 권고: 감독하의 자세 운동. 위쪽 목뼈 제한과 앞으로 나온 머리 자세가 함께 있다.', { proto: 'motor_control', best: { target: 'dnf', feedback: 'tactile', intensity: 'low', volume: 'h10x10', progress: 'to_function', sched: 'daily' }, ok: { target: ['scap'], feedback: ['mirror', 'biofeedback'], sched: ['w35'] }, tip: '통화 자세에서 턱을 내미는 습관을 바로잡는다. 헤드셋 사용을 함께 권한다.' }),
      T('t5', '자가관리 교육 (이 떼기·부드러운 음식·예후 설명)', 'A', true, 'BMJ 2023 지침은 자가관리와 안심시키기를 포함한 통상적 관리를 강하게 권고한다. "교합을 깎아야 한다"는 두려움을 다룬다.', { proto: 'education', best: { content: 'load_mgmt', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' }, ok: { content: ['prognosis', 'self_monitor'], frame: ['biopsychosocial'], method: ['demo'], behavior: ['load_mgmt'] }, tip: '"입술은 붙이고 이는 떼고"를 알람과 함께 하루 여러 번 확인하게 한다. 딱 소리만으로는 치료할 필요가 없다고 알려 준다.' }),
      T('t6', '인지행동치료·이완훈련 연계', 'A', true, 'BMJ 2023 지침의 강한 권고: 인지행동치료(생체되먹임·이완 병행 포함). 이완훈련만 따로 하는 것은 조건부 반대 권고이므로 인지행동치료와 묶는다. 스트레스와 이 악물기가 뚜렷한 환자다.', { proto: 'referral', best: { to: 'psych', reason: 'comorbid', timing: 'concurrent', pt_plan: 'continue' }, ok: { timing: ['now', 'after_trial'] }, tip: '"마음의 병"이라는 뜻이 아니라 통증을 유지시키는 긴장을 다루는 치료라고 설명하고 물리치료와 함께 진행한다.' }),
      T('t7', '비가역적 교합 조정·비가역 스플린트', 'X', false, 'BMJ 2023 지침에서 비가역적 구강 스플린트는 강한 반대 권고다. 치아를 되돌릴 수 없게 바꾸는 치료는 피한다.'),
      T('t8', '턱관절 원반 절제술 의뢰', 'X', false, 'BMJ 2023 지침의 강한 반대 권고.'),
      T('t9', '저출력 레이저', 'X', false, 'BMJ 2023 지침의 조건부 반대 권고.'),
      T('t10', '경피신경전기자극(TENS) 중심 프로그램', 'X', false, 'BMJ 2023 지침의 조건부 반대 권고. 근거가 강한 운동·도수치료를 대신할 이유가 없다.'),
      T('t11', '보툴리눔 독소 주사를 첫 치료로 의뢰', 'X', false, 'BMJ 2023 지침의 조건부 반대 권고.'),
      T('t12', '입을 최대한 크게 벌려 버티는 강한 신장', 'X', false, '자극성이 중간인 근육성 통증을 악화시킨다. 조절된 벌림부터 한다.'),
    ],
    cpgRef: 'Management of Chronic Pain Associated With Temporomandibular Disorders: A Clinical Practice Guideline (BMJ 2023)',
  });

  // ── p29. 말총증후군 (응급 의뢰) ─────────────────────────────
  PID = 'p29';
  add({
    id: 'p29', name: '도현우', age: 45, sex: '남', job: '가구 배송 기사', side: 'B',
    chiefComplaint: '허리 디스크가 도졌는데 이번엔 다리가 양쪽 다 저려요',
    region: 'lumbar',
    colors: { blanket: 0xd3d9e2, skin: 0xe4b78f, hair: 0x1d1814 },
    persona: `[인적사항] 도현우, 45세 남성, 가구 배송 기사.
[주호소] 허리 통증과 양쪽 다리 저림.
[현병력] 허리 디스크로 3년간 오르내렸다. 사흘 전 장롱을 들다가 심해졌고, **어제 저녁부터 양쪽 다리가 모두 저리고 엉덩이 사이 감각이 둔하다.**
[배뇨] 어제 밤부터 소변이 마려운 느낌이 약하고 한참 힘을 줘야 나온다. 오늘 아침에는 소변을 보고도 시원하지 않았다. **먼저 말하지 않고, 소변을 물으면 "그러고 보니"라며 말한다.** 대변은 아직 문제없다.
[감각] 휴지로 닦을 때 느낌이 이상하다. 부끄러워서 직접 묻기 전에는 말하지 않는다.
[통증] 허리 7점, 다리 6점. 오른쪽이 조금 더 심하다. 밤새 못 잤다.
[근력] 계단에서 양쪽 발목에 힘이 빠져 휘청했다.
[적신호 기타] 열·체중감소·암 병력 없음.
[기대] 전에 받던 견인과 도수치료를 받고 내일 일하러 가고 싶어 한다.
[성격·말투] 급하고 투박한 존댓말. "그냥 땡겨 주시면 돼요"라고 말한다.`,
    extra: {
      nrs: '허리는 7점, 다리는 6점이요.', quality: '허리는 끊어질 것 같고 다리는 저릿저릿해요.', meds: '어제 진통제 먹었는데 안 들어요.', comorbid: '허리 말고는 없어요.', goal: '내일 일 나가야 돼요. 견인 좀 해 주세요.', sleep: '밤새 한숨도 못 잤어요.',
      easing: '뭘 해도 안 편해요.', trauma: '사흘 전에 장롱 들다가 삐끗했어요.', work: '가구 배송해요. 하루에 스무 집은 돌아요.', location: '허리 가운데랑 양쪽 엉덩이, 다리 뒤로 발까지요.',
    },
    keyHistory: [
      H('onset', '경과 (3년 재발성 → 사흘 전 악화 → 어제 급변)', '디스크로 3년 고생했는데, 사흘 전에 장롱 들다가 도졌어요. 어제 저녁부터 확 달라졌고요.', ['언제', '시작']),
      H('radiating', '양쪽 다리 증상 (양측 저림 — 핵심 단서)', '전에는 오른쪽만 저렸는데 어제부터 양쪽이 다 저려요.', ['저림', '다리']),
      H('bladder', '배뇨 변화 (소변이 잘 안 나옴 — 응급 신호)', '그러고 보니 어젯밤부터 소변이 잘 안 나와요. 한참 힘줘야 나오고, 봐도 시원하지가 않아요.', ['소변', '배뇨'], { re: [/소변|대소변|대변|화장실|배뇨|오줌/], q: '소변이나 대변을 보는 데 달라진 점은 없으세요?', why: '새로 생긴 배뇨 이상은 말총증후군의 가장 중요한 신호입니다. 환자가 먼저 말하지 않을 수 있습니다.' }),
      H('saddle', '안장 부위 감각 (둔함 — 응급 신호)', '네... 말씀드리기 좀 그런데, 닦을 때 느낌이 이상해요. 남의 살 같아요.', ['회음', '엉덩이', '감각'], { re: [/회음|안장|사타구니|엉덩이\s*(사이|안쪽)|항문|닦을|감각/], q: '엉덩이 사이나 회음부의 감각이 둔해진 느낌은 없으세요?', why: '안장 부위 감각 저하는 직접 묻지 않으면 놓치기 쉬운 응급 신호입니다.' }),
      H('weakness', '근력 저하 (양쪽 발목)', '계단 내려오다가 양쪽 발목에 힘이 풀려서 휘청했어요.', ['힘', '근력']),
      H('redflag', '전신 적신호 (열·체중감소·암 없음)', '열은 없고 살 빠진 것도 없어요. 암 같은 것도 없고요.', ['열', '체중', '암'], { re: [/열(이|은|도|나)|체중|살이?\s*빠|암(은|이|\s)|발열/] }),
      H('prior_tx', '이전 치료 (견인·도수 — 같은 치료 요구)', '전에는 견인하고 도수치료 받으면 나았어요. 이번에도 그냥 땡겨 주시면 돼요.', ['치료', '전에']),
      H('sexual', '성기능·항문 조임 변화 (모름)', '거기까지는... 잘 모르겠어요. 경황이 없어서요.', ['성기능'], { re: [/성기능|성생활|발기|항문/], q: '민감한 질문이지만, 성기능이나 항문 조임에 달라진 점이 있으세요?', why: '말총신경 침범을 판단하는 항목으로, 이유를 설명하고 물어야 합니다.' }),
    ],
    requiredExams: ['l_neuro', 'l_saddle', 'slr', 'crossed_slr', 'obs_gait', 'vital', 'pain_scale'],
    relatedExams: ['l_arom', 'l_palpation', 'slump', 'obs_posture'],
    examResults: {
      obs_posture: '몸통을 앞으로 숙이고 허리를 펴지 못함.', obs_gait: '**양쪽 발목이 약해 발을 끌고 휘청거림.** 발끝·발뒤꿈치 걷기 양쪽 모두 불가.', obs_swelling: '피부 이상 없음.', vital: '체온 36.6℃, 혈압 148/92, 맥박 96회/분.', pain_scale: '허리 7/10, 다리 6/10. 안정 시에도 5/10.',
      l_arom: '모든 방향 심하게 제한. 반복 검사는 하지 않음.', l_palpation: 'L4-5·L5-S1 압통, 척주세움근 경련.', l_seg_mob: '신경 증상이 진행 중이라 시행하지 않음.', slr: '**양쪽 모두 양성 (우 30°, 좌 40°)**.', crossed_slr: '양성.', slump: '양쪽 양성 — 통증이 심해 중단.',
      l_neuro: '**양쪽 L5·S1 감각 저하, 양쪽 발등굽힘 3+/5·발바닥굽힘 4-/5, 발꿈치힘줄 반사 양쪽 소실.** 한 신경뿌리로 설명되지 않는 다발성·양측 결손.', l_saddle: '**안장 부위(S2-4) 가벼운 촉각·핀 감각 양쪽 저하. 어젯밤부터 배뇨 시작이 어렵고 잔뇨감 있음.** 항문 조임 검사와 잔뇨량 측정은 응급실에서 시행하도록 전달한다.',
      prone_instability: '적응증 아님 — 시행하지 않음.', aberrant_motion: '통증으로 평가 불가.', centralization: '반복운동 검사는 하지 않음 — 진행성 신경 결손에서는 금기.', faber_l: '통증으로 판정 불가.', odi: '응급 의뢰가 우선이라 작성하지 않음.', fabq: '응급 의뢰가 우선이라 작성하지 않음.',
    },
    diagnosisOptions: DX(['말총증후군 의심 (cauda equina syndrome) — 응급', '한쪽 허리뼈 신경뿌리병증 (추간판탈출증)', '허리뼈 척추관협착증', '급성 허리 삠', '척수원뿔 증후군', '길랭-바레 증후군', '전립샘비대에 의한 배뇨곤란', '당뇨병성 다발신경병증', '허리뼈 불안정성', '엉치엉덩관절 장애', '전이성 척추 종양', '척추 경막외 농양', '깊은볼기증후군']),
    correctDx: 'dx1', partialDx: [], correctStage: 'acute', partialStage: [],
    stageNote: '3년의 병력이 있지만 어제 저녁부터 양측 증상과 배뇨 이상이 새로 생겼다. 판단 기준은 만성 허리통증이 아니라 **하루 이내에 시작된 급성 신경 결손**이다.',
    correctIrritability: 'high', partialIrritability: [],
    irritabilityNote: '안정 시에도 5점, 밤새 못 잘 만큼 심하다. 다만 이 환자에서는 자극성보다 진행성 신경 결손이 모든 결정을 앞선다.',
    correctTriage: 'hold', partialTriage: [],
    triageNote: '**물리치료를 하지 않고 즉시 응급실로 보낸다.** 양측 다리 증상 + 안장 부위 감각 저하 + 새로운 배뇨 이상은 응급 MRI와 수술 판단이 필요한 조합이다. 완전 요폐로 넘어가기 전에 감압할수록 회복 가능성이 높으므로 "하루 지켜보자"는 선택지가 아니다.',
    dxExplanation: '말총증후군 의심이 정답이다. 물리치료사가 확진할 필요는 없고 **의심하는 것으로 충분하다.** 근거: ①한쪽이던 증상이 양쪽으로 바뀜 ②안장 부위(S2-4) 감각 저하 ③새로 생긴 배뇨 지연·잔뇨감 ④양측 다발성 근력·반사 결손. 환자는 소변과 회음부 증상을 먼저 말하지 않았다. 견인을 원하는 말만 듣고 묻지 않으면 놓친다.',
    treatments: [
      T('t1', '응급실 즉시 의뢰 (말총증후군 의심, 응급 MRI 요청)', 'A', true, '지체할 수 없는 응급이다. 보호자와 함께 바로 이동시키고, 스스로 운전하지 않게 한다.', { proto: 'referral', best: { to: 'er', reason: 'redflag', timing: 'now', pt_plan: 'hold' }, ok: { to: ['neuro'] }, tip: '"며칠 안에 진료 예약"이 아니라 지금 바로 보낸다. 물리치료는 보류하고 도착을 확인한다.' }),
      T('t2', '의뢰서에 신경학적 소견과 시작 시각 기록·전화 인계', 'B', true, '증상 시작 시각, 안장 감각, 배뇨 변화, 양측 근력·반사를 적어 넘기면 응급실의 판단이 빨라진다.', { proto: 'referral', best: { to: 'er', reason: 'imaging', timing: 'now', pt_plan: 'hold' }, ok: { to: ['neuro', 'ortho'], reason: ['redflag'] }, tip: '구두 설명만 들려 보내지 않는다. 언제부터 무엇이 달라졌는지 시간 순서로 적는다.' }),
      T('t3', '환자에게 응급성 설명 (왜 견인을 하면 안 되는지)', 'B', true, '환자는 견인을 받고 일하러 가려 한다. 겁주지 않되 방광·성기능·다리 힘이 영구히 손상될 수 있다고 분명히 말한다.', EDU_SAFETY('"괜찮을 수도 있지만 오늘 확인하지 않으면 되돌릴 수 없는 문제가 될 수 있습니다"처럼 분명하게 말하고 글로도 적어 준다.')),
      T('t4', '허리 기계적 견인 (환자가 원하는 치료)', 'X', false, '금기. 검사와 수술을 늦추고 신경 압박을 악화시킬 수 있다.'),
      T('t5', '허리 도수교정 (고속 저진폭 추력)', 'X', false, '말총신경 침범은 추력 교정의 절대 금기다.'),
      T('t6', 'McKenzie 반복 폄 운동', 'X', false, '진행성 신경 결손에서는 반복운동 치료를 하지 않는다.'),
      T('t7', '온열·전기치료 후 이틀 뒤 재평가', 'X', false, '통증만 덜어 주고 돌려보내는 것이 가장 위험한 실수다.'),
      T('t8', '비응급 외래 예약 (1~2주 뒤)', 'X', false, '늦다. 배뇨 이상이 생긴 지 하루 이내인 지금이 신경을 살릴 수 있는 시간이다.'),
      T('t9', '몸통 안정화 운동 시작', 'X', false, '지금은 운동의 적응증이 아니다. 수술 여부가 정해지고 상태가 안정된 뒤 다시 평가한다.'),
      T('t10', '좌골신경 가동술', 'X', false, '압박된 신경을 당기는 기법이다. 금기에 해당한다.'),
      T('t11', '허리 보조대 처방 후 귀가', 'X', false, '원인을 해결하지 못하고 의뢰만 늦춘다.'),
      T('t12', '진통제를 더 먹고 쉬도록 안내', 'X', false, '경과를 지켜볼 상황이 아니다.'),
    ],
    cpgRef: 'International Framework for Red Flags for Potential Serious Spinal Pathologies (IFOMPT · JOSPT 2020)',
  });

  // ── p30. 깊은정맥혈전증 의심 (당일 의뢰) ────────────────────
  PID = 'p30';
  add({
    id: 'p30', name: '마성훈', age: 58, sex: '남', job: '고속버스 기사', side: 'L',
    chiefComplaint: '깁스 풀고 종아리가 뭉쳤는지 붓고 아파요',
    region: 'calf',
    colors: { blanket: 0xd5e0cf, skin: 0xdfae86, hair: 0x5a554f },
    persona: `[인적사항] 마성훈, 58세 남성, 고속버스 기사. 키 172 cm, 체중 91 kg.
[주호소] 왼쪽 종아리 통증과 부기.
[현병력] 왼쪽 발목 골절로 5주 동안 깁스를 했고 6일 전에 풀었다. 사흘 전부터 종아리가 붓고 당긴다. 본인은 "오래 안 써서 근육이 뭉친 것"이라고 생각해 마사지를 받으러 왔다.
[통증] 가만히 있어도 4점, 걸으면 5점. 다리를 올리면 조금 낫다.
[증상] 왼쪽 종아리가 눈에 띄게 굵고 따뜻하다. 다친 적이나 삐끗한 적은 없다.
[호흡] 숨이 차거나 가슴이 아픈 적은 없다. 피 섞인 가래도 없다.
[과거력] 고지혈증. 4년 전 대장암 수술 후 완치 판정. 형이 다리 혈전으로 입원한 적이 있다(물어야 말함).
[약] 고지혈증약. 혈전 예방약은 먹지 않았다.
[기대] 종아리를 세게 주물러 달라고 한다. 다음 주 업무에 복귀해야 한다.
[성격·말투] 넉살 좋고 대수롭지 않게 여기는 존댓말.`,
    extra: {
      nrs: '가만있어도 4점, 걸으면 5점쯤이요.', quality: '묵직하고 꽉 찬 느낌이에요. 쥐난 것처럼 당겨요.', goal: '다음 주에 운전 나가야 돼요. 좀 세게 주물러 주세요.', concern: '근육 뭉친 거니까 별건 아니겠죠?', easing: '다리를 올려 두면 조금 나아요.', trauma: '깁스 풀고 삐끗하거나 부딪힌 적은 없어요.',
      radiating: '저린 건 없어요.', work: '고속버스를 몰아요. 한번 나가면 네 시간씩 앉아 있죠.', sleep: '밤에도 묵직해서 뒤척여요.', course: '사흘 전보다 더 부은 것 같아요.',
    },
    keyHistory: [
      H('onset', '시작 (사흘 전, 외상 없이)', '사흘 전부터요. 삐끗한 것도 없는데 붓고 당기기 시작했어요.', ['언제', '시작']),
      H('immobil', '최근 고정·부동 (5주 깁스, 6일 전 제거 — 위험요인)', '발목이 부러져서 5주 동안 깁스하고 6일 전에 풀었어요.', ['깁스', '골절', '수술'], { re: [/깁스|고정|골절|수술|입원|누워|최근에?\s*(다치|무슨)/], q: '최근에 깁스나 수술, 오래 누워 지낸 일이 있으셨어요?', why: '최근의 고정·수술은 깊은정맥혈전증의 대표적 위험요인입니다.' }),
      H('swelling', '한쪽 부종·온감 (왼쪽만)', '왼쪽만 부었어요. 만지면 좀 뜨끈해요. 양말 자국도 깊게 나고요.', ['붓', '부었']),
      H('pe', '폐색전 증상 (호흡곤란·흉통 없음)', '숨찬 건 없어요. 가슴도 괜찮고요.', ['숨', '가슴'], { re: [/숨|호흡|가슴|기침|객혈/], q: '숨이 차거나 가슴이 아프거나, 기침에 피가 섞인 적은 없으세요?', why: '있다면 폐색전증을 의심해 즉시 119를 불러야 합니다.' }),
      H('cancer', '암·혈전 병력 (4년 전 대장암, 본인 혈전 없음)', '4년 전에 대장암 수술을 했는데 완치됐어요. 제가 혈전 있었던 적은 없고요.', ['암', '혈전'], { re: [/암(은|이|을|\s|수술)|혈전|지병|병력|앓/], q: '암이나 혈전을 앓으신 적이 있으세요?', why: '현재의 암과 이전 혈전은 Wells 점수에 들어가는 항목입니다.' }),
      H('family', '가족력 (형 — 다리 혈전)', '아, 형이 다리에 피가 굳어서 입원한 적이 있어요.', ['가족', '형제']),
      H('meds', '복용약 (항응고제 없음)', '고지혈증약만 먹어요. 피 안 굳는 약은 안 먹었어요.', ['약']),
      H('aggravating', '통증 양상 (안정 시에도 지속)', '걸으면 더하지만 가만히 있어도 묵직해요. 움직여서 풀리는 느낌은 아니에요.', ['언제 아프']),
    ],
    requiredExams: ['wells', 'calf_girth', 'calf_palpation', 'pitting', 'vital', 'distal_pulse', 'pe_screen'],
    relatedExams: ['calf_skin', 'thompson_c', 'obs_swelling', 'pain_scale', 'obs_gait', 'l_screen_c'],
    examResults: {
      obs_posture: '왼쪽 무릎을 살짝 굽히고 섬.', obs_gait: '왼쪽 디딤기가 짧은 통증 보행.', obs_swelling: '**왼쪽 종아리 전체가 붓고 피부가 붉고 팽팽함.**', vital: '혈압 136/84, **맥박 92회/분, 호흡 16회/분, 산소포화도 97%**, 체온 37.1℃. 폐색전을 시사하는 이상 없음.', pain_scale: '안정 4/10, 보행 5/10.',
      wells: '**Wells 점수 4점 — 최근 다리 고정 +1, 깊은정맥 주행 압통 +1, 종아리 둘레 차 3 cm 초과 +1, 함요부종 +1.** 2점 이상이므로 "가능성 높음"에 해당. (4년 전 완치된 암은 6개월 이내 치료가 아니므로 점수에 넣지 않는다.)', calf_girth: '**정강뼈거친면 10 cm 아래 둘레 좌 41.5 cm / 우 37.0 cm — 4.5 cm 차이.**', calf_palpation: '**종아리 뒤 깊은정맥 주행을 따라 압통.** 근육 결손이나 국소 유발점은 없음. 확인을 위해 세게 누르거나 반복하지 않는다.', pitting: '**왼쪽만 함요부종 2+.** 오른쪽 없음.', calf_skin: '왼쪽 피부 온도 상승. 상처·물집·봉와직염을 시사하는 뚜렷한 경계는 없음.', distal_pulse: '발등동맥·뒤정강동맥 맥박 양쪽 정상, 모세혈관 재충전 2초 — 동맥 폐쇄·구획증후군 소견 없음.', thompson_c: '음성 — 발꿈치힘줄 연속성 정상.', homans: '통증 있음. **그러나 Homans 징후는 정확도가 낮아 진단이나 배제에 쓰지 않는다.**', a_rom_c: '발등굽힘 5°(고정 후 제한). 끝범위 신장은 하지 않음.', pe_screen: '호흡곤란·가슴막 통증·객혈·실신 없음. 이 증상이 생기면 즉시 119.', l_screen_c: '허리 움직임과 무관, SLR 음성, 신경학적 정상.',
    },
    diagnosisOptions: DX(['깊은정맥혈전증 의심 (deep vein thrombosis)', '장딴지근 손상 (tennis leg)', '깁스 후 단순 근육 단축·위축', '오금 낭종(베이커 낭종) 파열', '봉와직염', '구획증후군', '발꿈치힘줄 파열', '허리뼈 신경뿌리병증 S1', '말초동맥질환 (간헐적 파행)', '복합부위통증증후군', '림프부종', '심부전에 의한 부종', '얕은정맥 혈전정맥염']),
    correctDx: 'dx1', partialDx: [], correctStage: 'acute', partialStage: [],
    stageNote: '사흘 전에 새로 생긴 급성 증상이다. 골절에서 6주가 지났다는 사실에 끌려 "회복기 근육통"으로 읽으면 안 된다.',
    correctIrritability: 'moderate', partialIrritability: ['high'],
    irritabilityNote: '안정 시 4점, 보행 시 5점. 움직여도 풀리지 않고 가만히 있어도 이어지는 점이 근육통과 다르다.',
    correctTriage: 'hold', partialTriage: [],
    triageNote: '**당일 의료기관에 의뢰해 혈관 초음파를 받게 한다.** Wells 점수 2점 이상이면 가능성이 높은 군이다. 항응고 치료 여부가 정해지기 전에는 종아리 마사지·압박·운동을 하지 않는다. 호흡곤란이나 가슴 통증이 생기면 바로 119를 부른다.',
    dxExplanation: '깊은정맥혈전증 의심이 정답. 근거: ①5주 고정 뒤 6일 ②외상 없이 사흘 전부터 한쪽만 부음 ③둘레 차 4.5 cm와 함요부종 ④깊은정맥 주행 압통 → **Wells 4점**. 근육 손상이라면 다친 순간과 국소 결손이 있어야 하고, 단순 위축이라면 종아리가 굵어지지 않고 가늘어진다. 오금 낭종 파열도 비슷하게 보이므로 초음파로 가려야 한다.',
    treatments: [
      T('t1', '당일 의료기관 의뢰 (혈관 초음파·D-dimer 평가)', 'A', true, '정맥혈전색전증 물리치료 지침(2022): 가능성이 높으면 의학적 검사를 권하고 결과가 나올 때까지 기다린다. 가능성이 높은 환자는 D-dimer가 음성이어도 그것만으로 배제하지 않고 초음파로 확인한다.', { proto: 'referral', best: { to: 'er', reason: 'redflag', timing: 'now', pt_plan: 'hold' }, ok: { to: ['internal'], reason: ['imaging'] }, tip: '오늘 안에 검사를 받게 한다. Wells 점수와 둘레 차를 의뢰서에 적는다.' }),
      T('t2', '폐색전 경고 증상과 이동 방법 교육', 'A', true, '호흡곤란·가슴 통증·실신·객혈이 생기면 즉시 119를 부르게 한다. 직접 장거리 운전을 하지 않도록 한다.', EDU_SAFETY('겁을 주기보다 "이런 증상이 생기면 바로 119"라는 행동 기준을 글로 준다. 가족에게도 알린다.')),
      T('t3', '항응고 치료 시작·안정 확인 후 조기 보행 재개 계획', 'A', true, '정맥혈전색전증 물리치료 지침(2022): 항응고제가 치료 용량에 이르면 침상 안정이 아니라 걷기를 시작한다(A). 지금은 계획만 세우고 의료진 확인 뒤 시행한다.', { proto: 'gait_train', best: { task: 'gait', assist: 'aid', load: 'fwb', volume: 'v10min', sched: 'daily' }, ok: { assist: ['independent'], load: ['pwb'], volume: ['distance'], sched: ['w35'] }, tip: '**오늘 시행하는 처방이 아니다.** 진단과 항응고 치료가 확인된 뒤의 계획이다. 오래 누워 있게 하지 않는 것이 요점이다.' }),
      T('t4', '종아리 심부조직 마사지 (환자가 원하는 치료)', 'X', false, '금기. 혈전이 떨어져 폐색전증을 일으킬 수 있다.'),
      T('t5', '간헐적 공기압박 치료', 'X', false, '정맥혈전색전증 물리치료 지침(2022): 새로 진단된 다리 깊은정맥혈전증에 기계적 압박을 통상적으로 권하지 않는다(B). 진단도 받기 전인 지금은 하지 않는다.'),
      T('t6', '온열치료·초음파', 'X', false, '혈전이 의심되는 부위의 온열과 치료용 초음파는 금기다.'),
      T('t7', '장딴지 스트레칭·발목 가동술', 'X', false, '혈전을 배제하기 전에는 해당 다리를 신장하거나 조작하지 않는다.'),
      T('t8', '뒤꿈치 들기 강화운동', 'X', false, '진단 전에 시작할 운동이 아니다.'),
      T('t9', '전기자극 (종아리 근수축)', 'X', false, '혈전 의심 부위의 근수축 전기자극은 금기다.'),
      T('t10', 'Homans 징후 음성이면 치료 진행', 'X', false, '정확도가 낮아 배제에 쓸 수 없다. Wells 점수와 영상으로 판단한다.'),
      T('t11', '얼음찜질 후 3일 뒤 재방문', 'X', false, '기다리는 동안 폐색전증이 생길 수 있다.'),
      T('t12', '침상에서 다리 올리고 1주 절대 안정', 'X', false, '의뢰를 대신할 수 없고, 진단된 뒤에도 장기 침상 안정은 권하지 않는다.'),
    ],
    cpgRef: 'Role of Physical Therapists in the Management of Individuals at Risk for or Diagnosed With Venous Thromboembolism (APTA CPG 2022)',
  });

  // ── p31. 퇴행성 목척수병증 (조속한 의뢰) ────────────────────
  PID = 'p31';
  add({
    id: 'p31', name: '엄기철', age: 66, sex: '남', job: '은퇴 (전 목수)', side: 'B',
    chiefComplaint: '목이 뻣뻣하고 요즘 젓가락질이 서툴러졌어요',
    region: 'cervical',
    colors: { blanket: 0xd8dce6, skin: 0xe0b189, hair: 0x8d8883 },
    persona: `[인적사항] 엄기철, 66세 남성, 은퇴한 목수.
[주호소] 목이 뻣뻣하고 양손이 둔하다. 본인은 "나이 탓"으로 여기고 목 치료만 받으러 왔다.
[현병력] 목은 10년 전부터 뻣뻣했다. **8개월 전부터 젓가락질과 단추 끼우기가 서툴러졌고, 3개월 전부터 걸을 때 다리가 뻣뻣하고 휘청거린다. 최근 한 달 사이 더 심해졌다.**
[통증] 목 통증은 3점으로 심하지 않다. 고개를 숙이면 등을 타고 전기가 흐르는 느낌이 난다.
[배뇨] 소변이 급해졌다. 밤에 세 번 깬다. 전립샘 때문이라고 생각한다.
[낙상] 두 달 사이 두 번 넘어질 뻔했다.
[적신호 기타] 열·체중감소·암 병력 없음. 최근 목을 다친 적 없음.
[과거력] 당뇨 없음. 고혈압 약 복용.
[기대] 예전에 받은 "목 우두둑" 교정을 다시 받고 싶어 한다.
[성격·말투] 점잖고 느린 존댓말. 손과 다리 문제를 목과 연결하지 못해 묻지 않으면 따로 말하지 않는다.`,
    extra: {
      nrs: '목은 3점쯤입니다. 아픈 건 심하지 않아요.', quality: '아프다기보다 뻣뻣하고 손이 둔해요.', meds: '혈압약 먹습니다.', comorbid: '고혈압이 있습니다. 당뇨는 없고요.', goal: '목 좀 시원해졌으면 합니다. 예전처럼 우두둑 맞춰 주시면 좋겠어요.', concern: '나이 들어서 그런 거겠지요?', easing: '누우면 목은 편합니다.',
      trauma: '최근에 다친 적은 없습니다.', headache: '두통은 없습니다.', location: '목 뒤하고 양쪽 어깨가 뻣뻣하고, 손은 양쪽 다 둔합니다.',
    },
    keyHistory: [
      H('onset', '경과 (목은 10년, 손은 8개월, 걸음은 3개월)', '목은 10년 됐고, 손이 둔해진 건 8개월쯤, 걸음이 이상한 건 석 달쯤 됐습니다.', ['언제', '시작']),
      H('hand', '손 기민성 저하 (젓가락·단추 — 핵심 단서)', '젓가락질이 서툴고 단추 끼우는 데 한참 걸립니다. 글씨도 삐뚤어졌고요.', ['손', '젓가락'], { re: [/손(이|을|은|도|놀림|가락|에)|젓가락|단추|글씨/], q: '젓가락질이나 단추 끼우기가 전보다 서툴러지지 않으셨어요?', why: '양손의 기민성 저하는 목척수병증의 이른 신호입니다.' }),
      H('gait', '보행·균형 변화 (뻣뻣하고 휘청거림)', '다리가 뻣뻣하고 휘청거립니다. 두 달 사이 두 번 넘어질 뻔했어요.', ['걸음', '걷', '넘어'], { re: [/걷|걸음|걸을|보행|균형|휘청|넘어/], q: '걸을 때 휘청거리거나 다리가 뻣뻣한 느낌은 없으세요?', why: '목 증상과 함께 나타나는 보행 이상은 척수 압박을 시사합니다.' }),
      H('bladder', '배뇨 변화 (절박뇨·야간뇨)', '소변이 급해졌습니다. 밤에도 세 번은 깨고요. 전립샘 때문인가 했지요.', ['소변', '배뇨'], { re: [/소변|대소변|배뇨|화장실|오줌/], q: '소변이 급해지거나 참기 어려워진 변화는 없으세요?', why: '척수 압박에 의한 방광 증상일 수 있습니다.' }),
      H('lhermitte', '고개 숙일 때 전기 느낌 (Lhermitte)', '고개를 푹 숙이면 등줄기로 전기가 찌릿 흐릅니다.', ['전기', '숙이'], { re: [/전기|찌릿|숙이|숙일/], q: '고개를 숙일 때 등이나 팔다리로 전기가 흐르는 느낌이 있으세요?', why: 'Lhermitte 징후는 척수 자극을 뜻합니다.' }),
      H('course', '진행 여부 (최근 한 달 악화)', '최근 한 달 사이에 확실히 더해졌습니다.', ['점점', '심해']),
      H('redflag', '기타 적신호 (열·체중감소·암·외상 없음)', '열나거나 살 빠진 건 없습니다. 암도 없고 다친 적도 없어요.', ['열', '체중', '암'], { re: [/열(이|은|도|나)|체중|살이?\s*빠|암(은|이|\s)|발열/] }),
      H('prior_tx', '이전 치료 (목 추력교정 — 다시 요구)', '몇 년 전에 목을 우두둑 맞추는 걸 받았는데 시원했어요. 그걸 또 받고 싶습니다.', ['치료', '교정']),
    ],
    requiredExams: ['c_umn', 'c_hand', 'c_neuro', 'obs_gait', 'c_arom', 'spurling', 'vital'],
    relatedExams: ['c_palpation', 'ndi', 'pain_scale', 'obs_posture', 'w_screen_c'],
    examResults: {
      obs_posture: '머리가 앞으로 나오고 목뼈 앞굽음이 줄어듦. 손 내재근이 얇아져 보임.', obs_gait: '**넓은 지지면의 뻣뻣한(경직성) 보행. 일자 걷기 불가**, 10 m 보행 14초.', obs_swelling: '특이소견 없음.', vital: '혈압 136/82, 맥박 70회/분, 체온 36.5℃.', pain_scale: '목 3/10. 통증은 가볍고 기능 저하가 주된 문제다.',
      c_arom: '폄 25°(제한), 돌림 우 45°/좌 42°. 굽힘 끝에서 등줄기로 전기가 흐르는 느낌(**Lhermitte 양성**).', c_prom: '척수 침범이 의심되어 끝범위 수동검사는 하지 않음.', c_seg_mob: '척수 침범 의심으로 시행하지 않음.', c_palpation: '목 주변 근육의 전반적 긴장, 국소 압통은 가벼움.', spurling: '음성 — 한쪽 신경뿌리 증상이 아님.', distraction: '척수 침범 의심으로 시행하지 않음.', ultt: '양쪽 비특이적 당김. 의미 있는 재현 없음.',
      c_neuro: '**양손 뼈사이근 4/5, 양쪽 손가락 감각 둔화. 팔은 위팔두갈래근 반사 저하, 다리는 무릎·발꿈치힘줄 반사 항진(3+)** — 병변 높이에서는 아래, 그 밑에서는 위운동신경세포 징후.', c_umn: '**Hoffmann 양쪽 양성, Babinski 오른쪽 양성, 발목 간대성경련 4회, 거꾸로 노쪽반사 양성.**', c_hand: '**10초 쥐었다 펴기 우 13회·좌 12회 (정상 20회 이상).** 새끼손가락이 벌어져 유지하지 못함(finger escape 양성).', cfrt: '척수 침범 의심으로 시행하지 않음.', ccft: '시행하지 않음 — 의뢰가 우선.', nfme: '시행하지 않음 — 의뢰가 우선.', hit6: '두통 없음. 해당 없음.', ndi: 'NDI 34%. mJOA 12/18 — 중등도 척수병증 범위.', psfs_c: '젓가락질 4/10, 걷기 5/10.',
      vbi: '어지럼·복시 없음. 자세 유발검사는 하지 않음.', sharp_purser: '음성.', roos: '적응증 아님 — 시행하지 않음.', adson: '시행하지 않음.', wright: '시행하지 않음.', costoclav: '시행하지 않음.', cyriax: '시행하지 않음.', first_rib: '좌우 대칭.', supraclav: '압통 없음.', scalene_len: '가벼운 긴장. 신장 검사는 하지 않음.', breath_obs: '정상.', vasc_ue: '팔 맥박·색조 정상.', w_screen_c: 'Phalen·Tinel 양쪽 음성 — 양쪽 손목터널증후군으로 설명되지 않음.', qdash_c: 'QuickDASH 45/100.',
    },
    diagnosisOptions: DX(['퇴행성 목척수병증 의심 (degenerative cervical myelopathy)', '목뼈 신경뿌리병증 (한쪽)', '양쪽 손목터널증후군', '가동성 결핍을 동반한 목통증', '파킨슨병', '근위축성 가쪽경화증 (ALS)', '다발경화증', '당뇨병성 말초신경병증', '정상압 수두증', '비타민 B12 결핍 (아급성 연합변성)', '뇌졸중', '목인성 두통', '가슴문증후군', '척수 종양']),
    correctDx: 'dx1', partialDx: [], correctStage: 'chronic', partialStage: [],
    stageNote: '손 증상 8개월, 보행 이상 3개월로 만성이지만 **최근 한 달 사이 빠르게 진행 중**이다. 만성이라는 말이 "천천히 봐도 된다"는 뜻은 아니다.',
    correctIrritability: 'low', partialIrritability: ['moderate'],
    irritabilityNote: '통증은 3점으로 가볍고 자극성이 낮다. **통증이 적다고 덜 위험한 것이 아님**을 보여 주는 환자다.',
    correctTriage: 'hold', partialTriage: ['both'],
    triageNote: '**목 치료를 보류하고 척추 전문의에게 며칠 안에(조속히) 의뢰한다.** 국제 지침은 중등도 이상의 목척수병증에 수술적 감압을 권고한다. 급격한 악화나 새로운 배뇨장애가 생기면 응급실로 보낸다. 낙상 예방 교육을 함께 하는 "병행"도 일부 인정하지만, 목에 대한 도수치료나 견인은 어떤 경우에도 하지 않는다.',
    dxExplanation: '퇴행성 목척수병증 의심이 정답. 근거: ①양손 기민성 저하(10초 검사 13회) ②경직성·넓은 지지면 보행 ③Hoffmann·Babinski·간대성경련 등 위운동신경세포 징후 ④Lhermitte 양성 ⑤진행성 경과. 손목터널증후군은 다리 증상과 반사 항진을 설명하지 못한다. 환자는 손과 걸음 문제를 "나이 탓"으로 돌렸다. **목 통증 환자에게 손놀림과 걸음을 묻는 이유가 여기에 있다.**',
    treatments: [
      T('t1', '척추 전문의 조속 의뢰 (MRI·수술 판단)', 'A', true, '국제 목척수병증 지침(2017): 중등도·중증은 수술을 권고한다. mJOA 12점은 중등도에 해당한다.', { proto: 'referral', best: { to: 'neuro', reason: 'redflag', timing: 'now', pt_plan: 'hold' }, ok: { to: ['ortho', 'surgeon', 'er'], reason: ['imaging', 'decision'] }, tip: '위운동신경세포 징후와 mJOA 점수, 최근 악화를 의뢰서에 적는다. "물리치료를 몇 주 해 보고"가 아니다.' }),
      T('t2', '낙상 예방·보행 안전 관리', 'B', true, '넘어지면 척수 손상이 급격히 나빠질 수 있다. 지팡이, 욕실 손잡이, 밤길 조명처럼 당장 할 수 있는 것부터 한다.', { proto: 'education', best: { content: 'self_monitor', frame: 'reassure_active', method: 'verbal_written', behavior: 'goal_setting', reinforce: 'each_visit' }, ok: { content: ['ergonomic'], frame: ['biopsychosocial'], method: ['demo', 'verbal'], behavior: ['ergonomic'], reinforce: ['once'] }, tip: '목을 갑자기 젖히는 동작과 넘어질 위험이 큰 일(사다리 작업)을 피하게 한다.' }),
      T('t3', '악화 신호와 응급 기준 교육', 'B', true, '걷지 못하게 되거나 소변을 못 보거나 손 힘이 갑자기 빠지면 예약일을 기다리지 말고 응급실로 가게 한다.', EDU_SAFETY('예약일까지 지켜볼 항목(걷기·손놀림·소변)을 세 가지로 줄여 적어 준다. 가족에게도 알린다.')),
      T('t4', '목뼈 추력 도수교정 (환자가 원하는 치료)', 'X', false, '척수병증은 목뼈 추력 교정의 절대 금기다. 사지마비로 이어질 수 있다.'),
      T('t5', '목뼈 기계적 견인', 'X', false, '척수 압박이 의심될 때 견인은 금기다.'),
      T('t6', '목뼈 끝범위 가동술·강한 스트레칭', 'X', false, '좁아진 척추관에서 척수를 더 누를 수 있다.'),
      T('t7', '손 기민성 훈련만 하고 경과 관찰', 'X', false, '원인이 손이 아니다. 의뢰를 늦춘다.'),
      T('t8', '양쪽 손목 보조기 처방', 'X', false, '손목터널 검사가 음성이다. 잘못된 진단에서 나온 처방이다.'),
      T('t9', '팔신경 가동술 (텐셔너)', 'X', false, '척수 침범이 의심되는 상태에서 신경 긴장을 높이는 기법은 피한다.'),
      T('t10', '4~6주 보존적 치료 후 호전 없으면 의뢰', 'X', false, '진행 중인 중등도 척수병증에서 기다리는 것은 회복 기회를 줄인다.'),
      T('t11', '온열·전기치료로 목 긴장 완화', 'X', false, '증상을 가려 의뢰를 늦춘다.'),
      T('t12', '고강도 목 저항운동', 'X', false, '척수가 압박된 상태에서 적응증이 아니다. 전문의 판단 뒤 다시 계획한다.'),
    ],
    cpgRef: 'A Clinical Practice Guideline for the Management of Patients With Degenerative Cervical Myelopathy (Global Spine Journal 2017)',
  });

  // ── p32. 볼기근 힘줄병증 (큰돌기통증증후군) ─────────────────
  PID = 'p32';
  add({
    id: 'p32', name: '채영숙', age: 57, sex: '여', job: '유치원 조리사', side: 'R',
    chiefComplaint: '엉덩이 옆이 아파서 옆으로 누워 잘 수가 없어요',
    region: 'hip',
    colors: { blanket: 0xe9e0c8, skin: 0xeec49f, hair: 0x4b3a30 },
    persona: `[인적사항] 채영숙, 57세 여성, 유치원 조리사. 폐경 후 5년.
[주호소] 오른쪽 엉덩이 옆(큰돌기) 통증.
[현병력] 6개월 전 건강을 위해 언덕길 걷기를 하루 2시간씩 시작한 뒤 서서히 아파졌다. 넘어진 적 없음.
[통증] 옆으로 누우면 6점, 계단 오를 때 5점, 한 다리로 서서 바지 입을 때 5점. 가만히 있으면 1점.
[생활] 다리를 꼬고 앉고, 서 있을 때 한쪽 골반에 기대는 버릇이 있다. 유튜브를 보고 엉덩이 옆 스트레칭을 매일 세게 한다. 하고 나면 더 아프다.
[적신호] 샅고랑 통증·발열·야간 식은땀 없음. 다리 저림 없음. 허리 통증은 가끔 뻐근한 정도.
[과거력] 체중 68 kg(키 157 cm). 갑상샘 이상 없음.
[치료력] 정형외과에서 "점액낭염"이라며 주사 한 번 맞고 두 달 괜찮았다가 다시 아프다.
[목표] 옆으로 누워 푹 자는 것, 언덕길 산책을 다시 하는 것.
[성격·말투] 솔직하고 정감 있는 존댓말.`,
    extra: {
      nrs: '옆으로 누우면 6점, 계단은 5점이요. 가만있으면 1점.', quality: '욱신거리고 뜨끔해요.', meds: '먹는 약은 없어요.', comorbid: '다른 병은 없어요. 살이 좀 쪘죠.', goal: '옆으로 누워서 푹 자고 싶어요. 산책도 다시 하고요.', concern: '점액낭염이라는데 평생 주사 맞아야 하나 싶어요.', easing: '똑바로 누우면 좀 나아요.',
      trauma: '넘어진 적은 없어요.', work: '유치원에서 밥해요. 종일 서 있죠.', course: '주사 맞고 괜찮다가 다시 아파졌어요.',
    },
    keyHistory: [
      H('onset', '발병 (6개월 전, 언덕 걷기 시작 뒤)', '여섯 달 전에 건강해지려고 언덕길을 하루 두 시간씩 걸었는데, 그 뒤로 슬슬 아파졌어요.', ['언제', '시작']),
      H('location', '통증 위치 (엉덩이 옆 큰돌기, 샅고랑 아님)', '엉덩이 옆 툭 튀어나온 뼈요. 허벅지 바깥으로도 좀 내려가요. 사타구니는 안 아파요.', ['어디', '위치']),
      H('nightpain', '야간통 (아픈 쪽으로 누울 때)', '오른쪽으로 누우면 아파서 깨요. 왼쪽으로 누워도 다리가 앞으로 떨어지면 아프고요.', ['밤', '잠']),
      H('aggravating', '악화 요인 (계단·한 다리 서기)', '계단 오를 때, 한 다리로 서서 바지 입을 때 뜨끔해요.', ['언제 아프', '동작']),
      H('posture', '자세 습관 (다리 꼬기·골반 기대기)', '다리 꼬고 앉고, 설 때는 한쪽에 기대서 서요. 버릇이에요.', ['자세', '습관'], { re: [/자세|습관|버릇|꼬고|앉을\s*때|서\s*있을/], q: '다리를 꼬거나 한쪽으로 기대서 서는 습관이 있으세요?', why: '엉덩관절 모음 자세는 힘줄을 큰돌기에 눌러 증상을 유지시킵니다.' }),
      H('selfstretch', '자가 스트레칭 (엉덩이 옆 신장 — 악화 요인)', '유튜브 보고 엉덩이 옆을 쭉 늘리는 걸 매일 해요. 근데 하고 나면 더 아파요.', ['스트레칭', '운동'], { re: [/스트레칭|운동|집에서|혼자|유튜브/], q: '집에서 따로 하고 계신 운동이나 스트레칭이 있으세요?', why: '좋은 뜻으로 하는 스트레칭이 힘줄을 압박해 통증을 키우는 경우가 많습니다.' }),
      H('prior_tx', '이전 치료 (주사 후 두 달 호전, 재발)', '점액낭염이라고 주사를 한 번 맞았어요. 두 달은 괜찮았는데 다시 아파요.', ['주사', '치료']),
      H('radiating', '저림·허리 증상 (없음)', '저린 건 없어요. 허리는 가끔 뻐근한 정도고요.', ['저림', '허리'], { re: [/저리|저림|허리|뻗|감각/] }),
    ],
    requiredExams: ['h_palpation', 'trendelenburg', 'h_mmt', 'faber', 'h_prom', 'l_screen_h', 'h_balance'],
    relatedExams: ['h_arom', 'fadir', 'scour', 'obs_posture', 'obs_gait', 'harris', 'h_perf', 'pain_scale'],
    examResults: {
      obs_posture: '**오른쪽 골반에 기대어 서는 자세(엉덩관절 모음).** 앉을 때 다리를 꼼.', obs_gait: '오른쪽 디딤기에 반대쪽 골반이 가볍게 떨어짐.', obs_swelling: '부종·열감 없음.', vital: '혈압 126/80, 맥박 74회/분. 체질량지수 27.6.', pain_scale: '환측으로 누울 때 6/10, 계단 5/10, 안정 1/10.',
      h_arom: '벌림 35°(끝에서 통증), 굽힘·돌림 정상.', h_prom: '굽힘 120°, 안쪽돌림 35°로 **거의 정상** — 골관절염 제한 양상 아님. 모음 끝범위에서 가쪽 통증.', h_mmt: '**벌림근 3+/5(통증 재현)**, 폄근 4/5, 가쪽돌림근 4-/5.', h_palpation: '**큰돌기 압통 뚜렷 — 평소 통증 재현.** 샅고랑 압통 없음.', trendelenburg: '**30초 한발서기에서 12초에 큰돌기 통증 5/10 재현**, 골반이 떨어짐.', faber: '**엉덩이 옆 통증 재현** (샅고랑 통증 아님).', fadir: '모음을 더할 때 엉덩이 옆 통증. 샅고랑 통증 없음.', scour: '음성.', thomas: '음성.', dial_test: '음성.', beighton: '1/9.', l_screen_h: '허리 움직임으로 증상 변화 없음. SLR 음성, 신경학적 정상.', six_mwt: '455 m, 끝날 무렵 통증 4/10.', h_perf: '30초 의자 일어서기 11회, 계단 오르기에서 통증 5/10.', h_balance: '한발서기 우 12초(통증)/좌 30초.', harris: 'VISA-G 51/100, HOOS 통증 58.',
    },
    diagnosisOptions: DX(['볼기근 힘줄병증 (큰돌기통증증후군, gluteal tendinopathy)', '엉덩관절 골관절염', '큰돌기 윤활주머니염 단독', '허리뼈 신경뿌리병증 L5', '넙다리뼈목 피로골절', '넙다리비구충돌증후군', '깊은볼기증후군', '엉치엉덩관절 장애', '넙다리신경 가쪽피부가지 포착 (넙다리감각이상증)', '무혈성 괴사', '발음성 엉덩관절 (바깥쪽)', '전이성 골종양', '볼기근 힘줄 완전 파열']),
    correctDx: 'dx1', partialDx: ['dx3'], correctStage: 'chronic', partialStage: [],
    stageNote: '6개월째 이어지는 만성 힘줄병증이다. 주사로 두 달 좋아졌다가 재발한 것은 부하 문제가 그대로이기 때문이다.',
    correctIrritability: 'moderate', partialIrritability: [],
    irritabilityNote: '눕는 자세에서 6점으로 수면을 방해하지만 자세를 바꾸면 가라앉고 안정 시 1점이다. 중간으로 본다.',
    dxExplanation: '볼기근 힘줄병증(큰돌기통증증후군)이 정답. 근거: ①큰돌기 압통에서 평소 통증 재현 ②30초 한발서기에서 가쪽 통증 ③저항 벌림에서 통증과 약화 ④엉덩관절 가동범위 정상 → 골관절염 배제. "점액낭염"으로 들었지만 주된 문제는 대개 힘줄이다. **힘줄은 엉덩관절 모음 자세에서 큰돌기에 눌리므로, 다리 꼬기·기대서기와 엉덩이 옆 스트레칭이 통증을 유지시킨다.**',
    treatments: [
      T('t1', '힘줄 압박 자세 줄이기 — 부하 관리 교육', 'A', true, 'LEAP 무작위시험(BMJ 2018): 교육과 운동이 8주에 주사와 경과관찰보다 우수했다. 교육의 핵심은 모음 자세를 줄이는 것이다.', { proto: 'education', best: { content: 'load_mgmt', frame: 'reassure_active', method: 'demo', behavior: 'load_mgmt', reinforce: 'each_visit' }, ok: { content: ['ergonomic', 'prognosis'], frame: ['biopsychosocial'], method: ['verbal_written'], behavior: ['ergonomic', 'goal_setting'] }, tip: '다리 꼬지 않기, 한쪽에 기대서지 않기, 옆으로 잘 때 무릎 사이에 베개 끼우기. 지금 하는 엉덩이 옆 스트레칭은 멈추게 한다.' }),
      T('t2', '엉덩관절 벌림근 점진적 부하 운동', 'A', true, 'LEAP 무작위시험의 운동 요소. 벌림근 3+/5가 핵심 결손이다.', { proto: 'strength', best: { target: 'abd', mode: 'isometric', load: 'l40', volume: 'iso10', rest: 'r60', sched: 'daily', progress: 'pain_rule' }, ok: { target: ['glute_max'], mode: ['closed_chain', 'isotonic'], load: ['bw', 'l60', 'rpe'], volume: ['v3x10', 'v3x15'], sched: ['w23', 'w35'], progress: ['rep_rule'] }, tip: '모음되지 않은 자세의 낮은 강도 등척성으로 시작해 서서 하는 체중부하 벌림으로 올린다. 운동 중 통증 5점 이하, 밤 통증이 늘지 않는 선을 지킨다.' }),
      T('t3', '골반 조절 동작 재교육 (한 다리 지지·계단)', 'A', true, 'LEAP 프로그램의 기능 재훈련 요소. 골반이 떨어지면 힘줄이 눌린다.', { proto: 'motor_control', best: { target: 'abd', feedback: 'mirror', intensity: 'mid', volume: 'h10x10', progress: 'to_function', sched: 'daily' }, ok: { target: ['trunk', 'glute_max'], feedback: ['tactile', 'verbal'], intensity: ['low'], volume: ['h5x10x3'], sched: ['w35'] }, tip: '두 다리 스쿼트 → 엇갈려 서기 → 한 다리 → 계단 순으로 거울을 보며 골반을 수평으로 유지한다.' }),
      T('t4', '걷기 부하 재계획 (평지 → 언덕 단계적 복귀)', 'B', true, '하루 2시간 언덕 걷기로 갑자기 늘어난 부하가 원인이다. 멈추지 말고 양을 다시 짠다.', { proto: 'aerobic', best: { mode: 'walk', intensity: 'i40', time: 't30', sched: 'w35' }, ok: { mode: ['bike'], intensity: ['rpe'], time: ['t10'], sched: ['w5'] }, tip: '평지 30분에서 시작해 밤 통증이 늘지 않으면 주당 10~20%씩 늘리고 언덕은 마지막에 넣는다.' }),
      T('t5', '엉덩이 옆·엉덩정강띠 강한 스트레칭', 'X', false, '힘줄을 큰돌기에 눌러 증상을 악화시킨다. 환자가 이미 하고 나서 더 아프다고 말했다.'),
      T('t6', '스테로이드 주사 반복 의뢰', 'X', false, 'LEAP 시험에서 한 번의 주사도 8주에는 경과관찰보다 나았다. 그러나 전반적 호전은 8주와 52주 모두 교육·운동이 더 높았고, 52주의 통증 강도는 두 군이 비슷했다. 이미 재발을 겪었다.'),
      T('t7', '아무 치료 없이 경과 관찰', 'X', false, 'LEAP 시험에서 경과관찰군의 결과가 가장 나빴다.'),
      T('t8', '큰돌기 위 깊은 마찰 마사지', 'X', false, '이미 압박에 민감한 힘줄을 더 누른다.'),
      T('t9', '환측으로 누워 조개운동 고강도 반복', 'X', false, '아픈 쪽을 깔고 누우면 큰돌기가 직접 눌린다. 자세부터 맞지 않는다.'),
      T('t10', '4주 침상 안정과 보행 금지', 'X', false, '힘줄은 쉬게 하면 약해진다. 조절된 부하가 필요하다.'),
      T('t11', '윤활주머니 절제술 의뢰', 'X', false, '보존적 치료를 제대로 해 보지 않았다.'),
      T('t12', '허리 견인', 'X', false, '허리 선별검사가 음성이다.'),
      T('t13', '치료용 초음파 단독', 'X', false, '볼기근 힘줄병증에서 효과를 뒷받침할 근거가 부족하다.'),
    ],
    cpgRef: '확립된 CPG 없음 — Education plus Exercise vs Corticosteroid Injection vs Wait and See for Gluteal Tendinopathy (LEAP RCT, BMJ 2018)',
  });
}());
