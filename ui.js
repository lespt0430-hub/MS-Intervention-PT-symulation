// 진료 UI — 문진 / 이학적 검사 / 진단 / 치료계획 / 채점 리포트
const UI = {
  state: null,
  cur: null, // 현재 진료 중인 환자
  chat: [], // 표시용 대화 (첫 인사 포함)
  apiChat: [], // API 전송용 (user부터 시작)
  performed: [], // 시행한 검사 id
  selDx: null,
  selStage: null,
  selIrr: null,
  selTriage: null,
  selTx: [],
  selRx: {},
  picks: {},        // 3D 인체에서 짚은 위치 { 'exam:id' | 'tx:id': {ok, dist, tries} }
  busy: false,
};

// ── 상태 저장 ──
// 분반·학번·이름을 따로 받는다. 예전에는 "202412345 홍길동"처럼 한 칸에
// 몰아 받아서 엑셀에서 학번만 골라 정렬하거나 분반별로 나누는 게 안 됐다.
function defaultState() { return { className: '', studentId: '', studentName: '', records: {} }; }
// 저장 키 v2 — 12명 체제 개편으로 환자 번호가 바뀌어 구버전(10명) 기록과 분리
UI.load = function () {
  try { UI.state = JSON.parse(localStorage.getItem('ptsim_state_v2')) || defaultState(); }
  catch (e) { UI.state = defaultState(); }
};
UI.save = function () { localStorage.setItem('ptsim_state_v2', JSON.stringify(UI.state)); };

// ── 진료 중 임시 저장 ──
// 예전에는 진료 창을 닫거나 새로고침하면 그때까지 한 문진·검사가 통째로 날아갔다.
// 무언가 바뀔 때마다 이 PC에 저장해 두고, 같은 학생이 같은 환자를 열면 이어 준다.
// 제출하면 지운다. 다른 학생이 앉으면 앞 학생의 '하다 만' 진료는 잇지 않는다.
UI.DRAFT_KEYS = ['chat', 'apiChat', 'performed', 'selDx', 'selStage', 'selIrr', 'selTriage', 'selTx', 'selRx', 'picks', 'goal', 'consent', 'soap'];
UI.whoKey = function () {
  const s = UI.state || {};
  return [s.className, s.studentId, s.studentName].map((x) => (x || '').trim()).join('|');
};
UI.saveDraft = function () {
  if (!UI.cur || UI.isDone(UI.cur.id)) return;
  // 열어만 보고 나간 환자는 남길 것이 없다
  if (UI.chat.length < 2 && !UI.performed.length && !UI.selDx && !UI.selStage && !UI.selIrr && !UI.selTriage && !UI.selTx.length) {
    if (UI.draftOf(UI.cur.id)) { UI.dropDraft(UI.cur.id); try { UI.save(); } catch (e) { /* 다음 저장 때 다시 */ } }
    return;
  }
  const d = { who: UI.whoKey(), at: Date.now(), tab: UI.tab };
  UI.DRAFT_KEYS.forEach((k) => { d[k] = UI[k]; });
  if (!UI.state.drafts) UI.state.drafts = {};
  UI.state.drafts[UI.cur.id] = d;
  try { UI.save(); } catch (e) { console.warn('[임시 저장] ' + e.message); }
};
UI.draftOf = function (pid) {
  const d = (UI.state.drafts || {})[pid];
  return d && d.who === UI.whoKey() ? d : null;
};
UI.dropDraft = function (pid) { if (UI.state.drafts) delete UI.state.drafts[pid]; };

UI.isDone = function (pid) { return !!(UI.state.records[pid] && UI.state.records[pid].done); };
UI.isModalOpen = function () {
  return document.getElementById('consult-modal').style.display === 'flex' ||
         document.getElementById('start-screen').style.display !== 'none' ||
         document.getElementById('final-modal').style.display === 'flex';
};

// ── 로딩·화질 ──
UI.showLoading = function (on, text) {
  const el = document.getElementById('loading-screen');
  if (!el) return;
  if (text) document.getElementById('loading-text').textContent = text;
  el.style.display = on ? 'flex' : 'none';
};

// 자동 화질 조정이 등급을 내렸을 때 학생에게 조용히 알린다.
// 갑자기 화면이 달라지면 고장으로 오해하기 때문이다.
UI.toast = function (text, ms) {
  const el = document.getElementById('hud-toast');
  if (!el) return;
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(UI._toastT);
  UI._toastT = setTimeout(() => { el.style.display = 'none'; }, ms || 6000);
};

// ── 접수 데스크에 말 걸기 ──
// 진료 모달을 여는 대신 말풍선만 띄운다. 학생이 처음 들어왔을 때 "어디부터
// 가야 하나"를 사람에게 물어보는 경로가 하나는 있어야 한다.
// 누를 때마다 다음 문장으로 넘어가고, 끝나면 처음으로 돌아간다.
UI.askDesk = function (desk) {
  if (!desk || !desk.lines || !desk.lines.length) return;
  UI._deskAt = UI._deskAt || {};
  const key = desk.name;
  const i = UI._deskAt[key] || 0;
  UI._deskAt[key] = (i + 1) % desk.lines.length;
  const more = desk.lines.length > 1 ? '   (E — 더 듣기)' : '';
  UI.toast(desk.name + ' ' + desk.role + ' — “' + desk.lines[i] + '”' + more, 7000);
};

UI.notifyQuality = function (tier, fps) {
  const label = { low: '낮음', medium: '보통', high: '높음' }[tier] || tier;
  const el = document.getElementById('hud-toast');
  if (!el) return;
  el.textContent = '이 PC 성능에 맞춰 화질을 「' + label + '」으로 낮췄습니다 (' + Math.round(fps) + 'fps)';
  el.style.display = 'block';
  clearTimeout(UI._toastT);
  UI._toastT = setTimeout(() => { el.style.display = 'none'; }, 5000);
};

