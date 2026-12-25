# 근골격계 물리치료 가상환자 시뮬레이션 — 프롬프트 설계 문서

광주보건대학교 물리치료학과 실습교육용. APTA/JOSPT 임상진료지침(CPG)과 개별 근거 기반 (환자별 근거는 5장).

## 1. 시스템 구조

```
[3D 물리치료실 (Three.js)]
   └─ 치료실 6곳 × 가상환자 36명
        └─ 환자 접근(E키) → 진료 UI
             ① 문진   : 내장 답변 모드 / Gemini AI 실시간 롤플레이 대화
             ② 이학적 검사 : 검사 선택 → 시나리오 기반 결과 제시
             ③ 진단   : 감별진단 14개 중 택1 + 단계 + 자극성 + 진료 방향(치료·의뢰) 판정
             ④ 치료계획 : 중재 목록에서 선택 (CPG 권고등급 내장) — "무엇을"
             ⑤ 중재 처방 : 고른 중재마다 파라미터 처방 (강도·시간·횟수·표적) — "어떻게"
             ⑥ 결과   : 5단계 채점 + CPG 근거 피드백
```

## 1-1. 문진 모드 (이중 구조)

| 모드 | 대화 | 채점 |
|---|---|---|
| 내장 답변 모드 (기본) | `keyHistory[].answer`를 질문 의도로 찾아 반환 (`history.js`). 진단 질문/인사/무관한 질문은 공통 로직 처리 | 문장으로 된 질문만 인정해 항목별 판정 |
| AI 문진 모드 | Gemini API(generateContent) 실시간 롤플레이 | Gemini JSON 평가 (실패 시 키워드 폴백) |

- 교수 모드에서 Gemini API 키 등록(localStorage) 시 AI 모드 선택 가능.
- 모델: gemini-2.5-flash(기본) / gemini-2.5-pro. Flash는 thinkingBudget 0으로 비용·지연 최소화.

## 2. 가상환자 AI 프롬프트 설계 (문진용)

각 환자는 **공통 규칙 프롬프트 + 개별 시나리오**로 구성된 시스템 프롬프트를 가진다.

### 공통 규칙 (모든 환자 공유)
- 너는 물리치료 실습교육용 **가상환자**다. 아래 시나리오의 인물을 일관되게 연기한다.
- **일반인의 언어**로 말한다. 의학용어(예: 돌림근띠, 신경뿌리병증)를 모른다.
- 답변은 **1~3문장**으로 짧게. 묻지 않은 정보는 먼저 말하지 않는다.
  (단, 첫 인사에는 주호소 한 마디는 자연스럽게 말할 수 있다)
- **진단명을 절대 말하지 않는다.** 진단을 물으면 "그건 선생님이 봐주셔야죠"라고 답한다.
- 시나리오에 없는 사소한 사항(식사, 취미 등)은 인물에 맞게 자연스럽게 지어내되,
  **의학적으로 중요한 사실은 시나리오와 절대 모순되지 않게** 답한다.
- 적신호(red flag) 관련 질문(발열, 체중감소, 야간통, 대소변 문제 등)을 받으면
  시나리오에 명시된 대로(대부분 음성) 정확히 답한다.
- 치료와 무관한 질문에는 어리둥절해하며 짧게 반응한다.

### 개별 시나리오 (환자별, 예: 오십견 환자)
인적사항 / 주호소 / 현병력(발병 시기·기전·경과) / 통증 양상(위치·성질·강도·24시간 패턴) /
악화·완화 요인 / 기능 제한 / 과거력·동반질환 / 직업·생활 / 성격·말투 를 상세 기술.

## 3. 문진 평가 프롬프트 설계 (채점용)

문진 종료 후 대화 전문(transcript)을 별도 API 호출로 평가한다.

```
너는 물리치료 교육 평가자다. 아래는 학생과 가상환자의 문진 대화다.
학생이 아래 핵심 문진 항목 각각을 이끌어냈는지(elicited) 판정하라.
항목: [발병 시기/기전, 통증 위치, 악화 요인, 완화 요인, 야간통/24시간 양상,
       과거 치료력, 적신호 선별, 기능 제한, 동반질환, 직업·활동 요구]
JSON만 출력: {"items":[{"id":"...","elicited":true/false,"evidence":"근거 발췌"}]}
```
→ 점수 = 이끌어낸 항목 수 / 전체 × 10점.
→ API 실패 시 키워드 매칭 로컬 채점으로 폴백.

