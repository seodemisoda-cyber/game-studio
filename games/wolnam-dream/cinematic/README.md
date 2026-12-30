# 월남의 꿈 — 시네마틱 어드벤처 v0.2

제1화 **목소리가 남는 밤** (1898 한성) → 제2화 **누구에게나 열린 문** (1904 한성). 두 에피소드의 인물 관계와 선택, 조사, 3D 이동을 연결한 독립 실행 브라우저 데모. 이전 2.5D 탐험판은 보존한다.

## 플레이

- 대사: Space/Enter 또는 계속. 선택: 1~3 또는 클릭. 장면 속 사물 직접 조사.
- 3D 이동: WASD/방향키 또는 화면 방향 버튼. 목적지의 등불과 방향 표시를 따라 도착하면 장면 계속. 접근성 이동 생략 옵션과 WebGL 미지원 시 대체 진행.
- 색/아이콘/짧은 효과음으로 관계에 남긴 기억을 보여 준다. 뒤늦은 반응과 최종 결말에도 영향을 준다. 역사 기록 수첩에 사실과 인물 기억을 각각 표시한다.
- 제2화 바로 체험은 제1화의 기본 선택을 명시적으로 적용한다. 동일 저장 영역에서 이전 제1화 세이브가 발견되면 검증·이관하고 다른 구버전 세이브 키는 변경하지 않는다. 브라우저별 로컬 파일 저장 정책에 따라 신규 파일에서는 이어하기가 되지 않을 수 있다. 이동 구간은 자동 저장된 장면 시작점에서 재개한다.
- 시간 제한 끄기, 감소 모션, 음향 끄기 지원. 설정 및 탭 전환 시 제한시간과 이동 정지.

## 실행과 검증

저장소 루트에서 HTTP 서버를 띄우고 브라우저에서 확인.
```sh
python3 -m http.server 8000
# http://localhost:8000/games/wolnam-dream/cinematic/
```
게임 디렉터리에서:
```sh
node engine-test.mjs
node campaign-test.mjs
node travel-test.mjs
node build.mjs --standalone=/tmp/wolnam-cinematic.html
node controller-test.mjs --standalone=/tmp/wolnam-cinematic.html
```
단일 HTML은 16개 WebP와 기존 오리지널 음악을 내장해 오프라인 실행 가능. 첫 81개 조합, 전체 6,561개 조합, 93노드와 3개 최종 결말, 실제 이동 규칙/셰이더 호출 및 컨트롤러 모의 테스트를 검증한다. 실제 GPU 호환 셰이더를 Mesa GLES2에서 두 장면 렌더링 검수했다. 브라우저 기기 실측은 별도 필요.

| 파일 | 책임 |
|---|---|
| episode.json, episode2.patch.json, campaign.mjs | 원본 첫 화, 확장 데이터, 합성 |
| engine.js | 결정론적 서사·인물 기억·세이브 검증 |
| travel.js | 독자 WebGL 3D 월드, 보행, 충돌 및 이동 |
| game.js, style.css, index.html | 브라우저 제어, 카메라와 선택 연출 |
| assets/ | 16개 독자 원화 컷 |
| build.mjs, data.js | 재현 가능한 단일 HTML / 생성 데이터 |

[제1화 사료·설계](episode-notes.md) · [제2화 사료·설계](episode2-notes.md) · [이전 자유 탐험 데모](../investigation/index.html) · [스튜디오 카탈로그](../../../index.html)

역사적 사건과 창작 인물/대사/가상 결과를 구분한다. 실제 광복 역사는 변경하지 않는다. 3D 화면은 고증된 건축의 정밀 복원이 아닌 스타일화 프로토타입이다. 배포 권리·역사 및 교육 감수·실제 기기 QA 전까지 출시 완료로 표시하지 않는다.
