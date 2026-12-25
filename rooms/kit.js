// rooms/kit.js — 공간 모듈 공용 부품 (치수 · 재질 · 가구)
//
// 도면 4장을 네 개의 공간 모듈로 나눠 짓는다.
//   rooms/layout.js   = 외벽·바닥·천장·구분벽·간판·조명   (전체 도면)
//   rooms/manual.js   = 도수치료실 프라이빗 룸 4개          (도수치료실 내부도면)
//   rooms/electro.js  = 전기치료실 커튼 베이 + 치료기 카트  (전기치료실 내부도면)
//   rooms/exercise.js = 운동치료실 트랙·슬링·기구           (운동치료실 내부도면)
// 이 파일에는 그 넷이 공유하는 것만 둔다. 진료 로직(game.js·ui.js)과는 무관하다.
//
// 좌표 규약 — 정면(출입구)이 -z, 안쪽이 +z.
// 출입구에서 안쪽을 보면 화면 왼쪽이 +x 이므로, 도면과 같은 순서로 보이려면
//   +x = 운동치료실 · 가운데 = 전기치료실 · -x = 도수치료실 이어야 한다.

const KIT = {};

// ── 평면 치수 (전체 도면) ────────────────────────────────────
GAME.ZONE = {
  wallT: 0.20,          // 실 구분벽 두께
  doorH: 2.40,          // 개구부(문선) 높이

  // 전기치료실을 x=0에 대칭으로 놓는다. 출입문·중앙 복도·정면 간판이 모두
  // x=0 한 줄에 서야 들어섰을 때 간판이 한쪽으로 밀려 보이지 않는다.
  divM: -3.90,          // 도수치료실 | 전기치료실 경계 벽 x
  divE: 3.90,           // 전기치료실 | 운동치료실 경계 벽 x

  // 도수치료실 — 안쪽 복도 한 줄 + 프라이빗 룸 4개
  manual: {
    // 복도 폭 2.7m — 1.6m로는 문선이 양쪽에서 튀어나와 답답하고
    // 두 사람이 스쳐 지나갈 수도 없다.
    // 실 폭이 26m→29m 가 되며 외벽이 -13 에서 -14.5 로 물러났다. 늘어난 1.5m 를
    // 룸과 복도가 나눠 갖는다 — 룸은 6.4m→7.0m, 복도는 2.7m→3.6m.
    // (전부 룸에 주면 베드 뒤가 텅 비고, 전부 복도에 주면 복도가 실보다 넓어진다)
    corrWall: -7.62,    // 복도 ↔ 룸 경계 벽 x
    corrCX: -5.75,      // 복도 중심 x
    entryZ: -5.90,      // 전기치료실에서 들어오는 개구부 z
    // 룸 하나는 6.6 x 3.9m — 구운 방(assets/rooms/clinic.glb)을 그대로 끼운다.
    // (예전 기록) 간격 3.6m 는 그대로 두고 실 깊이를 3m 늘려 한 칸을 더 냈다.
    // (간격을 줄여 다섯 칸을 우겨넣으면 베드 옆 치료사 자리가 사라진다.)
    roomZ: [-8.55, -4.41, -0.27, 3.87, 8.01],
    roomHD: 1.95,       // 룸 반깊이(z)
    bedX: -11.90,       // 치료 베드 중심 x (머리쪽 -x, 창가 벽 쪽)
  },

  // 전기치료실 — 중앙 복도 양옆 커튼 베이
  electro: {
    aisleCX: 0,         // 중앙 복도 중심 x — 출입문·간판과 같은 선
    bankL: -2.62,       // 좌(-x) 열 베드 중심 x (머리쪽이 -x 벽)
    bankR: 2.62,        // 우(+x) 열 베드 중심 x
    // 베이 4칸 중심 z (열마다). 앞쪽 1/3(z < -3.4)은 접수·대기 구역으로 비워 둔다 —
    // 커튼이 출입문 코앞에 서면 들어서자마자 시야가 막히고, 좌우 실 개구부(z -6.8~-3.6)도 가린다.
    bayZ: [-2.00, 0.80, 3.60, 6.40],
    bayHD: 1.40,        // 베이 반깊이 — 커튼이 서는 간격
  },

  // 운동치료실 — 바닥 보행 트랙 + 천장 슬링 트랙
  // 안쪽 끝(+z)을 잘라 수치료실을 냈으므로 실의 뒤끝은 hydro.wallZ 다.
  exercise: {
    entryZ: -5.20,      // 전기치료실에서 들어오는 개구부 z
    track: { w: 6.4, d: 6.6, r: 2.2, cx: 8.50, cz: -1.10 },
    mirrorZ: 0.60,      // 우측 외벽 대형 거울 중심 z
  },

  // 수치료실 — 운동치료실 안쪽 끝을 가로벽으로 막아 만든 풀 룸
  //   · 보행 풀(1인풀 수중 트레드밀) — 충남대병원 '보행 풀 치료 프로그램'
  //   · 전신 풀 — 바닥을 도려내 앉힌 수조. 할리윅·바트라가츠·왓수용
  // 기능훈련실 — 운동치료실 오른쪽 벽에 유리로 붙인 실 (rooms/func.js). 문은 doorZ, 유리는 glass 구간이다
  func: { x0: 14.50, x1: 20.66, z0: -10.00, z1: -2.14, doorZ: -3.80, doorW: 1.50, glass: [-9.70, -4.75], sill: 0.95, top: 2.65 },
  // 통증물리치료실 — 전기치료실 복도 끝(안쪽 벽)을 뚫고 이어 낸 실 (rooms/wing.js)
  // 전기치료실 폭의 왼쪽 끝(-3.9)부터 +x 로 뻗는다. 그 옆 -x 자리는 스포츠재활·운동검사실이 쓴다.
  wing: { x0: -3.90, x1: 15.90, z0: 11.20, z1: 18.40, entryW: 2.20, backZ: 17.05, frontZ: 12.55 },
  // 스포츠재활·운동검사실 — 도수치료실 복도 끝(안쪽 벽)과 통증물리치료실 옆벽, 두 곳에서 들어간다 (rooms/lab.js)
  lab: { x0: -14.90, x1: -3.90, z0: 11.20, z1: 25.20, doorZ: 14.80, doorW: 1.80, corrX: -5.75, corrW: 1.80 },
  // 동작분석실 — 운동검사실 안쪽 (rooms/lab.js)
  motion: { x0: -14.90, x1: -3.90, z0: 25.40, z1: 32.40, doorX: -6.60, doorW: 2.00 },

  hydro: {
    wallZ: 3.30,        // 운동치료실 | 수치료실 경계 벽 z
    entryX: 5.40,       // 개구부 중심 x
    entryW: 2.20,
    // 보행 풀 — 앞면(-z)이 아크릴 관찰창이라 문으로 들어서면 정면으로 보인다
    // h = 수조 전체 높이, deck = 수조 안쪽 바닥(트레드밀이 깔리는 면) 높이.
    // 수면이 환자의 명치에 오려면 안쪽 바닥은 낮고 벽은 높아야 한다.
    // h 를 1.68 로 두었더니 수조 벽이 환자 머리를 먹었다 — 안쪽 바닥(deck 0.16)에
    // 선 161cm 환자의 머리끝이 1.82m 인데 벽이 1.68m 라 머리 위 14cm 만 나왔다.
    // 실제 수중 트레드밀도 벽이 수면보다 조금 높을 뿐이다. 1.46 으로 낮춰
    // 어깨 위가 통째로 보이게 한다.
    gait: { cx: 5.90, cz: 6.30, w: 2.40, d: 1.90, h: 1.46, deck: 0.16 },
    // 전신 풀 — 바닥에 뚫는 구멍(수면 테두리) 기준 치수
    pool: { cx: 10.30, cz: 6.55, w: 3.60, d: 4.00, depth: 1.25 },
  },

  // 천장 등기구 자리 [x, z, 우선순위]. 벽으로 막힌 세 실을 각각 밝혀야 하므로
  // 예전처럼 중앙 한 줄로는 안 된다. render.js가 화질 등급에 맞춰 우선순위
  // 순서대로 켠다 — 0번만 켜도 세 실이 모두 커버되도록 흩어 놓았다.
  // 등기구 자리는 룸 중심(manual.roomZ)과 맞아야 방마다 한 등씩 떨어진다.
  // 실을 3m 늘리면서 도수 룸이 5개가 됐고, 앞뒤로 늘어난 구역에도 등을 보탰다.
  lights: [
    [-10.60, -6.50, 0], [-10.60, 1.80, 0], [-10.60, 8.00, 1],                   // 도수 룸
    [-5.75, -4.50, 1], [-5.75, 6.00, 1],                                        // 도수 복도
    [-2.75, -2.00, 0], [-2.75, 3.60, 1], [2.75, -2.00, 1], [2.75, 3.60, 0],     // 전기 양 열
    [-2.75, 6.40, 2], [2.75, 6.40, 2],
    [0, -8.60, 2], [0, -4.00, 1], [0, 7.60, 2],                                 // 전기 복도 앞뒤
    [5.60, -4.60, 0], [11.60, -4.60, 1], [5.60, 1.40, 1], [11.60, 1.40, 0],     // 운동 4구역
    [17.40, -4.30, 0], [17.40, -7.70, 1],                                       // 기능훈련실
    [8.30, -8.20, 1], [6.60, -10.10, 2], [11.30, -10.10, 2],                    // 운동 앞쪽 열
    [5.90, 6.30, 0], [10.60, 6.40, 1], [8.30, 9.60, 2],                         // 수치료실 (풀 2기)
    [0.60, 14.75, 0], [8.40, 14.75, 0], [13.80, 14.75, 2],                      // 통증물리치료실
    [-9.40, 14.60, 0], [-9.40, 21.40, 0], [-9.40, 28.90, 0],                    // 운동검사실 둘 · 동작분석실
  ],
};

