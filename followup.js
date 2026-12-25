// followup.js — 2주·6주 뒤 경과 재평가
//
// 학생이 고른 중재와 용량에 따라 경과가 달라진다. 수치는 실제 예후 자료가 아니라
// 재평가와 계획 수정을 연습하려고 만든 가상 값이며, 화면에도 그렇게 적는다.
// 50점 채점에는 넣지 않는다. 판단은 기록(record.followup)에 남는다.

const FOLLOWUP = {};

FOLLOWUP.buttonLabel = (r) => (r.followup && r.followup.w6) ? '경과 재평가 다시 보기' : '2주 · 6주 뒤 경과 재평가';

// 의뢰가 먼저인 환자 — 치료 반응이 아니라 '제때 의뢰했는가'로 갈린다
FOLLOWUP.HOLD = {
  p29: {
    good: '당일 응급 MRI에서 큰 중심성 허리 원반 탈출이 확인되어 그날 밤 감압 수술을 받았습니다. 2주 뒤 배뇨 감각이 돌아오고 있고, 다리 힘도 조금씩 회복 중입니다.',
    bad: '치료를 진행하는 동안 소변을 전혀 보지 못하게 되어 이틀 뒤 응급실로 갔습니다. 수술은 받았지만 배뇨 장애와 안장 부위 감각 저하가 남아 있습니다.',
    care: '의뢰할 때는 발생 시각, 배뇨 변화, 안장 부위 감각, 양쪽 다리 근력을 적어 보냅니다.',
  },
  p30: {
    good: '당일 초음파에서 깊은정맥혈전증이 확인되어 항응고제를 시작했습니다. 부기가 줄었고, 주치의가 걷기를 허락했습니다.',
    bad: '종아리를 다루고 며칠 뒤 갑자기 숨이 차고 가슴이 아파 응급실로 갔습니다. 폐색전으로 입원 치료를 받았습니다.',
    care: '의뢰할 때는 Wells 점수의 근거, 종아리 둘레 차이, 숨참·가슴 통증 여부를 함께 전합니다.',
  },
  p31: {
    good: 'MRI에서 목뼈 척수 압박이 확인되어 척추 전문의가 수술 여부를 상의하고 있습니다. 더 나빠지기 전에 발견해 손 기능과 걸음이 유지되고 있습니다.',
    bad: '목 치료를 받는 동안 걸음이 더 불안정해져 두 번 넘어졌고, 젓가락질과 단추 채우기가 더 어려워졌습니다. 뒤늦게 척추 전문의에게 의뢰했습니다.',
    care: '의뢰할 때는 손 기민성, 걸음 변화, 병적 반사 소견과 시작 시점을 적어 보냅니다.',
  },
};

FOLLOWUP.model = function (p, r) {
  const tri = UI.triageKey(p);
  const bad = p.treatments.filter((t) => !t.recommended && !t.neutral && r.tx.includes(t.id));
  if (FOLLOWUP.HOLD[p.id]) {
    const right = (tri.best.includes(r.triage) || tri.part.includes(r.triage));
    return { hold: true, ok: right && !bad.length, right, bad };
  }
  const nums = ((p.examResults.pain_scale || '').match(/(\d+(?:\.\d)?)(?=\s*\/\s*10)/g) || []).map(Number);
  const n0 = Math.max(2, ...(nums.length ? nums : [5]));
  const q = Math.max(0, Math.min(1, (r.scores.tx / 10) * 0.55 + (r.scores.rx / 10) * 0.45));
  const best = { acute: [0.45, 0.85], subacute: [0.38, 0.75], chronic: [0.26, 0.62] }[p.correctStage] || [0.35, 0.7];
  const hurt = bad.length * 0.06;
  const gain = best.map((b, i) => Math.max(i ? -0.02 : -0.05, b * (0.3 + 0.7 * q) - hurt * (i + 1)));
  const n = [n0, ...gain.map((g) => Math.round(n0 * (1 - g) * 2) / 2)];
  const f0 = { high: 40, moderate: 52, low: 65 }[p.correctIrritability] || 50;
  const f = [f0, ...gain.map((g) => Math.round(f0 + (96 - f0) * g))];
  return { hold: false, q, bad, n, f, gain };
};

FOLLOWUP.Q = {
  w2: [
    ['progress', '부하·난이도를 한 단계 올린다'], ['keep', '지금 계획을 그대로 이어 간다'],
    ['change', '중재 구성과 용량을 다시 짠다'], ['refer', '치료를 멈추고 의뢰한다'],
  ],
  w6: [
    ['end', '자가관리로 넘기고 종결한다'], ['keep', '목표를 다시 정해 치료를 이어 간다'],
    ['change', '진단과 중재 구성을 다시 검토한다'], ['refer', '의사에게 의뢰해 추가 평가를 받는다'],
  ],
  hold: [
    ['wait', '진단 결과와 활동 제한을 확인한 뒤, 허락된 범위에서 시작한다'], ['now', '처음 세운 물리치료를 바로 시작한다'],
    ['end', '의뢰했으니 물리치료실에서 더 할 일은 없다'],
  ],
};

