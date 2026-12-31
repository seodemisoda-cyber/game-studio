# 스튜디오 데이터 계약 v1

모든 경로는 UTF-8 JSON의 슬래시 상대 경로다. 카탈로그의 `entry`와 `readme`는 게임 루트, 자산의 `path`는 매니페스트의 `mount`, 나머지 저장소 파일 경로는 Git 루트 기준이다. ZIP 내부는 패키지 자신의 루트 기준이다.

| 레코드 | 식별과 연결 | 기계 검증 |
| --- | --- | --- |
| [게임 카탈로그](../schemas/catalog.v1.json) | 게임 ID → 실행·README 경로, 패키지·지식 ID, 검수 파일 | ID 고유성, 참조 존재 |
| [원본 영수증](../schemas/sources.v1.json) | `inputs`는 실제 변환 입력, `design_references`는 시각 참고. `path`는 체크인 파일, `archive_path`는 비공개 보관 위치 | 지문, 연결의 순환·누락, 사용 근거. 별도 원본은 제공될 때 바이트 대조 |
| [자산 매니페스트](../schemas/asset-package.v1.json) | 패키지 ID와 버전, 파일 ID·경로·지문, 원본 ID와 제작·사용 기록 | 바이트·SHA-256, PNG/WebP 치수, glTF/GLB의 버퍼·이미지 의존성. 전용 마운트는 누락된 등록도 표시 |
| [2D 클립](../schemas/clip.v1.json) | 패키지 ID + 이미지 ID, 순서가 있는 아틀라스 사각형·피벗·틱 | 영역·피벗 범위, 양수 프레임 길이, 이미지 연결 |
| [지식 노트](../schemas/knowledge.v1.json) | 노트 ID·버전, 담당과 검토 상태, 적용 범위·근거 | 로컬 근거 파일과 HTTPS URL 형식. 링크 내용과 전문 감수는 별도 |
| [게임 검수](../schemas/quality-review.v1.json) | 게임 ID, 검수 항목·기준·상태·증거 | 필수 검수 항목 및 증거 파일. 통과·면제는 검토자·날짜 필요. 권리 검토는 면제할 수 없음 |

플레이어는 제작 레코드 전체를 로드할 필요가 없다. `studio.py pack`의 ZIP은 `package.json`에 버전, 목적, 자산 ID·경로·SHA-256과 클립 목록을 싣고 `CREDITS.txt`에 표시 문구를 싣는다. 전송한 자산은 `files/` 아래에 있다. 런타임 복사본을 업데이트할 때 새 매니페스트와 해시를 함께 반영한다.

2D 프레임은 좌상단 원점의 픽셀 좌표와 크기 `x,y,w,h`로 표현한다. `pivot_x,pivot_y`는 프레임의 왼쪽 위 경계로부터의 거리이며 아래쪽 경계는 `h`다. 프레임의 기준 재생 시간은 `ticks / fps`초다. 이동 속도에 맞춰 걷기 진행을 직접 구동하는 게임도 같은 프레임 순서를 쓸 수 있다.

3D는 glTF 2.0 기준 미터 단위, Y 위쪽, 오른손 좌표계를 쓴다. 제작 앱의 축 변환을 내보낼 때 한 번 적용한다. `check`는 프로젝트의 계약과 리소스 포장 상태를 살피며, 본 정규화·변형 모양·렌더러 호환성은 DCC와 목표 엔진에서 확인한다. [Khronos 사양](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) · [Khronos 검증기](https://github.khronos.org/glTF-Validator/)