// ── 사인 색·도형 도우미 ──────────────────────────────────────
// 간판을 단색 사각형으로 칠하면 어느 실에 있든 똑같이 납작해 보인다.
// 같은 색에서 한두 단계 밝기를 만들어 그라데이션·테두리·그림자를 주면
// 판 하나도 조명이 닿은 물건으로 읽힌다. 그 계산을 여기 모아 둔다.
KIT.rgb = function (hex) {
  const s = String(hex).replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
// amt > 0 이면 흰쪽으로, < 0 이면 검은쪽으로 섞는다 (−1 ~ 1)
KIT.shade = function (hex, amt) {
  const c = KIT.rgb(hex);
  const mix = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return 'rgb(' + mix(c.r) + ',' + mix(c.g) + ',' + mix(c.b) + ')';
};
KIT.rgba = function (hex, a) {
  const c = KIT.rgb(hex);
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
};
KIT.isDark = function (hex) {
  const c = KIT.rgb(hex);
  return (c.r * 299 + c.g * 587 + c.b * 114) / 1000 < 140;
};
KIT.roundRect = function (ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};
// 실마다 고유색을 준다. 간판·명패의 강조선이 이 색을 쓰면 어느 실에
// 들어와 있는지 글자를 읽기 전에 색으로 먼저 알게 된다.
KIT.ACCENT = {
  manual: '#4bb3a6',     // 도수치료실 — 청록
  electro: '#5aa9e6',    // 전기치료실 — 하늘
  exercise: '#7bc86c',   // 운동치료실 — 연두
  func: '#b48ac2',       // 기능훈련실 — 연보라
  hydro: '#49c6e5',      // 수치료실 — 물빛
  wing: '#e8b36a',       // 통증물리치료실 — 호박색
  lab: '#e06a62',        // 스포츠재활·운동검사실 — 산호색
  info: '#e0a83c',       // 안내·주의
};
// 부위별 색 — 명패 강조선에 쓴다. 같은 실 안에서도 어느 부위 환자인지
// 색으로 먼저 구분된다.
KIT.REGION_COLOR = {
  cervical: '#6aa9e0', shoulder: '#8e7ae0', wrist: '#4fb9b0',
  lumbar: '#e08a5a', hip: '#d4699a', knee: '#5fc177',
  ankle: '#e0b84a', foot: '#c98a5a', spine: '#7f8fe0',
  elbow: '#4fa3c7', thoracic: '#8f7fd0', thigh: '#58b08a', jaw: '#d98aa8', calf: '#d0a04a',
};

const SIGN_FONT = '"Pretendard", "Malgun Gothic", "맑은 고딕", sans-serif';
KIT.signFont = (px, weight) => (weight || 700) + ' ' + px + 'px ' + SIGN_FONT;

// ── 캔버스 텍스트 (명패·간판·포스터) ─────────────────────────
// 첫 줄을 제목으로, 나머지를 본문으로 다룬다. 제목은 크고 굵게, 본문은
// 작고 흐리게 — 모든 줄을 같은 크기로 찍으면 정보의 층이 사라져서
// 관공서 안내문처럼 보인다. 그 사이에 강조선을 한 줄 넣는다.
//
// fontSize는 "희망 크기"일 뿐이고, 실제로는 판 안에 들어가도록 자동으로 줄인다.
// 한글은 글자당 폭이 커서 지정 크기 그대로 쓰면 간판 밖으로 삐져나간다 —
// 정면 간판('광주보건대학교 부속 물리치료실')이 실제로 그랬다.
function makeTextCanvas(lines, w, h, opts) {
  const o = opts || {};
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');

  const bg = o.bg || '#ffffff';
  const dark = KIT.isDark(bg);
  const accent = o.accent || o.border || (dark ? '#6fd3e8' : '#2c5f7c');
  const color = o.color || (dark ? '#f3f7fa' : '#16222c');

  // 바탕 — 위가 살짝 밝고 아래가 어두운 세로 그라데이션.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, KIT.shade(bg, dark ? 0.17 : 0.05));
  grad.addColorStop(0.58, bg);
  grad.addColorStop(1, KIT.shade(bg, dark ? -0.13 : -0.08));
  ctx.fillStyle = dark ? grad : '#fbfcfc';
  ctx.fillRect(0, 0, w, h);

  // 왼쪽 색 기둥 — 간판·이름표와 같은 집안으로 보이게 하는 표시
  ctx.fillStyle = dark ? accent : KIT.shade(accent, -0.25);
  ctx.fillRect(0, 0, Math.max(4, Math.round(Math.min(w, h) * 0.045)), h);

  const title = lines[0] === undefined ? '' : String(lines[0]);
  const body = lines.slice(1).map(String);
  const pad = o.pad === undefined ? Math.round(Math.min(w, h) * 0.14) : o.pad;
  const availW = Math.max(8, w - pad * 2);
  const availH = Math.max(8, h - pad * 2);
  const bodyRatio = 0.62;
  const barH = Math.max(2, Math.round(h * 0.020));
  const barGap = Math.round(h * 0.055);
  const showBar = o.bar !== false && (body.length > 0 || o.alwaysBar);

  // 제목·본문·강조선이 모두 들어가는 최대 글자 크기를 찾는다.
  let fs = o.fontSize || 40;
  const blockH = (size) => size * 1.16
    + (showBar ? barGap + barH : 0)
    + (body.length ? barGap * 0.75 + body.length * size * bodyRatio * 1.34 : 0);
  const blockW = (size) => {
    ctx.font = KIT.signFont(Math.round(size), 800);
    let widest = ctx.measureText(title).width || 0;
    ctx.font = KIT.signFont(Math.round(size * bodyRatio), 600);
    body.forEach((b) => { widest = Math.max(widest, ctx.measureText(b).width || 0); });
    return widest;
  };
  while (fs > 9 && (blockW(fs) > availW || blockH(fs) > availH)) fs -= 1;
  fs = Math.max(9, Math.round(fs));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = h / 2 - blockH(fs) / 2;

  // 제목 — 어두운 판에서는 아주 옅은 그림자를 깔아 글자가 뜨지 않게 한다.
  ctx.font = KIT.signFont(fs, 800);
  ctx.fillStyle = color;
  if (dark) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = Math.round(fs * 0.16); ctx.shadowOffsetY = Math.round(fs * 0.04); }
  ctx.fillText(title, w / 2, y + fs * 0.58, availW);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  y += fs * 1.16;

  // 강조선 — 가운데 짧게. 실 색이 여기서 드러난다.
  if (showBar) {
    y += barGap;
    const barW = Math.round(Math.min(availW, fs * 2.6));
    const bg2 = ctx.createLinearGradient(w / 2 - barW / 2, 0, w / 2 + barW / 2, 0);
    bg2.addColorStop(0, KIT.rgba(accent, 0.15));
    bg2.addColorStop(0.5, accent);
    bg2.addColorStop(1, KIT.rgba(accent, 0.15));
    ctx.fillStyle = bg2;
    KIT.roundRect(ctx, w / 2 - barW / 2, y, barW, barH, barH / 2);
    ctx.fill();
    y += barH + barGap * 0.75;
  }

  // 본문 — 한 단계 작고 흐리게
  if (body.length) {
    const bfs = Math.max(9, Math.round(fs * bodyRatio));
    ctx.font = KIT.signFont(bfs, 600);
    ctx.fillStyle = dark ? KIT.shade(color, -0.22) : KIT.shade(color, 0.32);
    const lh = bfs * 1.34;
    body.forEach((ln, i) => ctx.fillText(ln, w / 2, y + lh * (i + 0.5), availW));
  }
  return RENDER.colorTex(cv);
}

