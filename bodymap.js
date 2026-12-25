// bodymap.js — 3D 인체에서 직접 짚기 · 움직임 재연
//
// 검사 부위, 치료사의 손, 전극·도자를 놓을 자리를 인체 모델에서 눌러 고른다.
// 정답 위치는 뼈대에서 계산한 해부학적 기준점을 피부(옷) 표면에 투영한 것이다.
// 점수에는 넣지 않고 기록과 해설에만 남긴다. 단추는 권고 여부와 상관없이 나오므로
// 단추가 있다고 정답인 중재는 아니다.

// 받침에 맞춰 을/를을 붙인다. 끝의 괄호 설명은 빼고 앞말의 받침을 본다.
function BM_JOSA(word) {
  const w = word.replace(/\s*\([^()]*\)\s*$/, '');
  const c = w.charCodeAt(w.length - 1) - 0xAC00;
  return word + (c >= 0 && c < 11172 && c % 28 === 0 ? '를' : '을');
}

const BODYMAP = { v: null };

// 아픈 쪽 (p23 이후는 환자 자료의 side 를 쓴다)
BODYMAP.SIDE = {
  p1: 'R', p2: 'L', p3: 'R', p4: 'R', p5: 'R', p6: 'L', p7: 'R', p8: 'L', p9: 'R', p10: 'R', p11: 'R',
  p12: 'R', p13: 'R', p14: 'L', p15: 'R', p16: 'C', p17: 'R', p18: 'R', p19: 'R', p20: 'R', p21: 'R', p22: 'R',
};
BODYMAP.side = (p) => p.side || BODYMAP.SIDE[p.id] || 'R';

