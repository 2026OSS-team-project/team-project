## Memory Puzzle

- 팀명: 보카기 (12팀)
- 팀원: 임기현 (22300619), 장종우 (22300644)

## 1. 프로젝트 소개

기존 오픈소스 메모리 카드 게임(react-memory-puzzle)을 기반으로 기능을 확장한 웹 게임 프로젝트임. 먼저 클릭한 카드의 id와 name을 확인해 다른 id의 같은 name 카드를 찾으면 유지되는 기본 구조는 그대로 두면서, 여러 장의 카드가 동시에 뒤집히는 버그를 수정함. 또한 고정된 4x4 보드와 로컬 이미지로 인한 단조로움을 해결하기 위해 5단계 난이도, Open API 4종, 커스텀 사진 게임, Google 로그인 및 Firestore 기반 방 공유·실시간 랭킹, 반응형 UI를 구현함.

## 2. 주요 기능 및 차별성

1. 카드 2장 선택 제한 (lock)
- 기존 오픈소스는 짝이 맞지 않은 카드가 열려 있어도 3장 이상 계속 클릭할 수 있는 오류가 있었음.
- App.jsx에서 미매칭 열린 카드 수를 계산해 lock props로 전달하고, Tile.jsx에서 2장이 열려 있을 때 추가 클릭을 차단하도록 수정함.

2. 5단계 난이도 및 보너스 타일
- 고정 4x4 판에서 Level 1(3x3)부터 Level 5(7x7)까지 5단계 동적 그리드로 확장함.
- 홀수 판(3x3, 5x5, 7x7)은 중앙 1칸을 보너스 타일(★)로 고정 배치해 자연스럽게 플레이할 수 있도록 구성함.

3. Open API 4종 동적 이미지 연동
- 로컬 고정 이미지 대신 Dog CEO API, The Cat API, PokéAPI, Lorem Picsum 4가지 테마를 선택할 수 있게 확장함.
- photoApiService.js에서 Axios(async/await)로 이미지를 비동기 호출하고, 로딩 상태와 에러 메시지를 화면에 분기 표시함.

4. 사용자 커스텀 사진 게임 생성
- CustomGameForm.jsx에서 사용자가 직접 사진을 올려 게임을 만들 수 있음.
- 업로드한 이미지는 용량을 압축한 뒤 Base64 문자열로 변환해 저장하며, Controlled 입력 폼 검증과 화면 내 인라인 에러 안내를 적용함.

5. Firebase Auth 및 Firestore 기반 방 관리·랭킹·보안
- Google 로그인과 첫 클릭 기준 타이머, 이동 횟수 측정 기능을 구현함.
- Firestore는 성능과 역할을 고려해 3개 컬렉션으로 분리함.
  - gameRooms: 방 제목, 난이도 등 가벼운 설정 정보만 저장해 방 목록 로딩 속도를 유지함.
  - customGames: 용량이 큰 커스텀 사진 데이터를 별도 저장하고 방 문서에는 customGameId만 참조함.
  - rankings: 난이도별 하위 컬렉션으로 나누고 문서 ID를 사용자 UID로 고정해 1인당 최고 기록 1개만 유지하고 TOP 10을 조회함.
- 보안 규칙으로 읽기는 전체 공개하되, 생성·수정·삭제는 본인 UID와 ownerId가 일치할 때만 허용해 타인의 데이터 변조를 막음.

6. 컴포넌트 분리 및 반응형 UI 개선
- 600줄 이상이던 IndexPage.jsx를 목록 조회(RoomList.jsx)와 방 설정(RoomSetup.jsx)으로 분리해 유지보수성과 협업 효율을 높임.
- 단일 게임 화면을 홈, 방 목록, 방 설정, 게임, 랭킹 5단계 흐름으로 재구성함.
- Tile.css에 clamp(40px, 11vw, 70px)를 적용하고 767px·480px 미디어 쿼리를 추가해 모바일 7x7 보드 가로 잘림과 헤더 버튼 겹침 문제를 해결함.

## 3. 사용 기술 및 CSS Framework

- Frontend: React, Vite
- HTTP 통신: Axios
- Backend / BaaS: Firebase Auth (Google 로그인), Cloud Firestore
- Open API: Dog CEO API, The Cat API, PokéAPI, Lorem Picsum
- 협업 및 배포: Git, GitHub, Vercel
- Styling 및 CSS Framework: Bootstrap 5, Custom CSS
  - Bootstrap 5 선정 이유: 카드, 버튼, 스피너, 유틸리티 클래스를 활용해 5단계 화면의 레이아웃과 정렬을 일관되고 빠르게 구성하기 위해 도입함.
  - 커스터마이징 내용: IndexPage, RoomList, RankingBoard에 Bootstrap의 카드·버튼·유틸리티 클래스를 적용한 뒤, 기본 파란색 테마를 프로젝트 고유 청록색 계열(#4a7c7c, #eef7f7)로 변경함. 게임판(Tile, TileGrid)과 헤더(AppHeader)는 기존 Custom CSS와 충돌하지 않게 범위를 분리해 반응형을 유지함.

## 4. 설치 및 실행 방법

1. git clone https://github.com/2026OSS-team-project/team-project.git
2. cd team-project
3. npm install
4. npm run dev 실행 후 터미널에 표시되는 로컬 주소 접속

- 로컬 환경에서 Google 로그인과 Firestore 기능을 테스트하려면 프로젝트 루트에 .env 파일을 생성하고 Firebase 환경변수를 설정해야 함.

## 5. 원본 오픈소스 URL 및 License

- 프로젝트명: react-memory-puzzle
- URL: https://github.com/react-puzzle-games/react-memory-puzzle
- License: MIT License (All of the games under the React Puzzle Games organization are MIT licensed.)

## 6. Vercel 배포 URL

- https://team-project-black.vercel.app/

## 7. 팀원별 담당 기능

1. 임기현 (22300619)
- Git 브랜치 관리 및 병합 충돌 해결
- Firebase Auth 구글 로그인, Firestore 3개 컬렉션 연동 및 보안 규칙 작성
- 게임 방 목록(CRUD), 첫 클릭 타이머, 레벨별 실시간 랭킹 구현
- 카드 2장 선택 제한(lock) 및 5단계 난이도(홀수 판 보너스 타일) 구현
- Bootstrap 5 적용 및 청록 테마 커스터마이징

2. 장종우 (22300644)
- Git 협업 및 Open API 4종 연동(로딩·에러 처리 포함)
- 홈페이지 구성 및 사용자 커스텀 사진 업로드·압축·Base64 변환 게임 생성 구현
- 600줄 이상이던 IndexPage를 RoomList, RoomSetup으로 컴포넌트 분리
- Tile, TileGrid, AppHeader, IndexPage 반응형 CSS 개선
