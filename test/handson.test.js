// 직접 검사 자료 점검 — node test/handson.test.js
// 기록될 검사가 실제 목록에 있는지, 조각을 다 모을 수 있는지, 숫자가 환자 소견에 적힌 값인지 본다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = vm.createContext({ console, window: {} });
const files = ['exams.js', 'rx-library.js', 'rx-plans.js', 'patients1.js', 'patients2.js', 'patients3.js', 'patients4.js', 'patients5.js', 'patients6.js', 'exam-findings.js', 'handson-data.js'];
vm.runInContext(files.map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n;\n') + '\n;Object.assign(this, { PATIENTS, HANDSON });', ctx);
let err = 0, n = 0; const fail = (m) => { console.log('  ✗ ' + m); err++; };
Object.entries(ctx.HANDSON).forEach(([id, D]) => {
  const p = ctx.PATIENTS.find((x) => x.id === id); if (!p) return fail('없는 환자 ' + id);
  const all = JSON.stringify(p.examResults), got = {}, list = [];
  const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && (o.t !== undefined || o.R !== undefined)) list.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  ['gonio', 'hammer', 'palp', 'sens', 'force', 'tape', 'squat'].forEach((k) => walk(D[k]));
  list.push({ ex: 'obs_gait', part: 'walk', t: D.walk.t });
  list.forEach((e) => {
    n++; [e.t, e.R, e.L].filter(Boolean).join(' ').replace(/[^0-9.]+/g, ' ').split(' ').map((x) => x.replace(/^\.+|\.+$/g, '')).filter(Boolean).forEach((x) => { if (!all.includes(x)) fail(id + ' ' + (e.n || e.ex) + ': 글에 적힌 ' + x + ' 이 환자 소견에 없다'); });
    if (!e.ex) return;
    (got[e.ex] = got[e.ex] || new Set()); (e.bySide ? ['R', 'L'] : [e.part]).forEach((x) => got[e.ex].add(x));
    [e.v, e.vL].forEach((v) => { if (v && !all.includes(String(v))) fail(id + ' ' + e.n + ': ' + v + ' 이 환자 소견에 없다'); });
  });
  Object.entries(D.EXAMS).forEach(([ex, need]) => { if (!p.examResults[ex]) fail(id + ' 없는 검사 ' + ex); need.forEach((x) => { if (!got[ex] || !got[ex].has(x)) fail(id + ' ' + ex + ' 조각을 모을 수 없다: ' + x); }); });
});
const miss = ctx.PATIENTS.filter((p) => !ctx.HANDSON[p.id]); if (miss.length) fail('직접 검사가 없는 환자 ' + miss.map((p) => p.id));
console.log('환자 ' + Object.keys(ctx.HANDSON).length + '명 · 직접 검사 소견 ' + n + '개'); if (err) { console.log('실패 ' + err + '건'); process.exit(1); } console.log('모두 통과');
