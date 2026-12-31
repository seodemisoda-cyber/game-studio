# Game Studio

2D·3D 게임을 독립 프로젝트로 제작하고, 에셋·기술·출처·품질 기준을 공유하는 스튜디오 저장소입니다. 목표는 높은 완성도의 장기적인 게임 제작 역량이며 현재는 **횡스크롤 제1~5화 플레이 빌드**과 스튜디오 제작 기반을 개발하는 단계입니다.

## 게임

| 게임 | 장르 | 현재 상태 | 실행 |
|---|---|---|---|
| 월남의 꿈 Log-인, He:story | 역사 횡스크롤 / 선택형 내러티브 / 교육 | 제1~5화 플레이 빌드 v0.17 | [게임 진입점](games/wolnam-dream/cinematic/index.html) |
| 월남의 꿈 — 기록 탐험판 | 2D 역사 탐험 / 기록 복원 | 보존용 v1.2 | [탐험판 실행](games/wolnam-dream/investigation/index.html) |
| 월남의 꿈 — 이전 횡스크롤판 | 2D 스토리 · 횡스크롤 | 보존용 v0.3 | [이전판 실행](games/wolnam-dream/web/index.html) |

브라우저에서 루트 `index.html`을 열면 게임 카탈로그를 볼 수 있습니다. 정식 배포 전에는 라이선스, 역사·교육 감수, 브라우저와 목표 기기에서의 검수가 필요합니다.

## 스튜디오 구조와 운영 명령
| 위치 | 역할 |
|---|---|
| `studios/asset-studio/` | 원본 영수증, 런타임 에셋과 버전별 패키지, 2D 동작 클립 |
| `studios/model-rigging/` | 자체 제작 리깅 캘리브레이션 glTF, SMPL-X 연구·검증 절차 |
| `games/<id>/` | 독립 실행, 게임별 자산·코드·테스트 |
| `studios/game-catalog/` | 모든 게임의 장르·엔진·진입점·상태 목록 |
| `studios/knowledge/`, `research/` | 기술 실무, 애니메이션, 역사·교육 근거 |
| `studios/qa-release/` | 플레이·권리·기술·내용·출시 검수 |
| `shared/`, `infra/`, `studio.py` | 버전 있는 데이터 계약, 패키징·검증 CLI |

서로 다른 게임은 직접 참조하지 않고 버전 ID와 자산 계약을 통해 연결합니다. 라이선스가 제한된 모델 가중치는 Git에 넣지 않습니다.

```sh
python3 studio.py catalog
python3 studio.py packages
python3 studio.py knowledge animation
python3 studio.py check
python3 -m unittest discover -s infra/tests -v
python3 studio.py pack pipeline-calibration --purpose internal-review
```

[스튜디오 운영 가이드](docs/studio/README.md) · [모델·리깅](studios/model-rigging/README.md) · [운동과 애니메이션 검수](studios/knowledge/animation.ko.md) · [공통 데이터 계약](shared/contracts/README.md)

## 월남의 꿈 — 시네마틱 제1~5화
- 1898년 한성에서 1945년 광복까지 다섯 시대. 이상재와 함께하는 가상 청년 한결의 성장과 관계를 기록한다.
- 356개 서사 노드, 27개 역사 사실 카드, 58개 독자 일러스트 및 영상 대체컷, 관계 및 기록의 여덟 결말. 첫 화의 7개 결정과 나머지 시대의 복수 가치 딜레마를 구성하고 인물별 대사색과 선택의 여파를 구현했다.
- 1904~1927년 네 돌발 사건과 전용 원화, 4개 신규 딜레마, 13개 과거 선택 회상. 22개 결정, 1914년 되돌아온 편지의 18초 직접 조사.
- 배움·기록·화해·다른 방식의 연대로 이어지는 네 가지 신규 후일담, 발견한 엔딩을 다시 보는 서가, 22개의 지나간 결정에서 원하는 순간으로 복귀하는 분기 재플레이.
- 9개 2D 횡스크롤 탐험 구간과 24프레임 거리 기반 보행·카메라 추적. 10개 선택형 외전 및 15개 근접 대화/조사. 목적지 도착 시 자연스러운 본편 대화, 외전 뒤 동일 좌표로 복귀. 이전 3D 리그 및 이동 코드는 저장소에 보존하되 활성 게임에는 로드하지 않는다.
- 제1화는 4개에서 7개 결정으로 확장했다. 역할 분담·시민의 목소리·사건 이후 관계 조정에 따라 이후의 대사와 기억이 달라진다. 첫 화 2,187개 전 경로를 검증했다.
- 8개 추가 클로즈업 원화와 24개 대사 장면의 구도 변화. 폭우·1927년 대화·광복의 3개 장중 시네마틱 영상(832×468, 60fps, 실제 MP4 재생), 스킵과 감소 모션 지원.
- 8개 새 인물 반응 원화와 11개 실제 대사 비트의 분기별 연출. 1898년 나래, 1904년 민우, 1914년 수연, 1927년 재회 장면에서 인물 표정·구도를 달리한다. 선택 장면 수첩은 지나온 선택의 실제 원화·대사·기억을 읽기 전용으로 보관하며 미선택 분기 노출 없음.
- 민우의 벽보 대화에서 16장 원화 기반 60fps MP4가 일반 대사와 동시에 재생된다. 장면을 끊지 않는 원화 디졸브, 영상 오류 대체, 모션 감소. 3D 급회전 페이스 조절 및 상체 호흡 셰이더.
- 시작 오프닝과 시대 전환 시네마틱 4개: 원화 카메라 이동, 페이드, 날짜와 장 제목, 기존 오리지널 음악. 모두 스킵 가능.
- 실재 인물의 생애·광복은 사실대로 유지하며, 주인공과 관계의 결과만 창작 분기한다. 역사 건축과 캐릭터는 스타일화한 재현으로 추가 감수가 필요하다. 이전 버전과 에셋 패키지는 보존한다.