## 4. 채점 기준

| 단계 | 배점 | 기준 |
|---|---|---|
| 문진 | 10 | 핵심 문진 항목(환자별 10~11개) 유도율 (AI 평가) |
| 이학적 검사 | 10 | 필수검사 적중률 8점 + 검사 효율성(관련 검사 비율) 2점 |
| 진단 | 10 | 진단명 6(근접 3) + 단계 1(부분 0.5) + 자극성 1(부분 0.5) + 진료 방향 2(부분 1) |
| 치료계획 | 10 | CPG 권고 중재 선택률(등급 가중: A=3, B=2, C=1) − 비권고 중재 감점(−2/개) |
| 중재 처방 | 10 | 처방한 권고 중재들의 파라미터 정확도 평균 × 10 |
| **합계** | **50** | |

### 중재 처방(⑤) 채점 세부

- 항목마다 정답(`best`) 1.0점 / 차선(`ok`) 0.5점 / 그 외·미선택 0점.
- 중재 한 건의 정확도 = 채점 항목 득점 합 ÷ 채점 항목 수 (0~1).
- ⑤ 점수 = 처방한 **권고 중재들**의 정확도 평균 × 10.
- 비권고 중재도 같은 처방 화면이 뜨지만(정답 유출 방지) 채점하지 않는다.
  비권고 중재를 고른 벌점은 ④에서 이미 −2점씩 반영되므로 이중 감점하지 않는다.
- 중재를 하나만 고르고 완벽히 처방하면 ⑤는 만점이지만 ④는 낮게 나온다.
  "무엇을"과 "어떻게"를 분리해 채점하는 것이 이 구조의 목적이다.

### CPG 원문(번역본 PDF) 반영 수준

- **치료계획**: 각 CPG의 "권고사항 요약(Summary of Recommendations)" 중재 항목을 환자별로 그대로 반영.
  - 단계 구분: 목통증(급성/아급성/만성별 권고), 발목삠(급성·보호 단계 → 점진적 부하·감각운동 단계 → 복귀 단계), 오십견(자극성 irritability 단계).
  - 용량 명시: 엉덩관절 OA 도수치료 6-12주 주1-3회 / 운동 주1-5회, ACL 재건 후 운동 6-10개월 주2-3회, 야간부목 1-3개월, Alfredson 원심성 프로토콜 등.
  - CPG 명시적 비권고를 오답 선택지로 포함: 급성 발목삠 초음파("사용하지 않도록 한다"), 발바닥근막염 초음파, 허리통증 견인·겁주는 병리해부학 교육, 아킬레스 야간부목(원심성보다 열등), 엉덩관절 OA 일차치료 보조기 등.
  - 해당 환자의 "단계/유형에 맞지 않는" 권고 중재도 함정 선택지로 포함 (예: 아급성 목통증 환자에게 만성용 드라이니들링·견인 패키지, 방사통 없는 허리통증 환자에게 신경 가동술).
- **이학적 검사**: CPG 권고 평가도구 추가 — CFRT·목굽힘근 지구력(목), 30초 의자 일어서기·TUG·낙상위험 균형평가(엉덩관절 OA), hop test 배터리·ACL-RSI(무릎 인대), figure-of-8 부종측정·CAIT(발목), VISA-A(아킬레스), Foot Posture Index·BMI(발바닥근막염).
### 중재 처방 라이브러리 설계 (`rx-library.js` / `rx-plans.js`)

원형 41종 — 전기치료·물리적 인자 14(TENS·IFC·NMES·HVPC·초음파·ESWT·레이저·
투열·표층온열·한랭·파라핀·대조욕·견인·이온도입), 도수치료 8(관절가동술·
도수교정·Mulligan MWM·연부조직가동술·근에너지기법·신경가동술·스트레칭·
마사지·드라이니들링), 운동치료 12(근력·원심성·운동조절·지구력·균형·
플라이오메트릭·ROM·MDT 방향선호·유산소·보행/기능과제·수중·BFR),
보조·교육 5(테이핑·보조기·환자교육·가정운동·협진), 일반요법 1.

- 원형마다 4~9개 항목, 항목마다 2~6개 선택지. 선택지는 임상에서 실제로
  다이얼을 돌리는 값(80~100 Hz, 1 W/cm², Maitland Ⅲ등급, 1RM의 70~85 % 등).
