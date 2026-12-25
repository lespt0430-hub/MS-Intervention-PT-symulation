// voice.js — 음성 문진 (말로 묻고, 환자 답을 소리로 듣기)
//
// 말을 글자로 바꾸는 일은 브라우저가 한다. 크롬·엣지는 음성을 그 회사 서버로 보내므로
// 처음 누를 때 한 번 알리고, 동의해야 마이크를 켠다. 바뀐 글은 입력 칸에만 넣고
// 바로 보내지 않는다 — 잘못 알아들은 말이 그대로 문진 기록에 남지 않게 하기 위해서다.

const VOICE = { rec: null, on: false, speak: false, voice: null };

VOICE.init = function () {
  const mic = document.getElementById('btn-mic'), spk = document.getElementById('btn-speak');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic) {
    if (!SR) mic.style.display = 'none';
    else mic.addEventListener('click', () => VOICE.toggleMic(SR, mic));
  }
  if (spk) {
    if (!window.speechSynthesis) { spk.style.display = 'none'; return; }
    VOICE.speak = localStorage.getItem('ptsim_speak') === '1';
    const paint = () => {
      spk.classList.toggle('on', VOICE.speak);
      spk.setAttribute('aria-pressed', VOICE.speak);
      spk.title = VOICE.speak ? '환자 목소리 끄기' : '환자 목소리 켜기';
    };
    paint();
    spk.addEventListener('click', () => {
      VOICE.speak = !VOICE.speak;
      localStorage.setItem('ptsim_speak', VOICE.speak ? '1' : '0');
      if (!VOICE.speak) speechSynthesis.cancel();
      paint();
      UI.notice(VOICE.speak ? '환자의 답을 소리로 들려 드립니다.' : '환자 목소리를 껐습니다.');
    });
    const load = () => {
      const all = speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
      // 이 PC 안에서 만드는 목소리를 먼저 쓴다
      VOICE.voices = all.sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0));
    };
    load();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', load);
  }
};

VOICE.toggleMic = function (SR, mic) {
  if (VOICE.on) { VOICE.rec.stop(); return; }
  if (localStorage.getItem('ptsim_mic_ok') !== '1') {
    localStorage.setItem('ptsim_mic_ok', '1');
    UI.notice('말한 내용은 브라우저 회사(크롬은 구글)의 서버로 보내져 글자로 바뀝니다. 환자 실명 같은 개인정보는 말하지 마세요. 괜찮으면 마이크를 한 번 더 누르세요.');
    return;
  }
  if (window.speechSynthesis) speechSynthesis.cancel();
  const input = document.getElementById('chat-input');
  const before = input.value ? input.value.replace(/\s*$/, ' ') : '';
  const owner = UI.cur;
  const rec = VOICE.rec = new SR();
  rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false;
  rec.onresult = (e) => {
    if (UI.cur !== owner) return;
    input.value = before + Array.from(e.results).map((r) => r[0].transcript).join('');
  };
  rec.onerror = (e) => {
    const why = { 'not-allowed': '마이크 사용이 막혀 있습니다. 주소창의 자물쇠에서 마이크를 허용해 주세요.',
      'service-not-allowed': '이 브라우저에서는 음성 입력을 쓸 수 없습니다.', network: '인터넷 연결이 없어 음성을 글자로 바꾸지 못했습니다.',
      'no-speech': '말소리가 들리지 않았습니다. 다시 눌러 말해 주세요.', 'audio-capture': '마이크를 찾지 못했습니다.' }[e.error];
    if (why) UI.notice(why);
  };
  rec.onend = () => {
    VOICE.on = false; mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false');
    if (UI.cur === owner && input.value.trim() !== before.trim()) { UI.notice('들은 내용을 확인하고 전송을 누르세요.'); input.focus(); }
  };
  try { rec.start(); VOICE.on = true; mic.classList.add('on'); mic.setAttribute('aria-pressed', 'true'); }
  catch (e) { VOICE.on = false; }
};

VOICE.say = function (text, patient) {
  if (!VOICE.speak || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  // (한숨) 같은 지문은 읽지 않는다
  const u = new SpeechSynthesisUtterance(String(text).replace(/\([^)]*\)/g, ' ').replace(/[*_#]/g, ''));
  u.lang = 'ko-KR';
  const v = VOICE.voices || [], male = patient && patient.sex === '남';
  const pref = v.find((x) => male ? /injoon|male|남|minsu|hyunsu/i.test(x.name) && !/female/i.test(x.name) : /heami|sunhi|yuna|female|여/i.test(x.name));
  if (pref || v[0]) u.voice = pref || v[0];
  const old = patient && patient.age >= 65;
  u.pitch = male ? (pref ? 0.95 : 0.6) : (old ? 0.9 : 1.1);
  u.rate = old ? 0.92 : 1.05;
  speechSynthesis.speak(u);
};

VOICE.stop = function () {
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (VOICE.on && VOICE.rec) VOICE.rec.abort();
};

window.VOICE = VOICE;
