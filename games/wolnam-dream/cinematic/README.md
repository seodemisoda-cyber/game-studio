# 월남의 꿈 — 시네마틱 어드벤처

**제1화 · 목소리가 남는 밤** — 원본 일러스트와 선택형 서사로 만드는 독립 실행 브라우저 데모. 이전 2.5D 탐험판을 보존하며 별도 구현한다.

## 제작 목표

1898년 3월 10일 한성 종로에서 시작한다. 창작 인물 한결·나래가 사람들의 말을 기록하는 심부름을 수행하고 이상재 선생과 대화하며 만민공동회 활동을 경험한다. 8개 일러스트 장면, 실내 조사, 짧은 제한시간이 있는 돌발 선택, 인물의 반응과 세 가지 결말을 활용한다.

- 선택은 기억·신뢰·빛에 영향을 미친다. 끝에 드러나는 관계와 기록 상태가 달라지지만 실제 대한민국 역사는 바꾸지 않는다.
- 역사 학습은 장면·대화와 사실 카드로 구분한다. 인물의 창작 대사는 사료의 직접 인용이 아니다. [에피소드 설계 및 출처](episode-notes.md).
- 대상은 초·중학생을 포함하는 일반 플레이어다. 시간 제한 끄기, 감소 모션, 음향 끄기, 키보드·터치 선택, 읽기 속도 존중 설정을 제공한다.

## 실행과 검증

저장소 루트에서 HTTP 서버를 띄운 뒤 브라우저로 연다.

```sh
python3 -m http.server 8000
# http://localhost:8000/games/wolnam-dream/cinematic/
```

이 프로젝트의 디렉터리에서 스토리 규칙을 검증한다.

```sh
node engine-test.mjs
node build.mjs --standalone=/tmp/wolnam-cinematic.html
node controller-test.mjs --standalone=/tmp/wolnam-cinematic.html
```

단일 HTML에는 장면 그림과 기존 월남의 꿈의 오리지널 음악이 내장되며, 인터넷 연결 없이 브라우저에서 열 수 있다. 저장소의 분리 실행에서는 같은 게임의 `../web/assets/score.mp3`를 공유한다. `data.js`는 `episode.json`을 바탕으로 빌드한 결과물이므로 직접 수정하지 않는다.

제1화의 41개 노드와 81개 조합에서 연결·결말 도달, 선택 영향 및 저장 동작을 검증한다. 컨트롤러 모의 환경에서 세 결말, 세 조사 대상 선택, 타이머·설정·탭 숨김 시 일시정지, 저장·재개, 역사 기록 열기를 검사한다. 실제 브라우저 렌더링과 기기·접근성 검수는 별도 품질 기준에 따른다.

## 구현 경계

| 파일 | 책임 |
|---|---|
| `episode.json` | 장면, 대사, 선택, 조사, 기록 카드, 분기, 출처 |
| `engine.js` | 데이터와 세이브를 다루는 독립 서사 엔진 |
| `game.js`, `style.css`, `index.html` | 브라우저 표시, 입력·애니메이션 연출 |
| `assets/` | 8개 자체 원화 컷 (836×470 WebP) |
| `build.mjs`, `data.js` | 콘텐츠 검증·인라인 단일 HTML 생성, 웹 실행 데이터 |
| `engine-test.mjs`, `controller-test.mjs` | 분기·상태·저장·실제 브라우저 제어 코드 모의 검증 |

이미지는 다른 게임을 복제하지 않은 자체 역사 재해석 원화다. 원본 영수증 및 배포 권리 상태는 `studios/asset-studio/sources.json`, `studios/asset-studio/packages/wolnam-cinematic/manifest.json`에서 관리한다. 미술의 역사적 고증과 외부 배포 권리·교육 감수는 정식 출시 전에 확인해야 한다.

[이전 탐험 데모](../investigation/index.html) · [스튜디오 카탈로그](../../../index.html) · [지속 개발 기록](../../../docs/production/WOLNAM_CHECKPOINT.md)
