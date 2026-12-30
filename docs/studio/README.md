# Game Studio 운영 가이드

게임은 각자의 실행 파일과 자산을 소유한다. 스튜디오는 게임 개발에 쓰는 제작 도구, 자료의 출처, 검수 기준을 관리한다. 첫 프로젝트인 **월남의 꿈 Log-인, He:story**는 `games/wolnam-dream/investigation/index.html`에서 실행한다. 이전 횡스크롤판은 같은 프로젝트의 `web/index.html`에 있다. 플레이어에게는 게임 폴더 또는 해당 게임의 단일 HTML만 전달해도 된다.

## 시작

저장소 루트에서 Python 3.11 이상으로 실행한다. 아래 스튜디오 명령은 표준 라이브러리만 사용하고 네트워크 없이 동작한다. 게임의 테스트와 단일 HTML 빌드에는 별도로 Node.js가 필요하다.

```sh
python3 studio.py catalog
python3 studio.py packages
python3 studio.py knowledge animation
python3 studio.py check
python3 -m unittest discover -s infra/tests -v
python3 studio.py pack pipeline-calibration --purpose internal-review
```

마지막 명령은 `dist/pipeline-calibration-1.0.0-internal-review.zip`을 만든다. 풀면 `package.json`의 상대 경로로 glTF를 읽을 수 있다. 같은 방식으로 `wolnam-runtime`을 패키징하면 이미지, 음향, 걷기 클립 및 크레디트가 들어간다. `check`는 파일·메타데이터의 일치 여부를 검사한다. 정식 출시 여부는 아래 별도 명령으로 확인한다.

## 담당과 인계물

| 담당 | 작업 위치 | 다음 담당자가 받는 것 |
| --- | --- | --- |
| 에셋·미술·음향 | `studios/asset-studio/` | 원본 영수증, 최적화 파일 목록과 사용권, 2D 클립, 버전별 ZIP |
| 모델·리깅 | `studios/model-rigging/` | 독립 재생성 가능한 2관절 glTF, SMPL-X 연구 절차와 라이선스 근거 |
| 엔진·게임플레이 | `games/<게임 ID>/` | 프로젝트 자체 진입점, 입력·저장 처리, 게임별 테스트·빌드 |
| 포트폴리오 | `studios/game-catalog/catalog.json` | 장르·차원·플랫폼·단계, 실제 실행 경로, 사용하는 자산과 자료의 ID |
| 지식·교육·역사 | `studios/knowledge/index.json`, `research/` | 주제별 출처, 적용 범위, 검토 상태와 실습 자료 |
| 품질·출시 | `studios/qa-release/reviews/` | 게임별 검수 항목, 담당, 상태, 근거 파일·검토자 |
| 공통 인터페이스 | `shared/schemas/`, `infra/`, `studio.py` | 버전이 있는 JSON Schema와 로컬 검증·패키징 명령 |

한 게임의 실행 코드에서 다른 게임이나 제작 도구를 import하지 않는다. 공용 자산을 가져갈 때는 ZIP 안의 지문·버전·크레디트를 유지한다. 이 저장소에서는 같은 Git 커밋이 게임 카탈로그와 패키지 버전을 함께 고정한다. 파일 형식의 의미가 바뀌면 새 스키마 버전을 만들고 이전 자료의 읽기 경로를 유지한다.

## 원본 등록과 런타임

| 단계 | 파일 | 용도 |
| --- | --- | --- |
| 접수·보존 | 별도 원화 팩, 프로젝트 전용 `assets/art/{source,masters,exports}/`, `assets/audio/masters/` | 콘셉트·PNG·WAV 등 원본 보관. 이 경로는 Git에서 제외되어 있다. |
| 영수증 | `studios/asset-studio/sources.json` | 원본별 ID, 원래 위치, 제작 이력, 바이트 수, SHA-256, 사용 범위. 변환 입력과 디자인 참고를 따로 기록한다. |
| 런타임 패키지 | `studios/asset-studio/packages/<id>/manifest.json` | `mount`와 파일 경로, 크기·지문, 원본 ID·사용권. 기존 게임 파일을 가리킬 수 있어 복제가 필요 없다. |
| 소비 | 게임 안의 `web/assets/`, `investigation/assets/` 또는 독립 패키지의 `files/` | 재생에 필요한 WebP·MP3·glTF와 선택적인 클립 메타데이터 |

