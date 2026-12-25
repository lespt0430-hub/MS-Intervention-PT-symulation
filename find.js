// find.js — 환자와 치료실 찾기
//
// 앞 글자, 초성(ㄱㅁㅇ), 치다 만 글자(기ㅁ), 한영키를 잘못 누른 글자(rlaaldud),
// 가벼운 오타까지 알아듣는다. 고르면 그 앞의 걸어갈 수 있는 자리로 옮겨 준다.
const FIND = { recent: [], items: null, sel: 0 };

// ── 글자 다루기 ──────────────────────────────────────────────
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const PAIR = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const KEYS = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ', z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ', Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ' };
FIND.jamo = (s) => Array.from(s).map((c) => {
  const k = c.charCodeAt(0) - 0xac00;
  const L = k >= 0 && k < 11172 ? [CHO[Math.floor(k / 588)], JUNG[Math.floor((k % 588) / 28)], JONG[k % 28]] : [c];
  return L.map((x) => PAIR[x] || x).join('');
}).join('');
FIND.clean = (s) => String(s || '').replace(/[\s·()\-_,.]/g, '');
// 자모로 풀어 놓은 text 에서 q 를 찾는다. 글자의 첫소리에서만 시작한다 → [시작 글자, 끝 글자]
FIND.span = function (text, q) {
  const T = Array.from(text), J = T.map(FIND.jamo);
  if (/^[ㄱ-ㅎ]+$/.test(q)) {                       // 초성만 친 경우
    const n = q.length;
    for (let i = 0; i + n <= T.length; i++) { let ok = true; for (let k = 0; k < n && ok; k++) ok = J[i + k][0] === q[k]; if (ok) return [i, i + n]; }
    return null;
  }
  const w = FIND.jamo(q);
  for (let i = 0; i < T.length; i++) {
    let s = '', j = i;
    while (j < T.length && s.length < w.length) s += J[j++];
    if (s.startsWith(w)) return [i, j];
  }
  return null;
};
FIND.dist = function (a, b) {                      // 바꾸기·빼기·넣기·자리 바뀜을 한 번으로 센다
  const D = [];
  for (let i = 0; i <= a.length; i++) { D[i] = [i]; for (let j = 1; j <= b.length; j++) {
    if (!i) { D[0][j] = j; continue; }
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
  } }
  return D[a.length][b.length];
};
const inOrder = (t, q) => { let i = 0; for (const c of t) if (c === q[i]) i++; return i === q.length; };

// items: [{ name, keys:[다른 이름], text:'호소' }] → 점수가 낮을수록 위
FIND.search = function (items, raw) {
  let q = FIND.clean(raw);
  if (!q) return [];
  const run = (word, fuzzy) => items.map((it, n) => {
    let best = 99, span = null;
    [it.name, ...(it.keys || [])].forEach((name, k) => {
      const t = FIND.clean(name).toLowerCase(), s = FIND.span(t, word);
      let v = 99;
      if (s) v = (s[0] === 0 ? 0 : 2) + (k ? 1 : 0) + (it.room && !k ? -0.5 : 0);
      else if (word.length >= 2 && !/[ㄱ-ㅣ]/.test(word) && inOrder(t, word)) v = 5;
      else if (fuzzy && !k) {
        const a = FIND.jamo(word), b = FIND.jamo(t);
        if (a.length >= 4) { const d = Math.min(FIND.dist(a, b), FIND.dist(a, b.slice(0, a.length))); if (d <= (a.length >= 7 ? 2 : 1)) v = 7 + d; }
      }
      if (v < best) { best = v; span = k ? null : s; }
    });
    if (best > 6 && word.length >= 2 && !/^[ㄱ-ㅎ]+$/.test(word) && FIND.clean(it.text).includes(word)) { best = 6; span = null; }
    return { it, v: best, span, n };
  }).filter((r) => r.v < 99).sort((a, b) => a.v - b.v || a.n - b.n);
  if (/^[a-z]+$/i.test(q)) {                       // 영문 이름(EMG)이 아니면 한영키가 바뀐 것으로 본다
    const en = q.length > 1 ? run(q.toLowerCase(), false) : [];
    if (en.length) return en;
    q = Array.from(q).map((c) => KEYS[c] || KEYS[c.toLowerCase()] || c).join('');
  }
  const hit = run(q, false);
  return hit.length ? hit : run(q, true);
};