// 기준점. f(P, s) → [몸속 점, 표면 쪽 방향, 출발 거리]. s = +1 왼쪽, −1 오른쪽.
// 좌표: +y 머리, +z 얼굴 쪽, +x 환자의 왼쪽
const BM_MIX = (a, b, k) => a.clone().lerp(b, k);
const BM_ADD = (a, x, y, z) => a.clone().add(new THREE.Vector3(x, y, z));
BODYMAP.SITES = {
  cLow:     { n: '아래목뼈(C5-6) 가시돌기 옆', tol: 6, f: (B, s) => [BM_ADD(B.Neck, 0, 0.02, 0), [0, 0, -1]] },
  cUp:      { n: '위목뼈(C1-3) 관절기둥', tol: 6, f: (B, s) => [BM_MIX(B.Neck, B.Head, 0.85), [s * 0.3, 0, -1]] },
  subocc:   { n: '뒤통수밑근육', tol: 6, f: (B, s) => [BM_ADD(B.Head, s * 0.02, 0, 0), [s * 0.35, 0, -1]] },
  upTrap:   { n: '위등세모근', tol: 7, f: (B, s, S) => [BM_MIX(B.Neck, B[S + 'Arm'], 0.45), [0, 1, -0.45]] },
  scalene:  { n: '목갈비근', tol: 6, f: (B, s) => [BM_ADD(B.Neck, 0, 0.03, 0), [s, 0.1, 0.55]] },
  supraclav:{ n: '빗장위오목 (첫째 갈비뼈 위)', tol: 6, f: (B, s, S) => [BM_MIX(B.Neck, B[S + 'Arm'], 0.38), [0, 1, 0.55], 0.11] },
  gtub:     { n: '위팔뼈 큰결절 (가시위근 부착부)', tol: 6, f: (B, s, S) => [BM_ADD(B[S + 'Arm'], s * 0.01, 0, 0), [s, 0.45, 0.5]] },
  shPost:   { n: '어깨 뒤쪽 관절선', tol: 7, f: (B, s, S) => [B[S + 'Arm'].clone(), [s * 0.15, 0, -1]] },
  shFront:  { n: '오목위팔관절', tol: 9, f: (B, s, S) => [B[S + 'Arm'].clone(), [s * 0.4, 0, 1]] },
  latEpi:   { n: '가쪽위관절융기 (폄근 부착부)', tol: 6, f: (B, s, S) => [BM_ADD(B[S + 'ForeArm'], 0, -0.015, 0), [s, 0, 0.35]] },
  wrist:    { n: '손목굴 (손목 앞면)', tol: 7, f: (B, s, S) => [B[S + 'Hand'].clone(), [0, 0, 1]] },
  tSpine:   { n: '등뼈 중간 (T7-8)', tol: 8, f: (B) => [B.Spine2.clone(), [0, 0, -1]] },
  t12:      { n: '등허리 이행부 (T12)', tol: 7, f: (B) => [B.Spine1.clone(), [0, 0, -1]] },
  lSpine:   { n: '아래허리뼈 (L4-5)', tol: 7, f: (B, s) => [BM_ADD(B.Hips, s * 0.02, 0.07, 0), [0, 0, -1]] },
  groin:    { n: '샅고랑부위 (엉덩관절 앞쪽)', tol: 7, f: (B, s, S) => [B[S + 'UpLeg'].clone(), [0, 0, 1]] },
  gTroch:   { n: '넙다리뼈 큰돌기', tol: 7, f: (B, s, S) => [BM_ADD(B[S + 'UpLeg'], 0, 0.01, 0), [s, 0, 0]] },
  hams:     { n: '넙다리두갈래근 (궁둥뼈결절 12 cm 아래)', tol: 8, f: (B, s, S) => [BM_ADD(BM_MIX(B[S + 'UpLeg'], B[S + 'Leg'], 0.42), s * 0.02, 0, 0), [0, 0, -1]] },
  quadUp:   { n: '넙다리곧은근 몸쪽', tol: 9, f: (B, s, S) => [BM_MIX(B[S + 'UpLeg'], B[S + 'Leg'], 0.38), [0, 0, 1]] },
  vmo:      { n: '안쪽넓은근 (무릎뼈 안쪽 위)', tol: 8, f: (B, s, S) => [BM_MIX(B[S + 'UpLeg'], B[S + 'Leg'], 0.84), [-s * 0.55, 0, 1]] },
  kneeMed:  { n: '무릎 안쪽 관절선', tol: 6, f: (B, s, S) => [BM_ADD(B[S + 'Leg'], 0, -0.01, 0), [-s, 0, 0.45], 0.10] },
  patella:  { n: '무릎뼈', tol: 6, f: (B, s, S) => [BM_ADD(B[S + 'Leg'], 0, 0.01, 0), [0, 0, 1]] },
  calf:     { n: '종아리 뒤쪽 (장딴지근)', tol: 9, f: (B, s, S) => [BM_MIX(B[S + 'Leg'], B[S + 'Foot'], 0.32), [0, 0, -1]] },
  achilles: { n: '발꿈치힘줄 중간부 (부착부 4 cm 위)', tol: 5, f: (B, s, S) => [BM_ADD(B[S + 'Foot'], 0, 0.02, 0), [0, 0, -1]] },
  atfl:     { n: '앞목말종아리인대 (가쪽복사 앞아래)', tol: 6, f: (B, s, S) => [B[S + 'Foot'].clone(), [s, 0, 0.75], 0.2] },
  talus:    { n: '목말뼈 앞면', tol: 6, f: (B, s, S) => [B[S + 'Foot'].clone(), [0, 0.35, 1]] },
  heel:     { n: '발꿈치뼈 안쪽 결절 (발바닥)', tol: 6, f: (B, s, S) => [BM_ADD(B[S + 'Foot'], -s * 0.01, 0, -0.01), [0, -1, 0], 0.3] },
  masseter: { n: '깨물근 (광대뼈와 턱뼈각 사이)', tol: 5, f: (B, s) => [BM_ADD(B.Head, 0, 0.03, 0.03), [s, 0, 0.55]] },
};

