// sound.js — 발소리, 도구 소리, 기계음, 호출음
//
// 소리 파일을 받지 않고 그 자리에서 만들어 낸다. M 키나 왼쪽 위 버튼으로 끈다.
// 브라우저는 사용자가 한 번 누르기 전에는 소리를 막으므로 첫 입력 때 문맥을 연다.
const SND = { ctx: null, on: true, dist: 0, chimeT: 25 };

SND.start = function () {
  if (SND.ctx || !SND.on) return;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { SND.ctx = new C(); } catch (e) { return; }
  const c = SND.ctx;
  SND.out = c.createGain(); SND.out.gain.value = 0.55; SND.out.connect(c.destination);
  const n = SND.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 공조기의 낮은 바람 소리
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 0.035;
  s.connect(f); f.connect(g); g.connect(SND.out); s.start();
};

SND.ready = () => SND.on && SND.ctx && SND.ctx.state === 'running';
SND.puff = function (freq, q, vol, len) {
  if (!SND.ready()) return;
  const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = SND.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f); f.connect(g); g.connect(SND.out); s.start(t, Math.random() * 0.6, len + 0.02);
};
SND.tone = function (freq, vol, len, delay) {
  if (!SND.ready()) return;
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (delay || 0);
  o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + len);
  o.connect(g); g.connect(SND.out); o.start(t); o.stop(t + len + 0.02);
};
SND.step = (k = 1) => { SND.puff(150 + Math.random() * 50, 1.1, 0.34 * k, 0.09); SND.puff(1300, 0.8, 0.028 * k, 0.05); };
SND.drag = (k = 1) => SND.puff(900, 0.6, 0.06 * k, 0.24);
SND.tap = () => { SND.puff(420, 2.5, 0.5, 0.06); SND.tone(190, 0.16, 0.08); };
SND.cloth = () => SND.puff(2100, 0.5, 0.05, 0.28);
SND.click = () => SND.tone(1250, 0.05, 0.05);
SND.chime = () => { SND.tone(784, 0.07, 0.9); SND.tone(622, 0.07, 1.1, 0.42); };