// ── 목록 ─────────────────────────────────────────────────────
FIND.ROOMS = [
  { id: 'gate', name: '출입문', keys: ['입구', '접수', '안내', '로비', '처음'], at: [0, -8.4, Math.PI] },
  { id: 'electro', name: '전기치료실', keys: ['물리치료실', '전치실', 'Electrotherapy'], at: [0, -4.2, Math.PI] },
  { id: 'manual', name: '도수치료실', keys: ['매뉴얼', 'Manual Therapy'], at: [-5.75, -8.2, Math.PI] },
  { id: 'exercise', name: '운동치료실', keys: ['재활운동실', '헬스장', 'Exercise Therapy'], at: [5.3, -5.2, -Math.PI / 2] },
  { id: 'func', name: '기능훈련실', keys: ['일상동작훈련', '작업치료실', '계단 훈련', '조리대', 'ADL', 'Functional Training'], at: [15.5, -3.9, Math.PI * 0.70] },
  { id: 'hydro', name: '수치료실', keys: ['풀장', '수영장', '물치료', 'Hydrotherapy'], at: [0, 0, Math.PI] },
  { id: 'wing', name: '통증물리치료실', keys: ['통합진료실', '진료실', '통합치료실', '기능통합치료실', 'Pain Physical Therapy'], at: [-0.6, 13.0, -Math.PI * 0.62] },
  { id: 'lab', name: '스포츠재활·운동검사실', keys: ['운동부하검사실', '운동검사실', '부하검사', '등속성', '근전도', 'EMG', 'Sports'], at: [-6.0, 12.4, Math.PI * 0.72] },
  { id: 'motion', name: '동작분석실', keys: ['보행분석', '균형검사', '점프', 'Motion'], at: [-6.6, 26.4, Math.PI * 0.70] },
];
FIND.build = function () {
  const rooms = FIND.ROOMS.map((r) => Object.assign({ room: true, count: 0 }, r));
  const E = GAME.ZONE.hydro; rooms.find((r) => r.id === 'hydro').at = [E.entryX, E.wallZ + 0.9, Math.PI];
  const people = GAME.beds.map((b) => {
    const at = GAME.roomAt(b.cx, b.cz), id = at.replace(/\d+$/, ''), R = rooms.find((r) => r.id === id), p = b.patient;
    if (R) R.count++;
    const no = id === 'manual' ? '도수 ' + (+at.slice(6) + 1) + '실' : '';
    return { bed: b, name: p.name, sub: p.sex + ' · ' + p.age + '세', where: no || (R ? R.name : ''), roomId: id, keys: [R && R.name, no].concat(R ? R.keys : []).filter(Boolean), text: p.chiefComplaint };
  });
  return rooms.concat(people);
};