// 촉진하는 검사 → 부위. 글자면 모두에게, 객체면 적힌 환자에게만 (소견이 그 부위를 가리킬 때)
BODYMAP.EXAMS = {
  c_seg_mob: { p1: 'cLow', p13: 'cUp', p14: 'cLow', p21: 'cLow' },
  c_palpation: { p1: 'upTrap', p13: 'subocc', p14: 'scalene', p21: 'scalene' },
  first_rib: 'supraclav', supraclav: 'supraclav',
  sh_palpation: { p22: 'shPost', p23: 'gtub' }, sh_glide: 'shFront',
  l_palpation: 'lSpine', l_seg_mob: { p33: 'lSpine', p4: 'lSpine', p15: 'lSpine', p16: 'lSpine' },
  h_palpation: { p5: 'groin', p6: 'groin', p19: 'groin', p32: 'gTroch' },
  tinel_w: 'wrist', carpal_comp: 'wrist', e_palpation: 'latEpi',
  jointline: { p7: 'kneeMed', p8: 'kneeMed', p9: 'kneeMed', p17: 'kneeMed', p34: 'kneeMed', p35: 'kneeMed', p36: 'kneeMed' }, patellar_mob: 'patella',
  a_palpation: { p10: 'achilles', p11: 'atfl', p18: 'atfl' }, f_palpation: 'heel',
  t_palpation: 't12', th_palpation: 'hams', s_palpation: 'tSpine', jaw_palpation: 'masseter', calf_palpation: 'calf',
};
// 손이나 도자·전극을 몸에 대는 치료 → 부위. 앞의 것이 환자별 기본값이다.
BODYMAP.HOME = {
  p1: 'cLow', p2: 'shFront', p3: 'wrist', p4: 'lSpine', p5: 'groin', p6: 'groin', p7: 'kneeMed', p8: 'patella', p9: 'patella',
  p10: 'achilles', p11: 'atfl', p12: 'heel', p13: 'cUp', p14: 'cLow', p15: 'lSpine', p16: 'lSpine', p17: 'kneeMed',
  p18: 'talus', p19: 'groin', p20: 'tSpine', p21: 'scalene', p22: 'shPost', p23: 'gtub', p24: 'latEpi', p25: 'patella',
  p26: 't12', p27: 'hams', p28: 'masseter', p29: 'lSpine', p30: 'calf', p31: 'cLow', p32: 'gTroch',
  p33: 'lSpine', p34: 'kneeMed', p35: 'patella', p36: 'kneeMed',
};
BODYMAP.TX = {
  'p1:t2': 'tSpine', 'p1:t12': 'upTrap', 'p3:t6': 'cLow', 'p11:t2': 'talus', 'p12:t2': 'talus', 'p12:t3': 'heel', 'p12:t12': 'calf',
  'p13:t3': 'tSpine', 'p21:t12': 'supraclav', 'p11:t9': 'calf',
};
BODYMAP.TX_QUAD = ['p7', 'p8', 'p9', 'p17', 'p25', 'p34', 'p36'];
BODYMAP.TX_WORD = {
  joint_mob: '손을 댈 위치', mwm: '손을 댈 위치', manipulation: '손을 댈 위치', stm: '손을 댈 위치', met: '손을 댈 위치', massage: '손을 댈 위치',
  tens: '전극 위치', ifc: '전극 위치', nmes: '전극 위치', hvpc: '전극 위치', iontophoresis: '전극 위치',
  ultrasound: '도자 위치', laser: '도자 위치', eswt: '도자 위치', dry_needling: '바늘 위치', taping: '테이프 중심 위치',
};