// ── 실 간판 캔버스 ───────────────────────────────────────────
// 대학병원 안내 사인 — 흰 무광 판, 왼쪽에 실 색 칸과 흰 그림표, 오른쪽에 실 이름.
// 글자를 읽기 전에 색과 그림으로 어느 실인지 안다.
KIT.PICTO = {
  '도수': 'hand', '전기': 'bolt', '운동치료': 'gym', '수치료': 'wave', '통합': 'cross', '운동검사': 'heart', '보건': 'cross',
};
KIT.picto = function (ctx, kind, x, y, r, col) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(r, r);
  ctx.fillStyle = ctx.strokeStyle = col;
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (w, pts) => { ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); };
  const dot = (cx, cy, rr) => { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill(); };
  if (kind === 'hand') {            // 누운 사람과 그 위의 손
    dot(-0.72, 0.22, 0.17); line(0.24, [[-0.36, 0.34], [0.86, 0.34]]); line(0.10, [[-0.92, 0.66], [0.92, 0.66]]);
    line(0.17, [[-0.10, -0.76], [0.06, -0.34], [0.34, -0.08]]); line(0.17, [[0.62, -0.76], [0.52, -0.34], [0.34, -0.08]]);
  } else if (kind === 'bolt') {
    ctx.beginPath(); [[0.18, -0.92], [-0.52, 0.14], [-0.06, 0.14], [-0.20, 0.92], [0.54, -0.22], [0.08, -0.22]].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill();
  } else if (kind === 'gym') {
    line(0.16, [[-0.5, 0], [0.5, 0]]); line(0.26, [[-0.52, -0.46], [-0.52, 0.46]]); line(0.26, [[0.52, -0.46], [0.52, 0.46]]);
    line(0.20, [[-0.84, -0.22], [-0.84, 0.22]]); line(0.20, [[0.84, -0.22], [0.84, 0.22]]);
  } else if (kind === 'wave') {
    [-0.42, 0.06, 0.54].forEach((yy) => { ctx.lineWidth = 0.17; ctx.beginPath(); ctx.moveTo(-0.86, yy); ctx.bezierCurveTo(-0.5, yy - 0.4, -0.36, yy + 0.4, 0, yy); ctx.bezierCurveTo(0.36, yy - 0.4, 0.5, yy + 0.4, 0.86, yy); ctx.stroke(); });
  } else if (kind === 'heart') {
    ctx.beginPath(); ctx.moveTo(0, 0.82); ctx.bezierCurveTo(-1.5, -0.12, -0.72, -1.12, 0, -0.44); ctx.bezierCurveTo(0.72, -1.12, 1.5, -0.12, 0, 0.82); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    line(0.12, [[-0.94, 0.02], [-0.32, 0.02], [-0.14, -0.34], [0.10, 0.40], [0.26, 0.02], [0.94, 0.02]]);
  } else if (kind === 'bed') {
    dot(-0.52, -0.02, 0.17); line(0.24, [[-0.18, 0.08], [0.72, 0.08]]); line(0.11, [[-0.9, -0.5], [-0.9, 0.62]]); line(0.11, [[-0.9, 0.36], [0.9, 0.36], [0.9, 0.62]]);
  } else {                          // 둥근 십자
    line(0.44, [[0, -0.6], [0, 0.6]]); line(0.44, [[-0.6, 0], [0.6, 0]]);
  }
  ctx.restore();
};
function makeSignCanvas(name, sub, accent, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const deep = KIT.shade(accent, -0.32);
  ctx.fillStyle = '#fbfcfc'; ctx.fillRect(0, 0, w, h);
  const kind = KIT.PICTO[Object.keys(KIT.PICTO).find((k) => name.includes(k))] || 'cross';
  // 그림표는 따로 그려 얹는다 — 하트의 심전도 선은 '파낸' 자리라 바탕색이 비쳐야 한다
  const ic = document.createElement('canvas'); ic.width = ic.height = h;
  KIT.picto(ic.getContext('2d'), kind, h / 2, h / 2, h * 0.27, '#ffffff');
  const gr = ctx.createLinearGradient(0, 0, h, h);
  gr.addColorStop(0, KIT.shade(accent, -0.16)); gr.addColorStop(1, deep);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, h, h);
  ctx.drawImage(ic, 0, 0);

  const x0 = h * 1.24, availW = w - x0 - h * 0.22;
  let fs = Math.round(h * (sub ? 0.41 : 0.48));
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = KIT.signFont(fs, 800);
  while (fs > 10 && ctx.measureText(name).width > availW) { fs -= 1; ctx.font = KIT.signFont(fs, 800); }
  ctx.fillStyle = '#1d3040';
  ctx.fillText(name, x0, h * (sub ? 0.41 : 0.52));
  if (sub) {
    let sfs = Math.round(h * 0.155);
    ctx.font = KIT.signFont(sfs, 600);
    while (sfs > 8 && ctx.measureText(sub).width > availW) { sfs -= 1; ctx.font = KIT.signFont(sfs, 600); }
    ctx.fillStyle = '#5d7180';
    ctx.fillText(sub, x0 + 2, h * 0.745);
  }
  return RENDER.colorTex(cv);
}

// ── 환자 이름표 캔버스 ────────────────────────────────────────
// 병상 머리맡 카드 — 위에 부위 색 띠(진료과), 가운데 큰 이름, 아래 성별·나이 알약.
// 진단을 짐작할 말은 적지 않는다.
function makePlateCanvas(title, sub, accent, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);

  const top = Math.round(h * 0.235), pad = Math.round(w * 0.065);
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, KIT.shade(accent, -0.38)); g.addColorStop(1, KIT.shade(accent, -0.18));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, top);
  KIT.picto(ctx, 'bed', pad + top * 0.36, top * 0.5, top * 0.32, '#ffffff');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = KIT.signFont(Math.round(top * 0.50), 700); ctx.fillStyle = '#ffffff';
  ctx.fillText('재활의학과', pad + top * 0.95, top * 0.54);

  const chips = sub ? sub.split('·').map((t) => t.trim()).filter(Boolean) : [];
  const availW = w - pad * 2;
  let fs = Math.round(h * 0.36);
  ctx.font = KIT.signFont(fs, 800);
  while (fs > 10 && ctx.measureText(title).width > availW) { fs -= 1; ctx.font = KIT.signFont(fs, 800); }
  ctx.fillStyle = '#1d3040';
  ctx.fillText(title, pad, top + (h - top) * (chips.length ? 0.36 : 0.52));

  let x = pad;
  const cfs = Math.round(h * 0.135), ch = Math.round(h * 0.205), cy = h - Math.round(h * 0.165);
  ctx.font = KIT.signFont(cfs, 700);
  chips.forEach((t) => {
    const cw = ctx.measureText(t).width + ch * 0.95;
    if (x + cw > w - pad * 0.5) return;
    ctx.fillStyle = KIT.rgba(accent, 0.20);
    KIT.roundRect(ctx, x, cy - ch / 2, cw, ch, ch / 2); ctx.fill();
    ctx.fillStyle = KIT.shade(accent, -0.55);
    ctx.fillText(t, x + ch * 0.475, cy + 1);
    x += cw + ch * 0.35;
  });
  return RENDER.colorTex(cv);
}

// 인쇄물·명패용 재질. MeshBasic은 빛을 안 받아 어두운 방에서 혼자 떠 보이므로
// Standard로 두어 방의 조명을 함께 받게 한다.
function printedMat(tex, opt) {
  return new THREE.MeshStandardMaterial(Object.assign({
    map: tex, roughness: 0.85, metalness: 0,
  }, opt || {}));
}

// ── 재질 ─────────────────────────────────────────────────────
KIT._cache = {};
KIT.cache = function (key, make) {
  if (!KIT._cache[key]) KIT._cache[key] = make();
  return KIT._cache[key];
};

KIT.std = (color, opt) => {
  const settings = Object.assign({ color, roughness: 0.7 }, opt || {});
  const key = 'std:' + Object.keys(settings).sort().map((k) => {
    const value = settings[k];
    return k + ':' + (value && value.uuid ? value.uuid : JSON.stringify(value));
  }).join('|');
  return KIT.cache(key, () => new THREE.MeshStandardMaterial(settings));
};
KIT.steel = (color) => KIT.cache('steel:' + (color || 0xb8c2c8), () =>
  KIT.std(color || 0xb8c2c8, { metalness: 0.72, roughness: 0.36, envMapIntensity: 0.9 }));
// Static instrument displays: a shared small texture adds readable controls without
// extra meshes, lights or per-frame canvas work. The graphics are decorative only.
KIT.screen = (color) => KIT.cache('screen:' + color, () => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
  const c = cv.getContext('2d');
  c.fillStyle = '#142b32'; c.fillRect(0, 0, 256, 160);
  c.fillStyle = '#29414a'; c.fillRect(0, 0, 256, 25);
  c.fillStyle = '#d5e5e7'; c.font = '600 12px sans-serif';
  c.fillText('THERAPY', 12, 17);
  c.fillStyle = '#8bcebb'; c.beginPath(); c.arc(236, 13, 3, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#edfaf8'; c.font = '300 33px sans-serif'; c.fillText('00:00', 14, 68);
  c.fillStyle = '#91b4ba'; c.font = '10px sans-serif'; c.fillText('STANDBY', 16, 86);
  c.strokeStyle = '#47707a'; c.lineWidth = 1;
  for (let y = 107; y < 145; y += 12) { c.beginPath(); c.moveTo(14, y); c.lineTo(242, y); c.stroke(); }
  c.strokeStyle = '#' + new THREE.Color(color).getHexString(); c.lineWidth = 2;
  c.beginPath(); c.moveTo(14, 126);
  for (let x = 14; x < 243; x += 3) c.lineTo(x, 126 + Math.sin(x * 0.065) * 7);
  c.stroke();
  c.strokeStyle = '#7db4b8'; c.lineWidth = 5; c.beginPath(); c.arc(208, 61, 23, -1.5, 3.6); c.stroke();
  const tex = RENDER.colorTex(cv);
  return new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff,
    emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3, roughness: 0.52 });
});

