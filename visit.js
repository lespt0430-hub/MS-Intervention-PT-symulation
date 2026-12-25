// visit.js — 실제 진료처럼 앞뒤를 잇는 짧은 단계들
// ─────────────────────────────────────────────────────────────
//   ① 문진 앞   : 진료 전 차트 한 장
//   ④ 치료계획 위: 환자와 정하는 목표(하나 고르기) · 설명과 동의(하나 고르기)
//   ⑤ 처방 아래 : 네 줄짜리 SOAP 기록
// 모두 50점 채점에 들어가지 않는다. 비워 두어도 제출되고, 결과 화면에 풀이만 나온다.

const VISIT = {};

// 환자마다 [알맞은 목표, 이 환자에게 맞지 않는 목표]. 막연한 목표는 VAGUE 에서 돌려 쓴다.
VISIT.GOALS = {
  p1: ['2주 안에 운전 중 고개를 돌려 옆 차선을 통증 2점 이하로 확인한다', '이번 주 안에 목을 완전히 고쳐 야근을 더 늘린다'],
  p2: ['6주 안에 왼손을 써서 머리를 감고 속옷을 잠근다', '1주 안에 왼팔을 오른팔과 똑같이 끝까지 올린다'],
  p3: ['4주 안에 밤에 저려서 깨는 횟수를 주 1회 이하로 줄인다', '보조기를 하루 차고 손 저림을 완전히 없앤다'],
  p4: ['2주 안에 양말을 혼자 신고 가벼운 상자부터 배송 일에 복귀한다', '허리가 하나도 안 아플 때까지 일을 쉰다'],
  p5: ['8주 안에 사타구니 통증 2점 이하로 전력 질주와 방향 전환을 한다', '다음 주 경기에 풀타임으로 뛴다'],
  p6: ['8주 안에 쉬지 않고 20분을 걷고 장을 보러 다녀온다', '엉덩관절 연골을 원래대로 되돌린다'],
  p7: ['6주 안에 계단을 난간 없이 통증 2점 이하로 오르내린다', '다음 주말에 무거운 배낭을 메고 정상까지 오른다'],
  p8: ['4주 안에 무릎을 완전히 펴고 부종 없이 정상 보행을 한다', '2주 뒤 팀 훈련에 그대로 합류한다'],
  p9: ['6주 안에 통증 2점 이하로 쉬지 않고 20분을 달린다', '달리기를 영구히 그만두고 수영만 한다'],
  p10: ['8주 안에 아침 첫발 통증을 2점 이하로 줄이고 30분을 이어 달린다', '아파도 참고 주 55 km 훈련을 그대로 채운다'],
  p11: ['2주 안에 절뚝거리지 않고 걷고 계단을 내려간다', '이번 주말부터 점프와 리바운드 연습을 한다'],
  p12: ['6주 안에 아침 첫발 통증을 3점 이하로 줄이고 오전 수업을 서서 마친다', '방학까지 걷기와 서 있기를 모두 피한다'],
  p13: ['6주 안에 두통 날수와 두통약 먹는 날을 절반으로 줄인다', '두통약을 매일 챙겨 먹어 강의를 버틴다'],
  p14: ['6주 안에 팔 저림을 3점 이하로 줄이고 1시간 운전을 한다', '2주 안에 수술 없이 신경 눌림을 완전히 푼다'],
  p15: ['4주 안에 다리 저림을 3점 이하로 줄이고 20분을 앉아 있는다', '다음 주부터 무거운 상자를 다시 든다'],
  p16: ['8주 안에 환자를 옮길 때 삐끗하는 일 없이 근무를 마친다', '허리를 절대 굽히지 않고 근무한다'],
  p17: ['4주 안에 보조기 없이 통증 2점 이하로 평지를 걷고 계단을 오른다', '다음 달 행사에서 상급 코스를 탄다'],
  p18: ['8주 안에 한 발로 30초 서고 접질림 없이 한 달을 근무한다', '보조기를 평생 차서 운동을 대신한다'],
  p19: ['8주 안에 한 다리 지지 동작을 빠지는 느낌 없이 해낸다', '다리를 지금보다 더 크게 찢는다'],
  p20: ['3개월 동안 보조기 착용 시간을 지키고 측만증 특이 운동을 주 3회 이상 한다', '운동만으로 휜 척추를 똑바로 편다'],
  p21: ['6주 안에 팔 저림 3점 이하로 드라이 시술 한 건을 마친다', '저림을 참고 예약 손님을 원래대로 받는다'],
  p22: ['12주 안에 뒤쪽 어깨 통증 없이 단계별 투구 프로그램을 시작한다', '2주 뒤 경기에서 전력으로 던진다'],
  p23: ['6주 안에 통증 3점 이하로 30분씩 나누어 천장 작업을 한다', '어깨가 나을 때까지 팔걸이를 하고 일을 쉰다'],
  p24: ['8주 안에 통증 2점 이하로 빵 팬을 두 손으로 옮긴다', '가게 문을 닫고 석 달을 완전히 쉰다'],
  p25: ['4주 안에 무릎을 끝까지 펴고 지팡이로 집 안을 걷는다', '2주 안에 쪼그려 앉아 텃밭 일을 한다'],
  p26: ['6주 안에 넘어지지 않고 동네 가게까지 혼자 다녀온다', '윗몸일으키기로 뱃살을 빼고 허리를 푼다'],
  p27: ['4주 안에 통증 없이 최고 속도의 70 %로 달린다', '2주 안에 전력 질주를 다시 시작한다'],
  p28: ['6주 안에 통증 2점 이하로 하품하고 한 시간을 통화한다', '턱에서 나는 모든 소리를 없앤다'],
  p29: ['오늘 바로 보호자와 응급실로 가서 영상검사를 받는다', '견인을 받고 내일 일하러 간다'],
  p30: ['오늘 안에 의사에게 다리 혈전 검사를 받는다', '종아리를 주물러 풀고 이번 주에 운전을 시작한다'],
  p31: ['이번 주 안에 척추 전문의의 진료와 목 영상검사를 받는다', '목 교정을 받아 뻣뻣함을 푼다'],
  p32: ['8주 안에 아픈 쪽으로 누워 깨지 않고 자는 날을 주 5일로 늘린다', '아파도 매일 두 시간 언덕길을 걷는다'],
  p33: ['6주 안에 쉬지 않고 15분을 걷고, 12주 안에 공원 한 바퀴를 돈다', '척추관을 넓혀 원래 허리로 되돌린다'],
  p34: ['8주 안에 가게에서 서서 일한 날의 통증을 3점 이하로 유지한다', '무릎 연골을 다시 자라게 한다'],
  p35: ['8주 안에 한 발 스쿼트 통증을 2점 이하로 줄이고 점프 훈련을 늘린다', '통증을 참고 점프 훈련량을 그대로 유지한다'],
  p36: ['8주 안에 넙다리네갈래근 좌우 대칭 90 % 이상을 만들고 복귀 검사를 다시 받는다', '한 달 뒤 대회에 선발로 출전한다'],
};
VISIT.VAGUE = ['통증을 줄이고 기능을 좋게 한다', '근력과 가동범위를 늘린다', '꾸준히 치료받아 상태를 좋게 한다', '일상생활을 편하게 한다'];

