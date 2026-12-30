# Game Studio — 월남의 꿈
현재 단계: 가벼운 교육용 게임 데모. 먼저 실행하고 피드백에 따라 확장합니다.

## 플레이
- `games/wolnam-dream/web/index.html`을 브라우저에서 엽니다. 같은 폴더의 스크립트와 assets/를 함께 두어야 합니다.
- 단일 오프라인 HTML로 패키징: Node.js가 설치된 환경에서 아래 명령을 실행합니다.

```sh
cd games/wolnam-dream/web
node sync-content.mjs --standalone=wolnam-dream-demo.html
```

## 구조
- `games/wolnam-dream/web/`: 실제 플레이 코드 및 최적화 에셋
- `games/wolnam-dream/content/`: 한국어 챕터/선택지 데이터
- `games/wolnam-dream/assets/art/`: 원화 제작 방향 및 에셋 규격
- `research/history/`: 역사적 근거와 창작 범위

향후 별도 Asset Studio, Knowledge, 3D Rigging, Animation 모듈을 추가합니다. 현재 버전은 플레이 우선이며 정식 교육 배포 전 브라우저/교육/역사 검수가 필요합니다.
