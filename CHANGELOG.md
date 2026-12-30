# Changelog

## Unreleased

- `track({ stage, planName, amountKrw, orderRef, idempotencyKey })`: 가입·결제 같은 전환 단계를 고객사 페이지가 직접 보낸다. 관리자 위젯 설치에서 전환 연동을 켠 채널만 기록한다. 근거: 채널톡 `track`, Intercom `trackEvent`.
- 로더와 플레이어를 불러올 때 Referer에 방문 페이지의 경로와 쿼리가 실리지 않도록 출처만 보낸다.

## 0.8.2

- 코드·README 변경 없음. npm 웹사이트가 0.8.1 README 를 표시하지 않아 같은 내용으로 다시 게시했다.

## 0.8.1

- 코드 변경 없음. README 를 지금 위젯 동작에 맞췄다: 따로 떠 있는 런처 버튼·LIVE 배지는 없고, 띄울 방송이 있을 때 미니 플레이어가 뜬다. `position` 은 미니 플레이어 위치이고 관리자 PIP 위치가 우선한다. 미니 플레이어 높이(기본 20px, 관리자 위젯 높이, 사이트 CSS `--dl-y` 우선)를 적었다.

## 0.8.0

- 고정 영역 임베드: `embedDlingLive(container, options)`·React `<DlingLivePlayer>`. 플로팅 런처 대신 페이지 안 정해진 칸에 플레이어 하나를 넣는다. `{ session, preview: true }` 는 읽기 전용 방송 화면(시청자 수·재생 집계·전송 없음), `{ demo: true }` 는 데모 프레임(호출한 쪽이 `children` 을 프레임 안에 그린다). 둘 다 들링라이브 관리자 화면과 같은 출처에서만 열린다. 같은 출처의 플레이어 페이지 안에서는 넣지 않는다. 근거: Firework Storyblock(컨테이너 안 인라인 플레이어).
- `playerPath(target)`: 채널·방송·읽기 전용·데모 시청 경로. `LOADER_PATH`·`DLING_ORIGIN` 상수.
- `react-dom` 을 선택 peer 로 추가(`<DlingLivePlayer demo>` 의 portal). 기존 `loadDlingLive`·`<DlingLive>` 는 그대로다.

## 0.7.0

- 기본 로더는 `https://dling.live/widget/loader.js`다. 패키지를 사용 중이면 0.7.0으로 올리고, HTML에 직접 넣었거나 `src`를 지정했다면 이 주소로 갱신한다.
- 최신 시청 화면은 채널 `/web/c/<채널>`, 방송 `/web/live/<방송ID>`에서 제공한다. 이전 버전 경로는 404다.

## 0.6.0

- 기본 로더 주소가 `https://dling.live/widget/v2/loader.js` 로 바뀌었다. 옛 `/widget/v1/loader.js` 와 v1 시청 화면(`/web/c/`·`/web/live/`·`/c/`)은 지원을 끝냈다(404). 0.5.0 이하에서 `src` 를 지정하지 않았다면 이 버전으로 올린다. 시청 화면 주소는 `/web/v2/c/<채널>`·`/web/v2/live/<방송ID>`.
- `boot` 옵션 `mini`(기본 켜짐): 방송 중이거나 다시보기가 있는 채널이면 첫 방문 때 우측 하단(또는 `position`)에 미니 플레이어가 음소거로 자동 재생된다. 누르면 크게 열리고, 닫으면 미니로 돌아간다. 미니의 ✕ 를 누르면 그 방송 동안 이 브라우저에서 다시 띄우지 않는다. `mini: false` 면 런처만 띄운다. React `<DlingLive mini />`. 근거: Firework 플로팅 플레이어 `player_placement`(기본 우측 하단), Bambuser miniplayer·음소거 자동재생.

## 0.5.0

- `identify({ memberId, memberHash } | null)`: 회원 연동. `memberHash` 는 고객사 서버가 hex(HMAC-SHA256(비밀값, memberId)) 로 만든다. 검증은 dlinglive 서버가 하고 실패하면 비회원으로 동작한다. 근거: 채널톡 `memberHash`, Intercom identity verification.

## 0.4.0

- `onOpen`·`onClose` 가 해제 함수를 돌려주고, handler 에 열고 닫은 이유(`reason`)를 넘긴다. 로더가 오기 전에 해제해도 된다.
- `boot` 옵션 `position`(`right`·`left`), `history`(모바일 뒤로가기로 닫기, 기본 켜짐). React `<DlingLive position />`.
- 로더(CDN) 동작: Esc 로 닫기와 포커스 복원, 모바일 전체 화면 동안 스크롤 잠금·뒤로가기로 닫기, `?dlinglive=open` 링크로 열기, 탭이 가려지면 상태 확인 멈춤, LIVE 시작 알림, safe area, 움직임 줄이기.

## 0.3.1

- 코드 변경 없음. npm trusted publishing(OIDC)으로 배포한 첫 버전.

## 0.3.0

- `onOpen(handler)`·`onClose(handler)`: 패널이 열리고 닫힐 때마다 부른다(열린 채 destroy 도 close). 근거: 채널톡 `channel-web-sdk-loader` 의 `onShowMessenger`·`onHideMessenger`.

## 0.2.0

- `boot(options, callback?)`: 런처가 뜨면 `callback(null)`, boot 가 거절되면 `callback(error)` 를 한 번 부른다. 설치 검증에 쓴다. 근거: 채널톡 `channel-web-sdk-loader` 의 `boot(option, callback)`.

## 0.1.1

- `@dlinglive/widget/react` 에 `"use client"` 지시어. Next.js App Router 서버 컴포넌트에서 import 가능.
- README.

## 0.1.0

- `loadDlingLive()` 와 `boot`·`open`·`close`·`destroy`, React `<DlingLive channel />`.
