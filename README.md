# 프로젝트 소개
본 프로젝트는 카드 짝 맞추기 게임을 구현하였다. 먼저 클릭된 카드의 id와 name을 확인하고 다른 id의 같은 name의 카드를 찾으면 뒤집힌 채로 유지되는 방식으로 구현되었다. 또한, 구글 로그인을 연동하여서, 난이도 설정 및 친구와 대결 기능을 추가하여 더욱 재미요소를 추가하였다.

# 원본 오픈소스 출처
- 프로젝트명: react-memory-puzzle
- 주소: https://github.com/react-puzzle-games/react-memory-puzzle
- 라이선스:
  All of the games under the [React Puzzle Games](https://github.com/react-puzzle-games) organization are [MIT licensed](./LICENSE).

# 실행 방법
1. `git clone https://github.com/2026OSS-team-project/team-project`
2. `cd react-memory-puzzle`
3. `npm install`
4. `npm run dev` 후 주소 접속

# 주요 변경 사항
1. Open API 기반 동적 카드 이미지 생성
2. axios로 Dog CEO API에서 이미지를 비동기 호출
3. API 요청 중 Loading... 상태 표시 및 실패 시 에러 메시지 예외 처리 추가
4. 카드 2장 선택 제한 기능 추가
5. App.jsx에서 아직 매칭되지 않은 열린 카드 수를 계산해 lock props를 하위 컴포넌트로 전달
6. Tile.jsx에 `if (this.props.lock) return;` 조건을 추가해 2장이 열린 상태에서 추가 카드 클릭 차단

- 향후 확장 예정 (14주차)
  1. 난이도 선택에 따른 동적 카드 개수 조절 및 그리드 레이아웃 조정
  2. 타이머 측정 및 Google 로그인 기반 최고 기록 저장
  3. 랭킹 기능 추가 및 타이머 기능 추가

# 추후 개선사항
1. 1대1 대결 기능 추가
2. 아이템 기능 추가

# 기능 추가 Vercel URL
https://team-project-black.vercel.app/