// ── 설 자리 ──────────────────────────────────────────────────
// 출입문에서 걸어서 갈 수 있는 자리만 쓴다. 기구 사이 갇힌 틈으로 옮기면 나오지 못한다
FIND.cells = function () {
  if (FIND._cells) return FIND._cells;
  const S = 0.2, R = GAME.walkRects(), O = [...GAME.beds, ...(GAME.obstacles || [])], seen = new Set(), out = [];
  const free = (x, z) => R.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) && !O.some((b) => Math.abs(x - b.cx) < b.hw && Math.abs(z - b.cz) < b.hd);
  const q = [[0, Math.round(-8.4 / S)]]; seen.add(q[0].join());
  while (q.length) {
    const [i, j] = q.pop(); out.push([i * S, j * S]);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const k = (i + a) + ',' + (j + b); if (seen.has(k)) return; seen.add(k); if (free((i + a) * S, (j + b) * S)) q.push([i + a, j + b]); });
  }
  return (FIND._cells = out);
};
const turnTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
FIND.spot = function (it) {
  const C = FIND.cells();
  if (it.room) {
    let b = null, d = 1e9;
    C.forEach(([x, z]) => { const q = Math.hypot(x - it.at[0], z - it.at[1]); if (q < d) { d = q; b = [x, z]; } });
    return { x: b[0], z: b[1], yaw: it.at[2] };
  }
  if (it.spot) return it.spot;
  const bed = it.bed, room = GAME.roomAt(bed.cx, bed.cz), staff = [], v = new THREE.Vector3();
  let plate = null;
  GAME.scene.updateMatrixWorld();
  GAME.scene.traverse((o) => {
    if (o.userData.plate === it.name) { const p = o.getWorldPosition(new THREE.Vector3()); v.set(0, 0, 1).transformDirection(o.matrixWorld); plate = { x: p.x, z: p.z, nx: v.x, nz: v.z }; }
    if (o.userData.staff) { const p = o.getWorldPosition(new THREE.Vector3()); staff.push([p.x, p.z]); }
  });
  const crosses = (x, z, tx, tz, r) => staff.some(([a, b]) => { const dx = tx - x, dz = tz - z, t = ((a - x) * dx + (b - z) * dz) / (dx * dx + dz * dz); return t > 0 && t < 1 && Math.hypot(x + dx * t - a, z + dz * t - b) < (r || 0.36); });
  let best = null; const list = [];
  C.forEach(([x, z]) => {
    const d = Math.hypot(x - bed.cx, z - bed.cz);
    if (d > 3.4 || d < 0.9 || GAME.roomAt(x, z) !== room) return;
    let s = Math.abs(d - 2.2) + (d > 2.5 ? 6 : 0);          // 먼 자리는 가까운 곳이 모두 가릴 때만 쓴다
    if (plate) {
      const px = x - plate.x, pz = z - plate.z, L = Math.hypot(px, pz) || 0.01, face = Math.abs(px * plate.nx + pz * plate.nz) / L;
      s += (1 - face) * 2.2 + (L < 1 ? (1 - L) * 3 : 0) + (crosses(x, z, plate.x, plate.z) ? 3 : 0) + (crosses(x, z, plate.x, plate.z, 0.58) ? 0.8 : 0) + Math.max(0, L - 1.5) * 0.5;
    }
    if (crosses(x, z, bed.cx, bed.cz)) s += 1.5;
    list.push([s, x, z]);
  });
  // 점수가 좋은 자리부터 눈높이에서 광선을 쏘아, 기구에 가리지 않는 첫 자리를 고른다
  list.sort((a, b) => a[0] - b[0]);
  const solid = [], eye = GAME.camera.position.y, ray = new THREE.Raycaster();
  GAME.scene.traverseVisible((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isBatchedMesh && !o.material.transparent) solid.push(o); });
  const seen = ([, x, z]) => {
    v.set(bed.cx - x, 1.0 - eye, bed.cz - z); const far = v.length() - 0.75; if (far <= 0.05) return true;
    ray.set(new THREE.Vector3(x, eye, z), v.normalize()); ray.far = far; return !ray.intersectObjects(solid, false).length;
  };
  const near = list.filter((q) => q[0] < 6), far = list.slice(near.length), some = (a) => a.filter((_, i) => i < 12 || i % 6 === 0).slice(0, 30).find(seen);
  const top = some(near) || some(far) || list[0]; if (top) best = [top[1], top[2]];
  if (!best) { let d = 1e9; C.forEach(([x, z]) => { const q = Math.hypot(x - bed.cx, z - bed.cz); if (q < d && GAME.roomAt(x, z) === room) { d = q; best = [x, z]; } }); }
  const tx = plate ? bed.cx * 0.6 + plate.x * 0.4 : bed.cx, tz = plate ? bed.cz * 0.6 + plate.z * 0.4 : bed.cz;
  return (it.spot = { x: best[0], z: best[1], yaw: turnTo(best[0], best[1], tx, tz) });
};
FIND.go = function (it) {
  FIND.close();
  const s = FIND.spot(it), veil = document.getElementById('find-veil');
  FIND.recent = [it.name].concat(FIND.recent.filter((n) => n !== it.name)).slice(0, 4);
  veil.classList.add('on');
  setTimeout(() => {
    GAME.keys = {}; GAME.player.x = s.x; GAME.player.z = s.z; GAME.yaw = s.yaw; GAME.pitch = it.room ? -0.05 : -0.16;
    setTimeout(() => veil.classList.remove('on'), 60);
    // 도착 알림이 조작 안내와 같은 자리에 뜬다 — 알림이 떠 있는 동안 안내를 잠깐 숨긴다
    const hint = document.getElementById('hud-hint');
    if (hint) { hint.style.opacity = 0; clearTimeout(FIND._hint); FIND._hint = setTimeout(() => { hint.style.opacity = ''; }, 3600); }
    UI.toast && UI.toast(it.room ? it.name + '에 도착했습니다' : it.name + ' 환자 앞입니다 (' + it.where + ')');
  }, 170);
};