```sh
cd games/wolnam-dream/cinematic
node engine-test.mjs
node sidewalk-test.mjs
node controller-test.mjs
node chapter3-test.mjs
node v06-test.mjs
node v07-test.mjs
node v08-test.mjs
node v09-test.mjs
node media-test.mjs
node travel-test.mjs
node rig-test.mjs
node build.mjs --standalone=/tmp/wolnam-cinematic.html
```

[시네마틱 데모 안내](games/wolnam-dream/cinematic/README.md) · [제1화 설계 및 출처](games/wolnam-dream/cinematic/episode-notes.md) · [제3화 설계 및 출처](games/wolnam-dream/cinematic/episode3-notes.md)

## 월남의 꿈 v1.2 — 기억을 이어 가는 여정 (보존판)
- 첫 임무(서재필 만나기)와 자유 탐험, 종로 종이 수집 후 실제 맵의 네 행동 장소 선택, 20개 선택, 실수로 어두워지는 꿈속 기록과 현장에서 다시 대화하는 회복, 빛나는 출구로 걸어 다음 시대에 이동.
- 측면 24컷·정면 12컷·뒷면 12컷의 발 접지점 고정 보행, 프레임별 UV·원근 정합, 조사·줍기·운반 자세, 다섯 장별 생활 동선·시선 전환·인사, 길게 누르는 모바일 방향 조작.
- 원근 깊이 기반 자유 이동, 장면별로 캐릭터 원근과 높이 보정, 발 위치에 따른 그리기 순서.
- 실존 관련 인물 5명(서재필·김규식·이정도·신일용·홍명희), 시대별 이상재 원화와 15개 짧은 대화/독백.
- 바람에 움직이는 종이 추격, 등잔 순차 점화, 비에 젖는 기록 운반, 정지 복원, 두 인물 사이의 협력 릴레이. 챕터마다 조작 방식과 피드백이 다릅니다. 선택적 페이스 보너스와 임무 후 대화 선택, 두 갈래 결말(실제 역사 결과는 변하지 않음).
- 기존 역사 퍼즐은 선택형 수첩 활동으로 유지. 사료와 창작 구분 및 출처.
- [현재 작업 체크포인트 및 다음 계획](docs/production/WOLNAM_CHECKPOINT.md).

```sh
cd games/wolnam-dream/investigation
node build.mjs --standalone=wolnam-dream-archive-v1.2.html
node actor-test.mjs
node continuity-test.mjs
node event-test.mjs
node test.mjs
# 브라우저가 설치된 환경에서: node browser-smoke.cjs /absolute/path/wolnam-dream-archive-v1.2.html
```

[게임 개발/플레이 안내](games/wolnam-dream/investigation/README.md)

## 단계별 목표
1. **플레이 가능한 수직 데모**: 조사·이동·돌발 상황·퍼즐·기록·결말·오프라인 패키지.
2. **게임의 밀도**: 현장별 고유 미션, 캐릭터별 대화·자세·일상, 효과, 자연스러운 공간과 입력.
3. **검수**: 튜토리얼, 기기 프레임·조작감, 접근성, 소리, 역사·교육 전문가 검토, 권리 확인.
4. **확장**: 독립 타이틀과 공용 에셋 파이프라인, 검증된 3D 변환/리깅/애니메이션 사례.

목표 수준을 검증 없이 달성했다고 표시하지 않습니다. 새로운 타이틀과 기능은 최소 동작·접근성·테스트 기준을 통과한 뒤 품질 검수를 거칩니다.
