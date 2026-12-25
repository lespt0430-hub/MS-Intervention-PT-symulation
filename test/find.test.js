// node test/find.test.js — 찾기 창의 검색 규칙
const F = require('../find.js'), fs = require('fs'), path = require('path');
const people = ['김미영', '박순자', '이재현', '임태양', '정다솔', '정우진', '표민아', '남궁순', '강태윤', '강대호', '구세라'].map((name) => ({ name, keys: name === '표민아' ? ['수치료실'] : [], text: name === '강대호' ? '무릎이 붓고 걸려요' : '' }));
const items = F.ROOMS.map((r) => Object.assign({ room: true, text: '' }, r)).concat(people);
const top = (q) => F.search(items, q).map((r) => r.it.name);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗', m); } };
[['김미영', '김미영'], ['ㄱㅁㅇ', '김미영'], ['ㅇㅌㅇ', '임태양'], ['임', '임태양'], ['이', '이재현'], ['김밍', null], ['기ㅁ', '김미영'], ['rlaaldud', '김미영'], ['dlaxodid', '임태양'], ['임태얀', '임태양'], ['김미연', '김미영'],
  ['남궁', '남궁순'], ['ㅍㅁㅇ', '표민아'], ['수치', '수치료실'], ['운동', '운동치료실'], ['운동실', '운동치료실'], ['도수', '도수치료실'], ['ㄷㅅ', '도수치료실'], ['수영장', '수치료실'], ['동작', '동작분석실'], ['운동검사', '스포츠재활·운동검사실'], ['근전도', '스포츠재활·운동검사실'], ['무릎', '강대호'], ['입구', '출입문'], ['emg', '스포츠재활·운동검사실'], ['도수치로실', '도수치료실']]
  .forEach(([q, want]) => { const r = top(q); if (want) ok(r[0] === want, q + ' → ' + r.slice(0, 4).join(', ') + ' (기대: ' + want + ')'); });
ok(top('ㅈ').filter((n) => /^정/.test(n)).length === 2, 'ㅈ 은 정씨 두 명을 모두 찾는다');
ok(top('수치료').includes('표민아'), '치료실 이름으로 그 방 환자도 나온다');
ok(top('쿠쿠쿠쿠').length === 0 && top('  ').length === 0, '없는 이름은 비어 있다');
ok(F.mark('스포츠재활·운동검사실', F.span('스포츠재활운동검사실', '운동')) === '스포츠재활·<mark>운동</mark>검사실', '가운뎃점을 건너뛰고 표시한다');
console.log(bad ? bad + '개 실패' : '찾기 규칙 모두 통과'); process.exit(bad ? 1 : 0);