// ── 화면 ─────────────────────────────────────────────────────
FIND.mark = function (name, span) {
  if (!span) return name;
  let n = -1, out = '', open = false;               // 띄어쓰기와 가운뎃점은 세지 않는다
  Array.from(name).forEach((c) => {
    if (FIND.clean(c)) n++;
    const on = n >= span[0] && n < span[1];
    if (on !== open) { out += on ? '<mark>' : '</mark>'; open = on; }
    out += c;
  });
  return out + (open ? '</mark>' : '');
};
FIND.draw = function () {
  const box = document.getElementById('find-list'), inp = document.getElementById('find-input'), q = inp.value, res = FIND.search(FIND.items, q);
  const rows = []; let html = '';
  const row = (it, span) => {
    const i = rows.push(it) - 1, done = !it.room && UI.isDone(it.bed.patient.id);
    html += '<li role="option" id="find-o' + i + '" data-i="' + i + '" aria-selected="false" class="' + (it.room ? 'room' : 'person') + '"><b>' + FIND.mark(it.name, span) + '</b>'
      + (it.room ? '<span>' + (it.count ? '환자 ' + it.count + '명' : '시작한 자리') + '</span>'
        : '<span>' + it.sub + '</span>' + (done ? '<i>진료완료</i>' : '') + '<em>' + it.where + '</em><small>' + it.text + '</small>') + '</li>';
  };
  const head = (t) => { html += '<li class="find-head" role="presentation">' + t + '</li>'; };
  if (!FIND.clean(q)) {
    const rec = FIND.recent.map((n) => FIND.items.find((i) => i.name === n)).filter(Boolean);
    if (rec.length) { head('최근에 찾은 곳'); rec.forEach((it) => row(it)); }
    head('치료실'); FIND.items.filter((i) => i.room).forEach((it) => row(it));
    head('환자 ' + GAME.beds.length + '명'); FIND.items.filter((i) => !i.room).sort((a, b) => a.name.localeCompare(b.name, 'ko')).forEach((it) => row(it));
  } else if (res.length) {
    if (res[0].v >= 7) head('비슷한 이름입니다');
    res.slice(0, 40).forEach((r) => row(r.it, r.span));
  } else html = '<li class="find-none" role="presentation">찾는 이름이 없습니다. 환자 이름이나 치료실의 앞 글자만 적어 보세요.</li>';
  box.innerHTML = html; box.scrollTop = 0; FIND.rows = rows;
  FIND.pick(0, true);
  document.getElementById('find-count').textContent = FIND.clean(q) ? res.length + '곳을 찾았습니다' : '';
};
FIND.pick = function (i, still) {
  const n = FIND.rows.length, inp = document.getElementById('find-input'); FIND.sel = n ? (i + n) % n : 0;
  document.querySelectorAll('#find-list [role=option]').forEach((el, k) => { const on = k === FIND.sel; el.setAttribute('aria-selected', on); if (on && !still) el.scrollIntoView({ block: 'nearest' }); });
  if (n) inp.setAttribute('aria-activedescendant', 'find-o' + FIND.sel); else inp.removeAttribute('aria-activedescendant');
};
FIND.open = function () {
  if (UI.isModalOpen() || (window.HO && HO.active)) return;
  if (document.pointerLockElement) document.exitPointerLock();
  GAME.freeLook = false; GAME.edge = 0; GAME.keys = {}; document.body.classList.remove('looking');
  FIND.items = FIND.items || FIND.build();
  const inp = document.getElementById('find-input'); inp.value = '';
  document.getElementById('find-box').hidden = false; document.getElementById('find-btn').setAttribute('aria-expanded', 'true');
  FIND.draw(); inp.focus();
};
FIND.close = function () {
  const box = document.getElementById('find-box'); if (box.hidden) return;
  box.hidden = true; document.getElementById('find-btn').setAttribute('aria-expanded', 'false'); document.activeElement && document.activeElement.blur();
};
FIND.init = function () {
  const $ = (id) => document.getElementById(id), inp = $('find-input'), list = $('find-list');
  const choose = () => { const it = FIND.rows[FIND.sel]; if (it) FIND.go(it); };
  let wait = false;
  $('find-btn').addEventListener('click', () => ($('find-box').hidden ? FIND.open() : FIND.close()));
  $('find-x').addEventListener('click', FIND.close);
  inp.addEventListener('input', FIND.draw);
  // 한글은 마지막 글자를 짓는 중에 Enter 를 누르게 된다 — 글자가 끝난 뒤에 고른다
  inp.addEventListener('compositionend', () => { if (wait) { wait = false; setTimeout(() => { FIND.draw(); choose(); }, 0); } });
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); FIND.pick(FIND.sel + (e.code === 'ArrowDown' ? 1 : -1)); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (e.isComposing) wait = true; else { e.preventDefault(); choose(); } }
    else if (e.code === 'Escape') { e.preventDefault(); FIND.close(); }
  });
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) FIND.go(FIND.rows[+li.dataset.i]); });
  list.addEventListener('pointermove', (e) => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== FIND.sel) FIND.pick(+li.dataset.i, true); });
  document.addEventListener('pointerdown', (e) => { if (!$('find-box').hidden && !e.target.closest('#find-box, #find-btn')) FIND.close(); });
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyQ' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !GAME.renderer || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
    e.preventDefault(); FIND.open();
  });
};
if (typeof module !== 'undefined') module.exports = FIND;
else { window.FIND = FIND; FIND.init(); }