FOLLOWUP.key = function (p, m, week) {
  if (m.hold) return { best: ['wait'], part: [], why: '의뢰로 끝나지 않습니다. 의료진의 진단, 금기, 허용 범위를 확인하고 그 안에서 재활을 다시 시작합니다. ' + FOLLOWUP.HOLD[p.id].care };
  const g = m.gain[week === 'w2' ? 0 : 1];
  const drop = m.n[0] - m.n[week === 'w2' ? 1 : 2];
  if (week === 'w2') {
    if (g >= 0.2 && m.q >= 0.6 && !m.bad.length) return p.correctIrritability === 'high'
      ? { best: ['progress', 'keep'], part: [], why: '증상이 줄고 있습니다. 처음에 자극성이 높았던 환자이므로 다음 날까지 남는 통증이 없는지 확인하면서 천천히 올립니다.' }
      : { best: ['progress'], part: ['keep'], why: '통증과 기능이 함께 좋아지고 있습니다. 같은 자극에 머물면 적응이 멈추므로, 24시간 반응을 보며 한 단계 올립니다.' };
    return { best: ['change'], part: m.bad.length ? [] : ['keep'],
      why: (m.bad.length ? '권고되지 않는 중재(' + m.bad.map((t) => t.name).slice(0, 2).join(', ') + ')가 치료 시간을 차지하고 있습니다. ' : '') +
        '기대한 만큼 좋아지지 않았습니다. 의뢰하기 전에 권고 중재가 빠지지 않았는지, 용량과 실천도가 충분한지부터 살핍니다.' };
  }
  if (drop >= 2 && m.f[2] >= 78) return { best: ['end'], part: ['keep'], why: '통증이 의미 있게 줄고(2점 이상) 기능도 충분히 돌아왔습니다. 재발 예방 운동과 다시 와야 할 신호를 알려 주고 종결합니다.' };
  if (drop >= 1.5) return { best: ['keep'], part: ['change'], why: '좋아지고 있지만 기능 목표에 아직 못 미칩니다. 남은 제한을 기준으로 목표와 용량을 다시 정합니다.' };
  return { best: ['change', 'refer'], part: [], why: '6주 동안 의미 있는 변화가 없습니다. 진단을 다시 확인하고, 계획을 바꾸거나 의사에게 추가 평가를 요청합니다. 그대로 이어 가는 것은 근거가 없습니다.' };
};

FOLLOWUP.chart = function (m, upto) {
  const X = [44, 160, 276], y = (v) => 118 - v * 10, yf = (v) => 118 - v;
  const pts = X.slice(0, upto + 1);
  const line = (a, fn) => pts.map((x, i) => (i ? 'L' : 'M') + x + ' ' + fn(a[i])).join(' ');
  const lab = ['처음', '2주', '6주'];
  return '<svg class="fu-chart" viewBox="0 0 320 146" role="img" aria-label="통증 ' + m.n.slice(0, upto + 1).join(', ') + '점, 기능 ' + m.f.slice(0, upto + 1).join(', ') + '퍼센트">' +
    [0, 5, 10].map((g) => '<line x1="30" x2="296" y1="' + y(g) + '" y2="' + y(g) + '" class="g"/>').join('') +
    '<path d="' + line(m.f, yf) + '" class="f"/><path d="' + line(m.n, y) + '" class="n"/>' +
    pts.map((x, i) => {
      const a = y(m.n[i]), b = yf(m.f[i]), close = Math.abs(a - b) < 26, up = a <= b;
      return '<circle cx="' + x + '" cy="' + a + '" r="4" class="n"/><circle cx="' + x + '" cy="' + b + '" r="4" class="f"/>' +
        '<text x="' + x + '" y="' + (close && !up ? a + 16 : a - 8) + '" class="n">' + m.n[i] + '</text>' +
        '<text x="' + x + '" y="' + (close && up ? b + 16 : b - 8) + '" class="f">' + m.f[i] + '%</text>' +
        '<text x="' + x + '" y="140" class="l">' + lab[i] + '</text>';
    }).join('') + '</svg><p class="fu-legend"><span class="n">통증 (0~10점)</span><span class="f">기능 (0~100%)</span></p>';
};

FOLLOWUP.story = function (m, week) {
  const i = week === 'w2' ? 1 : 2, d = m.n[0] - m.n[i];
  const w = week === 'w2' ? '2주 뒤' : '6주 뒤';
  if (d >= 2) return w + ' 환자는 "많이 편해졌어요"라고 말합니다. 통증이 ' + m.n[0] + '점에서 ' + m.n[i] + '점으로 줄었습니다.';
  if (d >= 1) return w + ' 환자는 "조금 나은 것 같기도 해요"라고 말합니다. 통증은 ' + m.n[0] + '점에서 ' + m.n[i] + '점입니다.';
  return w + ' 환자는 "별로 달라진 게 없어요"라고 말합니다. 통증은 ' + m.n[0] + '점에서 ' + m.n[i] + '점입니다.';
};