// 움직임을 보여 줄 수 있는 검사
BODYMAP.CLIPS = {
  c_arom: 'neck', c_prom: 'neck', sh_arom: 'arm', sh_prom: 'arm', l_arom: 'bend', s_arom: 'bend', t_arom: 'bend', adams: 'bend',
  aberrant_motion: 'bend', h_arom: 'hip', h_prom: 'hip', th_arom: 'hip', k_arom: 'knee', k_prom: 'knee', a_arom: 'foot', a_prom: 'foot', f_arom: 'foot', a_rom_c: 'foot',
  e_arom: 'elbow', obs_gait: 'gait', l_treadmill: 'gait', k_gait3d: 'gait', slr: 'slr', crossed_slr: 'slrX', pfp_squat: 'squat', step_down: 'squat', trendelenburg: 'tren',
};
BODYMAP.LOWER = ['hip', 'knee', 'ankle', 'foot', 'thigh', 'calf'];

BODYMAP.can = () => !!(window.HUMANS && HUMANS.loaded && window.TX && window.MOTION);

BODYMAP.examSite = function (p, id) {
  const m = BODYMAP.EXAMS[id];
  const key = typeof m === 'string' ? m : (m && m[p.id]);
  // 시행하지 않은 검사에는 짚을 곳이 없다
  return key && !/시행하지 않/.test(p.examResults[id] || '') ? key : null;
};
BODYMAP.forExam = function (p, id) {
  if (!BODYMAP.can()) return null;
  if (BODYMAP.examSite(p, id)) return { button: '3D 인체에서 검사 위치 짚기' };
  if (BODYMAP.CLIPS[id] && !/시행하지 않/.test(p.examResults[id] || '')) return { button: '3D로 움직임 보기' };
  return null;
};
BODYMAP.txSites = function (p, t) {
  const proto = RX.spec(p, t).proto;
  if (!BODYMAP.TX_WORD[proto]) return null;
  if (proto === 'nmes' && BODYMAP.TX_QUAD.includes(p.id)) return ['quadUp', 'vmo'];
  const k = BODYMAP.TX[p.id + ':' + t.id] || BODYMAP.HOME[p.id];
  return k ? [k] : null;
};
BODYMAP.forTx = function (p, t) {
  if (!BODYMAP.can() || !BODYMAP.txSites(p, t)) return null;
  return { button: '3D 인체에서 ' + BODYMAP.TX_WORD[RX.spec(p, t).proto] + ' 고르기' };
};

BODYMAP.openExam = function (p, id, cb) {
  const name = (findExam(p.region, id) || {}).name || '';
  const site = BODYMAP.examSite(p, id);
  if (site) {
    BODYMAP.open(p, { title: name, sites: [site], react: true, cb,
      ask: ['이 검사에서 손을 대야 할 곳을 눌러 보세요. 아픈 쪽을 확인하고 고르세요.'], found: p.examResults[id] });
  } else if (BODYMAP.CLIPS[id]) {
    BODYMAP.open(p, { title: name, clip: BODYMAP.CLIPS[id], sites: [], ask: [], found: p.examResults[id], cb });
  }
};
BODYMAP.openTx = function (p, t, cb) {
  const sites = BODYMAP.txSites(p, t);
  const w = BODYMAP.TX_WORD[RX.spec(p, t).proto];
  BODYMAP.open(p, { title: t.name, sites, cb,
    ask: sites.length > 1 ? ['첫째 전극(몸쪽)을 놓을 곳을 눌러 보세요.', '둘째 전극(먼쪽)을 놓을 곳을 눌러 보세요.']
      : ['이 중재의 ' + BM_JOSA(w) + ' 눌러 보세요. 아픈 쪽을 확인하고 고르세요.'] });
};

// ── 보기 창 ─────────────────────────────────────────────────
BODYMAP.close = function () {
  const v = BODYMAP.v;
  if (!v) return;
  BODYMAP.v = null;
  cancelAnimationFrame(v.raf);
  window.removeEventListener('keydown', v.onKey, true);
  window.removeEventListener('resize', v.fit);
  v.own.forEach((o) => o.dispose());
  v.renderer.dispose();
  v.renderer.forceContextLoss();      // WebGL 문맥 수에는 상한이 있다 — 열 때마다 새로 만드므로 바로 돌려준다
  v.root.remove();
  if (v.back) v.back.focus();
};

