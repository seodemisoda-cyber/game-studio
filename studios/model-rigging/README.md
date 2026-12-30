# 모델·리깅 작업대

## 10분 교정 실습

독립적인 신호판 리그로 축·크기·스키닝·클립 재생을 먼저 확인한다. 두 관절 `Base`와 `Hinge`, 6개 꼭짓점, 4개 삼각형, 1초 길이의 `TiltAndSettle` 클립이 들어 있다. 꼭짓점 수치와 가중치는 저장소의 생성 스크립트에 있다. 한 파일 안에 버퍼를 담아 Blender나 glTF 뷰어로 바로 열 수 있다.

```sh
python3 studios/model-rigging/build_calibration.py /tmp/signal-vane.gltf
python3 studio.py inspect /tmp/signal-vane.gltf
python3 studio.py check
python3 studio.py pack pipeline-calibration --purpose internal-review
```

Windows에서는 출력 경로를 쓰기 가능한 작업 디렉터리로 바꾼다. 저장된 결과와 `studios/asset-studio/packages/pipeline-calibration/files/signal-vane.gltf`를 각각 `studio.py inspect`에 넣으면 동일한 지문을 얻는다. 0초에 밑면은 Y=0m, 힌지는 Y=0.5m, 양쪽 윗점은 Y=1m다. 0.5초에 위쪽이 힌지 중심으로 Z축 +38° 회전하고 1초에 원래 자세로 돌아간다. 아래쪽과 위쪽에 고정한 꼭짓점, 두 관절에 절반씩 가중한 힌지 꼭짓점을 비교한다. 뷰어의 전면 방향과 카메라에 따라 화면상 좌우는 달라질 수 있다. [glTF 2.0 사양](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)

인체 캐릭터 작업에서는 제작용 골격과 게임용 골격의 이름·부모·기준 자세·축·단위를 대응표로 고정한다. 중립 자세로 역바인드와 스케일을 확인한 뒤 팔꿈치·어깨·손가락·턱 순으로 하나씩 움직여 관절을 점검한다. 가중치 정규화, 손목 꼬임, 팔을 들 때 어깨 부피, 표정과 턱 포즈가 겹칠 때의 변형을 본다. 루트 이동을 클립 안에 넣을지 게임 컨트롤러가 담당할지도 정한다. 목표 엔진에서 리타기팅과 프레임 간격을 직접 측정한다.

## 한결 — 실전 스킨·걷기 에셋

[독자 캐릭터 원본/검수](character/README.md): 원본 GLB, Blender 생성 코드 및 독립 검증 코드. 22관절, idle/walk 클립, 24개 걷기 자세를 WCR1로 내보내어 시네마틱 v0.4의 실제 WebGL 이동에 사용한다. 상용 인체 모델이 아닌 독자 스타일화 모델이며, SMPL-X 파일을 포함하지 않는다.

## SMPL-X v1.1 적용 범위

연구 대상으로 지정한 모델 버전은 **SMPL-X v1.1**이다. 공식 문서가 설명하는 SMPL-X는 몸·손·얼굴을 함께 표현하고 포즈, 체형, 표정 파라미터를 사용한다. 공개 설명의 템플릿은 10,475개 꼭짓점을 사용한다. 모델 배포 버전과 `smplx` Python 패키지 버전은 별도 항목으로 기록한다. 공식 다운로드는 로그인 후 제공되므로 개별 파일의 리비전은 배포 기록과 원본 지문으로 확인한다. [공식 프로젝트](https://smpl-x.is.tue.mpg.de/) · [공식 구현과 디렉터리 예](https://github.com/vchoutas/smplx)

허가된 로컬 NPZ가 있는 담당자는 저장소 밖에서 다음을 실행할 수 있다. 표준 라이브러리로 여섯 수치 배열의 NPY 헤더와 파일의 SHA-256을 읽는다. 템플릿·삼각형·관절 가중치·골격·블렌드셰이프의 차원을 기록하므로 어떤 변환기에 입력했는지 비교할 수 있다.

```sh
python3 studios/model-rigging/inspect_smplx.py /path/to/licensed/SMPLX_NEUTRAL.npz
```

이 점검의 범위는 로컬 파일 구조다. 실제 파라미터로 인체를 평가하려면 허가 범위에 맞춰 별도 연구 환경에 공식 구현과 의존성을 설치한다. 모델의 취득 버전·증빙·해시, 소프트웨어 버전, 성별/중립 변형, 손 PCA 사용 여부를 해당 연구 기록에 남긴다. 공용 CI는 자체 제작 신호판과 합성 배열로 작동한다. 실제 v1.1 가중치나 피팅 결과를 포함하지 않는다. [공식 입력 코드](https://github.com/vchoutas/smplx/blob/main/smplx/body_models.py) · [NumPy NPY·NPZ 형식](https://numpy.org/doc/stable/reference/generated/numpy.lib.format.html)

## 모델과 산출물의 권리

- **Model & Software.** 공식 모델 사용 조건은 비상업 과학 연구·교육·예술 프로젝트를 명시하고 모델과 소프트웨어의 일반 재배포를 제한한다. 상업적 이용 문의 경로는 공식 페이지에 있다. 저장소에서는 원본 가중치와 도구를 게임 패키지에 포함하지 않는다. [SMPL-X Model License](https://smpl-x.is.tue.mpg.de/modellicense.html)
- **SMPL-X Body.** 공식 페이지가 정의한 별도 부분집합은 CC BY 4.0으로 안내된다. 형상 블렌드셰이프와 이를 이용해 몸체를 생성하는 도구는 그 정의에서 제외된다. 이 경로를 택할 때 실제 내보낸 내용이 정의에 맞는지 확인하고 출처·라이선스·변경 사항과 미디어 크레디트를 남긴다. [SMPL-X Body License](https://smpl-x.is.tue.mpg.de/bodylicense.html)
- **게임 연동.** 렌더 이미지·애니메이션·메시는 각각 어떤 데이터에서 만들어졌는지 기록한다. 권리 범위가 확인된 내보내기만 런타임 패키지로 접수한다. 스켈레톤 규격, 리타기팅, 가중치 검수를 먼저 연습할 때는 위 신호판을 사용할 수 있다.
