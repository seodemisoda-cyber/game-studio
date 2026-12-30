# Game Studio — 월남의 꿈
현재 단계: 가벼운 교육용 역사 탐험 게임 데모 v0.4. 먼저 실행하고 피드백에 따라 확장합니다.

## 플레이
- `index.html` 또는 `games/wolnam-dream/investigation/index.html`을 브라우저에서 엽니다. 저장소의 상대 경로를 그대로 유지합니다.
- 기존 횡스크롤 v0.3은 `games/wolnam-dream/web/index.html`에서 계속 플레이할 수 있습니다.
- 단일 오프라인 HTML로 패키징: Node.js가 설치된 환경에서 아래 명령을 실행합니다.

```sh
cd games/wolnam-dream/investigation
node build.mjs --standalone=wolnam-dream-archive-v0.4.html
node test.mjs
```

## v0.4 — 사라진 기록을 복원하는 역사 탐험
- 1898~1927년 다섯 장에서 사료를 수집하고, 청원서·시간표·기금·신문 정간·연대 기록을 복원합니다.
- 무리한 점프 동작 대신 포인트앤클릭 탐험을 적용했습니다. 기존 배경과 캐릭터를 재사용합니다.
- 조사 완료 전 퍼즐 잠금, 틀린 기록의 힌트와 재도전, 미완성 기록의 분기, 기록장과 자동 저장을 지원합니다.
- 32가지 장별 결과 조합과 UI 이벤트 흐름을 자동 테스트했습니다. 실제 브라우저/기기 및 교육 검수는 별도 필요합니다.
- 실제 역사 사실은 선택에 따라 바뀌지 않으며, 기록 복원 진행도와 게임 속 결말만 달라집니다.

## v0.3
- 5개 장면의 배경 원근과 바닥 위치를 각각 보정하고 발밑 소프트 그림자, 전체 장면 공유 조명/색보정을 적용.
- 소품을 바닥에 맞춰 배치하고, 인물 이름표는 가까이 갔을 때 자연스럽게 나타나도록 변경.
- 창작 NPC의 장면별 대화 및 F 대화 키, 화면 하단 대화 카드, 선택지/기록장/설정/엔딩 UI 정리.
- 파일 크기를 거의 유지하면서 기존 에셋을 재사용.
- VM 로직 테스트와 실제 Canvas 렌더링으로 5장면 밝기와 바닥 정합성을 점검. 브라우저의 DOM/UI 전체 시각 및 모바일 실기기 검수는 아직 필요.

## v0.2
- 주인공 크기 42% 확대, 점프 높이 약 38px로 조정.
- 8종 NPC를 5개 장면에 배치하고 클릭 시 인물 소개를 보여 줍니다.
- `node smoke-stage.mjs`, `node smoke-game.mjs`로 VM 기반 로직 점검. 실제 브라우저/기기 검수는 별도 필요.

## 구조
- `games/wolnam-dream/investigation/`: v0.4 기록 복원형 포인트앤클릭 게임
- `games/wolnam-dream/web/`: 기존 횡스크롤 플레이 코드 및 공용 최적화 에셋
- `games/wolnam-dream/content/`: 한국어 챕터/선택지 데이터
- `games/wolnam-dream/assets/art/`: 원화 제작 방향 및 에셋 규격
- `research/history/`: 역사적 근거와 창작 범위

향후 별도 Asset Studio, Knowledge, 3D Rigging, Animation 모듈을 추가합니다. 현재 버전은 플레이 우선이며 정식 교육 배포 전 브라우저/교육/역사 검수가 필요합니다.