BODYMAP.open = function (p, o) {
  BODYMAP.close();
  const root = document.createElement('div');
  root.className = 'fx-modal'; root.id = 'bodymap';
  root.innerHTML = '<div class="fx-win bm-win" role="dialog" aria-modal="true" aria-label="3D 인체">' +
    '<div class="fx-head"><h3>' + o.title + '</h3><button type="button" class="fx-x">닫기 ✕</button></div>' +
    '<div class="bm-stage"><canvas></canvas><div class="bm-views">' +
    ['front:앞', 'back:뒤', 'right:오른쪽', 'left:왼쪽', 'low:발밑'].map((x) => { const [k, n] = x.split(':'); return '<button type="button" data-v="' + k + '">' + n + '</button>'; }).join('') +
    '</div><div class="bm-tip">끌어서 돌리기 · 휠이나 두 손가락으로 확대 · 짧게 눌러 고르기</div></div>' +
    '<div class="bm-side"><p class="bm-who">' + p.name + ' · ' + p.sex + ' ' + p.age + '세</p><div class="bm-msg" aria-live="polite"></div><div class="bm-act"></div></div></div>';
  document.body.appendChild(root);
  const canvas = root.querySelector('canvas'), stage = root.querySelector('.bm-stage');
  const msg = root.querySelector('.bm-msg'), act = root.querySelector('.bm-act');

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { root.remove(); if (window.UI) UI.toast('이 PC에서는 3D 인체를 열 수 없습니다.'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf4f9ff, 0xbfae98, 2.1));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.2); key.position.set(1.6, 2.6, 2.4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa9d2ff, 1.5); rim.position.set(-1.8, 2.0, -2.4); scene.add(rim);

  const holder = new THREE.Group();
  const fig = HUMANS.build(p, { stance: 'stand', preview: true });
  const rig = HUMANS.lastRig;
  holder.add(fig); scene.add(holder);
  const own = [];
  const keep = (x) => { own.push(x); return x; };
  const disc = new THREE.Mesh(keep(new THREE.CircleGeometry(0.62, 48)), keep(new THREE.MeshBasicMaterial({ color: 0x7fb2dd, transparent: true, opacity: 0.16 })));
  disc.rotation.x = -Math.PI / 2; disc.position.y = -0.004; scene.add(disc);

  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
  // 시작 화면은 몸 전체다. 부위에 맞춰 확대해 두면 답을 알려 주는 셈이 된다.
  const orbit = { th: 0.35, ph: 1.42, r: 3.7, c: new THREE.Vector3(0, 0.86, 0) };
  const v = BODYMAP.v = { root, renderer, scene, cam, own, rig, orbit, back: document.activeElement, step: 0, picks: [], marks: [], t: 0, last: performance.now(), pain: 0 };

  v.fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
  };
  v.fit(); window.addEventListener('resize', v.fit);
  v.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); BODYMAP.close(); } };
  window.addEventListener('keydown', v.onKey, true);
  root.querySelector('.fx-x').addEventListener('click', BODYMAP.close);
  root.querySelector('.fx-x').focus();
  root.querySelectorAll('.bm-views button').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.v;
    orbit.th = { front: 0, back: Math.PI, right: -Math.PI / 2, left: Math.PI / 2, low: 0.3 }[k];
    orbit.ph = k === 'low' ? 2.55 : 1.45;
    if (k === 'low') { orbit.c.set(0, 0.12, 0); orbit.r = 1.3; } else if (orbit.c.y < 0.3) { orbit.c.set(0, 0.86, 0); orbit.r = 3.7; }
  }));

  // 정답 표면점 — 자세가 바뀌기 전에 구해 둔다
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const S = BODYMAP.side(p) === 'L' ? 'Left' : 'Right', sx = S === 'Left' ? 1 : -1;
  const B = {};
  Object.keys(rig.bones).forEach((k) => { if (rig.bones[k]) B[k] = rig.bones[k].getWorldPosition(new THREE.Vector3()); });
  v.targets = o.sites.map((k) => BODYMAP.surface(BODYMAP.SITES[k], B, sx, S, ray, fig));

  const mark = (pt, color) => {
    const m = new THREE.Mesh(keep(new THREE.SphereGeometry(0.016, 20, 14)), keep(new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.95 })));
    m.position.copy(pt); m.renderOrder = 5; scene.add(m); v.marks.push(m);
    return m;
  };

  const show = () => {
    if (o.clip) {
      msg.innerHTML = '<p>' + escapeHtml((o.found || '').replace(/\*\*/g, '')) + '</p><p class="bm-note">움직임의 방향과 불편한 쪽을 보여 주는 재연입니다. 각도는 위의 소견을 보세요.</p>';
      return;
    }
    msg.innerHTML = '<p class="bm-ask">' + o.ask[v.step] + '</p>';
  };
  const done = () => {
    const ok = v.picks.every((x) => x.ok);
    const names = o.sites.map((k) => BODYMAP.SITES[k].n);
    const far = v.picks.map((x) => x.cm + ' cm').join(', ');
    const side = v.picks.some((x) => x.wrongSide);
    const text = ok ? BM_JOSA(names.join(' · ')) + ' 정확히 짚음'
      : '기준 위치: ' + names.join(' · ') + ' (벗어난 거리 ' + far + (side ? ', 반대쪽을 고름' : '') + ')';
    msg.innerHTML = '<p class="bm-res ' + (ok ? 'ok' : 'warn') + '">' + (ok ? '✓ 정확합니다' : side ? '△ 반대쪽입니다' : '△ 조금 벗어났습니다') + '</p>' +
      '<p>기준 위치는 <b>' + names.join('</b>, <b>') + '</b>입니다. 초록 점이 기준 위치, 파란 점이 고른 위치입니다.</p>' +
      (o.found ? '<p class="bm-found">' + escapeHtml(o.found.replace(/\*\*/g, '')) + '</p>'
        : '<p class="bm-note">위치가 맞는 것과 이 환자에게 필요한 중재인 것은 별개입니다. 필요 여부는 채점 뒤 해설에서 확인하세요.</p>');
    act.innerHTML = '<button type="button" class="btn-primary">확인</button>';
    act.firstChild.addEventListener('click', BODYMAP.close);
    act.firstChild.focus();
    if (o.react && /압통|통증|재현|유발|양성/.test(o.found || '')) v.pain = 1;
    if (o.cb) o.cb({ ok, text, cm: v.picks.map((x) => x.cm) });
  };
  const pick = (cx, cy) => {
    if (v.step >= o.sites.length) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), cam);
    const hit = ray.intersectObject(fig, true)[0];
    if (!hit) return;
    const site = BODYMAP.SITES[o.sites[v.step]], goal = v.targets[v.step];
    const cm = Math.round(hit.point.distanceTo(goal) * 100);
    const mirror = goal.clone(); mirror.x *= -1;
    v.picks.push({ ok: cm <= site.tol, cm, wrongSide: cm > site.tol && Math.abs(goal.x) > 0.04 && hit.point.distanceTo(mirror) * 100 <= site.tol + 2 });
    mark(hit.point, 0x2f7fd6);
    v.step++;
    if (v.step < o.sites.length) show();
    else { v.targets.forEach((g) => mark(g, 0x23a55a)); done(); }
  };
  v.pickAt = pick;

  // 끌기·확대·누르기
  const ptr = new Map(); let moved = 0, pinch = 0;
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const q = ptr.get(e.pointerId); if (!q) return;
    const dx = e.clientX - q[0], dy = e.clientY - q[1];
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) {
      orbit.th -= dx * 0.008;
      // 확대했을 때는 위아래 끌기가 화면 이동을 겸한다
      if (orbit.r < 2.6) orbit.c.y = Math.max(0, Math.min(1.75, orbit.c.y + dy * 0.0011 * orbit.r));
      else orbit.ph = Math.max(0.3, Math.min(2.8, orbit.ph - dy * 0.006));
    } else if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) orbit.r = Math.max(0.6, Math.min(5, orbit.r * pinch / d));
      pinch = d; moved += 20;
    }
  });
  const up = (e) => { const had = ptr.delete(e.pointerId); if (had && e.type === 'pointerup' && !ptr.size && moved < 8) pick(e.clientX, e.clientY); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = Math.exp(e.deltaY * 0.001), r0 = orbit.r;
    orbit.r = Math.max(0.6, Math.min(5, r0 * k));
    // 가리키는 높이 쪽으로 다가간다
    if (orbit.r < r0) {
      const r = canvas.getBoundingClientRect(), ny = 1 - (e.clientY - r.top) / r.height * 2;
      orbit.c.y = Math.max(0, Math.min(1.75, orbit.c.y + ny * (r0 - orbit.r) * 0.29));
    }
  }, { passive: false });

  if (o.clip === 'slr' || o.clip === 'slrX') { holder.rotation.x = -Math.PI / 2; holder.position.set(0, 0.12, 0.85); orbit.c.set(0, 0.3, 0); orbit.th = Math.PI / 2; orbit.r = 4; }
  show();
  const still = window.MOTION && MOTION.still;
  const loop = (now) => {
    if (BODYMAP.v !== v) return;
    v.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - v.last) / 1000); v.last = now; v.t += dt;
    if (o.clip) BODYMAP.play(o.clip, rig, still ? 0.8 : v.t, p, S);
    else if (v.pain > 0 && !still) {
      v.pain = Math.max(0, v.pain - dt * 0.7);          // 아파서 움찔
      const j = Math.sin(v.pain * 9) * v.pain;
      rig.set('Head', 0.16 * v.pain, -sx * 0.18 * v.pain, 0); rig.set('Spine1', 0.05 * j, 0, 0.07 * v.pain * sx);
    }
    const sp = Math.sin(orbit.ph);
    cam.position.set(orbit.c.x + orbit.r * sp * Math.sin(orbit.th), orbit.c.y + orbit.r * Math.cos(orbit.ph), orbit.c.z + orbit.r * sp * Math.cos(orbit.th));
    cam.lookAt(orbit.c);
    renderer.render(scene, cam);
  };
  v.raf = requestAnimationFrame(loop);
};