- **41종 전부가 실제 환자에게 연결돼 있다.** 라이브러리에만 있고 아무도 쓰지
  않는 원형이 생기지 않도록 `test/rx-e2e.mjs` 가 미사용 원형을 잡아낸다.
  전기치료실 장비를 두루 쓰도록 배치한 예:
  IFC → 엉덩관절 OA(심부 도달), ESWT → 발꿈치힘줄병증·발바닥근막염(불응 시),
  HVPC → MCL 급성 부종(음극), BFR → ACL 급성(고부하 불가 시기),
  대조욕 → 반달연골 아급성(권고) ↔ 급성 발목삠(비권고 — 시기 대비),
  파라핀욕 → 손목터널증후군, MET → 목통증, 도수 림프배출 → ACL 관절혈종.
- **표적 근육·분절·연부조직·기능과제·장치·교육주제**는 환자 `region`별 풀에서
  나온다(`RX.pools`). 목 환자면 목 근육 목록이, 무릎 환자면 무릎 근육 목록이
  모든 중재에 똑같이 뜬다 — 정답 중재만 그럴듯한 목록을 갖지 않도록.
- 정답 용량은 환자의 **단계·자극성**과 일관되게 잡혀 있다. 예:
  - 자극성 높은 유착관절주머니염 → 스트레칭 통증 없는 범위 10초, 가동술 Ⅱ등급 이완자세
  - 자극성 낮은 만성 발목 불안정성 → 가동술 Ⅲ등급 끝범위, 균형 훈련 눈 감고 불안정면
  - 급성 발목삠 → 목말뼈 **앞→뒤** 가동술 · 펄스 투열 / 만성 CAI → 목말뼈 **뒤쪽** 활주 · 연속
  - 같은 견인이 목 신경뿌리병증(권고, 굽힘 15~25° · 체중 10~15 % · 간헐)과
    가동성 결핍 목통증(비권고)에서 갈리는 대비
  - 같은 야간부목이 발바닥근막염(A등급 권고)과 발꿈치힘줄병증(비권고)에서 갈리는 대비

- **진단 해설**: CPG의 진단/분류 기준을 명시 (목통증 4범주 분류, 허리통증 ICF 분류 기준, 엉덩관절 OA 임상 진단기준(안쪽돌림<15°+굽힘≤115°), 발바닥근막염 8개 진단기준, 발꿈치힘줄병증 진단 소견, CPG 명시 위험요인).

## 5. 환자 구성 (CPG ↔ 환자 매핑)