// 걸은 거리로 내 발소리를 낸다
SND.walked = function (d) {
  SND.dist += d;
  if (SND.dist > 0.72) { SND.dist = 0; SND.step(); }
};
// 방마다 나는 소리. 환자 이름표(p33…)를 적으면 그 환자 자리에서 난다. [자리, 들리는 거리, 간격(초), 들쭉날쭉한 정도, 소리]
SND.LIST = [
  // 스포츠재활·운동검사실
  ['p33', 8, 0.63, 0, (k) => SND.tone(980, 0.05 * k, 0.09)], ['p33', 8, 0.62, 0, (k) => SND.puff(240, 0.7, 0.15 * k, 0.3)],
  ['p34', 7, 0.60, 0, (k) => SND.puff(520, 0.8, 0.05 * k, 0.45)], ['p34', 6, 2.3, 0.1, (k) => { SND.puff(760, 1.2, 0.11 * k, 0.75); setTimeout(() => SND.puff(430, 1.0, 0.09 * k, 0.9), 1050); }],
  ['p35', 7, 4.2, 0, (k) => { SND.hum(118, 0.05 * k, 1.5); SND.tone(1320, 0.025 * k, 0.07, 1.6); }], [[-8.9, 19.9], 6, 7.0, 0, (k) => SND.hum(96, 0.035 * k, 2.6)],
  // 동작분석실
  ['p36', 7, 5.5, 0.2, (k) => SND.tone(1560, 0.022 * k, 0.06)], [[-9.35, 26.2], 6, 1.9, 0.9, (k) => SND.keys(k)],
  // 도수치료실 — 옷 스치는 소리, 치료대가 살짝 삐걱이는 소리
  ['p1', 5, 6, 0.6, (k) => SND.puff(2100, 0.5, 0.05 * k, 0.28)], ['p4', 5, 9, 0.6, (k) => SND.puff(310, 5, 0.06 * k, 0.16)], ['p13', 5, 7.5, 0.6, (k) => SND.puff(2100, 0.5, 0.05 * k, 0.28)],
  // 전기치료실 — 치료기, 레이저, 접수대
  ['p3', 6, 5.0, 0.1, (k) => SND.tone(880, 0.022 * k, 0.12)], ['p8', 6, 1.5, 0, (k) => SND.tone(1480, 0.022 * k, 0.05)], ['p14', 6, 12, 0.1, (k) => SND.hum(84, 0.05 * k, 3.2)], ['p23', 6, 6.4, 0.1, (k) => SND.tone(740, 0.020 * k, 0.12)],
  [[2.9, -9.5], 7, 1.6, 0.9, (k) => SND.keys(k)], [[3.4, -9.5], 8, 48, 0.5, (k) => [0, 0.16, 0.9, 1.06].forEach((t) => SND.tone(1180, 0.030 * k, 0.13, t))],
  // 운동치료실 — 트레드밀 발소리, 무릎 폄 기구의 추, 밴드
  ['p10', 8, 0.68, 0, (k) => { SND.puff(170, 1.0, 0.20 * k, 0.10); SND.puff(230, 0.7, 0.07 * k, 0.4); }], ['p7', 7, 4.2, 0, (k) => { SND.tone(210, 0.05 * k, 0.14); SND.puff(1700, 3, 0.05 * k, 0.07); }], ['p21', 6, 4.2, 0, (k) => SND.puff(680, 3.0, 0.04 * k, 0.5)], ['p16', 6, 5.7, 0.2, (k) => SND.puff(260, 4, 0.05 * k, 0.3)],
  // 기능훈련실 — 조리대의 그릇 소리
  [[19.6, -9.6], 6, 9, 0.6, (k) => { SND.tone(2350, 0.014 * k, 0.10); SND.tone(3100, 0.008 * k, 0.08, 0.13); }],
  // 수치료실 — 물소리
  ['p9', 9, 0.9, 0.5, (k) => SND.puff(420 + Math.random() * 380, 1.1, 0.10 * k, 0.8)], ['p19', 9, 0.32, 0.8, (k) => SND.tone(300 + Math.random() * 500, 0.012 * k, 0.09)],
  // 통증물리치료실
  [[-2.6, 11.75], 6, 14, 0.4, (k) => { for (let i = 0; i < 8; i++) SND.tone(170, 0.035 * k, 0.04, i * 0.12); }], ['p26', 5, 11, 0.6, (k) => SND.puff(900, 0.6, 0.05 * k, 0.24)],
];
SND.sources = function () {
  if (SND._src) return SND._src;
  return (SND._src = SND.LIST.map(([at, far, every, vary, play]) => {
    const b = typeof at === 'string' ? GAME.beds.find((q) => q.patient && q.patient.id === at) : { cx: at[0], cz: at[1] };
    return b && { x: b.cx, z: b.cz, room: GAME.roomAt(b.cx, b.cz), far, every, vary, play, wait: Math.random() * every };
  }).filter(Boolean));
};
// 전동기가 도는 낮은 소리
SND.hum = function (freq, vol, len) {
  if (!SND.ready()) return;
  const c = SND.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 0.8, t); o.frequency.linearRampToValueAtTime(freq, t + 0.25); f.type = 'lowpass'; f.frequency.value = 420;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.2); g.gain.setValueAtTime(vol, t + len - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + len);
  o.connect(f); f.connect(g); g.connect(SND.out); o.start(t); o.stop(t + len + 0.02);
};
// 자판 두드리는 소리
SND.keys = (k) => { const n = 2 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) setTimeout(() => SND.puff(2600 + Math.random() * 900, 2, 0.045 * k, 0.03), i * (70 + Math.random() * 90)); };
// 전체 시뮬레이션 — 트레드밀과 심전도 소리는 가까울수록 크게, 호출음은 가끔
SND.tick = function (dt) {
  if (!SND.ready() || UI.isModalOpen()) return;
  const P = GAME.player;
  if (SND.px !== undefined) { const d = Math.hypot(P.x - SND.px, P.z - SND.pz); if (d < 0.6) SND.walked(d); }
  SND.px = P.x; SND.pz = P.z;
  // 기기 소리 — 같은 방에서는 또렷하게, 벽 너머에서는 작게 들린다
  const here = GAME.roomAt(P.x, P.z);
  SND.sources().forEach((e) => {
    e.wait -= dt;
    if (e.wait > 0) return;
    const near = 1 - Math.hypot(P.x - e.x, P.z - e.z) / e.far;
    if (near <= 0) { e.wait = 0.4; return; }
    e.wait = e.every * (1 + (Math.random() - 0.5) * (e.vary || 0));
    e.play(near * near * (e.room === here ? 1 : 0.28));
  });
  SND.chimeT -= dt;
  if (SND.chimeT <= 0) { SND.chimeT = 70 + Math.random() * 60; SND.chime(); }
};

SND.set = function (on) {
  SND.on = on;
  try { localStorage.setItem('pt-sound', on ? '1' : '0'); } catch (e) { /* 저장이 막힌 PC */ }
  if (on) SND.start();
  if (SND.ctx) SND.ctx[on ? 'resume' : 'suspend']();
  SND.label();
};
SND.label = function () {
  const b = document.getElementById('snd-btn');
  if (b) { b.textContent = SND.on ? '소리 켜짐 (M)' : '소리 꺼짐 (M)'; b.setAttribute('aria-pressed', String(SND.on)); }
};
SND.init = function () {
  try { SND.on = localStorage.getItem('pt-sound') !== '0'; } catch (e) { /* 저장이 막힌 PC */ }
  ['pointerdown', 'keydown'].forEach((k) => window.addEventListener(k, SND.start));
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || e.repeat || UI.isModalOpen() || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
    SND.set(!SND.on);
  });
  const b = document.getElementById('snd-btn');
  if (b) b.addEventListener('click', () => { SND.set(!SND.on); b.blur(); });
  SND.label();
};
window.SND = SND;