// 실내 도장벽 — 도면의 벽은 따뜻한 아이보리다. 미세 요철(오렌지필)만 준다.
KIT.paint = () => KIT.cache('paint', () => RENDER.pbrMaterial(
  (g, S) => {
    g.fillStyle = '#faf5ea'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 550; i++) {
      g.fillStyle = 'rgba(214,196,166,' + (Math.random() * 0.06) + ')';
      g.fillRect(Math.random() * S, Math.random() * S, 1, 1);
    }
  },
  { size: [256, 256], repeat: [4, 1], normalStrength: 0.12, normalScale: 0.08,
    rough: { base: 0.91, dark: 0.94 }, envMapIntensity: 0.65 }
));

// 목재 — 도면의 문선·헤더·수납장은 전부 밝은 오크다.
// 결은 촘촘하고 얕아야 한다. 굵고 깊게 그리면 가까이서 볼 때
// 나뭇결이 아니라 흐르는 물결무늬처럼 보인다(문선·옷장처럼 큰 면에서 특히).
KIT._drawWood = function (g, S, dark) {
  g.fillStyle = dark ? '#808080' : '#d0ae80';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * S;
    const a = 0.018 + Math.random() * 0.04;
    g.strokeStyle = dark ? 'rgba(96,96,96,' + a + ')' : 'rgba(120,82,44,' + a + ')';
    g.lineWidth = 0.45 + Math.random() * 0.65;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 1.4 + i) * 1.2);
    g.stroke();
  }
};
KIT.wood = () => KIT.cache('wood', () => RENDER.pbrMaterial(
  (g, S) => KIT._drawWood(g, S, false),
  { size: [256, 256], repeat: [2, 2], normalStrength: 0.25, normalScale: 0.10,
    rough: { base: 0.66, dark: 0.72 }, envMapIntensity: 0.75,
    height: (g, S) => KIT._drawWood(g, S, true) }
));
// 치료대 인조가죽 — 도면의 베드 매트는 전부 짙은 남색이다.
// 레자는 표면에 얇은 코팅이 있어 조명이 길게 미끄러진다. 러프니스를 낮추고
// 환경 반사를 올려야 천이 아니라 인조가죽으로 읽힌다.
KIT.leather = (color) => KIT.cache('upholstery:' + (color || 0x2f4a68), () =>
  KIT.std(color || 0x2f4a68, { roughness: 0.68, metalness: 0, envMapIntensity: 0.75 }));

// 프라이버시 커튼 — 도면은 크림색 주름 원단이다. (예전의 청·적 격자는 뺐다)
const CURTAIN_CACHE = {};
function curtainMaterial(widthMeters, heightMeters) {
  const H = heightMeters || 1.5;
  const key = widthMeters.toFixed(2) + 'x' + H.toFixed(2);
  if (CURTAIN_CACHE[key]) return CURTAIN_CACHE[key];

  // 주름(굵은 세로 결) + 직조(가는 격자)를 겹쳐 그린다.
  // 색상맵의 명암만으로는 평면이지만, 같은 패턴을 노멀맵으로 만들면
  // 빛의 방향에 따라 주름이 살아 움직인다.
  // 색을 크림베이지에서 세이지(연회색빛 초록)로 바꿨다. 커튼은 이 방에서
  // 가장 넓은 면인데 베이지 일색이면 방 전체가 누렇게 묵어 보인다 —
  // '올드해 보인다'의 가장 큰 원인이었다. 세이지는 요즘 재활병원이 실제로
  // 많이 쓰는 색이고, 남색 베드·원목 간판과도 부딪히지 않는다.
  //
  // 주름 골도 완만하게 폈다. 예전 값(normalStrength 1.8)은 골이 너무 깊어
  // 천이 아니라 골판지로 보였다.
  const draw = (g, S, dark) => {
    g.fillStyle = dark ? '#808080' : '#a9bcc9';
    g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x++) {           // 주름: 부드러운 사인 음영
      const f = Math.sin((x / S) * Math.PI * 2 * 5);
      if (dark) {
        const v = Math.round(128 + f * 7);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      } else {
        g.fillStyle = 'rgba(52,76,96,' + (0.085 - f * 0.070) + ')';
      }
      g.fillRect(x, 0, 1, S);
    }
    for (let i = 0; i < S; i += 4) {        // 직조 결 — 아주 약하게
      g.fillStyle = dark ? 'rgba(255,255,255,0.012)' : 'rgba(255,255,255,0.025)';
      g.fillRect(0, i, S, 1);
      g.fillStyle = dark ? 'rgba(0,0,0,0.012)' : 'rgba(90,110,126,0.018)';
      g.fillRect(0, i + 2, S, 1);
    }
    // Add the denser privacy band visible on the lower half of the reference curtain.
    if (!dark) {
      g.fillStyle = 'rgba(70,98,120,0.12)';
      g.fillRect(0, S * 0.48, S, S * 0.52);
      g.fillStyle = 'rgba(255,255,255,0.10)';
      g.fillRect(0, S * 0.47, S, 2);
    }
  };

  const m = RENDER.pbrMaterial(
    (g, S) => draw(g, S, false),
    {
      // 주름 폭·직조 결의 실치수를 커튼 크기와 무관하게 유지한다.
      size: [256, 256], repeat: [widthMeters / 1.2, H / 1.5],
      normalStrength: 0.32, normalScale: 0.18,
      rough: { base: 0.92, dark: 0.98 }, envMapIntensity: 0.6,
      side: THREE.DoubleSide,
      // 실제 프라이버시 커튼은 폴리에스터 메시라 빛을 조금 통과시킨다.
      // 완전 불투명하면 베이 안이 새까매져 커튼이 콘크리트 칸막이로 보인다.
      transparent: false, opacity: 1, depthWrite: true,
      color: 0xffffff,
      height: (g, S) => draw(g, S, true),
    }
  );
  CURTAIN_CACHE[key] = m;
  return m;
}

// ── 충돌·접지그림자 등록 ─────────────────────────────────────
// 가구는 그림자 데칼까지, 벽은 충돌 판정만 등록한다.
// (벽에 데칼을 깔면 방 전체 바닥이 시커메진다)
GAME.aoSpots = [];
KIT.solid = function (cx, cz, hw, hd) {
  GAME.obstacles.push({ cx, cz, hw, hd });
  GAME.aoSpots.push({ cx, cz, hw, hd });
};
KIT.wallSolid = function (cx, cz, hw, hd) {
  GAME.obstacles.push({ cx, cz, hw, hd });
};

// ── 벽 한 줄 (개구부 포함) ───────────────────────────────────
// axis 'x' : z가 고정된 벽(길이는 x 방향) / axis 'z' : x가 고정된 벽
// openings: [{ c: 중심좌표, w: 폭, h: 높이 }]
// 걸어 다닐 수 있는 네모들 — 방과 문. 방을 옮기면 여기도 저절로 따라간다.
GAME.walkRects = function () {
  if (GAME._walk) return GAME._walk;
  const R = GAME.ROOM, Z = GAME.ZONE, W = Z.wing, L = Z.lab, M = Z.motion, F = Z.func, m = 0.4;
  const room = (x0, x1, z0, z1) => ({ x0: x0 + m, x1: x1 - m, z0: z0 + m, z1: z1 - m });
  const door = (x, z, hx, hz) => ({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz });
  return (GAME._walk = [
    room(-R.w / 2, R.w / 2, -R.d / 2, R.d / 2), room(W.x0, W.x1, W.z0, W.z1), room(L.x0, L.x1, L.z0, L.z1), room(M.x0, M.x1, M.z0, M.z1), room(F.x0, F.x1, F.z0, F.z1), door(F.x0, F.doorZ, 0.8, F.doorW / 2 - 0.25),
    door(0, W.z0 - 0.1, W.entryW / 2 - 0.25, 0.8), door(L.corrX, L.z0 - 0.1, L.corrW / 2 - 0.25, 0.8),
    door(L.x1, L.doorZ, 0.8, L.doorW / 2 - 0.25), door(M.doorX, (L.z1 + M.z0) / 2, M.doorW / 2 - 0.25, 0.8),
  ]);
};
// 어느 방에 있는가 — 벽 너머 환자가 잡히지 않게 하는 판정에 쓴다
GAME.roomAt = function (x, z) {
  const Z = GAME.ZONE;
  if (z > Z.motion.z0 - 0.1) return 'motion';
  if (z > Z.wing.z0 - 0.1) return x < Z.lab.x1 ? 'lab' : 'wing';
  if (x > Z.func.x0) return 'func';
  if (x < Z.manual.corrWall) { let k = 0; Z.manual.roomZ.forEach((c, i) => { if (Math.abs(c - z) < Math.abs(Z.manual.roomZ[k] - z)) k = i; }); return 'manual' + k; }
  if (x < Z.divM) return 'corridor';
  if (x < Z.divE) return 'electro';
  return z > Z.hydro.wallZ ? 'hydro' : 'exercise';
};