// ── AI 회사 선택 (교수 모드) ──
// Gemini·GPT·Claude 는 부르는 주소와 모델 이름이 전부 달라서, 회사를 바꾸면
// 모델 목록도 통째로 갈아 끼워야 한다. 목록을 HTML 에 박아 두면 회사를 바꿔도
// Gemini 모델이 남아 있어, Claude 를 골라 놓고 gemini-flash 를 부르게 된다.
UI.bindProviderPicker = function () {
  const provEl = document.getElementById('inp-provider');
  const modelEl = document.getElementById('inp-model');
  if (!provEl || !modelEl) return;

  const fill = () => {
    const info = providerInfo();
    const cur = getModel();
    modelEl.innerHTML = info.models
      .map((m) => '<option value="' + m + '">' + m + '</option>').join('');
    // 교수님이 표에 없는 새 모델 이름을 쓰고 있으면 그것도 목록에 넣어 준다
    if (!info.models.includes(cur)) {
      modelEl.insertAdjacentHTML('afterbegin', '<option value="' + cur + '">' + cur + '</option>');
    }
    modelEl.value = cur;
    const hint = document.getElementById('key-hint-provider');
    if (hint) {
      hint.innerHTML = info.label + ' 키는 <b>' + info.hint + '</b>합니다. 발급: ' +
        '<a href="' + info.issue + '" target="_blank">' + info.issue.replace(/^https:\/\//, '') + '</a>';
    }
  };

  provEl.value = getProvider();
  fill();
  UI.fillModelOptions = fill;
  provEl.addEventListener('change', () => {
    setProvider(provEl.value);
    fill();
    UI.updateModeStatus();
  });
};

// ── 시작 화면 ──
UI.updateModeStatus = function () {
  const el = document.getElementById('mode-status');
  const mode = document.querySelector('input[name="chatmode"]:checked').value;
  if (mode === 'offline') {
    el.className = 'ok';
    el.textContent = '✓ 바로 시작할 수 있습니다. 환자별로 준비된 답변으로 문진이 진행됩니다.';
  } else if (AI_RELAY.ready && !hasApiKey()) {
    el.className = 'ok';
    el.textContent = '✓ 교수님이 등록해 둔 AI로 문진합니다 — 학생은 따로 키를 넣지 않아도 됩니다.';
  } else if (hasApiKey()) {
    el.className = 'ok';
    const pl = providerInfo().label;
    el.textContent = getStoredKey()
      ? '✓ 이 PC에 등록된 ' + pl + ' 키로 연동됨 (' + getModel() + ').'
      : '✓ 교수님 ' + pl + ' 키로 연동됨 (' + getModel() + ') — 바로 AI 문진을 쓸 수 있습니다.';
  } else if (!AI_RELAY.checked) {
    el.className = '';
    el.textContent = 'AI 연동을 확인하는 중…';
  } else {
    el.className = 'err';
    el.textContent = '✗ AI 문진을 아직 쓸 수 없습니다. 교수님이 AI 키를 등록해야 켜집니다 ' +
      '(PROFESSOR_SETUP.md의 「AI 문진 켜기」).';
  }
};

UI.initStart = function () {
  UI.load();
  const nameEl = document.getElementById('inp-name');
  const classEl = document.getElementById('inp-class');
  const sidEl = document.getElementById('inp-sid');
  const keyEl = document.getElementById('inp-key');
  const modelEl = document.getElementById('inp-model');
  nameEl.value = UI.state.studentName || '';
  sidEl.value = UI.state.studentId || '';
  // 분반은 한 실습실에서 모두 같으므로, 교수님이 config.js에 적어 두었으면
  // 그 값을 채워 준다. 학생이 매번 타이핑하면 표기가 제각각이 되어
  // 엑셀에서 분반별로 묶이지 않는다.
  classEl.value = UI.state.className
    || ((window.PTSIM_CONFIG && PTSIM_CONFIG.className) || '');
  // 입력칸에는 '이 PC에 등록한 키'만 보여 준다. config.js 의 공용 키까지
  // 여기 채우면 교수님이 지우려다 헷갈린다 (지워도 config 값이 계속 쓰인다).
  keyEl.value = getStoredKey();
  // 모델 목록은 회사(Gemini/GPT/Claude)마다 달라 HTML 에 미리 적을 수 없다.
  UI.bindProviderPicker();
  document.querySelector('input[name="chatmode"][value="' + getChatMode() + '"]').checked = true;
  UI.updateModeStatus();
  // 교수님이 서버에 키를 넣어 두었는지 물어본다. 학생은 이 결과만 보고
  // AI 문진을 고를 수 있다 — 키 자체는 브라우저로 내려오지 않는다.
  //
  // 응답이 온 뒤 라디오를 한 번 더 맞춘다. 처음 그릴 때는 아직 중계 여부를
  // 몰라 무조건 내장 답변에 체크되기 때문이다. 학생이 직접 고른 적이 없을
  // 때(저장값 없음)만 바꾸므로, 일부러 내장 답변을 고른 학생은 그대로 둔다.
  probeAiRelay().then(() => {
    if (!localStorage.getItem('ptsim_mode')) {
      const el = document.querySelector('input[name="chatmode"][value="' + getChatMode() + '"]');
      if (el) el.checked = true;
    }
    UI.updateModeStatus();
  });
  document.querySelectorAll('input[name="chatmode"]').forEach((r) => {
    r.addEventListener('change', () => {
      localStorage.setItem('ptsim_mode', r.value);
      UI.updateModeStatus();
    });
  });

  // 화질 — 이 PC에 저장된 선택을 복원한다 (실습실 PC에 한 번 맞춰두면 유지됨)
  const qEl = document.getElementById('inp-quality');
  if (qEl) {
    qEl.value = localStorage.getItem('ptsim_quality') || 'auto';
    const hint = document.getElementById('quality-hint');
    const showHint = () => {
      if (!hint) return;
      const guess = (typeof RENDER !== 'undefined') ? RENDER.detectTier() : 'low';
      const label = { low: '낮음', medium: '보통', high: '높음' }[guess];
      hint.textContent = qEl.value === 'auto'
        ? '이 PC는 「' + label + '」으로 판정됩니다. 실행 중 프레임이 떨어지면 자동으로 더 낮춥니다.'
        : '화질을 고정했습니다. 프레임이 떨어져도 자동으로 낮추지 않습니다.';
    };
    showHint();
    qEl.addEventListener('change', () => {
      localStorage.setItem('ptsim_quality', qEl.value);
      showHint();
    });
  }

  // 각도계 — 적은 칸이 하나 늘 때마다 팔이 60도씩 올라간다
  const gonio = document.getElementById('gonio');
  if (gonio) {
    const NS = 'http://www.w3.org/2000/svg', ticks = document.getElementById('gonio-ticks'), read = document.getElementById('gonio-read');
    for (let d = 0; d <= 180; d += 5) {
      const a = d * Math.PI / 180, sx = Math.sin(a), sy = Math.cos(a), big = d % 30 === 0, l = document.createElementNS(NS, 'line');
      [['x1', sx * 206], ['y1', 220 + sy * 206], ['x2', sx * (big ? 188 : 197)], ['y2', 220 + sy * (big ? 188 : 197)]].forEach(([k, v]) => l.setAttribute(k, v.toFixed(1)));
      ticks.append(l);
      if (big && d && d < 180) { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', (sx * 172).toFixed(1)); t.setAttribute('y', (220 + sy * 172).toFixed(1)); t.textContent = d; ticks.append(t); }
    }
    const fields = [[classEl, '분반'], [sidEl, '학번'], [nameEl, '이름']];
    const show = () => {
      const left = fields.filter(([e]) => !e.value.trim()).map(([, n]) => n), deg = (3 - left.length) * 60;
      gonio.style.setProperty('--deg', deg);
      read.querySelector('b').textContent = deg + '°';
      read.querySelector('span').textContent = left.length ? left.join(', ') + '을 적어 주세요' : '입장할 수 있습니다';
    };
    fields.forEach(([e]) => e.addEventListener('input', show));
    show();
  }

  // 학생 입장
  const dev = document.getElementById('dev-info');
  const credits = (window.PTSIM_CONFIG && PTSIM_CONFIG.credits) || [];
  if (dev) {
    dev.hidden = !credits.length;
    credits.forEach(([k, v]) => {
      const row = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b');
      a.textContent = k; b.textContent = v; row.append(a, b); dev.append(row);
    });
  }

  document.getElementById('btn-start').addEventListener('click', () => {
    const name = nameEl.value.trim();
    const sid = sidEl.value.trim();
    const cls = classEl.value.trim();
    const msg = document.getElementById('start-msg');
    const mode = document.querySelector('input[name="chatmode"]:checked').value;
    // 셋 다 있어야 한다. 하나라도 비면 교수님이 결과를 누구 것인지 못 가린다.
    if (!cls) { msg.className = 'err'; msg.textContent = '분반을 입력하세요.'; classEl.focus(); return; }
    if (!sid) { msg.className = 'err'; msg.textContent = '학번을 입력하세요.'; sidEl.focus(); return; }
    if (!name) { msg.className = 'err'; msg.textContent = '이름을 입력하세요.'; nameEl.focus(); return; }
    if (mode === 'ai' && !aiAvailable()) {
      msg.className = 'err';
      msg.textContent = AI_RELAY.checked
        ? 'AI 문진은 교수님이 AI 키를 등록해야 켜집니다. 지금은 「내장 답변 모드」로 진행해 주세요.'
        : 'AI 연동을 확인하는 중입니다. 잠시 후 다시 눌러 주세요.';
      return;
    }
    if (!window.THREE) { msg.textContent = '3D 엔진을 아직 불러오는 중입니다. 잠시 후 다시 눌러 주세요.'; return; }

    UI.state.studentName = name;
    UI.state.studentId = sid;
    UI.state.className = cls;
    UI.save();
    localStorage.setItem('ptsim_mode', mode);
    const qEl = document.getElementById('inp-quality');
    GAME.qualityPref = qEl ? qEl.value : 'auto';
    localStorage.setItem('ptsim_quality', GAME.qualityPref);

    document.getElementById('start-screen').style.display = 'none';
    UI.showLoading(true, '물리치료실을 준비하고 있습니다…');

    // 사람 모델(.glb)을 먼저 받아 둔다.
    //
    // 장면은 동기로 지어지는데 모델은 비동기로 온다. 장면을 짓는 도중에는
    // 기다릴 수가 없으므로, 로딩 화면이 떠 있는 지금 전부 받아 놓고 그 다음에
    // initGame() 을 부른다. 못 받아도 그냥 진행한다 — 예전 인형으로 나온다.
    const ready = (window.HUMANS && HUMANS.enabled)
      ? HUMANS.preload((n, total) =>
          UI.showLoading(true, '사람 모델을 불러오는 중… (' + n + '/' + total + ')'))
        .catch(() => false)
      : Promise.resolve(false);

    ready.then(() => {
    UI.showLoading(true, '물리치료실을 준비하고 있습니다…');
    // 장면 생성에는 절차적 PBR 맵 계산(수백 ms)이 포함되어 그 동안 화면이 멈춘다.
    // 두 프레임 양보해 로딩 화면이 실제로 그려진 뒤에 시작한다.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try {
        initGame();
        // 저장된 진행 상황 복원
        Object.keys(UI.state.records).forEach((pid) => { if (UI.state.records[pid].done) markBedDone(pid); });
        UI.updateProgress();
      } catch (err) {
        UI.showLoading(true, '3D 화면을 시작할 수 없습니다: ' + err.message);
        console.error(err);
        return;
      }
      UI.showLoading(false);
    }));
    });
  });

  // 교수 모드 — AI 키 등록/해제
  document.getElementById('btn-save-key').addEventListener('click', async () => {
    const key = keyEl.value.trim();
    const msg = document.getElementById('prof-msg');
    if (!key) { msg.className = 'err'; msg.textContent = 'API 키를 입력하세요.'; return; }
    // 붙여넣은 키 생김새로 회사를 알아맞힌다 — 교수님이 회사를 안 골라도 되게.
    const guess = Object.keys(AI_PROVIDERS).find((p) => AI_PROVIDERS[p].detect(key));
    if (guess && guess !== getProvider()) {
      setProvider(guess);
      const pe = document.getElementById('inp-provider');
      if (pe) pe.value = guess;
      if (UI.fillModelOptions) UI.fillModelOptions();
    }
    localStorage.setItem('ptsim_gemini_key', key);
    const info = providerInfo();
    try {
      // Gemini 는 키로 쓸 수 있는 모델 목록을 물어볼 수 있다. 나머지 회사는
      // 그런 창구가 없어 표에 적어 둔 후보를 그대로 쓴다.
      if (getProvider() === 'gemini') {
        msg.className = ''; msg.textContent = '사용 가능한 모델 목록 불러오는 중...';
        const models = await listGeminiModels();
        if (!models.length) throw new Error('이 키로 사용 가능한 Gemini 모델이 없습니다.');
        const prev = modelEl.value;
        modelEl.innerHTML = models.map((m) => '<option value="' + m.id + '">' + m.label + '</option>').join('');
        modelEl.value = models.some((m) => m.id === prev) ? prev : pickDefaultModel(models);
        localStorage.setItem('ptsim_model', modelEl.value);
      } else {
        UI.fillModelOptions();
        localStorage.setItem('ptsim_model', modelEl.value);
      }
      // 선택된 모델로 실제 호출 테스트 (실패 시 그 회사의 기본 모델로 1회 재시도)
      msg.className = ''; msg.textContent = '연결 테스트 중... (' + modelEl.value + ')';
      try { await testApiKey(); }
      catch (e1) {
        const fb = info.fast;
        if (!fb || fb === modelEl.value) throw e1;
        modelEl.value = fb;
        localStorage.setItem('ptsim_model', fb);
        msg.textContent = '기본 모델로 재시도 중... (' + fb + ')';
        await testApiKey();
      }
      msg.className = 'ok';
      msg.textContent = '✓ ' + info.label + ' 연결 성공 (' + modelEl.value + ') — AI 문진 모드를 쓸 수 있습니다.';
    } catch (e) {
      localStorage.removeItem('ptsim_gemini_key');
      msg.className = 'err';
      msg.textContent = '연결 실패: ' + e.message +
        (getProvider() === 'anthropic'
          ? ' — Claude 는 브라우저에서 직접 부르는 것을 막는 경우가 있습니다. 그때는 중계(교수 로그인 → AI 문진 켜기)를 쓰세요.'
          : '');
    }
    UI.updateModeStatus();
  });
  // 모델 변경 시 즉시 저장
  modelEl.addEventListener('change', () => {
    localStorage.setItem('ptsim_model', modelEl.value);
    UI.updateModeStatus();
  });
  document.getElementById('btn-del-key').addEventListener('click', () => {
    localStorage.removeItem('ptsim_gemini_key');
    keyEl.value = '';
    const msg = document.getElementById('prof-msg');
    msg.className = ''; msg.textContent = 'API 연동이 해제되었습니다.';
    UI.updateModeStatus();
  });

  UI.bindCollect();
};

