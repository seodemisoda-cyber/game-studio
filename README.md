# Game Studio

2D·3D 게임을 독립 프로젝트로 제작하고, 에셋·기술·출처·품질 기준을 공유하는 스튜디오 저장소입니다. 목표는 높은 완성도의 장기적인 게임 제작 역량이며 현재는 **실행 가능한 첫 프로토타입 v0.6**과 스튜디오 제작 기반을 개발하는 단계입니다.

## 게임

| 게임 | 장르 | 현재 상태 | 실행 |
|---|---|---|---|
| 월남의 꿈 Log-인, He:story | 2D 역사 탐험 / 기록 복원 / 교육 | v0.6 플레이 가능한 데모 | [게임 진입점](games/wolnam-dream/investigation/index.html) |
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

## 월남의 꿈 v0.6 — 살아 있는 기억
- 방향키/WASD로 장면의 앞뒤와 좌우를 이동. 사람·문서·선택적 주변 인물에게 자유롭게 접근.
- 5장에 15개의 필수 단서, 11개의 자율 대화, 5개의 돌발 상황과 각각 3개의 선택.
- 바람에 흩날리는 문서, 등잔 어둠, 비, 잉크, 빛의 실 등 사건별 시각 효과와 환경 노출.
- 상황을 미루거나 현장으로 다시 걸어가 해결. 시간 제한 없음. 선택은 꿈속의 기억의 빛·신뢰에만 영향.
- 기존 5개 역사 퍼즐, 기록 수첩, 두 결말과 저장을 유지. 2027년 이상재 선생 서거 100주기 교육 콘셉트.
- 실제 역사적 사건과 창작 대화를 게임에서 구분. 역사 사실 자체는 게임 선택으로 바뀌지 않음.

```sh
cd games/wolnam-dream/investigation
node build.mjs --standalone=wolnam-dream-archive-v0.6.html
node event-test.mjs
node test.mjs
```

[게임 개발/플레이 안내](games/wolnam-dream/investigation/README.md)

## 단계별 목표
1. **플레이 가능한 수직 데모**: 조사·이동·돌발 상황·퍼즐·기록·결말·오프라인 패키지.
2. **게임의 밀도**: 현장별 고유 미션, 캐릭터별 대화·자세·일상, 효과, 자연스러운 공간과 입력.
3. **검수**: 튜토리얼, 기기 프레임·조작감, 접근성, 소리, 역사·교육 전문가 검토, 권리 확인.
4. **확장**: 독립 타이틀과 공용 에셋 파이프라인, 검증된 3D 변환/리깅/애니메이션 사례.

목표 수준을 검증 없이 달성했다고 표시하지 않습니다. 새로운 타이틀과 기능은 최소 동작·접근성·테스트 기준을 통과한 뒤 품질 검수를 거칩니다.