KIT.wallRun = function (opt) {
  const Z = GAME.ZONE;
  const H = opt.height || GAME.ROOM.h;
  const t = opt.t || Z.wallT;
  const mat = opt.mat || KIT.paint();
  const axisX = opt.axis === 'x';
  const from = Math.min(opt.from, opt.to);
  const to = Math.max(opt.from, opt.to);
  const gaps = (opt.openings || []).slice().sort((a, b) => a.c - b.c);

  const slab = (a, b) => {
    const len = b - a;
    if (len < 0.02) return;
    const mid = (a + b) / 2;
    const sx = axisX ? len : t;
    const sz = axisX ? t : len;
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, H, sz), mat);
    m.position.set(axisX ? mid : opt.at, H / 2, axisX ? opt.at : mid);
    m.receiveShadow = true;
    GAME.scene.add(m);
    // 걸레받이 + 하부 보호패널(웨인스코팅) + 몰딩.
    // 외벽에는 텍스처로 그려 넣은 것을 실내 칸막이벽에는 형상으로 붙인다.
    // 이게 없으면 실내 벽만 아무 결이 없는 흰 판이라 방이 미완성으로 보인다.
    if (opt.skirt !== false) {
      const sk = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.02, 0.14, sz + 0.02),
        KIT.cache('skirt', () => KIT.std(0x5d666d, { roughness: 0.72, metalness: 0 })));
      sk.position.set(m.position.x, 0.07, m.position.z);
      GAME.scene.add(sk);

      const wsX = axisX ? sx : t + 0.04;
      const wsZ = axisX ? t + 0.04 : sz;
      const ws = new THREE.Mesh(new THREE.BoxGeometry(wsX, 0.96, wsZ),
        KIT.cache('wainscot', () => KIT.std(0x8ea0ae, { roughness: 0.78, envMapIntensity: 0.65 })));
      ws.position.set(m.position.x, 0.62, m.position.z);
      ws.receiveShadow = true;
      GAME.scene.add(ws);

      const capX = axisX ? sx : t + 0.09;
      const capZ = axisX ? t + 0.09 : sz;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(capX, 0.025, capZ),
        KIT.cache('wainCap', () => KIT.std(0xc9cfd2, { roughness: 0.65, envMapIntensity: 0.65 })));
      cap.position.set(m.position.x, 1.12, m.position.z);
      GAME.scene.add(cap);
    }
    if (opt.collide !== false) KIT.wallSolid(m.position.x, m.position.z, sx / 2 + 0.12, sz / 2 + 0.12);
  };

  let cur = from;
  gaps.forEach((g) => {
    slab(cur, g.c - g.w / 2);
    const dh = g.h || Z.doorH;
    if (H - dh > 0.03) {         // 상인방
      const sx = axisX ? g.w : t;
      const sz = axisX ? t : g.w;
      const lint = new THREE.Mesh(new THREE.BoxGeometry(sx, H - dh, sz), mat);
      lint.position.set(axisX ? g.c : opt.at, (H + dh) / 2, axisX ? opt.at : g.c);
      GAME.scene.add(lint);
    }
    cur = g.c + g.w / 2;
  });
  slab(cur, to);
};

// ── 개구부 목재 문선 + 실명 명패 ─────────────────────────────
// 도면의 각 실 입구는 오크 문선에 검은 사인이 붙어 있다.
// 로컬 규약: 개구부는 local x 방향으로 열리고, 벽 두께는 local z.
KIT.portal = function (x, z, yaw, w, label, opt) {
  const o = opt || {};
  const H = o.h || GAME.ZONE.doorH;
  const T = o.t || 0.34;                    // 문선이 벽보다 앞뒤로 튀어나온 두께
  const g = new THREE.Group();
  const wood = KIT.cache('portalFrame', () => KIT.std(0xd5dadc, { roughness: 0.45, metalness: 0.25 }));   // 병원 문틀 — 밝은 도장 금속

  [-1, 1].forEach((s) => {
    const jamb = new THREE.Mesh(KIT.rbox(0.10, H + 0.22, T, 0.01), wood);
    jamb.position.set(s * (w / 2 + 0.038), (H + 0.22) / 2, 0);   // 벽 끝면보다 살짝 안으로 — 두 면이 겹치면 줄무늬가 생긴다
    jamb.castShadow = true;
    g.add(jamb);
  });
  const head = new THREE.Mesh(KIT.rbox(w + 0.20, 0.22, T, 0.01), wood);
  head.position.set(0, H + 0.11, 0);
  head.castShadow = true;
  g.add(head);

  if (label) {
    // 실 간판 — 문선 위에 걸리는 얇은 패널. 검은 판에 흰 글씨만 있으면
    // 관공서 명패가 되므로, 실 색 강조선과 영문 부제를 함께 넣는다.
    const name = Array.isArray(label) ? label[0] : label;
    const sub = (Array.isArray(label) ? label[1] : o.sub) || '';
    const accent = o.accent || '#3f8fa8';
    const tex = makeSignCanvas(name, sub, accent, 640, 176);
    const pw = Math.min(w * 0.70, 1.85);
    const ph = pw * 176 / 640;
    // 패널 몸체 — 살짝 튀어나온 상자라 옆에서 봐도 두께가 보인다
    const panel = new THREE.Mesh(KIT.rbox(pw + 0.035, ph + 0.035, 0.045, 0.014),
      KIT.cache('signBody', () => KIT.std(0xc3ccd1, { roughness: 0.35, metalness: 0.55 })));
    // 문틀(두께 T) 앞뒤로 한 장씩. 가운데 두면 문틀 속에 파묻혀 보이지 않는다.
    const zf = T / 2 + 0.024;
    [1, -1].forEach((s) => { const p = s > 0 ? panel : panel.clone(); p.position.set(0, H + 0.20, s * zf); p.castShadow = true; g.add(p); });

    const geo = new THREE.PlaneGeometry(pw, ph);
    const mat = printedMat(tex, { roughness: 0.55, envMapIntensity: 0.9 });
    [1, -1].forEach((s) => {
      const pl = new THREE.Mesh(geo, mat);
      pl.position.set(0, H + 0.20, s * (zf + 0.0245));
      pl.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(pl);
    });
  }
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  GAME.scene.add(g);
  return g;
};