// ── 교수 모드 · 학생 결과 조회 ───────────────────────────────
// 비밀번호는 이 코드가 아니라 구글 Apps Script 쪽에 저장되어 그쪽에서 대조한다.
// (정적 사이트라 소스가 공개되므로, 브라우저에서 비교하면 아무 의미가 없다)
UI.bindCollect = function () {
  const statusEl = document.getElementById('collect-status');
  const msgEl = document.getElementById('collect-msg');
  const resEl = document.getElementById('collect-result');
  const loginBtn = document.getElementById('btn-prof-login');
  const resetBtn = document.getElementById('btn-reset');
  const toolsEl = document.getElementById('prof-tools');
  if (!loginBtn) return;

  // 서버 기록을 다루는 교수 전용 도구만 로그인 뒤에 표시한다.
  // 이 PC의 개인 진행 기록 초기화는 시작 화면에서 학생이 직접 사용할 수 있다.
  UI.profVerified = false;
  const showTools = (on) => { if (toolsEl) toolsEl.style.display = on ? '' : 'none'; };
  showTools(false);

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const n = Object.keys(UI.state.records || {}).length;
      if (!confirm('이 컴퓨터에 저장된 진료 기록 ' + n + '건을 모두 지웁니다.\n' +
                   '(구글 시트에 이미 제출된 기록은 그대로 남습니다)\n\n계속할까요?')) return;
      UI.state.records = {};
      UI.state.drafts = {};
      UI.save();
      location.reload();
    });
  }

  const showStatus = () => {
    if (!window.COLLECT) return;
    const pending = COLLECT.pendingCount();
    if (!COLLECT.enabled()) {
      statusEl.innerHTML = '수집처가 설정되지 않았습니다 — 결과는 각 PC에만 저장됩니다. ' +
        '<b>config.js</b>의 <b>collectUrl</b>을 채우면 자동 수집이 켜집니다.';
      return;
    }
    statusEl.innerHTML = '수집 켜짐 ✓' + (pending ? ' · 이 PC에 미전송 <b>' + pending + '건</b> 대기 중' : '');
  };
  showStatus();

  // 접속하자마자 밀린 전송분을 올린다 (시험 중 인터넷이 잠깐 끊겼던 경우)
  if (window.COLLECT && COLLECT.enabled()) COLLECT.flush().then(showStatus);

  UI.collectRows = [];

  // ── AI 문진 켜기/끄기 (교수 전용) ──────────────────────────
  // 키는 서버(Apps Script 스크립트 속성)에만 저장된다. 교수님이 Apps Script
  // 편집기를 열지 않고도 학기 시작에 켜고 끝에 끌 수 있게 하려고 둔 통로다.
  const aiStateEl = document.getElementById('ai-state');
  const aiKeyEl = document.getElementById('inp-ai-key');
  const showAiState = () => {
    if (!aiStateEl) return;
    aiStateEl.innerHTML = AI_RELAY.ready
      ? '현재 <b>켜짐</b> — 학생이 키 입력 없이 AI 문진을 쓸 수 있습니다.'
      : '현재 <b>꺼짐</b> — 학생은 내장 답변 모드로 실습합니다.';
  };
  const aiSet = async (on) => {
    const id = document.getElementById('inp-prof-id').value.trim();
    const pw = document.getElementById('inp-prof-pw').value;
    const key = aiKeyEl ? aiKeyEl.value.trim() : '';
    if (on && !key) { msgEl.className = 'err'; msgEl.textContent = 'Gemini API 키를 입력하세요.'; return; }
    msgEl.className = '';
    msgEl.textContent = on ? 'AI 문진을 켜는 중… (키가 실제로 되는지 확인합니다)' : 'AI 문진을 끄는 중…';
    try {
      const r = await COLLECT.call(
        on ? { action: 'ai_set', user: id, pw, key, provider: getProvider() }
           : { action: 'ai_set', user: id, pw, enable: false },
        45000);
      AI_RELAY.ready = !!r.ai;
      AI_RELAY.checked = true;
      if (aiKeyEl) aiKeyEl.value = '';
      msgEl.className = 'ok';
      msgEl.textContent = r.ai
        ? '✓ AI 문진을 켰습니다 — 이제 모든 학생이 바로 쓸 수 있습니다.'
        : '✓ AI 문진을 껐습니다 — 저장된 키도 서버에서 지웠습니다.';
      showAiState();
      UI.updateModeStatus();
    } catch (e) {
      msgEl.className = 'err';
      msgEl.textContent = 'AI 설정 실패: ' + e.message;
    }
  };
  const aiOn = document.getElementById('btn-ai-on');
  const aiOff = document.getElementById('btn-ai-off');
  if (aiOn) aiOn.addEventListener('click', () => aiSet(true));
  if (aiOff) aiOff.addEventListener('click', () => aiSet(false));

  const xlsxBtn = document.getElementById('btn-xlsx');
  const render = (rows) => {
    UI.collectRows = rows;
    // 제출이 아직 없어도 도구는 열어 둔다 — 초기화는 그때도 써야 한다.
    if (xlsxBtn) {
      xlsxBtn.disabled = !rows.length;
      xlsxBtn.title = rows.length ? '' : '아직 받을 기록이 없습니다';
    }
    if (!rows.length) {
      resEl.innerHTML = '<div class="collect-empty">아직 제출된 결과가 없습니다.</div>';
      return;
    }
    // 학생별 요약 — 상세 전체는 엑셀로 받아 보는 편이 낫다.
    // 동명이인이 있을 수 있으므로 학번을 열쇠로 묶는다.
    const byStudent = {};
    rows.forEach((r) => {
      const k = (r.studentId || '') + ' ' + (r.student || '');
      if (!byStudent[k]) {
        byStudent[k] = { cls: r.className || '', sid: r.studentId || '', name: r.student || '(이름없음)',
          n: 0, sum: 0, last: '' };
      }
      byStudent[k].n += 1;
      byStudent[k].sum += Number(r.total) || 0;
      if (!byStudent[k].last || r.submittedAt > byStudent[k].last) byStudent[k].last = r.submittedAt;
    });
    // 분반 → 학번 순으로 정렬해야 교수님이 출석부와 나란히 놓고 볼 수 있다
    const list = Object.values(byStudent).sort((a, b) =>
      (a.cls || '').localeCompare(b.cls || '') || String(a.sid).localeCompare(String(b.sid)));
    let html = '<div class="collect-sum">학생 <b>' + list.length + '명</b> · 제출 <b>' + rows.length + '건</b></div>' +
      '<table class="collect-table"><thead><tr><th>분반</th><th>학번</th><th>이름</th>' +
      '<th>완료</th><th>평균</th><th>합계</th><th>최근 제출</th></tr></thead><tbody>';
    list.forEach((s) => {
      html += '<tr><td>' + s.cls + '</td><td>' + s.sid + '</td><td>' + s.name + '</td>' +
        '<td>' + s.n + ' / ' + PATIENTS.length + '</td>' +
        '<td>' + (s.sum / s.n).toFixed(1) + '</td><td>' + s.sum.toFixed(1) + '</td>' +
        '<td>' + String(s.last).replace('T', ' ').slice(0, 16) + '</td></tr>';
    });
    html += '</tbody></table>';
    resEl.innerHTML = html;
  };

  const load = async () => {
    const id = document.getElementById('inp-prof-id').value.trim();
    const pw = document.getElementById('inp-prof-pw').value;
    if (!window.COLLECT || !COLLECT.enabled()) {
      msgEl.className = 'err';
      msgEl.textContent = '수집처가 설정되지 않았습니다. PROFESSOR_SETUP.md를 참고해 config.js를 채워 주세요.';
      return;
    }
    if (!id || !pw) { msgEl.className = 'err'; msgEl.textContent = '아이디와 비밀번호를 입력하세요.'; return; }
    msgEl.className = ''; msgEl.textContent = '불러오는 중…';
    loginBtn.disabled = true;
    try {
      const rows = await COLLECT.fetchAll(id, pw);
      msgEl.className = 'ok';
      msgEl.textContent = '✓ 교수 로그인 · 제출 ' + rows.length +
        '건을 불러왔습니다 (학생이 어느 컴퓨터에서 했든 전부).';
      UI.profVerified = true;      // 교수 전용 도구를 여기서 연다
      showTools(true);
      checkScriptVersion();        // 배포된 스크립트가 최신인지 미리 알려 준다
      // 로그인한 김에 AI 상태도 서버에 다시 물어본다 (다른 PC에서 켜 뒀을 수 있다)
      probeAiRelay().then(() => { showAiState(); UI.updateModeStatus(); });
      showAiState();
      render(rows);
    } catch (e) {
      msgEl.className = 'err';
      msgEl.textContent = '불러오기 실패: ' + e.message;
      resEl.innerHTML = '';
      UI.profVerified = false;
      showTools(false);
    }
    loginBtn.disabled = false;
  };

  loginBtn.addEventListener('click', load);
  document.getElementById('btn-collect-refresh').addEventListener('click', load);

  // ── 배포된 앱스크립트가 최신인지 확인 ──
  //
  // 코드를 고쳐도 '새 버전' 으로 다시 배포하지 않으면 예전 코드가 계속
  // 서비스된다. 그러면 화면에는 버튼이 있는데 서버가 그 요청을 몰라서,
  // 눌러도 아무 일이 없는 것처럼 보인다(실제로 그렇게 헤맸다).
  // 로그인 직후에 한 번 물어보고, 예전 판이면 버튼을 잠가 둔다.
  const REQUIRED_SCRIPT_VERSION = 3;
  async function checkScriptVersion() {
    const btn = document.getElementById('btn-reset-all');
    const rmsg = document.getElementById('reset-all-msg');
    if (!btn) return;
    let ver = 0;
    try {
      const r = await COLLECT.call({ action: 'ping' }, 15000);
      ver = Number(r.version) || 0;
    } catch (e) {
      ver = 0;      // 'ping' 을 모르는 예전 판
    }
    const ok = ver >= REQUIRED_SCRIPT_VERSION;
    btn.disabled = !ok;
    if (rmsg) {
      rmsg.className = ok ? 'ok' : 'err';
      rmsg.innerHTML = ok
        ? '✓ 앱스크립트 최신 (v' + ver + ') — 초기화를 쓸 수 있습니다.'
        : '✗ 배포된 앱스크립트가 예전 판입니다' + (ver ? ' (v' + ver + ')' : '') +
          ' — 초기화가 동작하지 않아 버튼을 잠갔습니다.<br>' +
          '저장소의 <b>apps-script/Code.gs</b> 를 통째로 복사해 붙여넣고, ' +
          '<b>배포 → 배포 관리 → 편집(연필) → 버전을 「새 버전」으로 → 배포</b> 하세요. ' +
          '코드만 저장하고 재배포하지 않으면 예전 코드가 계속 돌아갑니다.';
    }
  }

  // ── 전체 학생 기록 초기화 ──
  // 버튼 하나로 학생 전원의 성적이 화면에서 사라지는 기능이다. 그래서
  //   ① 교수 로그인을 마친 뒤에만 보이고(showTools)
  //   ② 확인 문구를 직접 입력받고
  //   ③ 서버는 지우지 않고 보관 탭으로 옮긴다
  // 셋을 다 건다. 실수로 눌렀을 때 되돌릴 수 없는 것이 가장 위험하다.
  const resetAllBtn = document.getElementById('btn-reset-all');
  if (resetAllBtn) resetAllBtn.addEventListener('click', async () => {
    const rmsg = document.getElementById('reset-all-msg');
    const id = document.getElementById('inp-prof-id').value.trim();
    const pw = document.getElementById('inp-prof-pw').value;
    if (!UI.profVerified) {
      rmsg.className = 'err';
      rmsg.textContent = '먼저 「결과 불러오기」로 교수 로그인을 해 주세요.';
      return;
    }
    const typed = prompt(
      '구글 시트에 모인 모든 학생의 제출 기록을 비웁니다.\n' +
      '(지워지지 않고 「결과_보관_날짜시간」 탭으로 옮겨집니다)\n\n' +
      '계속하려면 아래에 초기화 라고 입력하세요.');
    if (typed === null) return;
    if (typed.trim() !== '초기화') {
      rmsg.className = 'err';
      rmsg.textContent = '입력이 「초기화」와 달라 취소했습니다.';
      return;
    }
    resetAllBtn.disabled = true;
    rmsg.className = ''; rmsg.textContent = '초기화하는 중…';
    try {
      const r = await COLLECT.call({ action: 'reset', user: id, pw }, 30000);
      rmsg.className = 'ok';
      rmsg.textContent = r.moved
        ? '✓ ' + r.moved + '건을 「' + r.archive + '」 탭으로 옮기고 새로 시작합니다.'
        : '✓ 비울 기록이 없었습니다. 이미 비어 있습니다.';
      await load();      // 빈 목록으로 화면 갱신
    } catch (e) {
      rmsg.className = 'err';
      rmsg.textContent = '초기화 실패: ' + e.message +
        ' — 앱스크립트가 예전 버전이면 reset 기능이 없습니다. Code.gs 를 새 버전으로 교체하고 새 버전으로 배포하세요.';
    }
    resetAllBtn.disabled = false;
  });
  document.getElementById('inp-prof-pw').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') load();
  });
  document.getElementById('btn-xlsx').addEventListener('click', () => {
    if (!UI.collectRows.length) return;
    COLLECT.downloadXlsx(UI.collectRows);
  });

  // 수집처를 안 쓰거나 인터넷이 막힌 실습실에서도 결과를 회수할 수 있어야 한다.
  // 이 PC 에 남아 있는 기록만 엑셀로 떨군다 (학생 PC 를 돌며 받는 용도).
  const localBtn = document.getElementById('btn-xlsx-local');
  if (localBtn) localBtn.addEventListener('click', () => {
    const rows = COLLECT.localRows();
    if (!rows.length) {
      msgEl.className = 'err';
      msgEl.textContent = '이 컴퓨터에 저장된 진료 기록이 없습니다.';
      return;
    }
    const who = (UI.state.studentName || '이PC').replace(/[\\/:*?"<>|]/g, '_');
    COLLECT.downloadXlsx(rows,
      '가상환자시뮬레이션_' + who + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    msgEl.className = 'ok';
    msgEl.textContent = '✓ 이 PC 기록 ' + rows.length + '건을 엑셀로 저장했습니다.';
  });
};

// 학생 표기 — "분반 · 학번 이름". 성적표·파일이름이 제각각이면 교수님이
// 회수할 때 누구 것인지 맞춰 보기 어렵다.
UI.studentLabel = function () {
  const st = UI.state || {};
  const idName = [st.studentId, st.studentName].filter(Boolean).join(' ');
  return [st.className, idName].filter(Boolean).join(' · ') || '(미입력)';
};

UI.updateProgress = function () {
  const done = PATIENTS.filter((p) => UI.isDone(p.id)).length;
  document.getElementById('hud-progress').textContent = '진료 완료 ' + done + ' / ' + PATIENTS.length;
  if (done === PATIENTS.length) document.getElementById('btn-final').style.display = 'inline-block';
};

// ── 진료 모달 ──
UI.openConsult = function (patient) {
  UI.cur = patient;
  const modal = document.getElementById('consult-modal');
  modal.style.display = 'flex';
  document.getElementById('cm-title').textContent =
    patient.name + ' (' + patient.sex + ', ' + patient.age + '세, ' + patient.job + ')';

  if (UI.isDone(patient.id)) {
    // 완료된 환자 → 결과만 보기
    const r = UI.state.records[patient.id];
    UI.showTab('result');
    UI.renderResult(r);
    document.querySelectorAll('.cm-tab').forEach((t) => { t.style.display = t.dataset.tab === 'result' ? '' : 'none'; });
    return;
  }
  document.querySelectorAll('.cm-tab').forEach((t) => { t.style.display = t.dataset.tab === 'result' ? 'none' : ''; });

  // 새 진료 세션 — 앞 환자의 것이 하나도 남지 않게 전부 비우고 시작한다
  UI.chat = [{ role: 'assistant', content: '(' + UI.stanceText(patient.id) + ') 안녕하세요, 선생님... ' + patient.chiefComplaint }];
  UI.apiChat = [];
  UI.performed = [];
  UI.selDx = null;
  UI.selStage = null;
  UI.selIrr = null;
  UI.selTriage = null;
  UI.selTx = [];
  UI.selRx = {};
  UI.picks = {};
  UI.goal = null; UI.consent = null; UI.soap = {};
  document.getElementById('chat-input').value = '';

  // 하다 만 진료가 있으면 이어서 한다. 저장된 것을 복사해 써야 원본과 엉키지 않는다.
  const draft = UI.draftOf(patient.id);
  if (draft) {
    const d = JSON.parse(JSON.stringify(draft));
    UI.DRAFT_KEYS.forEach((k) => { if (d[k] !== undefined && d[k] !== null) UI[k] = d[k]; });
    // 답을 기다리다 끊긴 질문은 지워야 AI 대화 순서(학생-환자-학생)가 맞는다
    while (UI.apiChat.length && UI.apiChat[UI.apiChat.length - 1].role === 'user') { UI.apiChat.pop(); }
    if (UI.chat.length && UI.chat[UI.chat.length - 1].role === 'user') UI.chat.pop();
  }
  UI.renderChat();
  const ho = document.getElementById('btn-handson');
  if (ho) { ho.hidden = !(window.HO && HO.has(patient.id)); ho.onclick = () => HO.enter(patient, null); }
  UI.renderExams();
  UI.renderExamLog();
  UI.renderDx();
  UI.renderTx(); VISIT.showSoap();
  UI.showTab(draft && draft.tab && !UI.gate(draft.tab) ? draft.tab : 'chat');
  if (draft) UI.toast(patient.name + ' 환자의 진료를 이어서 합니다. 지난번에 한 문진과 검사가 그대로 남아 있습니다.', 5000);
};

// 치료실에서 보이는 자세와 첫 인사 문구를 맞춘다
UI.stanceText = function (pid) {
  const s = (window.GAME && GAME.stanceOf || {})[pid];
  return s === 'sit' ? '환자가 앉아 있다' : s === 'walk' ? '환자가 걷다가 멈춰 선다' : s && s !== 'lie' ? '환자가 서 있다' : '환자가 베드에 누워 있다';
};

UI.closeConsult = function () {
  UI.saveDraft();
  if (window.VOICE) VOICE.stop();
  if (window.BODYMAP) BODYMAP.close();
  document.getElementById('consult-modal').style.display = 'none';
  UI.cur = null;
};

// ── 단계 순서 ──
// 문진도 검사도 하지 않고 진단부터 고르는 일이 없게 한다. 다만 한 번 열린
// 단계는 언제든 되돌아가 보탤 수 있다 — 실제 진료도 오가면서 한다.
UI.GATE = { questions: 3, exams: 3 };
UI.gate = function (tab) {
  if (!UI.cur || UI.isDone(UI.cur.id)) return '';
  const asked = useAI() ? UI.apiChat.filter((m) => m.role === 'user').length : HISTORY.questionCount(UI.apiChat);
  if (tab === 'chat' || tab === 'result') return '';
  if (asked < UI.GATE.questions) return '문진을 먼저 하세요. 문장으로 된 질문을 ' + UI.GATE.questions + '개 이상 하면 검사가 열립니다. (지금 ' + asked + '개)';
  if (tab === 'exam') return '';
  if (UI.performed.length < UI.GATE.exams) return '검사를 ' + UI.GATE.exams + '가지 이상 해야 진단으로 넘어갈 수 있습니다. (지금 ' + UI.performed.length + '가지)';
  if (tab === 'dx') return '';
  if (!UI.selDx || !UI.selStage || !UI.selIrr || !UI.selTriage) return '③ 진단에서 진단명 · 단계 · 자극성 · 진료 방향을 모두 판정하세요.';
  if (tab === 'tx') return '';
  if (!UI.selTx.length) return '④ 치료계획에서 중재를 하나 이상 고르세요.';
  return '';
};
UI.refreshGates = function () {
  document.querySelectorAll('.cm-tab').forEach((t) => {
    const why = UI.gate(t.dataset.tab);
    t.classList.toggle('locked', !!why);
    t.title = why;
    t.setAttribute('aria-disabled', why ? 'true' : 'false');
  });
};
// 무언가 바뀔 때마다 부른다: 저장하고 잠금 표시를 고친다
UI.touch = function () { UI.saveDraft(); UI.refreshGates(); UI.notice(''); };

// 자료의 **강조** 표시를 굵은 글씨로 바꾼다
UI.bold = (h) => h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

UI.showTab = function (tab) {
  const why = UI.gate(tab);
  if (why) { UI.notice(why); return; }
  UI.notice('');
  UI.tab = tab;
  UI.refreshGates();
  document.querySelectorAll('.cm-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
  document.querySelectorAll('.cm-pane').forEach((p) => { p.style.display = p.id === 'pane-' + tab ? 'flex' : 'none'; });
  document.querySelector('.cm-footer').style.display = tab === 'result' ? 'none' : 'flex';
};
// 진료 창 안쪽 안내 줄 (HUD 알림은 창 뒤에 가려진다)
UI.notice = function (text) {
  const el = document.getElementById('cm-notice');
  if (el) el.textContent = text || '';
};

// ── ① 문진 (AI 대화) ──
UI.renderChat = function () {
  const box = document.getElementById('chat-box');
  const note = useAI()
    ? '<div class="sys-note">🤖 AI 문진 모드 — AI가 환자 역할을 합니다. 자유롭게 대화하며 문진하세요.</div>'
    : '<div class="sys-note">📋 내장 답변 모드 — 실제 환자에게 묻듯이 문장으로 질문하세요. 낱말만 나열하면 환자가 알아듣지 못합니다.</div>';
  box.innerHTML = VISIT.chart(UI.cur) + note + UI.chat.map((m) =>
    '<div class="msg ' + (m.role === 'user' ? 'me' : 'pt') + '"><span class="who">' +
    (m.role === 'user' ? '나 (물리치료사)' : UI.cur.name) + '</span>' + escapeHtml(m.content) + '</div>'
  ).join('');
  box.scrollTop = box.scrollHeight;
};

UI.sendChat = async function () {
  if (UI.busy || !UI.cur) return;
  const inp = document.getElementById('chat-input');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  UI.busy = true;
  // 답이 오기 전에 창을 닫거나 다른 환자를 열 수 있다. 시작할 때의 환자와
  // 대화를 붙들어 두어야 답이 엉뚱한 환자에게 붙지 않는다.
  const p = UI.cur, chat = UI.chat, apiChat = UI.apiChat;
  chat.push({ role: 'user', content: text });
  apiChat.push({ role: 'user', content: text });
  UI.renderChat();
  const box = document.getElementById('chat-box');
  box.insertAdjacentHTML('beforeend', '<div class="msg pt typing" id="typing">...</div>');
  box.scrollTop = box.scrollHeight;
  try {
    const reply = await patientChat(p, apiChat);
    chat.push({ role: 'assistant', content: reply });
    apiChat.push({ role: 'assistant', content: reply });
    if (UI.chat === chat && window.VOICE) VOICE.say(reply, p);
  } catch (e) {
    chat.push({ role: 'assistant', content: '(연결 오류: ' + e.message + ')' });
    apiChat.pop(); // 실패한 user 메시지 제거하여 재시도 가능하게
  }
  UI.busy = false;
  if (UI.cur !== p || UI.chat !== chat) return;   // 그사이 창이 닫혔거나 다른 환자다
  UI.touch();
  UI.renderChat();
};

// ── ② 이학적 검사 ──
UI.renderExams = function () {
  const p = UI.cur;
  const exams = getExamsForRegion(p.region);
  const cats = [...new Set(exams.map((e) => e.cat))];
  const wrap = document.getElementById('exam-list');
  wrap.innerHTML = cats.map((cat) =>
    '<div class="exam-cat"><h4>' + cat + '</h4>' +
    exams.filter((e) => e.cat === cat).map((e) => {
      const donecls = UI.performed.includes(e.id) ? ' performed' : '';
      return '<button class="exam-btn' + donecls + '" data-id="' + e.id + '">' + e.name + '</button>';
    }).join('') + '</div>'
  ).join('');
  wrap.querySelectorAll('.exam-btn').forEach((btn) => {
    btn.addEventListener('click', () => UI.doExam(btn.dataset.id));
  });
};

UI.doExam = function (id) {
  if (!UI.performed.includes(id)) UI.performed.push(id);
  UI.renderExams();
  UI.renderExamLog(id);
  UI.touch();
};

// 검사 기록은 늘 '이 환자가 받은 검사'에서 새로 그린다. 예전에는 화면에 덧붙이기만
// 해서 앞 환자의 결과가 다음 환자 화면에 그대로 남았다.
UI.renderExamLog = function (focusId) {
  const p = UI.cur;
  const log = document.getElementById('exam-log');
  log.innerHTML = UI.performed.map((id) => {
    const exam = findExam(p.region, id);
    if (!exam) return '';
    const can3d = window.BODYMAP && BODYMAP.forExam(p, id);
    const pick = UI.picks['exam:' + id];
    return '<div class="exam-result' + (id === focusId ? ' fresh' : '') + '" data-id="' + id + '"><b>' + exam.name + '</b><br>' +
      UI.bold(escapeHtml(p.examResults[id] || '이 검사의 소견이 준비되지 않았습니다. 다른 검사로 확인하세요.')) +
      (can3d ? '<div class="exam-3d"><button type="button" class="btn-3d" data-3d="' + id + '">' + can3d.button + '</button>' +
        (pick ? '<span class="' + (pick.ok ? 'ok' : 'warn') + '">' + (pick.ok ? '✓ 정확한 위치를 짚었습니다' : '△ 위치를 다시 확인해 보세요') + '</span>' : '') + '</div>' : '') +
      '</div>';
  }).join('');
  log.querySelectorAll('.btn-3d').forEach((b) => b.addEventListener('click', () =>
    BODYMAP.openExam(p, b.dataset['3d'], (r) => {
      if (r && UI.cur === p) { UI.picks['exam:' + b.dataset['3d']] = r; UI.renderExamLog(b.dataset['3d']); UI.touch(); }
    })));
  const el = focusId && log.querySelector('[data-id="' + focusId + '"]');
  if (el) el.scrollIntoView({ block: 'nearest' });
  else log.scrollTop = 0;
};

// ── ③ 진단 ──
// 진단명 하나만 고르는 게 아니라 단계와 자극성까지 판정하게 한다.
// 같은 진단이라도 단계·자극성이 다르면 CPG 권고 중재와 용량이 달라지기
// 때문이고, 이 판정이 그대로 ⑤ 처방의 근거가 된다.
UI.STAGES = [
  { v: 'acute', label: '급성 (6주 미만)' },
  { v: 'subacute', label: '아급성 (6~12주)' },
  { v: 'chronic', label: '만성 (12주 초과 · 재발성)' },
];
UI.IRRITABILITY = [
  { v: 'high', label: '높음 — 안정 시·야간 통증, 가벼운 활동에도 유발되고 오래 간다' },
  { v: 'moderate', label: '중간 — 중등도 활동에서 유발되고 몇 분 안에 가라앉는다' },
  { v: 'low', label: '낮음 — 강한 활동에서만 나타나고 곧바로 가라앉는다' },
];

// 진료 방향 — 이 환자를 물리치료실에서 봐도 되는가.
// 적신호 환자를 가려내는 것이 진단명을 맞히는 것보다 먼저다.
UI.TRIAGE = [
  { v: 'treat', label: '물리치료 진행 — 의뢰가 필요한 소견이 없다' },
  { v: 'both', label: '물리치료와 의뢰 병행 — 치료하면서 의사 진료·추가 검사도 받게 한다' },
  { v: 'hold', label: '치료 보류 · 즉시 의뢰 — 지금 물리치료를 하면 안 된다' },
];
// 정답: 환자에 정해 두었으면 그것을, 아니면 '의뢰'가 권고 중재에 있는지로 정한다.
// 체중 관리처럼 급하지 않은 의뢰뿐인 환자(triageEither)는 두 답을 모두 인정한다.
UI.triageKey = function (p) {
  if (p.correctTriage) return { best: [p.correctTriage], part: p.partialTriage || [] };
  const refer = p.treatments.some((t) => t.recommended && (RX.plans[p.id + ':' + t.id] || {}).proto === 'referral');
  if (['p6', 'p12'].includes(p.id)) return { best: ['treat', 'both'], part: [] };
  return refer ? { best: ['both'], part: ['treat'] } : { best: ['treat'], part: ['both'] };
};
UI.DX_MAX = { name: 6, stage: 1, irr: 1, triage: 2 };

UI.renderDx = function () {
  const wrap = document.getElementById('dx-list');
  const radios = (name, opts, cls) => opts.map((o) =>
    '<label class="' + cls + '"><input type="radio" name="' + name + '" value="' + o.v + '"> ' + o.label + '</label>'
  ).join('');

  wrap.innerHTML =
    '<div class="dx-section"><h4>1) 감별진단 — 가장 가능성 높은 진단 하나 (' +
    UI.cur.diagnosisOptions.length + '개 중 택 1)</h4><div class="dx-grid">' +
    UI.cur.diagnosisOptions.map((d) =>
      '<label class="dx-opt"><input type="radio" name="dx" value="' + d.id + '"> ' + d.name + '</label>'
    ).join('') + '</div></div>' +
    '<div class="dx-section"><h4>2) 단계 — 발병 후 경과</h4>' +
    '<div class="dx-inline">' + radios('stage', UI.STAGES, 'dx-chip') + '</div></div>' +
    '<div class="dx-section"><h4>3) 자극성 (irritability) — 조직이 자극에 얼마나 예민한가</h4>' +
    '<div class="dx-note">치료 강도를 정하는 기준입니다. 자극성이 높으면 낮은 등급의 가동술과 통증 없는 범위의 운동으로, 낮으면 끝범위·고부하로 갑니다.</div>' +
    radios('irr', UI.IRRITABILITY, 'dx-opt') + '</div>' +
    '<div class="dx-section"><h4>4) 진료 방향 — 물리치료를 해도 되는 상태인가</h4>' +
    '<div class="dx-note">문진과 검사에서 적신호가 있었는지 되짚어 보고 정하세요.</div>' +
    radios('triage', UI.TRIAGE, 'dx-opt') + '</div>';
  // 이어서 하는 진료라면 골라 둔 것을 되살린다
  [['dx', 'selDx'], ['stage', 'selStage'], ['irr', 'selIrr'], ['triage', 'selTriage']].forEach(([name, key]) => {
    wrap.querySelectorAll('input[name="' + name + '"]').forEach((r) => {
      r.checked = UI[key] === r.value;
      r.addEventListener('change', () => { UI[key] = r.value; UI.touch(); });
    });
  });
};

// ── ④ 치료계획 ──
UI.renderTx = function () {
  const wrap = document.getElementById('tx-list');
  wrap.innerHTML = VISIT.plan(UI.cur) + '<h4 class="visit-h">적용할 중재 (여러 개 고르기)</h4>' + UI.cur.treatments.map((t) =>
    '<label class="tx-opt"><input type="checkbox" value="' + t.id + '"' + (UI.selTx.includes(t.id) ? ' checked' : '') + '> ' + t.name + '</label>'
  ).join('');
  VISIT.bindPlan(wrap);
  wrap.querySelectorAll('.tx-opt input').forEach((c) => {
    c.addEventListener('change', () => {
      UI.selTx = [...wrap.querySelectorAll('.tx-opt input:checked')].map((x) => x.value);
      UI.renderRx();   // 고른 중재가 바뀌면 처방 화면도 따라간다
      UI.touch();
    });
  });
  UI.renderRx();
};

// ── ⑤ 중재 처방 ──
// ④에서 고른 중재마다 실제 적용 조건(강도·시간·횟수·표적)을 정하게 한다.
// 선택은 UI.selRx[중재id][항목id] = 값 으로 모인다.
UI.renderRx = function () {
  const wrap = document.getElementById('rx-list');
  if (!wrap || !UI.cur) return;
  const p = UI.cur;
  const chosen = p.treatments.filter((t) => UI.selTx.includes(t.id));

  if (!chosen.length) {
    wrap.innerHTML = '<div class="rx-empty">④ 치료계획에서 중재를 먼저 선택하세요.<br>' +
      '선택한 중재가 여기에 하나씩 카드로 나타나고, 카드마다 적용 조건을 정하게 됩니다.</div>';
    UI.updateRxBadge();
    return;
  }

  // 카드를 전부 펼쳐 두면 스크롤이 수천 픽셀이 된다.
  // 아직 안 끝난 것 중 첫 번째만 열고 나머지는 접어 둔다.
  const firstOpen = chosen.find((t) => {
    const cur = UI.selRx[t.id] || {};
    return RX.spec(p, t).fields.some((f) => cur[f.id] == null);
  });
  const totalFields = chosen.reduce((s, t) => s + RX.spec(p, t).fields.length, 0);
  const doneFields = chosen.reduce((s, t) => {
    const cur = UI.selRx[t.id] || {};
    return s + RX.spec(p, t).fields.filter((f) => cur[f.id] != null).length;
  }, 0);

  wrap.innerHTML = '<div class="rx-summary">처방 ' + chosen.length + '건 · 항목 ' +
    doneFields + '/' + totalFields + ' 작성' +
    (firstOpen ? '' : ' — <b class="ok">모두 완료</b>') + '</div>' +
    chosen.map((t) => {
    const spec = RX.spec(p, t);
    const cur = UI.selRx[t.id] || {};
    const fields = spec.fields.map((f) => {
      const opts = f.opts.map((o) => {
        const on = cur[f.id] === o.v;
        return '<label class="rx-opt' + (on ? ' on' : '') + '">' +
          '<input type="radio" name="rx-' + t.id + '-' + f.id + '" value="' + o.v + '"' + (on ? ' checked' : '') + '>' +
          '<span class="rx-opt-label">' + o.label + '</span>' +
          (o.note ? '<span class="rx-opt-note">' + o.note + '</span>' : '') + '</label>';
      }).join('');
      return '<div class="rx-field" data-tx="' + t.id + '" data-field="' + f.id + '">' +
        '<div class="rx-field-head">' + f.label +
        (f.hint ? '<span class="rx-hint">' + f.hint + '</span>' : '') + '</div>' +
        '<div class="rx-opts">' + opts + '</div></div>';
    }).join('');

    const total = spec.fields.length;
    const done = spec.fields.filter((f) => cur[f.id] != null).length;
    return '<details class="rx-card' + (done === total ? ' complete' : '') + '"' +
      (firstOpen && firstOpen.id === t.id ? ' open' : '') + '>' +
      '<summary><span class="rx-cat">' + spec.cat + '</span>' +
      '<span class="rx-tx-name">' + t.name + '</span>' +
      '<span class="rx-progress">' + done + '/' + total + '</span></summary>' +
      '<div class="rx-body"><div class="rx-proto">' + spec.name +
      (spec.ref ? '<div class="rx-ref">' + spec.ref + '</div>' : '') + '</div>' +
      UI.rx3dHtml(p, t) + fields +
      '<div class="rx-card-foot"><button type="button" class="rx-clear" data-tx="' + t.id + '">이 처방 초기화</button></div>' +
      '</div></details>';
  }).join('');

  wrap.querySelectorAll('.rx-field input').forEach((r) => {
    r.addEventListener('change', () => {
      const fld = r.closest('.rx-field');
      const txId = fld.dataset.tx;
      if (!UI.selRx[txId]) UI.selRx[txId] = {};
      UI.selRx[txId][fld.dataset.field] = r.value;
      fld.querySelectorAll('.rx-opt').forEach((l) => l.classList.toggle('on', l.contains(r)));
      UI.refreshRxProgress(txId);
      UI.updateRxBadge();
      UI.saveDraft();
    });
  });
  wrap.querySelectorAll('.btn-3d').forEach((b) => b.addEventListener('click', () => {
    const t = p.treatments.find((x) => x.id === b.dataset['3d']);
    BODYMAP.openTx(p, t, (r) => {
      if (!r || UI.cur !== p) return;
      UI.picks['tx:' + t.id] = r;
      b.parentNode.outerHTML = UI.rx3dHtml(p, t);
      UI.saveDraft();
    });
  }));
  wrap.querySelectorAll('.rx-clear').forEach((b) => {
    b.addEventListener('click', () => { delete UI.selRx[b.dataset.tx]; UI.renderRx(); UI.saveDraft(); });
  });
  UI.updateRxBadge();
};

// 전극·손을 어디에 놓을지 3D 인체에서 직접 짚는 단추 (점수에는 넣지 않는다)
UI.rx3dHtml = function (p, t) {
  const c = window.BODYMAP && BODYMAP.forTx(p, t);
  if (!c) return '';
  const pick = UI.picks['tx:' + t.id];
  if (pick) return '<div class="rx-3d"><span class="' + (pick.ok ? 'ok' : 'warn') + '">' +
    (pick.ok ? '✓ 적용 위치를 정확히 짚었습니다' : '△ 적용 위치가 벗어났습니다. 해설에서 확인하세요') + '</span></div>';
  return '<div class="rx-3d"><button type="button" class="btn-3d" data-3d="' + t.id + '">' + c.button + '</button></div>';
};

// 카드를 다시 그리지 않고 진행 표시만 갱신한다 (열어 둔 카드가 닫히지 않도록)
UI.refreshRxProgress = function (txId) {
  const t = UI.cur.treatments.find((x) => x.id === txId);
  if (!t) return;
  const spec = RX.spec(UI.cur, t);
  const cur = UI.selRx[txId] || {};
  const done = spec.fields.filter((f) => cur[f.id] != null).length;
  const card = document.querySelector('.rx-field[data-tx="' + txId + '"]').closest('.rx-card');
  card.querySelector('.rx-progress').textContent = done + '/' + spec.fields.length;
  card.classList.toggle('complete', done === spec.fields.length);

  // 위쪽 요약 줄도 같이 갱신한다 (카드를 다시 그리지 않으므로 직접 고친다)
  const sum = document.querySelector('.rx-summary');
  if (!sum) return;
  const chosen = UI.cur.treatments.filter((x) => UI.selTx.includes(x.id));
  let tot = 0, got = 0;
  chosen.forEach((x) => {
    const sp = RX.spec(UI.cur, x); const c = UI.selRx[x.id] || {};
    tot += sp.fields.length;
    got += sp.fields.filter((f) => c[f.id] != null).length;
  });
  sum.innerHTML = '처방 ' + chosen.length + '건 · 항목 ' + got + '/' + tot + ' 작성' +
    (got === tot ? ' — <b class="ok">모두 완료</b>' : '');
};

// 미완성 처방 개수 = 탭 배지
UI.rxIncomplete = function () {
  if (!UI.cur) return [];
  return UI.cur.treatments.filter((t) => UI.selTx.includes(t.id)).filter((t) => {
    const spec = RX.spec(UI.cur, t);
    const cur = UI.selRx[t.id] || {};
    return spec.fields.some((f) => cur[f.id] == null);
  });
};

UI.updateRxBadge = function () {
  const el = document.getElementById('rx-badge');
  if (!el) return;
  const n = UI.rxIncomplete().length;
  el.textContent = n ? String(n) : '';
  el.className = 'tab-badge' + (n ? ' warn' : '');
};

// ── 채점 ──
UI.submit = async function () {
  if (!UI.cur || UI.busy) return;
  if (!UI.selDx) { alert('진단명을 선택하세요. (③ 진단 탭)'); UI.showTab('dx'); return; }
  if (!UI.selStage) { alert('단계(급성/아급성/만성)를 판정하세요. (③ 진단 탭)'); UI.showTab('dx'); return; }
  if (!UI.selIrr) { alert('자극성(irritability)을 판정하세요. (③ 진단 탭)'); UI.showTab('dx'); return; }
  if (!UI.selTriage) { alert('진료 방향(치료 진행 · 의뢰)을 판정하세요. (③ 진단 탭)'); UI.showTab('dx'); return; }
  if (UI.selTx.length === 0) { alert('치료계획을 1개 이상 선택하세요. (④ 치료계획 탭)'); UI.showTab('tx'); return; }
  const incomplete = UI.rxIncomplete();
  if (incomplete.length) {
    if (!confirm('처방이 끝나지 않은 중재가 ' + incomplete.length + '개 있습니다.\n\n' +
      incomplete.map((t) => '· ' + t.name).join('\n') +
      '\n\n비워 둔 항목은 0점으로 처리됩니다. 이대로 제출할까요?')) { UI.showTab('rx'); return; }
  }
  if (UI.apiChat.length < 2) {
    if (!confirm('문진 대화가 거의 없습니다. 이대로 제출할까요? (문진 점수가 낮아집니다)')) return;
  }
  UI.busy = true;
  UI.saveDraft();
  const btn = document.getElementById('btn-submit');
  btn.disabled = true; btn.textContent = '채점 중... (AI가 문진을 평가하고 있습니다)';

  const p = UI.cur;
  // 1) 문진 평가
  // 몇 초째 기다리는지 보여 준다. 아무 변화가 없으면 학생은 멈춘 줄 알고
  // 새로고침해 버리고, 그러면 채점을 처음부터 다시 해야 한다.
  const grade = await evaluateHistoryBounded(p, UI.apiChat, (sec) => {
    btn.textContent = '채점 중... (AI가 문진을 평가하고 있습니다 · ' + sec + '초)';
  });
  let histItems = grade.items;
  if (!grade.byAI && useAI()) {
    UI.toast('AI 채점이 늦어 내장 채점으로 처리했습니다. 점수는 정상적으로 기록됩니다.', 6000);
  }
  // 누락 항목 보정 (평가에 빠진 id는 미유도 처리)
  histItems = p.keyHistory.map((k) => {
    const found = histItems.find((i) => i.id === k.id);
    return { id: k.id, label: k.label, elicited: !!(found && found.elicited), evidence: (found && found.evidence) || '' };
  });
  const histScore = round1((histItems.filter((i) => i.elicited).length / p.keyHistory.length) * 10);

  // 2) 검사 채점
  const hits = p.requiredExams.filter((id) => UI.performed.includes(id));
  const relevant = new Set([...p.requiredExams, ...p.relatedExams]);
  const base = (hits.length / p.requiredExams.length) * 8;
  const eff = UI.performed.length > 0
    ? (UI.performed.filter((id) => relevant.has(id)).length / UI.performed.length) * 2 : 0;
  const examScore = round1(base + eff);

  // 3) 진단 채점 — 진단명 6 + 단계 1 + 자극성 1 + 진료 방향 2
  let dxNameScore = 0;
  if (UI.selDx === p.correctDx) dxNameScore = UI.DX_MAX.name;
  else if (p.partialDx.includes(UI.selDx)) dxNameScore = UI.DX_MAX.name / 2;
  const gradePick = (pick, right, partial) =>
    pick === right ? 1 : ((partial || []).includes(pick) ? 0.5 : 0);
  const stageScore = gradePick(UI.selStage, p.correctStage, p.partialStage);
  const irrScore = gradePick(UI.selIrr, p.correctIrritability, p.partialIrritability);
  const tri = UI.triageKey(p);
  const triageScore = tri.best.includes(UI.selTriage) ? 2 : tri.part.includes(UI.selTriage) ? 1 : 0;
  const dxScore = round1(dxNameScore + stageScore + irrScore + triageScore);

  // 4) 치료 채점 — 무엇을 할지
  const recTx = p.treatments.filter((t) => t.recommended);
  const gradeW = { A: 3, B: 2, C: 1 };
  const maxW = recTx.reduce((s, t) => s + (gradeW[t.grade] || 1), 0);
  const earned = recTx.filter((t) => UI.selTx.includes(t.id)).reduce((s, t) => s + (gradeW[t.grade] || 1), 0);
  const badCount = p.treatments.filter((t) => !t.recommended && !t.neutral && UI.selTx.includes(t.id)).length;
  const txScore = round1(Math.max(0, Math.min(10, (earned / maxW) * 10 - badCount * 2)));

  // 5) 처방 채점 — 어떻게 할지
  // 고른 중재 중 "권고 중재이면서 정답 용량이 정의된 것"만 채점한다.
  // 비권고 중재를 고른 벌점은 ④에서 이미 매겨졌으므로 여기서 또 깎지 않는다.
  const rxDetail = [];
  p.treatments.forEach((t) => {
    if (!UI.selTx.includes(t.id)) return;
    const spec = RX.spec(p, t);
    const chosenRx = UI.selRx[t.id] || {};
    const acc = t.recommended ? RX.scoreOne(spec, chosenRx) : null;
    rxDetail.push({
      txId: t.id, txName: t.name, proto: spec.proto, protoName: spec.name,
      recommended: !!t.recommended, accuracy: acc, chosen: Object.assign({}, chosenRx),
    });
  });
  const graded = rxDetail.filter((d) => d.accuracy != null);
  const rxScore = graded.length
    ? round1((graded.reduce((s, d) => s + d.accuracy, 0) / graded.length) * 10) : 0;

  const record = {
    done: true, when: new Date().toISOString(),
    chat: UI.chat, performed: UI.performed.slice(),
    dx: UI.selDx, stage: UI.selStage, irritability: UI.selIrr, triage: UI.selTriage,
    picks: Object.assign({}, UI.picks),
    tx: UI.selTx.slice(), rx: JSON.parse(JSON.stringify(UI.selRx)), rxDetail,
    histItems,
    visit: { goal: UI.goal, consent: UI.consent, soap: Object.assign({}, UI.soap) },
    scores: {
      hist: histScore, exam: examScore, dx: dxScore, tx: txScore, rx: rxScore,
      dxName: dxNameScore, dxStage: stageScore, dxIrr: irrScore, dxTriage: triageScore,
      total: round1(histScore + examScore + dxScore + txScore + rxScore),
    },
  };
  UI.state.records[p.id] = record;
  UI.dropDraft(p.id);
  UI.save();
  markBedDone(p.id);
  UI.updateProgress();
  // 교수님 시트로 결과 전송 (설정되어 있을 때만).
  // 채점 화면을 막지 않도록 기다리지 않는다. 실패하면 보관함에 쌓였다가
  // 다음 제출·다음 접속 때 자동으로 다시 올라간다.
  if (window.COLLECT && COLLECT.enabled()) {
    COLLECT.submit(p, record, {
      className: UI.state.className,
      studentId: UI.state.studentId,
      studentName: UI.state.studentName,
    }).then((r) => {
      if (r && r.ok === false) UI.toast('결과 전송이 지연되고 있습니다 — 자동으로 다시 시도합니다 (대기 ' + r.queued + '건)');
    });
  }

  btn.disabled = false; btn.textContent = '진료 완료 · 채점하기';
  UI.busy = false;
  if (UI.cur !== p) return;
  document.querySelectorAll('.cm-tab').forEach((t) => { t.style.display = t.dataset.tab === 'result' ? '' : 'none'; });
  UI.showTab('result');
  UI.renderResult(record);
};

// ── 결과 리포트 ──
function bar(score, max) {
  const pct = Math.round((score / max) * 100);
  const cls = pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'bad';
  return '<div class="bar"><div class="bar-fill ' + cls + '" style="width:' + pct + '%"></div></div>' +
         '<span class="bar-num">' + score + ' / ' + max + '</span>';
}

UI.renderResult = function (r) {
  const p = UI.cur;
  // ⑤ 처방 단계가 생기기 전에 저장된 기록도 열 수 있어야 한다.
  // 그 시절 기록에는 rx·stage·irritability 가 아예 없으므로 0으로 채운다.
  const s = Object.assign({ rx: 0, dxName: r.scores.dx, dxStage: 0, dxIrr: 0 }, r.scores);
  // 배점이 바뀌기 전(진단명 7 · 단계 1.5 · 자극성 1.5) 기록은 그때 배점으로 보여 준다
  const dm = s.dxTriage == null ? { name: 7, stage: 1.5, irr: 1.5, triage: 0 } : UI.DX_MAX;
  const missedExams = p.requiredExams.filter((id) => !r.performed.includes(id));
  const relevant = new Set([...p.requiredExams, ...p.relatedExams]);
  const unnecessary = r.performed.filter((id) => !relevant.has(id));
  const dxChosen = p.diagnosisOptions.find((d) => d.id === r.dx);
  const dxCorrect = p.diagnosisOptions.find((d) => d.id === p.correctDx);
  const gradeLabel = { A: 'A(강력 권고)', B: 'B(권고)', C: 'C(약한 근거)', D: 'D(근거 상충)', E: 'E(이론·기초연구)', F: 'F(전문가 의견)', X: '비권고/부적절' };

  let html = '<div class="result-head"><h3>진료 결과 리포트 — ' + p.name + '</h3>' +
    '<div class="total-score">' + s.total + ' <small>/ 50점</small></div></div>';

  html += '<div class="score-row"><span class="score-label">① 문진</span>' + bar(s.hist, 10) + '</div>';
  html += '<div class="score-row"><span class="score-label">② 이학적 검사</span>' + bar(s.exam, 10) + '</div>';
  html += '<div class="score-row"><span class="score-label">③ 진단</span>' + bar(s.dx, 10) + '</div>';
  html += '<div class="score-row"><span class="score-label">④ 치료계획</span>' + bar(s.tx, 10) + '</div>';
  html += '<div class="score-row"><span class="score-label">⑤ 중재 처방</span>' + bar(s.rx == null ? 0 : s.rx, 10) + '</div>';

  // 문진 상세
  html += '<details open><summary>① 문진 상세 — 핵심 항목 ' + r.histItems.filter((i) => i.elicited).length + '/' + r.histItems.length + ' 유도</summary><ul>';
  r.histItems.forEach((i) => {
    html += '<li class="' + (i.elicited ? 'ok' : 'miss') + '">' + (i.elicited ? '✓' : '✗') + ' ' + i.label + UI.missTip(p, i) + '</li>';
  });
  html += '</ul>';
  if (useAI() && r.chat && r.chat.length > 1) {
    html += '<div id="ai-fb">' + (r.aiFeedback ? '<div class="explain">' + escapeHtml(r.aiFeedback) + '</div>'
      : '<button type="button" class="btn-secondary" id="btn-ai-fb">AI 지도교수의 문진 피드백 받기</button>') + '</div>';
  }
  html += '</details>';

  // 검사 상세
  html += '<details open><summary>② 검사 상세</summary>';
  if (missedExams.length) {
    html += '<p class="miss"><b>빠뜨린 필수검사:</b> ' + missedExams.map((id) => findExam(p.region, id).name).join(', ') + '</p>';
  } else {
    html += '<p class="ok">필수검사를 모두 시행했습니다. 훌륭합니다!</p>';
  }
  if (unnecessary.length) {
    html += '<p class="warn"><b>관련성 낮은 검사:</b> ' + unnecessary.map((id) => findExam(p.region, id).name).join(', ') + '</p>';
  }
  html += VISIT.meaning(p, r) + UI.pickSummary(p, r) + '</details>';

  // 진단 상세 — 진단명 · 단계 · 자극성
  const labelOf = (list, v) => { const o = list.find((x) => x.v === v); return o ? o.label : '(미선택)'; };
  const verdict = (got, full) => got === full ? 'ok' : got > 0 ? 'warn' : 'miss';
  html += '<details open><summary>③ 진단 해설 — ' + s.dx + '/10 ' +
    '(진단명 ' + s.dxName + '/' + dm.name + ' · 단계 ' + s.dxStage + '/' + dm.stage + ' · 자극성 ' + s.dxIrr + '/' + dm.irr +
    (dm.triage ? ' · 진료 방향 ' + s.dxTriage + '/' + dm.triage : '') + ')</summary>';
  html += '<p>선택한 진단: <b class="' + verdict(s.dxName, dm.name) + '">' + (dxChosen ? dxChosen.name : '-') + '</b></p>';
  if (s.dxName < dm.name) html += '<p>정답: <b class="ok">' + dxCorrect.name + '</b></p>';
  html += '<p class="explain">' + p.dxExplanation + '</p>';

  html += '<table class="tx-table"><tr><th>판정 항목</th><th>내가 고른 것</th><th>정답</th><th>해설</th></tr>' +
    '<tr class="' + verdict(s.dxStage, dm.stage) + '"><td>단계</td><td>' + labelOf(UI.STAGES, r.stage) + '</td>' +
    '<td>' + labelOf(UI.STAGES, p.correctStage) + '</td><td>' + p.stageNote + '</td></tr>' +
    '<tr class="' + verdict(s.dxIrr, dm.irr) + '"><td>자극성</td><td>' + labelOf(UI.IRRITABILITY, r.irritability) + '</td>' +
    '<td>' + labelOf(UI.IRRITABILITY, p.correctIrritability) + '</td><td>' + p.irritabilityNote + '</td></tr>' +
    (dm.triage ? '<tr class="' + verdict(s.dxTriage, dm.triage) + '"><td>진료 방향</td><td>' + labelOf(UI.TRIAGE, r.triage) + '</td>' +
      '<td>' + UI.triageKey(p).best.map((v) => labelOf(UI.TRIAGE, v)).join('<br>또는 ') + '</td><td>' + (p.triageNote || UI.triageDefaultNote(p)) + '</td></tr>' : '') +
    '</table></details>';

  // 치료 상세
  html += '<details open><summary>④ 치료계획 상세 (권고등급 기준)</summary><table class="tx-table"><tr><th>중재</th><th>등급</th><th>선택</th><th>비고</th></tr>';
  p.treatments.forEach((t) => {
    const sel = r.tx.includes(t.id);
    const cls = t.recommended ? (sel ? 'ok' : 'miss') : (sel ? (t.neutral ? 'neutral-pick' : 'bad-pick') : '');
    html += '<tr class="' + cls + '"><td>' + t.name + '</td><td>' + (gradeLabel[t.grade] || t.grade) + '</td><td>' +
      (sel ? '✔' : '—') + '</td><td>' + t.note + '</td></tr>';
  });
  html += '</table><p class="cpg-ref">근거: ' + p.cpgRef + '</p></details>';

  // 처방 상세 — 항목별로 내가 고른 값과 CPG 권장 용량을 나란히 놓는다
  const detail = r.rxDetail || [];
  const gradedRx = detail.filter((d) => d.accuracy != null);
  html += '<details open><summary>⑤ 중재 처방 상세 — ' + (s.rx == null ? 0 : s.rx) + '/10' +
    (gradedRx.length ? ' (채점 대상 ' + gradedRx.length + '건)' : '') + '</summary>';
  if (!detail.length) {
    html += '<p class="miss">처방한 중재가 없습니다.</p>';
  } else {
    detail.forEach((d) => {
      const t = p.treatments.find((x) => x.id === d.txId);
      if (!t) return;
      const spec = RX.spec(p, t);
      const pct = d.accuracy == null ? null : Math.round(d.accuracy * 100);
      html += '<div class="rx-result' + (d.accuracy == null ? ' unscored' : pct >= 80 ? ' good' : pct >= 50 ? ' mid' : ' bad') + '">' +
        '<div class="rx-result-head"><b>' + t.name + '</b>' +
        '<span class="rx-result-score">' + (pct == null ? '채점 제외 (이 환자에게 권고되지 않는 중재)' : '처방 정확도 ' + pct + '%') + '</span></div>' +
        '<div class="rx-result-proto">' + spec.name + '</div>';
      html += '<table class="tx-table"><tr><th>항목</th><th>내 처방</th><th>권장</th></tr>';
      spec.fields.forEach((f) => {
        const mine = (d.chosen || {})[f.id];
        const hasKey = spec.best[f.id] != null;
        const cls = !hasKey ? '' : RX.scoreField(spec, f.id, mine) === 1 ? 'ok'
          : RX.scoreField(spec, f.id, mine) === 0.5 ? 'warn' : 'miss';
        const bestV = hasKey ? (Array.isArray(spec.best[f.id]) ? spec.best[f.id][0] : spec.best[f.id]) : null;
        html += '<tr class="' + cls + '"><td>' + f.label + '</td>' +
          '<td>' + (mine ? RX.label(spec, f.id, mine) : '<i>미선택</i>') + '</td>' +
          '<td>' + (hasKey ? RX.label(spec, f.id, bestV) : '—') + '</td></tr>';
      });
      html += '</table>';
      if (spec.tip) html += '<p class="explain">' + spec.tip + '</p>';
      html += '</div>';
    });
  }
  html += '</details>' + VISIT.result(p, r);

  document.getElementById('pane-result').innerHTML =
    '<div class="result-scroll">' + UI.bold(html) + '</div>' +
    '<div class="result-actions">' +
    (window.FOLLOWUP ? '<button type="button" class="btn-secondary" id="btn-followup">' + FOLLOWUP.buttonLabel(r) + '</button> ' : '') +
    '<button onclick="UI.closeConsult()" class="btn-primary">물리치료실로 돌아가기</button></div>';
  const fu = document.getElementById('btn-followup');
  if (fu) fu.addEventListener('click', () => FOLLOWUP.open(p, r));
  const fb = document.getElementById('btn-ai-fb');
  if (fb) fb.addEventListener('click', async () => {
    fb.disabled = true; fb.textContent = '대화를 읽고 있습니다…';
    try {
      const chat = r.chat.slice(1);
      r.aiFeedback = await historyFeedback(p, chat, r.histItems);
      UI.save();
      const box = document.getElementById('ai-fb');
      if (box && UI.cur === p) box.innerHTML = '<div class="explain">' + escapeHtml(r.aiFeedback) + '</div>';
    } catch (e) { fb.disabled = false; fb.textContent = '피드백을 받지 못했습니다. 다시 시도'; }
  });
};

// 놓친 문진 항목마다 모범 질문과 묻는 까닭을 붙인다
UI.missTip = function (p, item) {
  if (item.elicited) return '';
  const t = HISTORY.tip(p, item.id);
  if (!t.q) return '';
  return '<div class="miss-tip">이렇게 물어보세요: “' + escapeHtml(t.q) + '”<br>' + escapeHtml(t.why) + '</div>';
};
UI.triageDefaultNote = function (p) {
  const k = UI.triageKey(p);
  if (k.best.length > 1) return '즉시 의뢰할 적신호는 없다. 체중 관리 상담은 치료와 함께 권할 수 있어 두 답을 모두 인정한다.';
  return k.best[0] === 'both'
    ? '적신호는 없지만 의사의 판단이나 추가 검사가 필요한 부분이 있어, 치료를 하면서 의뢰를 함께 진행한다.'
    : '문진과 검사에서 적신호가 없고 물리치료 적응증이 뚜렷하다. 반응이 없거나 악화되면 그때 의뢰한다.';
};
UI.pickSummary = function (p, r) {
  const keys = Object.keys(r.picks || {});
  if (!keys.length) return '';
  return '<p><b>3D 위치 선택</b> (점수에는 넣지 않습니다)</p><ul>' + keys.map((k) => {
    const [kind, id] = k.split(':');
    const nm = kind === 'exam' ? (findExam(p.region, id) || {}).name : (p.treatments.find((t) => t.id === id) || {}).name;
    const v = r.picks[k];
    return '<li class="' + (v.ok ? 'ok' : 'warn') + '">' + (v.ok ? '✓ ' : '△ ') + nm + ' — ' + escapeHtml(v.text || '') + '</li>';
  }).join('') + '</ul>';
};

// ── 종합 리포트 ──
UI.showFinal = function () {
  const modal = document.getElementById('final-modal');
  modal.style.display = 'flex';
  let total = 0;
  let rows = PATIENTS.map((p, i) => {
    const r = UI.state.records[p.id];
    const s = r ? r.scores : { hist: '-', exam: '-', dx: '-', tx: '-', rx: '-', total: 0 };
    total += r ? s.total : 0;
    return '<tr><td>' + (i + 1) + '</td><td>' + p.name + '</td><td>' + p.cpgRef.split(':')[0] + '</td>' +
      '<td>' + s.hist + '</td><td>' + s.exam + '</td><td>' + s.dx + '</td><td>' + s.tx + '</td>' +
      '<td>' + (s.rx == null ? '-' : s.rx) + '</td><td><b>' + s.total + '</b></td></tr>';
  }).join('');
  const avg = round1(total / PATIENTS.length);
  const grade = avg >= 45 ? 'A' : avg >= 40 ? 'B' : avg >= 35 ? 'C' : avg >= 30 ? 'D' : 'F';
  document.getElementById('final-body').innerHTML =
    '<h2>종합 성적표</h2><p class="final-student">' + UI.studentLabel() + ' · ' + new Date().toLocaleDateString('ko-KR') + '</p>' +
    '<table class="final-table"><tr><th>베드</th><th>환자</th><th>질환(CPG)</th><th>문진</th><th>검사</th><th>진단</th><th>치료</th><th>처방</th><th>총점/50</th></tr>' +
    rows + '</table>' +
    '<div class="final-total">평균 <b>' + avg + '</b> / 50점 — 등급 <b class="final-grade">' + grade + '</b></div>' +
    '<div class="result-actions">' +
    '<button class="btn-primary" onclick="UI.downloadReport()">결과 다운로드 (.txt)</button> ' +
    '<button class="btn-secondary" onclick="window.print()">인쇄</button> ' +
    '<button class="btn-secondary" onclick="document.getElementById(\'final-modal\').style.display=\'none\'">닫기</button></div>';
};

UI.downloadReport = function () {
  let txt = '근골격계 물리치료 가상환자 시뮬레이션 — 결과 리포트\n';
  txt += '학생: ' + UI.state.studentName + ' / 일시: ' + new Date().toLocaleString('ko-KR') + '\n';
  txt += '='.repeat(60) + '\n';
  let total = 0;
  PATIENTS.forEach((p, i) => {
    const r = UI.state.records[p.id];
    if (!r) return;
    const s = r.scores;
    total += s.total;
    txt += '\n[베드 ' + (i + 1) + '] ' + p.name + ' — ' + p.cpgRef + '\n';
    txt += '  문진 ' + s.hist + '/10, 검사 ' + s.exam + '/10, 진단 ' + s.dx + '/10, 치료 ' + s.tx + '/10, 처방 ' +
      (s.rx == null ? 0 : s.rx) + '/10 → 총점 ' + s.total + '/50\n';
    const missed = r.histItems.filter((h) => !h.elicited).map((h) => h.label);
    if (missed.length) txt += '  · 놓친 문진: ' + missed.join(' / ') + '\n';
    const missedEx = p.requiredExams.filter((id) => !r.performed.includes(id)).map((id) => findExam(p.region, id).name);
    if (missedEx.length) txt += '  · 놓친 필수검사: ' + missedEx.join(' / ') + '\n';
    txt += VISIT.report(p, r);
    if (r.triage && !UI.triageKey(p).best.includes(r.triage)) txt += '  · 진료 방향 판정 오답\n';
    if (r.stage !== p.correctStage) txt += '  · 단계 판정 오답 (정답: ' + p.correctStage + ')\n';
    if (r.irritability !== p.correctIrritability) txt += '  · 자극성 판정 오답 (정답: ' + p.correctIrritability + ')\n';
    (r.rxDetail || []).filter((d) => d.accuracy != null && d.accuracy < 0.8).forEach((d) => {
      txt += '  · 처방 용량 미흡: ' + d.txName + ' (' + Math.round(d.accuracy * 100) + '%)\n';
    });
  });
  txt += '\n' + '='.repeat(60) + '\n평균: ' + round1(total / PATIENTS.length) + ' / 50\n';
  const blob = new Blob(['﻿' + txt], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '가상환자시뮬레이션_결과_'
    + ([UI.state.studentId, UI.state.studentName].filter(Boolean).join('_') || '결과')
      .replace(/[\/:*?"<>|]/g, '_') + '.txt';
  a.click();
};

// ── 유틸 ──
function round1(n) { return Math.round(n * 10) / 10; }
function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
}

// ── 이벤트 바인딩 ──
window.addEventListener('DOMContentLoaded', () => {
  UI.initStart();
  if (window.VOICE) VOICE.init();
  document.querySelectorAll('.cm-tab').forEach((t) => {
    t.addEventListener('click', () => UI.showTab(t.dataset.tab));
  });
  document.getElementById('btn-close-consult').addEventListener('click', () => {
    if (UI.busy && document.getElementById('btn-submit').disabled) { UI.notice('채점이 끝날 때까지 잠시만 기다려 주세요.'); return; }
    if (UI.cur && !UI.isDone(UI.cur.id)) {
      if (!confirm('진료를 잠시 멈추고 나갈까요?\n지금까지 한 문진과 검사는 이 컴퓨터에 저장되고, 이 환자를 다시 열면 이어서 할 수 있습니다.')) return;
    }
    UI.closeConsult();
  });
  document.getElementById('btn-submit').addEventListener('click', () => UI.submit());
  document.getElementById('chat-send').addEventListener('click', () => UI.sendChat());
  document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); UI.sendChat(); }
  });
  document.getElementById('btn-final').addEventListener('click', () => UI.showFinal());
});
