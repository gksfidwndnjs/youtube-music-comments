# YMCS — YouTube Music Comments Script

데스크톱 YouTube Music(`music.youtube.com`)에 곡 댓글을 표시하는 Tampermonkey 유저스크립트.
모바일 앱에서만 보이는 댓글을 PC 웹에서도 볼 수 있게 한다.

## 동작 원리
- YT Music 트랙 = 일반 YouTube 영상(videoId). 댓글은 비공개 InnerTube API로 조회.
- `POST https://www.youtube.com/youtubei/v1/next` 를 **WEB** 클라이언트 컨텍스트로 2단계 호출:
  1. videoId로 댓글 섹션 continuation 토큰 획득
     (`twoColumnWatchNextResults` → `engagementPanels`, targetId=`engagement-panel-comments-section`)
  2. 토큰으로 `commentThreadRenderer` 목록 수신, "더보기"는 새 토큰으로 반복
     (`onResponseReceivedEndpoints[*].reloadContinuationItemsCommand.continuationItems`)
- 공개 댓글이므로 **인증 불필요**. CORS는 `GM_xmlhttpRequest` + `@connect youtube.com` 으로 해결.
- INNERTUBE_API_KEY / context는 `ytcfg.get(...)` 에서 읽되, 댓글 요청은 `WEB_REMIX`가 아닌 **WEB** 컨텍스트 사용. WEB client version이 없으면 알려진 안정 버전 문자열로 폴백.

## 파일 구조
- `ymcs.user.js` — 단일 유저스크립트(메타데이터 블록 + 로직). 현재는 단일 파일 유지.

## 주요 모듈 (ymcs.user.js 내부)
- **videoId 감지 + SPA 추적**: YT Music은 새로고침 없이 곡을 전환하므로 URL/player 변화를 관찰해 패널을 갱신.
- **InnerTube 클라이언트**: ytcfg에서 API key/context 읽기 → `next` 엔드포인트 호출.
- **댓글 파서**: engagementPanels / continuationItems 방어적 파싱 (옵셔널 체이닝).
- **UI**: 댓글 토글 버튼 + 패널 주입, 무한 스크롤/더보기, 곡 전환 시 갱신.

## 기능 (v0.2.0)
- 최상위 댓글 + 무한 스크롤/더보기.
- **정렬**: 인기순/최신순 토글 (정렬 토큰은 첫 댓글 응답의 `sortFilterSubMenuRenderer.subMenuItems`에서 추출).
- **답글 펼치기**: 각 댓글의 답글 토큰(`commentThreadRenderer.replies`)으로 답글 로드 + 중첩 더보기.
- 표시 방식: 팝업이 아닌 YT Music UI에 **패널 직접 주입**.
- 데이터 매핑: `commentThreadRenderer`(순서·답글토큰) ↔ `commentEntityPayload`(본문, `commentId`로 매칭).
- **i18n**: UI 문자열은 `STRINGS` 테이블(en·ko·ja·zh·es·fr·de)에서 `t(key)`로 출력. 언어는 `ytcfg`의 `hl`→`navigator.language` 순으로 감지, 미수록 언어는 영어 폴백. 정렬 라벨 등 YouTube 제공 문자열은 `buildWebContext`의 `hl`을 따라 자동 현지화. 언어 추가는 `STRINGS`에 한 항목만 넣으면 됨.

## 유지보수 주의
- InnerTube 응답 JSON 구조는 비공개·비정형 → 경로별 옵셔널 체이닝 + 폴백 필수.
- 구조 변경으로 깨질 수 있음. 파싱 실패 시 명확한 콘솔 경고 + 패널에 안내 메시지 표시.

## 구현 중 발견한 함정 (중요)
1. **Trusted Types CSP** — YT Music은 `require-trusted-types-for 'script'`를 강제해서
   `element.innerHTML = ...` 대입이 차단됨(`This document requires 'TrustedHTML'`).
   → UI는 반드시 `createElement`/`textContent`로만 생성(`el()` 헬퍼). innerHTML 금지.
2. **videoId 감지** — YT Music은 곡 재생 시 URL이 `watch?v=`로 안 바뀌는 경우가 많음.
   가장 신뢰도 높은 소스는 페이지 컨텍스트의 `#movie_player.getVideoData().video_id`.
   콘텐츠 스크립트 샌드박스에서 접근하려면 `@grant unsafeWindow` 필요.
   (URL → movie_player → player-bar 링크 → 임의 watch 링크 순 폴백)
3. **댓글 본문 위치** — 최신 YouTube는 댓글 텍스트를 `commentThreadRenderer`에 직접 두지 않고
   `frameworkUpdates.entityBatchUpdate.mutations[].payload.commentEntityPayload`(엔티티)에 담음.
   → `commentEntityPayload`에서 author.displayName / properties.content.content /
   toolbar.likeCountNotliked / properties.publishedTime 파싱. 구 구조(commentRenderer)는 폴백.

## 디버그
- `ymcs.user.js` 상단 `DEBUG` 플래그(true)로 요청/응답·파싱 진단 로그 출력. 배포 시 false 권장.

## 테스트
- Tampermonkey에 `ymcs.user.js` 설치 → `music.youtube.com`에서 곡 재생 → 댓글 버튼 클릭.
- 곡 전환 / "더보기" / 댓글 없는 곡에서의 동작을 각각 확인.

## 참고 자료
- InnerTube API 개요: https://github.com/tombulled/innertube
- 댓글 continuation 메커니즘: https://github.com/LuanRT/YouTube.js/discussions/385
- next 엔드포인트 분석: https://kuangbyte.medium.com/peeking-behind-the-curtain-decoding-youtubes-api-design-through-network-traffic-e3a68463df05