// ── 치료 베드 (도수치료실 · 전기치료실 공용) ─────────────────
// 로컬 규약: 머리쪽 -z, 발끝 +z. 도면의 베드는 흰 프레임 + 남색 레자다.
KIT.bed = function (opt) {
  const o = opt || {};
  const W = o.w || 0.88, L = o.l || 2.05, H = o.h || 0.66;
  const g = new THREE.Group();

  const coating = KIT.std(0xe7eae6, { roughness: 0.64, metalness: 0.08, envMapIntensity: 0.75 });
  const rubber = KIT.std(0x354548, { roughness: 0.84 });
  const frame = new THREE.Mesh(KIT.rbox(W - 0.035, 0.07, L - 0.045, 0.01), coating);
  frame.position.y = H - 0.11;
  frame.castShadow = true;
  g.add(frame);

  const legMat = coating;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(KIT.rbox(0.055, H - 0.16, 0.055, 0.006), legMat);
    leg.position.set(sx * (W / 2 - 0.09), (H - 0.16) / 2 + 0.05, sz * (L / 2 - 0.12));
    g.add(leg);
    const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 10), rubber);
    caster.rotation.z = Math.PI / 2;
    caster.position.set(sx * (W / 2 - 0.09), 0.048, sz * (L / 2 - 0.12));
    g.add(caster);
  });

  // Low tubular base and diagonal lift mechanism establish a treatment table's
  // construction while retaining the exact support surface used by patient poses.
  [-1, 1].forEach((sx) => {
    const base = new THREE.Mesh(KIT.rbox(0.055, 0.045, L - 0.26, 0.006), coating);
    base.position.set(sx * (W / 2 - 0.09), 0.115, 0); g.add(base);
  });
  KIT.armLinkage(g, [[-0.22, 0.16, -0.56], [-0.22, H - 0.16, 0.53]], 0.022, coating);
  KIT.armLinkage(g, [[0.22, 0.16, 0.56], [0.22, H - 0.16, -0.53]], 0.022, coating);
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.037, 0.34, 10), KIT.steel());
  lift.position.set(0, 0.30, -0.04); lift.rotation.x = 0.57; g.add(lift);

  // 매트리스 — 등판/좌판 2단으로 나누면 치료대처럼 보인다
  const mat = KIT.leather(o.color);
  const back = new THREE.Mesh(KIT.rbox(W, 0.13, L * 0.42, 0.021), mat);
  back.position.set(0, H + 0.005, -(L / 2 - L * 0.21));
  back.castShadow = true; back.receiveShadow = true;
  const seat = new THREE.Mesh(KIT.rbox(W, 0.13, L * 0.58 - 0.02, 0.021), mat);
  seat.position.set(0, H, (L / 2 - (L * 0.58 - 0.02) / 2));
  seat.castShadow = true; seat.receiveShadow = true;
  g.add(back, seat);

  // 베개 (머리쪽) — 도면의 베개도 같은 남색 계열이다
  const headZ = -(L / 2 - 0.30);
  const pillow = KIT.softPillow(0, H + 0.115, headZ - 0.06, 0.27, 0.055, 0.18);
  g.add(pillow);

  // 침대보 — 레자 위에 까는 면 시트. 발치로 조금 흘러내린다
  const cloth = KIT.cache('sheet', () => {
    const m = KIT.std(0xe4e8ea, { roughness: 0.96, envMapIntensity: 0.6 }).clone();
    m.bumpMap = HUMANS.surfaceMap('fabric'); m.bumpScale = 0.0012;
    return m;
  });
  const sheet = new THREE.Mesh(KIT.rbox(W + 0.012, 0.10, L * 0.74, 0.016), cloth);
  sheet.position.set(0, H + 0.0205, L * 0.13 + 0.006);
  sheet.receiveShadow = true;
  g.add(sheet);
  // 벗어 둔 실내화
  if (o.slippers !== false) [-0.07, 0.07].forEach((dx, i) => {
    const sole = new THREE.Mesh(KIT.rbox(0.095, 0.022, 0.25, 0.01), KIT.std(0xb98f63, { roughness: 0.9 }));
    const strap = new THREE.Mesh(KIT.rbox(0.10, 0.045, 0.10, 0.018), KIT.std(0x8a9b86, { roughness: 0.95 }));
    sole.position.set(W / 2 + 0.17 + dx, 0.012, 0.62 + i * 0.03); strap.position.set(W / 2 + 0.17 + dx, 0.036, 0.67 + i * 0.03);
    g.add(sole, strap);
  });

  // 하부 수납 바구니
  if (o.basket !== false) {
    const basket = new THREE.Mesh(KIT.rbox(0.44, 0.08, 0.32, 0.012),
      KIT.std(0xc5cec8, { roughness: 0.85, envMapIntensity: 0.6 }));
    basket.position.set(0, 0.17, 0.42);
    const linen = new THREE.Mesh(KIT.rbox(0.33, 0.045, 0.23, 0.008), KIT.std(0xe6ebe6, { roughness: 0.95 }));
    linen.position.set(0, 0.227, 0.42); g.add(basket, linen);
  }

  return { group: g, H, headZ, W, L };
};

// 모서리를 굴린 상자.
//
// 실제 의료기기·가구는 모서리가 둥글다(다치지 않게, 그리고 사출·판금 공정상
// 각이 안 나온다). BoxGeometry로 만들면 칼같이 각져서 종이상자로 보이는데,
// 모서리에 하이라이트가 한 줄 생기는 것만으로 '만들어진 물건'처럼 읽힌다.
//
// 반지름은 물체 최소변의 1/6을 넘지 않게 자른다 — 넘으면 상자가 아니라
// 알약 모양이 된다. 분할은 2면 충분하다(3 이상은 삼각형만 늘고 차이가 없다).
KIT.rbox = function (w, h, d, r, seg) {
  const rad = Math.min(r === undefined ? 0.02 : r, Math.min(w, h, d) / 6);
  const key = 'rbox:' + [w, h, d, rad, seg || 2].join(',');
  return KIT.cache(key, () => {
    if (!window.TX || !TX.RoundedBoxGeometry || rad <= 0.001) return new THREE.BoxGeometry(w, h, d);
    return new TX.RoundedBoxGeometry(w, h, d, seg || 2, rad);
  });
};

// ── 관절 암 (체외충격파·레이저 치료기 공용) ──────────────────
// 두 기기 모두 본체 뒤에서 기둥이 올라가고, 거기서 두 마디가 꺾여 나와
// 끝에 시술 헤드가 달린다. 마디를 직접 좌표로 이어 붙인다.
// pts는 로컬 좌표 배열이고, 반환값은 마지막 점(헤드가 붙을 자리)이다.
KIT.armLinkage = function (parent, pts, r, mat) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3().fromArray(pts[i]);
    const b = new THREE.Vector3().fromArray(pts[i + 1]);
    const dir = new THREE.Vector3().subVectors(b, a);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), mat);
    seg.position.copy(a).addScaledVector(dir, 0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    seg.castShadow = true;
    parent.add(seg);
    // 관절 — 마디 사이를 공으로 메운다. 없으면 꺾인 자리가 잘려 보인다.
    if (i > 0) {
      const j = new THREE.Mesh(new THREE.SphereGeometry(r * 1.5, 10, 8), mat);
      j.position.copy(a);
      parent.add(j);
    }
  }
  return new THREE.Vector3().fromArray(pts[pts.length - 1]);
};

// ── 소가구 ───────────────────────────────────────────────────
KIT.stool = function (x, z) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.06, 20), KIT.leather());
  seat.position.y = 0.52; seat.castShadow = true;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), KIT.steel());
  post.position.y = 0.28;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.20, 0.035, 16), KIT.std(0xbfc8c2, { roughness: 0.66, metalness: 0.12 }));
  base.position.y = 0.04;
  g.add(seat, post, base);
  g.position.set(x, 0, z);
  GAME.scene.add(g);
  KIT.solid(x, z, 0.22, 0.22);
  return g;
};

// 목재 수납장 (도수 룸 · 복도)
KIT.cabinet = function (x, z, yaw, w, h, d) {
  const W = w || 0.9, H = h || 0.8, D = d || 0.42;
  const g = new THREE.Group();
  const body = new THREE.Mesh(KIT.rbox(W, H, D, 0.018), KIT.wood());
  body.position.y = H / 2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const top = new THREE.Mesh(KIT.rbox(W + 0.04, 0.03, D + 0.04, 0.006), KIT.std(0xeeeee7, { roughness: 0.6 }));
  top.position.y = H + 0.015;
  g.add(top);
  const fronts = new THREE.Mesh(KIT.rbox(W - 0.035, H - 0.10, 0.022, 0.003),
    KIT.std(H > 1.4 ? 0xe4e7dd : 0xd6dfd5, { roughness: 0.76 }));
  fronts.position.set(0, H / 2 + 0.028, D / 2 + 0.006); g.add(fronts);
  const toe = new THREE.Mesh(new THREE.BoxGeometry(W - 0.10, 0.055, D - 0.04),
    KIT.std(0x7e8e86, { roughness: 0.8 }));
  toe.position.set(0, 0.028, 0.014); g.add(toe);
  const nDoor = W > 1.2 ? 3 : 2;
  for (let i = 0; i < nDoor; i++) {
    const hx = -W / 2 + W / nDoor * (i + 0.5);
    const handle = new THREE.Mesh(KIT.rbox(0.012, 0.16, 0.028, 0.002), KIT.std(0x60736d, { roughness: 0.6, metalness: 0.3 }));
    handle.position.set(hx + W / nDoor * 0.32, H * 0.6, D / 2 + 0.036);
    g.add(handle);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.004, H - 0.10, 0.002), KIT.std(0xaebdb2));
    seam.position.set(-W / 2 + W / nDoor * (i + 1), H / 2 + 0.028, D / 2 + 0.018);
    if (i < nDoor - 1) g.add(seam);
  }
  g.position.set(x, 0, z);
  g.rotation.y = yaw || 0;
  GAME.scene.add(g);
  const c = Math.abs(Math.cos(yaw || 0)), s = Math.abs(Math.sin(yaw || 0));
  KIT.solid(x, z, (W / 2) * c + (D / 2) * s, (D / 2) * c + (W / 2) * s);
  return g;
};

// 협탁 + 탁상 스탠드 (도수 룸의 머리맡 — 도면의 따뜻한 조명)
KIT.lampTable = function (x, z, yaw) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(KIT.rbox(0.46, 0.58, 0.40, 0.012), KIT.wood());
  body.position.y = 0.29; body.castShadow = true;
  const top = new THREE.Mesh(KIT.rbox(0.50, 0.03, 0.44, 0.006), KIT.std(0xeeeee7, { roughness: 0.6 }));
  top.position.y = 0.595;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.018), KIT.steel(0x9aa6ad));
  handle.position.set(0, 0.40, 0.205);
  g.add(body, top, handle);
  // 스탠드 — 갓이 스스로 빛나야 도면의 노란 불빛이 나온다
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.16, 10), KIT.std(0xc9b79a, { roughness: 0.5 }));
  stand.position.y = 0.68;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.20, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf4eddf, emissive: 0xffe9bf, emissiveIntensity: 0.38,
      roughness: 0.95, side: THREE.DoubleSide,
    }));
  shade.position.y = 0.86;
  g.add(stand, shade);
  g.position.set(x, 0, z);
  g.rotation.y = yaw || 0;
  GAME.scene.add(g);
  KIT.solid(x, z, 0.26, 0.24);
  return g;
};