VISIT.CONSENT = {
  treat: [
    ['good', '"검사 결과는 이렇고, 이런 치료를 해 보려고 합니다. 하고 나서 하루쯤 뻐근할 수 있고 다른 방법도 있습니다. 궁금한 점 있으세요? 시작해도 괜찮을까요?"'],
    ['promise', '"이 치료만 받으면 틀림없이 낫습니다. 걱정하지 말고 저한테 맡기세요."'],
    ['jargon', '"가동성 결손과 근력 비대칭이 보여서 정해진 프로토콜대로 바로 들어가겠습니다."'],
  ],
  hold: [
    ['good', '"오늘은 치료보다 의사의 검사가 먼저입니다. 이런 소견이 있어서이고, 미루면 나빠질 수 있습니다. 제가 의뢰서를 쓰고 연락해 두려고 하는데 괜찮으세요?"'],
    ['promise', '"큰일은 아닐 거예요. 오늘 치료를 받아 보고 안 나으면 그때 병원에 가세요."'],
    ['jargon', '"적신호 양성이라 저희는 치료를 못 합니다. 다른 데로 가세요."'],
  ],
};
VISIT.WHY = {
  goal: { best: '무엇을, 언제까지, 얼마나 할지가 있고 환자가 원하는 일과 이어집니다.', vague: '방향은 맞지만 언제까지, 얼마나 좋아져야 하는지가 없어 나중에 이뤘는지 확인할 수 없습니다.', off: '환자의 지금 상태나 회복 단계에 맞지 않습니다. 환자가 바라더라도 이유를 설명하고 함께 조정해야 합니다.' },
  consent: { good: '결과, 치료 내용, 있을 수 있는 불편, 다른 방법을 쉬운 말로 알리고 동의를 물었습니다.', promise: '결과를 장담하거나 안심만 시켰습니다. 있을 수 있는 불편과 다른 방법을 알리고 동의를 물어야 합니다.', jargon: '환자가 알아듣기 어렵거나 이유를 알 수 없는 말입니다. 쉬운 말로 설명하고 동의를 물어야 합니다.' },
};
VISIT.SOAP = [['s', 'S 환자가 한 말', '예: 언제부터, 어디가, 무엇을 할 때'], ['o', 'O 검사 결과', '예: 가장 중요한 양성·음성 소견 2~3개'],
  ['a', 'A 판단', '예: 진단, 단계, 자극성'], ['p', 'P 계획', '예: 중재와 용량, 다음 방문']];