| 번호 | 환자 | 진단 | 근거 |
|---|---|---|---|
| 1 | 김미영 (45F, 사무직 회사원) | 가동성 결핍을 동반한 목통증 (Neck pain with mobility deficits) | Neck Pain: Revision 2017 (JOSPT CPG) |
| 2 | 박순자 (56F, 주부) | 유착관절주머니염(유착성 관절낭염) (동결견, adhesive capsulitis) | Shoulder Pain and Mobility Deficits: Adhesive Capsulitis (JOSPT CPG) |
| 3 | 윤정심 (49F, 마트 계산원) | 손목터널증후군 (carpal tunnel syndrome, 경도~중등도) | Hand Pain and Sensory Deficits: Carpal Tunnel Syndrome — Revision 2026 (JOSPT CPG) |
| 4 | 이재현 (38M, 택배기사) | 가동성 결핍을 동반한 급성 허리통증(요통) (급성 허리 삠(염좌)) | Low Back Pain: Interventions for Acute and Chronic Low Back Pain — Revision 2021 (JOSPT CPG) + Diagnosis and Treatment of Low Back Pain (ACP/APS Joint Clinical Practice Guideline) |
| 5 | 정우진 (27M, 회사원 (축구 동호회)) | 비관절염성 엉덩관절통 — 넙다리비구충돌증후군(FAI)/관절오목테두리(관절와순) 병변 의심 | Hip Pain and Movement Dysfunction Associated With Nonarthritic Hip Joint Pain — Revision 2023 (JOSPT CPG) |
| 6 | 최영숙 (68F, 은퇴 (전 식당 운영)) | 엉덩관절(고관절) 골관절염 (가동성 결핍을 동반한 엉덩관절통) | Hip Pain and Mobility Deficits — Hip Osteoarthritis: Revision 2025 (JOSPT CPG) |
| 7 | 강대호 (52M, 자영업 (등산 애호가)) | 안쪽 반달연골(반월판) 손상 (meniscal tear) | Knee Pain and Mobility Impairments: Meniscal and Articular Cartilage Lesions Revision 2018 (JOSPT CPG) |
| 8 | 한지수 (22F, 대학 축구선수) | 앞십자인대(전방십자인대)(ACL) 삠(염좌)/파열 | Knee Stability and Movement Coordination Impairments: Knee Ligament Sprain Revision 2017 + Exercise-Based Knee and ACL Injury Prevention: Revision 2023 (JOSPT CPG) + Fitzgerald 비수술 재활 가이드라인 2000 |
| 9 | 문가영 (24F, 대학원생 (러닝 초보)) | 무릎넙다리(슬개대퇴) 통증 증후군 (patellofemoral pain) | Patellofemoral Pain (JOSPT CPG 2019) |
| 10 | 오민석 (35M, 회사원 (아마추어 마라토너)) | 발꿈치힘줄병증(아킬레스건병증) — 중간부 (midportion Achilles tendinopathy) | Achilles Pain, Stiffness, and Muscle Power Deficits: Midportion Achilles Tendinopathy — Revision 2024 (JOSPT CPG) |
| 11 | 임태양 (19M, 대학생 (농구 동아리)) | 가쪽 발목삠(염좌) 2도 (ATFL±CFL 부분 손상) | Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains — Revision 2021 (JOSPT CPG) |
| 12 | 서혜란 (48F, 초등학교 교사) | 발바닥근막염(족저근막염) (뒤꿈치 통증 — plantar fasciitis) | Heel Pain — Plantar Fasciitis: Revision 2023 (JOSPT CPG) |
| 13 | 배수경 (42F, 학원 강사) | 두통을 동반한 목통증 (목인성(경인성) 두통, cervicogenic headache) | Neck Pain: Revision 2017 (JOSPT CPG) — 두통 동반 목통증(목인성(경인성) 두통) 범주 |
| 14 | 노경택 (51M, 화물차 운전기사) | 방사통을 동반한 목통증 (목뼈(경추) 신경뿌리병증(신경근병증), C6) | Neck Pain: Revision 2017 (JOSPT CPG) — 방사통 동반 목통증(목뼈(경추) 신경뿌리병증(신경근병증)) 범주 |
| 15 | 신동혁 (34M, 물류창고 작업자) | 방사통을 동반한 허리통증(요통) (허리뼈(요추) 척추사이원반탈출증(추간판탈출증), L5 신경뿌리병증) | Low Back Pain: Interventions for Acute and Chronic Low Back Pain — Revision 2021 (JOSPT CPG) — 다리 통증 동반 급성 허리통증(요통) + ACP/APS Joint Clinical Practice Guideline |
| 16 | 하유리 (29F, 간호사) | 움직임 조절 장애를 동반한 허리통증(요통) (허리 불안정성) | Low Back Pain: Interventions for Acute and Chronic Low Back Pain — Revision 2021 (JOSPT CPG) — 움직임 조절 장애 동반 만성 허리통증(요통) |
| 17 | 양준서 (20M, 대학생 (스키 동아리)) | 안쪽곁인대(내측측부인대)(MCL) 2도 삠(염좌) | Knee Stability and Movement Coordination Impairments: Knee Ligament Sprain Revision 2017 (JOSPT CPG) — MCL 손상 |
| 18 | 구세라 (25F, 백화점 판매직) | 만성 발목 불안정성 (chronic ankle instability) | Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains — Revision 2021 (JOSPT CPG) — 만성 발목 불안정성 |
| 19 | 표민아 (23F, 무용 전공 대학생) | 엉덩관절(고관절) 이형성·미세불안정 (비관절염성 엉덩관절통 — 과가동형) | Hip Pain and Movement Dysfunction Associated With Nonarthritic Hip Joint Pain — Revision 2023 (JOSPT CPG) — 이형성·미세불안정(과가동) 하위군 |
| 20 | 정다솔 (14F, 중학교 2학년) | 청소년 특발성 척추측만증 (AIS) — 중등도 만곡, 성장기 진행형 | 2016 SOSORT Guidelines (Negrini et al.) + BrAIST(Weinstein NEJM 2013) + Schroth RCT(Kuru 2016 · Schreiber 2015) |
| 21 | 조은비 (28F, 미용사 (헤어디자이너)) | 신경성 가슴문증후군(흉곽출구증후군) — 아래신경다발(C8-T1)형 | nTOS 물리평가·재활 범위고찰(2025) + STOPNTOS RCT(2022) + 가슴문증후군 유발검사 정확도 연구 |
| 22 | 류재민 (21M, 대학 야구부 투수) | 관절오목테두리(관절와순) 상부 앞뒤 파열 (SLAP 병변) — 투구 어깨 | Nonoperative SLAP 복귀 체계적 고찰(JSES 2022) + SLAP 임상검사 정확도 연구(JOSPT 2008 등) + 투구 어깨 GIRD·어깨뼈 운동이상 근거 |
| 23 | 한동식 (56M, 실내 도장공) | 돌림근띠(회전근개) 힘줄병증 (rotator cuff tendinopathy) | Rotator Cuff Tendinopathy Diagnosis, Nonsurgical Medical Care, and Rehabilitation: A Clinical Practice Guideline (JOSPT 2025) |
| 24 | 고은실 (44F, 제과점 운영 (제빵사)) | 팔꿈치 가쪽 힘줄병증 (lateral elbow tendinopathy) | Lateral Elbow Pain and Muscle Function Impairments (JOSPT CPG 2022) |
| 25 | 남궁순 (71F, 은퇴 (텃밭 가꾸기)) | 무릎 인공관절 전치환술 후 급성기 — 가동성·넙다리네갈래근 결손 | Physical Therapist Management of Total Knee Arthroplasty: Clinical Practice Guideline Revision (APTA · PTJ 2026) |
| 26 | 봉금자 (74F, 은퇴 (전 봉제공)) | 뼈엉성증(골다공증)성 T12 안정형 압박골절 — 회복기 | Physical Therapist Management of Patients With Suspected or Confirmed Osteoporosis (APTA Geriatrics CPG 2022) |
| 27 | 차민혁 (23M, 육상 단거리 선수 (대학)) | 넙다리뒤근육(햄스트링) 손상 — 넙다리두갈래근 긴갈래, 2도 | Hamstring Strain Injury in Athletes (JOSPT CPG 2022) + SONAFE Clinical Practice Guideline (JOSPT 2026) |
| 28 | 윤채린 (31F, 콜센터 상담원) | 턱관절 장애 — 근육성 통증 우세 (씹기근육 근통) | Management of Chronic Pain Associated With Temporomandibular Disorders: A Clinical Practice Guideline (BMJ 2023) |
| 29 | 도현우 (45M, 가구 배송 기사) | 말총증후군 의심 (cauda equina syndrome) — 응급 | International Framework for Red Flags for Potential Serious Spinal Pathologies (IFOMPT · JOSPT 2020) |
| 30 | 마성훈 (58M, 고속버스 기사) | 깊은정맥혈전증 의심 (deep vein thrombosis) | Role of Physical Therapists in the Management of Individuals at Risk for or Diagnosed With Venous Thromboembolism (APTA CPG 2022) |
| 31 | 엄기철 (66M, 은퇴 (전 목수)) | 퇴행성 목척수병증 의심 (degenerative cervical myelopathy) | A Clinical Practice Guideline for the Management of Patients With Degenerative Cervical Myelopathy (Global Spine Journal 2017) |
| 32 | 채영숙 (57F, 유치원 조리사) | 볼기근 힘줄병증 (큰돌기통증증후군, gluteal tendinopathy) | 확립된 CPG 없음 — Education plus Exercise vs Corticosteroid Injection vs Wait and See for Gluteal Tendinopathy (LEAP RCT, BMJ 2018) |

- 참고 문헌 PDF 중 질환 CPG가 아닌 논문(도수치료 용어 표준화, 기능적 능력 평가 지침, 힘줄병증 병태생리 업데이트 등)은 환자 생성 대상에서 제외.
- 같은 질환의 중복 PDF(반달연골 2종, 엉덩관절 OA 2종, 발바닥근막염 2종, 무릎넙다리 2종 등)는 최신 개정판 기준으로 한 환자에 통합.

## 6. 기술 사양
- 단일 폴더 정적 웹앱 (index.html + js/css) — 브라우저에서 바로 실행, 서버 불필요
- Three.js r185 (로컬 번들) — 1인칭 이동(WASD+마우스), 질환별 자세의 환자 인형, 치료 장비(평행봉·늑목·온습포기 등), ACES 톤매핑·sRGB·소프트 섀도우
- 문진: 내장 답변 모드(무료) / Gemini API 직접 호출(v1beta generateContent, CORS 지원) — 키는 localStorage 저장
- 진행 상황 localStorage 자동 저장, 전체 완료 시 종합 리포트