// 액자 (도수 룸 벽의 풍경화)
KIT.frameArt = function (x, y, z, yaw, w, h) {
  const tex = KIT.cache('botanicalPrint', () => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320;
    const c = cv.getContext('2d'); c.fillStyle = '#faf8f0'; c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#e9e7da'; c.fillRect(25, 25, 462, 270);
    c.fillStyle = '#f5f2e8'; c.fillRect(33, 33, 446, 254);
    c.fillStyle = '#e5d9bc'; c.beginPath(); c.arc(346, 116, 63, 0, Math.PI * 2); c.fill();
    [[194, 246, -0.17], [268, 253, 0.35], [330, 248, 0.1]].forEach(([x, y, rot], index) => {
      c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = '#7c8e7c'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-16, -52, 13, -118, -7, -173); c.stroke();
      for (let i = 0; i < 6; i++) {
        const yy = -21 - i * 24, side = i % 2 ? 1 : -1;
        c.fillStyle = ['#8fa391', '#acb8a2', '#738f80'][(i + index) % 3];
        c.beginPath(); c.ellipse(side * 16, yy, 27 - i * 1.4, 9, side * -0.5, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    });
    return RENDER.colorTex(cv);
  });
  const g = new THREE.Group();
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), printedMat(tex, { roughness: 0.88 }));
  art.position.z = 0.022;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.025, h + 0.025, 0.04), KIT.wood());
  g.add(art, frame);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  GAME.scene.add(g);
  return g;
};

// 주름진 커튼면 — 평면에 노멀맵만 씌우면 정면에서 볼 때 판때기로 보이고
// 실루엣(가장자리)이 자로 자른 듯 곧게 나온다. 실제로 접힌 면을 만들어야
// 빛이 주름을 타고 흐르고 옆에서 봤을 때 두께감이 생긴다.
KIT.foldedPlane = function (w, h, folds) {
  const seg = Math.max(20, Math.round(w * 20));
  const g = new THREE.PlaneGeometry(w, h, seg, 1);
  const pos = g.attributes.position;
  const n = folds || Math.max(4, Math.round(w * 2.6));
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, Math.sin((pos.getX(i) / w) * Math.PI * 2 * n) * 0.034);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
};

// 커튼 한 폭 (베이 칸막이 · 창가). 위쪽 레일까지 같이 세운다.
// 기구용 상자와 원기둥. 모서리를 살짝 굴려 빛이 맺히게 하고, 원기둥은 각이 보이지 않게 한다.
KIT.sbox = (w, h, d) => { const m = Math.min(w, h, d); return m < 0.018 ? new THREE.BoxGeometry(w, h, d) : KIT.rbox(w, h, d, Math.min(0.014, m * 0.28), 2); };
KIT.scyl = (a, b, h, n, ...r) => new THREE.CylinderGeometry(a, b, h, Math.max(n || 8, Math.max(a, b) < 0.03 ? 12 : 28), ...r);
// 간판의 그림표 자리에 대학 마크를 얹는다
KIT.uiSign = function (mesh) {
  const im = new Image();
  im.onload = () => {
    const t = mesh.material.map, cv = t.image, c = cv.getContext('2d'), h = cv.height, k = Math.min(h * 0.80 / im.width, h * 0.80 / im.height);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, h, h); c.fillStyle = '#d5dde3'; c.fillRect(h - 3, h * 0.16, 3, h * 0.68);
    c.imageSmoothingQuality = 'high'; c.drawImage(im, (h - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); t.needsUpdate = true;
  };
  im.src = 'assets/ghu-mark.png';
};
// 눌린 자리가 둥근 베개. 폭·높이·깊이는 절반 값이다
KIT.softPillow = function (x, y, z, w = 0.27, h = 0.05, d = 0.18, yaw = 0) {
  const geo = KIT.cache('pillowGeo', () => { const g = new THREE.BoxGeometry(2, 2, 2, 22, 6, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getZ(i), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 3.2)) * Math.max(0, 1 - Math.pow(Math.abs(c), 3.2)), 0.42); p.setY(i, p.getY(i) * (0.03 + 0.97 * e)); }
    g.computeVertexNormals(); return g; });
  const m = new THREE.Mesh(geo, KIT.std(0xeeeae0, { roughness: 0.96, envMapIntensity: 0.55 })); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; m.userData.noBatch = true; return m;
};
KIT.curtainPanel = function (opt) {
  const o = opt;
  const H = o.h || 2.2;
  const mat = curtainMaterial(o.w, H);
  const m = new THREE.Mesh(KIT.foldedPlane(o.w, H), mat);
  m.position.set(o.x, o.y === undefined ? H / 2 + 0.3 : o.y, o.z);
  m.rotation.y = o.yaw || 0;
  m.castShadow = false;
  m.rotation.order = 'YXZ'; m.geometry.translate(0, -H / 2, 0); m.position.y += H / 2;   // 레일에 매달려 흔들린다
  (KIT.curtains = KIT.curtains || []).push(m);
  GAME.scene.add(m);
  if (o.rail !== false) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.05, 0.05), KIT.steel(0xc6cfd5));
    rail.position.set(o.x, (o.y === undefined ? H / 2 + 0.3 : o.y) + H / 2 + 0.05, o.z);
    rail.rotation.y = o.yaw || 0;
    GAME.scene.add(rail);
    // 천장 행거
    [-0.35, 0.35].forEach((f) => {
      const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, GAME.ROOM.h - rail.position.y, 6), KIT.steel(0xc6cfd5));
      const dx = Math.cos(o.yaw || 0) * o.w * f;
      const dz = -Math.sin(o.yaw || 0) * o.w * f;
      hg.position.set(o.x + dx, (GAME.ROOM.h + rail.position.y) / 2, o.z + dz);
      GAME.scene.add(hg);
    });
  }
  return m;
};

// 직수형 정수기 — 위에 물통을 꽂는 구형이 아니라, 요즘 병원 대기실에 놓는
// 슬림 본체 + 컵 니치(오목한 취수 공간) 형태다. 니치를 진짜 빈 공간으로
// 만들어야(위·아래 몸통을 나누고 뒤판으로 잇는다) 고급 제품처럼 보인다.
KIT.waterPurifier = function (x, z, yaw) {
  const g = new THREE.Group();
  const W = 0.30, D = 0.34;
  const shell = KIT.std(0xf2f4f6, { roughness: 0.32, metalness: 0.06, envMapIntensity: 1.25 });
  const dark = KIT.std(0x2a3138, { roughness: 0.28, metalness: 0.25, envMapIntensity: 1.2 });
  const chrome = KIT.steel(0xc8d0d6);

  // 하부 몸통(필터부) + 상부 몸통(취수부) — 그 사이가 컵 니치
  const lower = new THREE.Mesh(new THREE.BoxGeometry(W, 0.56, D), shell);
  lower.position.y = 0.28;
  lower.castShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(W, 0.50, D), shell);
  upper.position.y = 0.99;
  upper.castShadow = true;
  // 니치 안쪽(뒤판) — 어두운 무광이라 안이 깊어 보인다
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, 0.20, 0.10), dark);
  backWall.position.set(0, 0.66, -D / 2 + 0.05);
  g.add(lower, upper, backWall);

  // 상부 전면 터치 패널 (켜져 있음)
  const panel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.30, 0.012), dark);
  panel.position.set(0, 1.06, D / 2 + 0.006);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x54c8e8, emissiveIntensity: 0.85, roughness: 1 }));
  screen.position.set(0, 1.13, D / 2 + 0.014);
  // 냉·온수 표시등
  [[-0.06, 0x4aa3ff], [0.06, 0xff7a5c]].forEach(([ox, col]) => {
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.011, 10),
      new THREE.MeshStandardMaterial({ color: 0x000000, emissive: col, emissiveIntensity: 1.1, roughness: 1 }));
    led.position.set(ox, 0.99, D / 2 + 0.014);
    g.add(led);
  });
  g.add(panel, screen);

  // 취수구 (니치 천장에서 내려온 크롬 노즐)
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 12), chrome);
  spout.position.set(0, 0.70, 0.02);
  const spoutTip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.016, 0.02, 12), chrome);
  spoutTip.position.set(0, 0.655, 0.02);
  // 물받이 그릴
  const tray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.05, 0.012, D - 0.14), chrome);
  tray.position.set(0, 0.565, 0.03);
  g.add(spout, spoutTip, tray);

  // 상판 몰딩 (얇은 크롬 띠) — 밋밋한 흰 상자를 가전제품으로 보이게 한다
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.012, 0.014, D + 0.012), chrome);
  trim.position.y = 1.245;
  g.add(trim);

  // 옆에 종이컵 디스펜서
  const cupTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.26, 12),
    KIT.std(0xe7ebee, { roughness: 0.5, transparent: true, opacity: 0.85 }));
  cupTube.position.set(W / 2 + 0.06, 0.92, 0);
  g.add(cupTube);

  g.position.set(x, 0, z);
  g.rotation.y = yaw || 0;
  GAME.scene.add(g);
  const c = Math.abs(Math.cos(yaw || 0)), s = Math.abs(Math.sin(yaw || 0));
  KIT.solid(x, z, (W / 2 + 0.06) * c + (D / 2) * s, (D / 2) * c + (W / 2 + 0.06) * s);
  return g;
};