VISIT.num = (p) => +String(p.id).slice(1) || 0;
VISIT.turn = (a, n) => a.map((_, i) => a[(i + n) % a.length]);
VISIT.goals = function (p) {
  const g = VISIT.GOALS[p.id]; if (!g) return [];
  return VISIT.turn([['best', g[0]], ['vague', VISIT.VAGUE[VISIT.num(p) % VISIT.VAGUE.length]], ['off', g[1]]], VISIT.num(p));
};
VISIT.consents = (p) => VISIT.turn(VISIT.CONSENT[p.correctTriage === 'hold' ? 'hold' : 'treat'], VISIT.num(p) + 1);

// ── 진료 전 차트 ──────────────────────────────────────────────
// 문진에서 알아내야 할 것(채점 항목)은 차트에 미리 적어 주지 않고 '빈칸'으로 둔다.
VISIT.chart = function (p) {
  const extra = (window.HISTORY || (typeof HISTORY !== 'undefined' ? HISTORY : {})).EXTRA || {}, x = p.extra || extra[p.id] || {};
  const asked = p.keyHistory.map((k) => k.id + ' ' + k.label).join(' ');
  const cell = (k, re) => (x[k] && !re.test(asked) ? escapeHtml(x[k]) : '<i>적지 않음 (직접 물어보세요)</i>');
  const row = (a, b) => '<tr><th scope="row">' + a + '</th><td>' + b + '</td></tr>';
  return '<details class="visit-chart" open><summary>진료 전 차트</summary><table>' +
    row('환자', escapeHtml(p.name + ', ' + p.sex + ', ' + p.age + '세, ' + p.job)) +
    row('방문', '초진, 오늘 처음 평가') +
    row('불편한 점', escapeHtml(p.chiefComplaint)) +
    row('앓는 병', cell('comorbid', /comorbid|동반|과거력|병력|적신호/)) +
    row('먹는 약', cell('meds', /meds|약/)) +
    '</table><p>첫 질문을 하기 전에, 의심되는 문제 두 가지와 꼭 확인할 위험 신호를 떠올려 보세요.</p></details>';
};

// ── 목표 · 동의 ───────────────────────────────────────────────
VISIT.pickBox = (key, title, desc, list) => '<fieldset class="visit-pick"><legend>' + title + '</legend><p>' + desc + '</p>' +
  list.map(([v, t]) => '<label class="dx-opt"><input type="radio" name="visit-' + key + '" value="' + v + '"' + (UI[key] === v ? ' checked' : '') + '>' + escapeHtml(t) + '</label>').join('') + '</fieldset>';
VISIT.plan = function (p) {
  if (!VISIT.GOALS[p.id]) return '';
  return VISIT.pickBox('goal', '환자와 함께 정한 목표', '점수에는 들어가지 않습니다. 가장 알맞은 것을 하나 고르세요.', VISIT.goals(p)) +
    VISIT.pickBox('consent', '설명과 동의', '환자에게 어떻게 말하고 시작할까요? 하나 고르세요. 점수에는 들어가지 않습니다.', VISIT.consents(p));
};
VISIT.bindPlan = (box) => box.querySelectorAll('.visit-pick input').forEach((r) => r.addEventListener('change', () => { UI[r.name.slice(6)] = r.value; UI.touch(); }));