// 몸속 점에서 바깥 방향으로 나간 자리에서 안쪽으로 쏘아 처음 만나는 표면
BODYMAP.surface = function (site, B, sx, S, ray, fig) {
  const [pt, dir, out] = site.f(B, sx, S);
  const d = new THREE.Vector3(...dir).normalize();
  ray.set(pt.clone().addScaledVector(d, out || 0.35), d.clone().negate());
  const hit = ray.intersectObject(fig, true)[0];
  return hit && hit.distance < (out || 0.35) + 0.06 ? hit.point.clone() : pt.clone().addScaledVector(d, 0.05);
};

// ── 움직임 재연 ─────────────────────────────────────────────
BODYMAP.play = function (clip, rig, t, p, S) {
  const O = S === 'Left' ? 'Right' : 'Left', sx = S === 'Left' ? 1 : -1;
  const e = 0.5 - 0.5 * Math.cos(t * 1.3), turnNo = Math.floor(t * 1.3 / (2 * Math.PI)) % 2;
  const bad = turnNo === 0, k = bad ? 0.62 : 1;       // 아픈 쪽 먼저, 덜 움직인다
  const wince = (x) => rig.set('Head', x * 0.16, 0, x * 0.10 * sx);
  if (clip === 'gait') {
    const norm = !BODYMAP.LOWER.includes(p.region) || /정상/.test((p.examResults.obs_gait || '').slice(0, 30));
    MOTION.gait(rig, t * 4.4, norm ? 1 : 0.8, norm ? null : S[0]);
  } else if (clip === 'neck') {
    const y = e * (bad ? 0.75 : 1.15) * (bad ? sx : -sx);
    rig.set('Neck', 0, y * 0.45, 0); rig.set('Head', bad ? e * 0.08 : 0, y * 0.55, 0);
  } else if (clip === 'arm') {
    const lim = p.id === 'p2' ? 1.5 : 2.5;
    const side = bad ? S : O, s2 = bad ? sx : -sx, a = e * (bad ? lim : 2.8);
    rig.set(side + 'Arm', 0, 0, a * s2); rig.set((bad ? O : S) + 'Arm', 0, 0, 0);
    if (bad) rig.set('Spine1', 0, 0, p.id === 'p2' ? -e * 0.12 * sx : 0);
    wince(bad ? Math.max(0, e - 0.6) : 0);
  } else if (clip === 'bend') {
    const a = e * (BODYMAP.EXAMS && p.region === 'lumbar' ? 0.75 : 1.0);
    ['Spine', 'Spine1', 'Spine2'].forEach((b) => rig.set(b, a * 0.33, 0, 0));
    rig.set('Neck', a * 0.3, 0, 0);
    ['Right', 'Left'].forEach((s) => rig.set(s + 'Arm', -a * 0.6, 0, 0));
  } else if (clip === 'hip' || clip === 'knee' || clip === 'foot') {
    const side = bad ? S : O; const other = bad ? O : S;
    ['UpLeg', 'Leg', 'Foot'].forEach((b) => rig.set(other + b, 0, 0, 0));
    if (clip === 'hip') { rig.set(side + 'UpLeg', -e * 1.75 * k, 0, 0); rig.set(side + 'Leg', e * 1.6 * k, 0, 0); }
    if (clip === 'knee') { rig.set(side + 'UpLeg', -e * 0.35, 0, 0); rig.set(side + 'Leg', e * 2.1 * k, 0, 0); }
    if (clip === 'foot') { rig.set(side + 'UpLeg', -0.45, 0, 0); rig.set(side + 'Leg', 0.35, 0, 0); rig.set(side + 'Foot', Math.sin(t * 1.3 - Math.PI / 2) * 0.42 * k, 0, 0); }
  } else if (clip === 'elbow') {
    rig.set((bad ? S : O) + 'ForeArm', -e * 2.1, 0, 0); rig.set((bad ? O : S) + 'ForeArm', 0, 0, 0);
  } else if (clip === 'squat') {
    MOTION.squat(rig, e * 0.72); wince(Math.max(0, e - 0.6));
  } else if (clip === 'tren') {
    const side = bad ? O : S, s2 = bad ? -sx : sx, up = Math.min(1, e * 1.6);   // 아픈 다리로 서면 반대쪽 골반이 처진다
    rig.set((bad ? S : O) + 'UpLeg', 0, 0, 0); rig.set((bad ? S : O) + 'Leg', 0, 0, 0);
    rig.set(side + 'UpLeg', -0.45 * up, 0, 0); rig.set(side + 'Leg', 1.1 * up, 0, 0);
    rig.set('Hips', 0, 0, bad && !/음성/.test(p.examResults.trendelenburg || '') ? -0.09 * up * s2 : 0);
  } else if (clip === 'slr' || clip === 'slrX') {
    const leg = (clip === 'slr') === bad ? S : O, o2 = leg === S ? O : S;
    const lim = leg === S && /양성|°에서|재현/.test(p.examResults[clip === 'slr' ? 'slr' : 'crossed_slr'] || '') ? 0.75 : 1.3;
    rig.set(leg + 'UpLeg', -e * lim, 0, 0); rig.set(o2 + 'UpLeg', 0, 0, 0);
  }
};

window.BODYMAP = BODYMAP;