// 화분
KIT.clock = function (x, y, z, yaw) {
  const tex = KIT.cache('clockTex', () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = c.strokeStyle = '#43362a'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; c.fillText(i, 128 + Math.sin(a) * 94, 129 - Math.cos(a) * 94); }
    c.lineCap = 'round';
    [[10 + 10 / 60, 6, 52, 9], [2, 6, 78, 6]].forEach(([v, k, len, w]) => {
      const a = v * Math.PI / k; c.lineWidth = w; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); c.stroke();
    });
    c.beginPath(); c.arc(128, 128, 8, 0, 7); c.fill();
    return RENDER.colorTex(cv);
  });
  const g = new THREE.Group();
  const rim = new THREE.Mesh(KIT.cache('clockRim', () => new THREE.CylinderGeometry(0.19, 0.19, 0.04, 32)), KIT.wood());
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(KIT.cache('clockFace', () => new THREE.CircleGeometry(0.17, 32)), KIT.cache('clockMat', () => printedMat(tex)));
  face.position.z = 0.022;
  g.add(rim, face);
  g.position.set(x, y, z); g.rotation.y = yaw || 0;
  GAME.scene.add(g);
};

KIT.plant = function (x, z, flip) {
  const s = GAME.scene;
  const potMat = KIT.std(0xd4d4c8, { roughness: 0.86, envMapIntensity: 0.55 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.34, 20), potMat);
  pot.position.set(x, 0.17, z); pot.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.204, 0.014, 20), potMat);
  rim.position.set(x, 0.335, z);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.03, 12), KIT.std(0x4b3a2c, { roughness: 1.0 }));
  soil.position.set(x, 0.345, z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 0.42, 7), KIT.std(0x657761, { roughness: 0.9 }));
  stem.position.set(x, 0.56, z);
  s.add(pot, rim, soil, stem);
  // One instanced draw per plant, with curved blades instead of spherical clumps.
  const leafGeo = KIT.cache('plantBlade', () => {
    const positions = [], indices = [], uv = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, width = Math.sin(t * Math.PI) * 0.235;
      const bend = Math.sin(t * Math.PI * 0.9) * 0.22;
      positions.push(-width, t, bend, 0, t, bend + width * 0.2, width, t, bend);
      uv.push(0, t, 0.5, t, 1, t);
      if (i < 8) {
        const k = i * 3;
        indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4,
          k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices); geo.computeVertexNormals(); return geo;
  });
  const blades = new THREE.InstancedMesh(leafGeo,
    KIT.std(0x6e8b72, { roughness: 0.82, envMapIntensity: 0.65, side: THREE.DoubleSide }), 12);
  const node = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.39996 * (flip || 1);
    node.position.set(x, 0.53 + (i % 4) * 0.072, z);
    node.rotation.set(0.45 + (i % 3) * 0.28, angle, 0);
    const len = 0.36 + (i % 4) * 0.045; node.scale.set(len, len, len);
    node.updateMatrix(); blades.setMatrixAt(i, node.matrix);
    blades.setColorAt(i, new THREE.Color([0xc9d5bf, 0xaebfa5, 0xe1e4c8][i % 3]));
  }
  blades.castShadow = true; blades.instanceMatrix.needsUpdate = true; s.add(blades);
  KIT.solid(x, z, 0.24, 0.24);
};

// ── 환자·치료사 배치 ─────────────────────────────────────────
KIT._checkTex = null;
KIT.checkSprite = function () {
  if (!KIT._checkTex) {
    KIT._checkTex = makeTextCanvas(['✓ 진료완료'], 512, 200, { bg: '#27ae60', color: '#ffffff', fontSize: 80 });
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: KIT._checkTex, toneMapped: false }));
  sp.scale.set(1.1, 0.45, 1);
  sp.visible = false;
  return sp;
};

// 진료 판정 등록 — 학생이 E키로 접근하는 지점.
KIT.registerPatient = function (group, patient, cx, cz, hw, hd, checkY) {
  const check = KIT.checkSprite();
  check.position.set(0, checkY === undefined ? 1.75 : checkY, 0);
  group.add(check);
  GAME.beds.push({ patient, group, checkSprite: check, cx, cz, hw, hd });
};

// 말 걸 수 있는 자리 — 환자가 아니지만 E 로 반응하는 사람(접수 직원 등).
// 진료 판정(GAME.beds)과 섞지 않는다. 섞으면 채점 대상 인원수가 어긋난다.
KIT.registerDesk = function (cx, cz, hw, hd, data) {
  GAME.desks.push(Object.assign({ cx, cz, hw, hd }, data));
};

// 이름표 — 어느 환자인지 멀리서 알아볼 수 있어야 한다.
//
// 예전에는 앞면에만 인쇄하고 뒷면은 빈 회색 판이었다. 그 탓에 베드 뒤쪽에서
// 다가온 학생은 누구인지 알 수가 없었다.
//
// 글자가 뒤집히는 것은 한 장의 뒷면(DoubleSide)을 볼 때의 이야기다.
// 판을 두 장 두고 뒷장을 π 돌리면 그 장의 앞면을 보는 셈이라 그대로 읽힌다
// — 텍스처를 뒤집으면 오히려 거울글씨가 된다(실제로 한 번 그렇게 했다).
//
// lines[0] = 이름, lines[1] = 성별·나이 같은 부가정보.
// opt.accent 로 부위별 색을 넘기면 왼쪽 색띠가 그 색이 된다.
KIT.nameplate = function (parent, lines, x, y, z, yaw, w, opt) {
  const o = opt || {};
  const W = w || 0.62, H = W * 0.47, D = 0.016;
  const g = new THREE.Group();
  const accent = o.accent || '#2c5f7c';

  // 판 몸체 — 얇은 모서리 둥근 상자. 평면 한 장이 아니라 두께가 있어야
  // 비스듬히 봤을 때 벽에 그려 놓은 그림이 아니라 걸린 물건으로 보인다.
  const body = new THREE.Mesh(KIT.rbox(W + 0.018, H + 0.018, D, 0.008),
    KIT.cache('plateBody', () => KIT.std(0xc3ccd1, { roughness: 0.35, metalness: 0.55, envMapIntensity: 1.1 })));
  g.add(body);

  const face = makePlateCanvas(String(lines[0] === undefined ? '' : lines[0]),
    lines.length > 1 ? lines.slice(1).join(' · ') : '', accent, 512, 240);
  const geo = new THREE.PlaneGeometry(W, H);
  const mat = printedMat(face, { roughness: 0.42, envMapIntensity: 1.1 });
  [1, -1].forEach((s) => {
    const pl = new THREE.Mesh(geo, mat);
    pl.position.z = s * (D / 2 + 0.0015);
    pl.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(pl);
  });

  g.userData.plate = String(lines[0]);
  g.position.set(x, y, z);
  g.rotation.y = yaw || 0;
  parent.add(g);
  return g;
};

// 서 있는 치료사 — 도면처럼 환자 곁에 붙여 둔다.
// 인형은 자기 안에 "바닥에서 머리까지" 높이 오프셋을 갖고 있으므로
// 반드시 바깥 그룹으로 감싸서 옮긴다. 인형 자체의 position을 덮어쓰면
// 머리가 바닥 높이로 내려가 몸이 바닥 아래로 사라진다.
KIT.therapist = function (x, z, yaw, stance, who) {
  const g = new THREE.Group();
  g.add(buildTherapist(stance || 'handson', null, null, who));
  g.userData.staff = true;
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  GAME.scene.add(g);
  GAME.obstacles.push({ cx: x, cz: z, hw: 0.30, hd: 0.30 });
  return g;
};

// 물속에 들어가 있는 치료사. 풀 그룹의 자식으로 붙이므로 월드 좌표가 아니라
// 풀 기준 좌표를 받고, 통행 금지도 등록하지 않는다 — 풀 전체가 이미 막혀 있다.
KIT.therapistIn = function (parent, lx, ly, lz, yaw, who) {
  const g = new THREE.Group();
  g.add(buildTherapist('handson', null, null, who));
  g.position.set(lx, ly, lz);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
};

window.KIT = KIT;