FOLLOWUP.close = function () {
  const el = document.getElementById('followup');
  if (el) el.remove();
  window.removeEventListener('keydown', FOLLOWUP.onKey, true);
  const b = document.getElementById('btn-followup');
  if (b) b.focus();
};
FOLLOWUP.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); FOLLOWUP.close(); } };

FOLLOWUP.open = function (p, r) {
  FOLLOWUP.close();
  const m = FOLLOWUP.model(p, r);
  if (!r.followup) r.followup = {};
  const root = document.createElement('div');
  root.className = 'fx-modal'; root.id = 'followup';
  root.innerHTML = '<div class="fx-win fu-win" role="dialog" aria-modal="true" aria-label="경과 재평가"><div class="fx-head"><h3>' + p.name + ' — 경과 재평가</h3>' +
    '<button type="button" class="fx-x">닫기 ✕</button></div><div class="fu-body"></div>' +
    '<p class="fu-foot">교육용 가상 경과입니다. 실제 환자의 예후를 예측한 값이 아니며 점수에 들어가지 않습니다.</p></div>';
  document.body.appendChild(root);
  window.addEventListener('keydown', FOLLOWUP.onKey, true);
  root.querySelector('.fx-x').addEventListener('click', FOLLOWUP.close);
  root.querySelector('.fx-x').focus();
  const body = root.querySelector('.fu-body');

  const ask = (week, title) => {
    const chosen = r.followup[week], q = FOLLOWUP.Q[m.hold ? 'hold' : week], k = FOLLOWUP.key(p, m, week);
    let h = '<p class="fu-q">' + title + '</p><div class="fu-opts">' + q.map(([v, t]) =>
      '<button type="button" data-w="' + week + '" data-v="' + v + '"' + (chosen ? ' disabled' : '') +
      ' class="' + (chosen ? (k.best.includes(v) ? 'best' : v === chosen ? 'mine' : '') : '') + '">' + t + (chosen === v ? ' <em>내 선택</em>' : '') + '</button>').join('') + '</div>';
    if (chosen) {
      const lv = k.best.includes(chosen) ? ['ok', '✓ 적절한 판단입니다.'] : k.part.includes(chosen) ? ['mid', '△ 가능하지만 더 나은 선택이 있습니다.'] : ['warn', '✕ 다시 생각해 볼 판단입니다.'];
      h += '<p class="fu-fb ' + lv[0] + '"><b>' + lv[1] + '</b> ' + k.why + '</p>';
    }
    return h;
  };
  const draw = () => {
    if (m.hold) {
      const H = FOLLOWUP.HOLD[p.id];
      body.innerHTML = '<section><h4>의뢰 이후</h4><p class="fu-story ' + (m.ok ? 'ok' : 'warn') + '">' + (m.ok ? H.good : H.bad) + '</p>' +
        (m.ok ? '' : '<p class="fu-why">' + (m.right ? '의뢰는 했지만 위험한 중재(' + m.bad.map((t) => t.name).slice(0, 2).join(', ') + ')를 함께 골랐습니다.' : '적신호가 있는데 의뢰를 먼저 고르지 않았습니다.') + '</p>') +
        ask('w6', '의뢰한 뒤 이 환자의 물리치료는 어떻게 할까요?') + '</section>';
    } else {
      const two = !!r.followup.w2;
      body.innerHTML = FOLLOWUP.chart(m, two ? 2 : 1) +
        '<section><h4>2주 뒤</h4><p class="fu-story">' + FOLLOWUP.story(m, 'w2') + '</p>' + ask('w2', '다음 계획은 어떻게 할까요?') + '</section>' +
        (two ? '<section><h4>6주 뒤</h4><p class="fu-story">' + FOLLOWUP.story(m, 'w6') + '</p>' + ask('w6', '이제 어떻게 할까요?') + '</section>' : '');
    }
    if (!m.hold && window.HO && HO.has(p.id)) body.querySelectorAll('.fu-story').forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn-secondary fu-visit'; b.textContent = (i ? '6주' : '2주') + ' 뒤 걷는 모습 보기';
      b.addEventListener('click', () => HO.visit(p, r, i ? 'w6' : 'w2'));
      s.after(b);
    });
    body.querySelectorAll('.fu-opts button:not([disabled])').forEach((b) => b.addEventListener('click', () => {
      r.followup[b.dataset.w] = b.dataset.v;
      UI.save(); draw();
      const all = body.querySelectorAll('.fu-fb'); if (all.length) all[all.length - 1].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
  };
  draw();
};

window.FOLLOWUP = FOLLOWUP;
