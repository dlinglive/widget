# @dlinglive/widget

[![npm](https://img.shields.io/npm/v/@dlinglive/widget)](https://www.npmjs.com/package/@dlinglive/widget)

[들링라이브](https://dling.live) 라이브 방송을 내 쇼핑몰·웹사이트에 띄우는 위젯입니다. 방송 중이거나 다시보기가 있으면 페이지 오른쪽 아래에 미니 플레이어가 음소거로 재생되고, 누르면 시청·채팅 패널이 열립니다. 띄울 방송이 없으면 화면에 아무것도 나오지 않습니다(따로 떠 있는 런처 버튼은 없습니다).

이 패키지는 위젯 로더(`https://dling.live/widget/loader.js`)를 페이지에 넣고, 로더가 준비되기 전의 호출을 큐에 쌓아 두었다가 실행하며, TypeScript 타입을 제공합니다. 위젯 본체는 CDN 에서 받으므로 위젯이 개선되어도 패키지를 다시 설치할 필요가 없습니다.

## 목차

- [설치](#설치)
- [빠른 시작](#빠른-시작)
- [API](#api)
- [고정 영역에 넣기](#고정-영역에-넣기)
- [동작 방식](#동작-방식)
- [CSP 설정](#csp-설정)
- [script 태그로 설치](#script-태그로-설치)
- [AI 에이전트로 설치](#ai-에이전트로-설치)
- [변경 이력](#변경-이력)

## 설치

```bash
npm install @dlinglive/widget
# 또는
pnpm add @dlinglive/widget
yarn add @dlinglive/widget
```

아래 예시의 `CHANNEL_SLUG` 는 내 채널 주소로 바꿉니다. 채널 시청 화면 주소 `https://dling.live/web/c/<채널 주소>` 의 마지막 부분입니다.

## 빠른 시작

### React · Next.js

```tsx
import { DlingLive } from "@dlinglive/widget/react";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <DlingLive channel="CHANNEL_SLUG" />
    </>
  );
}
```

- 화면에 아무것도 렌더링하지 않고, 마운트될 때 위젯을 띄우고 언마운트될 때 지웁니다.
- `"use client"` 가 들어 있어 Next.js App Router 의 서버 컴포넌트(`app/layout.tsx`)에서 바로 import 할 수 있습니다.
- 모든 페이지에 띄우려면 최상위 레이아웃에 한 번만 넣습니다.

### 그 밖의 환경 (Vue, Svelte, 순수 JavaScript 등)

```ts
import { loadDlingLive } from "@dlinglive/widget";

const live = loadDlingLive();

live.boot({ channel: "CHANNEL_SLUG" }, (error) => {
  if (error) console.error("위젯을 띄우지 못했습니다", error);
});

live.onOpen(() => console.log("패널 열림"));
live.onClose(() => console.log("패널 닫힘"));
```

SPA 에서 위젯을 띄울 화면을 벗어날 때는 `live.destroy()` 를 부릅니다.

## API

### `loadDlingLive(options?)`

로더 script 를 페이지에 한 번만 넣고 API 객체를 돌려줍니다. 여러 번 불러도 script 는 하나만 들어갑니다. 서버(SSR)에서 불러도 아무것도 하지 않습니다.

| 옵션  | 타입     | 기본값                                | 설명      |
| ----- | -------- | ------------------------------------- | --------- |
| `src` | `string` | `https://dling.live/widget/loader.js` | 로더 주소 |

### 명령

| 메서드                     | 설명                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `boot(options, callback?)` | 채널 위젯을 준비하고, 띄울 방송이 있으면 미니 플레이어를 띄웁니다. 다시 부르면 기존 위젯을 지우고 새로 띄웁니다. `callback` 은 위젯이 준비되면 `callback(null)`, 실패하면 `callback(error)` 로 한 번 불립니다. 설치 확인에 씁니다. 위젯은 관리자 화면 허용 도메인에 등록한 사이트에서만 뜨고, 등록하지 않았거나 목록이 비어 있으면 아무것도 띄우지 않고 `callback(error)` 입니다. 같은 때 `document` 에 `dlinglive:ready` 이벤트가 납니다. |
| `identify(options)`        | 회원 연동. `{ memberId, memberHash }`, `memberHash` 는 고객사 서버가 hex(HMAC-SHA256(회원 연동 비밀값, memberId)) 로 만듭니다. 다음에 여는 플레이어부터 적용되고, 검증에 실패하면 비회원으로 동작합니다. `null` 이면 해제합니다.                                                                                                                                                                                                           |
| `track(signal)`            | 전환 단계를 직접 보냅니다. `{ stage, planName?, amountKrw?, orderRef?, idempotencyKey? }`, `stage` 는 `visit`·`click`·`form`·`checkout`·`paid` 중 하나입니다. 관리자 위젯 설치에서 전환 연동을 켠 채널만 기록합니다. 이름·연락처 같은 개인정보는 넣지 않고 `orderRef` 는 주문번호 끝 4자리만, `idempotencyKey` 는 주문마다 고유한 전체 값을 보냅니다. PIP 제외 경로에서 부르면 보내지 않습니다.                                            |
| `open()`                   | 패널을 엽니다.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `close()`                  | 패널을 닫습니다.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `destroy()`                | 미니 플레이어와 패널을 페이지에서 지웁니다. 여러 번 불러도 됩니다.                                                                                                                                                                                                                                                                                                                                                                         |
| `onOpen(handler)`          | 패널이 열릴 때마다 `handler(reason)` 를 부릅니다. 해제 함수를 돌려줍니다.                                                                                                                                                                                                                                                                                                                                                                  |
| `onClose(handler)`         | 패널이 닫힐 때마다 `handler(reason)` 를 부릅니다. 닫기 전환이 끝난 뒤 불리고, 열린 채로 `destroy()` 해도 불립니다. 해제 함수를 돌려줍니다.                                                                                                                                                                                                                                                                                                 |

`boot` 옵션:

| 옵션       | 타입                  | 기본값    | 설명                                                                                                                                                                                                                                                                                               |
| ---------- | --------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `channel`  | `string`              | (필수)    | 채널 주소                                                                                                                                                                                                                                                                                          |
| `position` | `"right"` \| `"left"` | `"right"` | 미니 플레이어 위치. 관리자 화면에서 PIP 위치를 정했으면 그 값을 따릅니다.                                                                                                                                                                                                                          |
| `history`  | `boolean`             | `true`    | 모바일 전체 화면에서 뒤로가기로 패널을 닫습니다. `false` 면 브라우저 이력을 건드리지 않고 대신 닫기 버튼을 보여 줍니다.                                                                                                                                                                            |
| `mini`     | `boolean`             | `true`    | 방송 중이거나 다시보기가 있으면 첫 방문 때 미니 플레이어를 음소거 자동 재생합니다. 누르면 같은 페이지에서 크게 열리고(PC 는 방송 정보·영상·상품 세 칸 팝업, 모바일 전체 화면), ✕ 로 닫으면 같은 탭에서 페이지를 이동해도 숨겨지고 새로고침하면 다시 표시됩니다. `false` 면 미니를 띄우지 않습니다. |

`reason` 값: 열기는 `api`(코드) · `mini`(미니 플레이어 누름) · `link`(`?dlinglive=open`·`?dl_id=<방송 공개 ID>` 링크), 닫기는 `api` · `interaction`(바깥 배경·Esc·닫기 버튼) · `back`(뒤로가기) · `player`(플레이어 안 닫기).

### `<DlingLive />` (React)

| prop       | 타입                  | 설명                                    |
| ---------- | --------------------- | --------------------------------------- |
| `channel`  | `string`              | 채널 주소 (필수)                        |
| `position` | `"right"` \| `"left"` | 미니 플레이어 위치 (선택)               |
| `mini`     | `boolean`             | 첫 방문 미니 플레이어 (선택, 기본 켜짐) |
| `src`      | `string`              | 로더 주소 (선택)                        |

### 타입

`BootOptions`, `BootCallback`, `OpenReason`, `CloseReason`, `LoadOptions`, `DlingLiveApi`, `DlingLiveProps`, `PlayerTarget`, `EmbedTarget`, `EmbedOptions`, `DlingLiveEmbed`, `DlingLivePlayerProps` 를 export 합니다. 전역 `window.DlingLive` 타입도 함께 선언됩니다.

## 고정 영역에 넣기

떠 있는 미니 플레이어 대신 페이지 안 정해진 칸에 플레이어 하나를 넣습니다. 지금은 들링라이브 관리자 화면(같은 출처)에서 쓰는 두 가지만 열립니다.

```tsx
import { DlingLivePlayer } from "@dlinglive/widget/react";

<DlingLivePlayer session="BROADCAST_ID" preview title="시청자 화면 미리보기" className="preview" />;
```

| 대상                         | 화면                                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `{ session, preview: true }` | 방송의 시청자 화면을 띄웁니다. 좋아요만 집계하고 시청자 수·재생 집계·채팅은 남기지 않습니다. |
| `{ demo: true }`             | 빈 데모 프레임을 띄우고, React 면 `children` 을 그 안에 그립니다.                            |

- `origin` 기본은 `https://dling.live`, `""` 이면 지금 페이지와 같은 출처입니다.
- iframe 은 서버 렌더링에도 그려지고 `src` 는 브라우저에서 마운트된 뒤 붙습니다. 같은 출처의 시청 페이지 안에서는 자기 자신을 넣지 않습니다.
- React 가 아니면 `embedDlingLive(container, { session, preview: true })` 가 iframe 을 만들고 `destroy()` 로 지웁니다.
- `playerPath({ channel })`·`playerPath({ session })` 은 채널·방송 시청 주소 경로입니다(`https://dling.live` 뒤에 붙입니다).

## 동작 방식

- 미니 플레이어와 패널은 Shadow DOM 안에 그려서 내 사이트의 CSS 와 서로 영향을 주지 않습니다. 화면 맨 위 층(`z-index: 2147483647`)에 놓입니다.
- 시청·채팅 화면은 `https://dling.live` 의 iframe 으로 열립니다. 처음 열 때 만들고, 닫으면 지워서 영상과 채팅 연결도 끊깁니다.
- 방송 상태를 30초마다 확인해 미니 플레이어를 띄우거나 내립니다. 탭이 가려져 있으면 확인을 멈추고 다시 보일 때 바로 확인합니다. 방송이 시작되면 화면 낭독기에 알립니다.
- 화면 폭이 480px 이하인 모바일에서는 패널이 전체 화면으로 열리고, 그동안 페이지 스크롤을 잠급니다. 뒤로가기를 누르면 페이지를 떠나지 않고 패널만 닫힙니다.
- Esc 로 닫을 수 있고, 닫으면 열기 전에 있던 곳으로 포커스가 돌아갑니다.
- 미니 플레이어는 화면 아래에서 20px 위에 뜹니다. 하단 구매 바가 가려지면 관리자 화면 송출 정보 > 위젯 높이에서 모바일·PC 따로 올릴 수 있습니다. 사이트 CSS 에서 `#dlinglive-widget { --dl-y: 88px; }` 처럼 직접 정하면 그 값이 우선합니다.
- 아이폰 노치·홈 바 영역(safe area)을 피해 배치합니다. 움직임 줄이기 설정을 켠 사용자에게는 애니메이션을 끕니다.
- 페이지 주소에 `?dlinglive=open` 을 붙여 공유하면 그 링크로 들어온 사람에게 패널이 바로 열립니다. 열고 나면 주소에서 이 값을 지웁니다.
- `?dl_id=<방송 공개 ID>` 를 붙이면 그 방송 팝업이 바로 열립니다. 예: `https://shop.example.com/index.html?dl_id=k3x9q2`. 방송 공개 ID 는 방송마다 들링이 한 번 발급해 바뀌지 않는 소문자+숫자 6자 값이고, 내부 방송 ID 와 다릅니다 — 팝업이 열린 주소를 복사하거나 들링 공유 링크를 쓰면 됩니다. 이 위젯의 채널(카페24 몰은 그 몰에 노출을 켠 채널)이고 공개된 방송일 때만 열리고, 아니면 평소처럼 동작합니다. 주소의 `dl_id` 는 팝업이 열려 있는 동안만 있습니다 — 미니를 눌러 열든 링크로 열든 지금 보는 방송의 공개 ID 가 붙고, 닫거나 뒤로 가면 `dl_id` 만 빠집니다(다른 쿼리와 `#` 뒤는 그대로). 그래서 팝업이 열린 주소를 복사·새로고침하면 같은 방송 팝업이 열리고, 닫은 뒤 새로고침하면 열리지 않습니다. 열 수 없는 링크면 `dl_id` 를 지웁니다.
- 다른 페이지의 iframe 안에서는 위젯을 띄우지 않습니다(`boot` 가 error 로 끝납니다).
- 기본 로더 주소는 `/widget/loader.js` 입니다. 직접 삽입한 스크립트와 `src` 설정에도 이 주소를 사용합니다.

## CSP 설정

사이트에 `Content-Security-Policy` 가 있으면 아래를 추가합니다. 위젯 로더가 사이트 페이지에서 직접 보내는 요청만 허용하면 됩니다. 영상·채팅은 플레이어 iframe(`https://dling.live`) 안에서 그 문서의 정책으로 동작하므로 사이트 CSP 에 넣지 않습니다.

```
script-src https://dling.live
connect-src https://dling.live https://chat.dling.live https://*.cloudflarestream.com
frame-src https://dling.live
img-src https://*.cloudflarestream.com
```

- `connect-src`: 설치 확인 신호(`dling.live`), 채널 방송 상태(`chat.dling.live`), 방송 중 확인(Cloudflare Stream). 빠지면 방송 중에도 미니 플레이어가 뜨지 않습니다.
- `img-src`: 미니 플레이어가 영상을 띄우기 전 보이는 썸네일입니다.
- `style-src` 를 nonce 로 제한하면 script 태그에 같은 `nonce` 를 붙입니다.

## script 태그로 설치

빌드 도구 없이 HTML 에 직접 넣거나, 아임웹·식스샵·고도몰·메이크샵·카페24·Shopify·WordPress 같은 쇼핑몰 빌더의 "코드 삽입" 설정에 붙여 넣을 때는 패키지 없이 아래 한 줄이면 됩니다.

```html
<script async referrerpolicy="strict-origin" src="https://dling.live/widget/loader.js" data-channel="CHANNEL_SLUG"></script>
```

미니 플레이어를 왼쪽에 두려면 `data-position="left"` 를, 첫 방문 미니 플레이어를 끄려면 `data-mini="false"` 를 더합니다. CSP 에 nonce 를 쓰면 이 script 태그에 `nonce` 를 붙이세요. 위젯 스타일에도 같은 값이 쓰입니다.

## AI 에이전트로 설치

Claude Code, Cursor 같은 AI 코딩 에이전트에게 아래 한 줄을 보내면 프로젝트 구조를 보고 알맞은 방법으로 설치합니다.

```
https://docs.dling.live/install.md 를 읽고 이 사이트에 dlinglive 라이브 위젯을 채널 CHANNEL_SLUG 로 설치해줘
```

## 변경 이력

[CHANGELOG.md](./CHANGELOG.md)
