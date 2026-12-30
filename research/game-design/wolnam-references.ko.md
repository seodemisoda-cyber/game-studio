# 월남의 꿈 — 상용 어드벤처 참고와 독자적 설계

참고일: 2026-12-30. 공개 공식 설명에서 상위 디자인 원칙만 추출했다. 해당 게임의 그림, 음악, 대사, 구체적인 레벨과 UI 구성은 복제하지 않는다.

| 사례 | 공개 설명을 바탕으로 참고한 원칙 | 월남의 꿈에서 독자적으로 구현한 방식 |
| --- | --- | --- |
| [Pentiment · Obsidian](https://pentiment.obsidian.net/) | 역사적 시대의 인물과 선택에 지속적 결과를 부여 | 한국 역사 기록을 보존하는 꿈속 여정. 성급한 선택은 기억/신뢰 감소, 대화를 통한 회복. 실제 역사 변조 금지 |
| [Firewatch · Campo Santo](https://www.firewatchgame.com/) | 탐험 중 상황 변화와 관계의 선택을 결합 | 걷다가 발생하는 바람, 등불, 비, 글씨, 매듭 사건과 인물 대화. 이후 주민이 플레이 결과에 반응 |
| [Night in the Woods · 공식 Steam 소개](https://store.steampowered.com/app/481510/Night_in_the_Woods/) | 탐험·인물·스토리 중심의 장소 | 2.5D 거리와 학관에서 자유롭게 주민을 만나고, 의무 단서와 선택 대화를 구분 |
| [Ghost of Tsushima · PlayStation 초보자 가이드](https://www.playstation.com/ko-kr/editorial/ghost-of-tsushima-beginners-guide/) | 환경 속 단서와 목표 안내를 결합 | 첫 만남의 인물 표식과 빛나는 기억 출구; 바닥 이동 및 목표 직접 클릭을 모두 제공 |

## 다음 단계 검수 기준

- 첫 30초 안에 목표 확인 → 직접 걷기 → 대화의 흐름을 사용자가 이해하는지 관찰.
- 문장 분량보다 실제 움직임과 상호작용, 표정·시선, 빛/소리 변화가 먼저 정보를 전달하도록 연출.
- 성급한 선택도 설교처럼 평가하지 말고, 꿈속 관계의 결과와 다시 시도할 기회를 보여준다.
- 화면의 키·발 접지·가림과 프레임 간 일관성을 실제 브라우저, 목표 기기에서 확인.
- 독자적인 사료와 창작, 원화, 코드를 유지. 현재 개인 검수용 데모이며 공식 상용 타이틀과 동등한 품질 달성을 주장하지 않는다.

## v1.1 보행
- [Epic Games · Lyra 애니메이션](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-in-lyra-sample-game-in-unreal-engine)과 [거리 매칭](https://dev.epicgames.com/documentation/ko-kr/unreal-engine/distance-matching-in-unreal-engine): 이동과 애니메이션의 시간/거리 불일치가 있으면 이동 거리로 위상을 선택하고 보폭을 맞춘다. 월남의 꿈은 이 일반 개념을 자체 2D 애니메이션에 적용한다. 엔진, 게임 원화·동작 데이터·코드 복제 없음.
- 전체 보행 위상 16/8/8컷, 캐릭터 크기와 실제 이동량에 비례하는 주기, 알파 윤곽에 따라 타일 기준 정합, 반주기당 발걸음. 관절 기반 stride warping/IK는 구현하지 않았음.

## v1.2 월드에서 행동하는 선택
텍스트 선택은 접근성 대안으로 두고 첫 사건은 공간 탐험과 선택 결과를 결합했다. 상용 어드벤처의 일반적인 공간 안내·선택 결과·환경 상호작용 원칙을 연구하되 특정 게임의 스토리나 그 레벨/캐릭터/UI를 복제하지 않는다. 종로 종이 수집과 네 행동 장소는 이 프로젝트의 사료와 창작 설정에 맞춘 구현이다.
