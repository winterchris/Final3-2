# 시험핵심 + 기출통합 공용 엔진

과목마다 `<slug>/index.html` 한 장을 만들고, 화면 동작은 모두 여기 공용 파일이 맡는다.

- `v1/gichul.css` : 이론(시험핵심) 서식 + 문항 카드 서식
- `v1/gichul.js` : 문항 카드, 바로 채점, 주관식 입력, ☆ 별표, 📝 메모, 필터(별표·틀린·메모·안 푼), 기출만 보기, 형광펜 빈칸 암기, 예상 숨기기, 기록 내보내기/불러오기
- `tools/build_page.py` : meta.json + theory.html + questions.json → 과목 페이지

진행상황은 브라우저 localStorage `gichul:<id>:v1` 에 과목별로 저장된다. 그래서 **문항 uid 와 페이지 id 는 한 번 정하면 바꾸지 않는다** (바꾸면 그 문항의 기록·별표·메모가 끊김). 엔진을 크게 바꿀 땐 `v2/` 를 새로 만들고 기존 과목은 v1 에 둔다.

## questions.json 문항 하나

| 키 | 필수 | 뜻 |
|---|---|---|
| uid | ○ | 고유 id. `과목약어-학번-시험-번호` (예 `sg-16-본3-2중간-3`) |
| chapter | ○ | 넣을 단원 (`c1`…). theory.html 의 `gq-slot data-chapter` 와 같게 |
| exam, cohort, qnum |  | 표시용: `16학번 본3-2 중간 3번` |
| topic |  | 주제 배지 |
| caseText |  | 증례 박스 |
| stem | ○ | 문제 |
| figData |  | 문제 그림 (data URI). 해설 그림은 안 넣음 |
| choices |  | 보기 배열 (없으면 주관식) |
| answer |  | 정답 번호 배열(1부터). 해설의 최종 정답 기준 |
| altAnswers |  | 해설이 함께 인정한 다른 정답 조합들 `[[1,3,11],[3,5,11]]` |
| pickCount, validSet |  | "n개 고르시오"인데 정답 후보 중 아무거나 n개면 정답일 때 |
| qType | | `subj` 면 주관식 |
| subjAns |  | 주관식 정답 (쉼표로 나눈 낱말이 입력에 다 있으면 자동 ⭕, 아니면 스스로 채점) |
| exp | ○ | 해설 **원문 그대로**, 줄바꿈으로 구분. 첫 줄은 `정답: …` |
| yp |  | 야마 페이지 |
| concept |  | 한 줄 핵심 |
| tag, times, links |  | 같은 주제 묶음 / 출제 횟수 / 같은 주제 문항 uid 배열 |
| warn |  | ⚠ 배지 (복기 오류·문제 삭제 등) |
| inRange |  | `false` 면 「범위 밖」 배지 |

## theory.html 에서 쓰는 class

`sec-card`(`theory-block` 붙이면 기출만 보기 때 숨김) · `sec-head` `sec-num` `sec-title` `sec-sub` `sec-body` · `sub-head` · `badge b-red|b-exam|b-blue|b-green|b-purple` · `ul.bullet` · `heart` · `hl-yellow`(♥ 문장) · `hl-red`(기출 정답 포인트) · `hl-green` · `prof-blue`/`prof-red`(교수님) · `u-line` · `tbl-wrap > table` · `formula-box` · `warn-box` · 예상: `pred-box` `pred-style` `pred-top` `pred-note`, `ul.bullet.pred-list > li > span.pred + span.pred-txt + span.pred-why`

단원 section 의 `sec-body` 안, 이론(`div.theory-block`) 다음에 `<div class="gq-slot" data-chapter="c1"></div>`.
