# Spotial Prototype — 바이브토크 작업 규칙

## 프로젝트
졸업전시(2026-12-03~12) 인터랙티브 프로토타입. 아이폰 17 Pro 두 대 중 1번 기기가 바이브토크 화면(`/vibe`)으로 시작한다.
화면은 하나다: 바이브토크는 Spotlight 위에 열린다. `/vibe`(와 `/`)는 바이브토크가 열린 채, `/full`(`?id=sp_…`)은 Spotlight부터 시작한다(`src/detail/entry.ts`).
관람객은 한국어로 말하고, 화면에는 영어 질의가 표시된다. UI 문구는 전부 영어.

## 스택
Vite + React 19 + TypeScript. 정적 데이터 `src/data/olivia.json`. 서버, DB, 생성형 AI API는 1단계에서 쓰지 않는다.

## 데이터
- `olivia.json`의 `guideQueries`가 매칭 후보다. 각 항목: `id, ko, en, intent, keywords, modules`.
- `saves`, `spotlights`는 결과 화면에서 쓴다. 데이터 값을 지어내지 않는다.

## 인터페이스 (팀 합의, 바꾸지 않는다)
- `matchUtterance({ transcript, context, candidates })` → `{ status: 'matched' | 'clarify', cardId, keywords, query_en }`
  - `keywords`는 전사 원문의 부분 문자열(화면 강조용)
  - 후보가 둘 이상 비슷하면 `clarify`
- `VibeTalk({ context, candidates, onMatch, onCancel })`

## 음성
- 1순위: 브라우저 `webkitSpeechRecognition` (lang `ko-KR`, interimResults true).
- 홈 화면 앱 모드(standalone)에서 실패하면 텍스트 입력으로 같은 흐름을 탈 수 있어야 한다.
- 실패 원인을 전사 오류 / 매칭 실패로 구분해 콘솔에 남긴다.

## 디자인
- 기준 화면 402×874pt, 세이프 에어리어 위 62 / 아래 34.
- 폭이 다른 아이폰(430, 440)에서도 화면을 가득 채운다. 폭 상한은 `--app-max`를 쓰고, 402px을 직접 적지 않는다.
- 홈 화면 앱은 시계 뒤까지 화면을 쓴다(`black-translucent`). iOS 26의 아래 잘림은 `global.css`의 `html.standalone` 규칙으로 막고, 위 영역에는 iOS의 흐림이 덮이므로 누르는 버튼을 두지 않는다. 다만 Full의 위 핸들은 흐림이 덮여도 폰 모서리(피그마 자리)에 둔다.
- 키보드가 올라와도 화면은 키보드 뒤까지 그대로 두고 입력창만 올린다(`src/keyboard.ts`의 `--keyboard`, `--pan`). 하단 입력창에 입력하는 동안 핸들은 입력창을 감싼다.
- 타일의 둥근 모서리는 CSS `clip-path: path()`로 자른다(`SmoothBox.tsx`). SVG `url()` 자르기는 아이폰에서 타일이 사라진다.
- 아이폰 Safari는 큰 SVG 필터·마스크를 제대로 그리지 못한다. 흐림이 있는 그림은 PNG나 캔버스로, 로고는 필터 없는 벡터로 쓴다.
- 머리글과 누르는 버튼은 위 세이프 에어리어(노치 자리) 아래에 둔다. `global.css`의 `--safe-top`을 쓰며, PC 브라우저에서도 62를 비운다. 배경과 상단 이미지는 위 끝까지 채운다.
- 인풋필드: 텍스트 필드 297×42, R21, 흰색 70% 글래스 + 오른쪽 Spotial 로고 버튼 42. 플레이스홀더 "Ask Spotial anything..." Familjen Grotesk Medium 13.5, #3A3C40.
- 폰트: 영문 Familjen Grotesk, 숫자·전치사 Syncopate, 한글 Pretendard. 자간 -2%.
- 라임: 브랜드 #BAFF71, 액센트 #CEFF5B(의도 칩에만).
- 위젯 바탕은 써머리 카드의 그라디언트(위 라임 → 아래 대표 이미지 색)를 따른다. `field.ts`의 공통 필드를 타일 좌표만큼 잘라 쓴다.
- 이미지가 들어가는 모듈은 정해져 있다: 상단 이미지, 영상, 이미지 위젯, 지도 위젯의 지도 그림. 저장 이미지를 다른 위젯의 배경에 투영하지 않는다.

## 타이포 모션 (항상 적용)
- 자동으로 나타나는 글자(인사말, 받아쓰기, 자동 타이핑되는 영어 질의, 상태 라벨, 안내 문구와 예시 질문)는 아래에서 올라오며 흐림이 걷힌다.
- 박자: 단어는 하나씩, 문장의 마지막 단어는 글자 하나씩(ease-out). 실시간 받아쓰기는 마지막 단어를 알 수 없으므로 단어 단위.
- `src/vibe/typeMotion.ts`와 `Rise.tsx`(`.vt-rise`)를 쓴다. 글자 모션을 따로 만들지 않는다. 인트로 인사말의 박자만 `greetingTiming.ts`에서 조정한다.
- 글자가 바뀔 때(입력창 안내 문구 등): 기존 글자는 위로 흐려지며 빠르게 사라지고, 새 글자는 아래에서 올라온다(`SwapText`).
- 제외: 사용자가 직접 치는 글자, 바뀌지 않는 고정 UI(헤더).

## 모션 (수치는 `MOTION.md`)
- 모션을 새로 만들거나 바꾸기 전에 `MOTION.md`를 읽고, 바꾼 수치는 코드와 함께 그 문서에도 반영한다.
- 바이브토크 인트로 전체는 3초다. `greetingTiming.ts`의 `INTRO_MS`로 정하며, 인사말·로고·입력창·진입 전환·브리딩이 같은 비율로 따라간다.
- Full → 바이브토크: UI 모듈이 무작위 순서로 흐려지고 어두워지며 뒤로 물러난다(아이폰 듀오 같은 부드러운 깊이감). 순차적으로 만들지 않는다. "Hey Olivia,"가 올라올 때는 카드가 흐릿하게 남아 있어야 한다.
- 누르자마자 화면은 가볍게 어두워지기 시작하고, 테두리 빛은 어느 순간에도 확 켜지지 않게 고르게 차오른다.
- 인사말이 올라오는 동안 가장자리는 말할 때의 절반 세기로 브리딩한다.
- 바이브토크는 시작 화면에서든 Spotlight 위에서든 같은 모양이다.

## 작업 방식
- 작은 단위로 커밋한다. `npm run build`가 통과해야 커밋한다.
- `match.ts`에는 가이드 질문 8개 전부에 대한 테스트를 둔다(정답 발화 + 변형 발화 2개씩).