새 파일 묶음은 다음과 같이 내부 검수 상태로 접수한다. 예시의 경로와 출처·제작자·검수 근거에는 실제 접수 정보를 넣는다. 단일 디렉터리를 지정하면 하위 텍스처 등의 상대 위치를 보존한다. 기존 ID는 덮어쓰지 않는다.

```sh
python3 studio.py intake harbor-prop path/to/exports --source "원본 파일 또는 접수 기록" --creator "제작자 이름" --basis "이 프로젝트에서 검수할 수 있는 근거"
python3 studio.py inspect path/to/exports/prop.gltf
python3 studio.py pack harbor-prop --purpose internal-review
```

원본을 따로 보존하는 경우 `sources.json`에 영수증을 추가하고 파생 파일의 `origin.sources`에 그 ID를 쓴다. 생성형 도구를 사용했다면 실제 도구·버전·작업 내용을 기록한다. 과거 원화에서 확인할 수 없었던 항목은 미기록으로 남겼다. 사용 범위를 확정할 권한과 근거가 있을 때 사용권·표시 문구·검토자·검토일을 갱신한다.

비공개 원본을 복원한 작업공간에서는 다음과 같이 패키지 매니페스트에 연결된 원본, 분할 PNG, 런타임 파일을 함께 묶을 수 있다. 원본이 없어도 게임 실행과 런타임 패키징은 가능하다.

```sh
python3 studio.py source-archive wolnam-dream --out .private/wolnam-originals.zip
```

이전 원화 팩은 `--from-zip path/to/wolnam-dream-art-masters.zip`으로 지정한다. 그 팩 이후 제작된 원본은 `--file master-npc-atlas=path/to/npc-atlas.png`, `--file master-npc-natural=path/to/npc-natural.png`, `--file master-score=path/to/score.wav`처럼 ID별로 제공할 수 있다. 원본이 더 등록된 경우 명령이 필요한 ID를 표시한다. 파일명의 일치만으로 대체를 허용하지 않으며 모든 원본의 SHA-256을 검증한다. 출력 ZIP의 `ARCHIVE.json`에 포함 파일과 영수증이 남는다.

## 다음 게임 추가와 출시 검토

1. `games/<id>/`에 독립 실행 가능한 진입점, README, 테스트와 런타임 자산을 둔다. 현재 카탈로그 행을 바탕으로 실제 장르·2D/3D·플랫폼·단계를 적는다.
2. 필요한 패키지와 지식 노트만 ID로 연결한다. 새 노트는 `studios/knowledge/index.json`에 적용 범위와 출처를 등록한다.
3. `studios/qa-release/reviews/<id>.json`에 플레이, 프레임 간격, 접근성, 내용, 권리, 미술, 음향, 패키지 검수 상태를 기록한다. 통과 기록에는 재현 가능한 근거, 담당 검토자와 날짜를 남긴다.
4. `python3 studio.py check`로 저장소 계약을 확인한 뒤 게임 고유 테스트를 실행한다. 교육용 게임은 역사·교육 감수 범위와 대상 연령을 기록한다. 정식 출시 판단에는 목표 기기에서 직접 살핀 증거도 필요하다.

```sh
python3 studio.py release-check wolnam-dream
```

`release-check`와 `pack --purpose release`는 상업 배포를 포함하는 출시 프로필이다. 출처별 배포·상업 이용과 필요한 변경 권한을 검사한다. 데모의 공개 시연과 정식 출시 승인은 별도 제작 결정이다. 월남의 꿈은 프로토타입으로 등록했고 상업 배포 근거, 전문가 감수 및 기기 검토 등이 남아 있어 출시 검사가 보류 사유를 출력한다.

[교환 형식과 검증 범위](../../shared/contracts/README.md) · [2D·3D 동작 검수](../../studios/knowledge/animation.ko.md) · [모델·리깅](../../studios/model-rigging/README.md)