// ── SOAP ─────────────────────────────────────────────────────
VISIT.soap = () => '<fieldset class="visit-soap"><legend>진료 기록 (SOAP)</legend><p>한 줄씩 짧게 적으세요. 비워 두어도 제출할 수 있고 점수에는 들어가지 않습니다.</p>' +
  VISIT.SOAP.map(([k, t, ph]) => '<label><span>' + t + '</span><input type="text" maxlength="160" data-soap="' + k + '" placeholder="' + ph + '" value="' + escapeHtml((UI.soap || {})[k] || '').replace(/"/g, '&quot;') + '"></label>').join('') + '</fieldset>';
VISIT.bindSoap = (box) => box.querySelectorAll('[data-soap]').forEach((i) => {
  i.addEventListener('input', () => { UI.soap = Object.assign({}, UI.soap, { [i.dataset.soap]: i.value }); });
  i.addEventListener('change', () => UI.touch());
  i.addEventListener('keydown', (e) => e.stopPropagation());
});
VISIT.showSoap = () => { const b = document.getElementById('soap-box'); if (b) { b.innerHTML = VISIT.soap(); VISIT.bindSoap(b); } };
VISIT.model = function (p) {
  const pick = (list, v) => ((list.find((x) => x.v === v) || {}).label || '').replace(/\s+[—(].*$/, '');
  const cut = (t) => { const s = String(t).replace(/\*\*/g, '').split(/\.\s/)[0]; return s.length > 70 ? s.slice(0, 68) + '…' : s; };
  const ex = p.requiredExams.filter((id) => p.examResults[id] && !/시행하지 않/.test(p.examResults[id]));
  const rec = p.treatments.filter((t) => t.recommended).sort((a, b) => a.grade.localeCompare(b.grade)).slice(0, 3);
  return { s: '"' + p.chiefComplaint + '"', o: ex.slice(0, 3).map((id) => findExam(p.region, id).name.replace(/\s+\(.*$/, '') + ': ' + cut(p.examResults[id])).join(' / '),
    a: (p.diagnosisOptions.find((d) => d.id === p.correctDx) || {}).name + ', ' + pick(UI.STAGES, p.correctStage) + ', 자극성 ' + pick(UI.IRRITABILITY, p.correctIrritability),
    p: rec.map((t) => t.name.replace(/\s+[—(].*$/, '')).join(', ') + '. 목표: ' + (VISIT.GOALS[p.id] || [''])[0] };
};

// ── 결과 ─────────────────────────────────────────────────────
VISIT.meaning = function (p, r) {
  const m = p.examMeaning || {}, L = r.performed.filter((id) => m[id]);
  return L.length ? '<p><b>내가 한 검사의 해석</b></p><ul>' + L.map((id) => '<li>' + findExam(p.region, id).name + ': ' + m[id] + '</li>').join('') + '</ul>' : '';
};
VISIT.result = function (p, r) {
  if (!r.visit || !VISIT.GOALS[p.id]) return '';
  const v = r.visit, one = (title, list, val, good, why) => {
    const mine = list.find((x) => x[0] === val), best = list.find((x) => x[0] === good);
    return '<p><b>' + title + '</b> ' + (mine ? '<span class="' + (val === good ? 'ok' : 'warn') + '">' + escapeHtml(mine[1]) + '</span><br>' + why[val] : '<span class="miss">고르지 않음</span>') +
      (val === good ? '' : '<br>알맞은 예: ' + escapeHtml(best[1])) + '</p>';
  };
  const m = VISIT.model(p), so = v.soap || {};
  return '<details open><summary>목표, 설명과 동의, 진료 기록 (점수 없음)</summary>' +
    one('목표:', VISIT.goals(p), v.goal, 'best', VISIT.WHY.goal) + one('설명과 동의:', VISIT.consents(p), v.consent, 'good', VISIT.WHY.consent) +
    '<table class="tx-table"><tr><th>SOAP</th><th>내 기록</th><th>예시</th></tr>' + VISIT.SOAP.map(([k, t]) => '<tr><td>' + t + '</td><td>' + (so[k] ? escapeHtml(so[k]) : '<i>비어 있음</i>') + '</td><td>' + escapeHtml(m[k]) + '</td></tr>').join('') + '</table></details>';
};
VISIT.report = function (p, r) {
  if (!r.visit) return '';
  const g = VISIT.goals(p).find((x) => x[0] === r.visit.goal), so = r.visit.soap || {}, L = VISIT.SOAP.filter(([k]) => so[k]).map(([k]) => k.toUpperCase() + ' ' + so[k]);
  return (g ? '  · 정한 목표: ' + g[1] + '\n' : '') + (L.length ? '  · 진료 기록: ' + L.join(' | ') + '\n' : '');
};
