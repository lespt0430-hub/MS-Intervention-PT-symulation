// 환자 데이터 점검 — node test/data.test.js
// 검사마다 소견이 있는지, 정답·필수검사 id 가 실제로 있는지, 문진 정답 질문이 통하는지 본다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = vm.createContext({ console, window: {} });
const files = ['exams.js', 'rx-library.js', 'rx-plans.js', 'patients1.js', 'patients2.js', 'patients3.js', 'patients4.js', 'patients5.js', 'patients6.js', 'exam-findings.js', 'history.js'];
vm.runInContext(files.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n') +
  '\n;Object.assign(this, { PATIENTS, EXAM_LIBRARY, getExamsForRegion, HISTORY });', ctx);
const { PATIENTS, EXAM_LIBRARY, getExamsForRegion, HISTORY } = ctx;
let err = 0;
const fail = (m) => { console.log('  ✗ ' + m); err++; };
const ids = new Set();
let exams = 0, questions = 0;
PATIENTS.forEach((p) => {
  if (ids.has(p.id)) fail('환자 id 중복: ' + p.id);
  ids.add(p.id);
  if (!EXAM_LIBRARY[p.region]) return fail('검사 목록이 없는 부위: ' + p.id + ' ' + p.region);
  const list = getExamsForRegion(p.region).map((e) => e.id);
  list.forEach((id) => { exams++; if (!p.examResults[id]) fail('소견 없는 검사: ' + p.id + '.' + id); });
  Object.keys(p.examResults).forEach((id) => { if (!list.includes(id)) fail('목록에 없는 소견: ' + p.id + '.' + id); });
  p.requiredExams.concat(p.relatedExams).forEach((id) => { if (!list.includes(id)) fail('목록에 없는 필수·관련 검사: ' + p.id + '.' + id); });
  [p.correctDx].concat(p.partialDx).forEach((id) => { if (!p.diagnosisOptions.some((d) => d.id === id)) fail('없는 진단: ' + p.id + '.' + id); });
  p.keyHistory.forEach((k) => {
    questions++;
    const q = HISTORY.tip(p, k.id).q;
    if (!q) return fail('모범 질문 없음: ' + p.id + '.' + k.id);
    const got = HISTORY.evaluate(p, [{ role: 'user', content: q }]).find((x) => x.id === k.id);
    if (!got.elicited) fail('모범 질문이 통하지 않음: ' + p.id + '.' + k.id + ' ← ' + q);
  });
  const dump = p.keyHistory.map((k) => k.keywords.slice(0, 2).join(' ')).join(' ');
  if (HISTORY.evaluate(p, [{ role: 'user', content: dump }]).filter((x) => x.elicited).length) fail('낱말 나열이 점수를 받음: ' + p.id);
});
console.log('환자 ' + PATIENTS.length + '명 · 검사 ' + exams + '개 · 문진 항목 ' + questions + '개');
if (err) { console.log('실패 ' + err + '건'); process.exit(1); }
console.log('모두 통과');
