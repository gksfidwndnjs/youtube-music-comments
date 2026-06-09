// ==UserScript==
// @name         YMCS - YouTube Music Comments
// @namespace    https://github.com/gksfidwndnjs/youtube-music-comments
// @version      1.1.1
// @description  Show song comments on desktop YouTube Music (sort, replies, load more) — comments that are otherwise mobile-only.
// @description:ko  데스크톱 YouTube Music에 곡 댓글 표시 (정렬·답글·더보기 지원, 모바일에서만 보이는 댓글을 PC 웹에서도)
// @description:ja  デスクトップ版 YouTube Music に曲のコメントを表示（並び替え・返信・続きを読む対応、モバイル限定のコメントを PC でも）
// @description:zh  在桌面版 YouTube Music 上显示歌曲评论（支持排序、回复、加载更多，移动端独有评论在 PC 也能看）
// @author       duksa
// @homepageURL  https://github.com/gksfidwndnjs/youtube-music-comments
// @supportURL   https://github.com/gksfidwndnjs/youtube-music-comments/issues
// @downloadURL  https://raw.githubusercontent.com/gksfidwndnjs/youtube-music-comments/main/ymcs.user.js
// @updateURL    https://raw.githubusercontent.com/gksfidwndnjs/youtube-music-comments/main/ymcs.user.js
// @match        https://music.youtube.com/*
// @connect      youtube.com
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        unsafeWindow
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  // ── 상수 ─────────────────────────────────────────────────────────────
  const LOG = '[YMCS]';
  const DEBUG = false; // true면 요청/응답 진단 로그를 콘솔에 남긴다.

  // ytcfg에서 clientVersion을 못 읽을 때의 폴백(WEB 클라이언트 기준).
  // API 키는 페이지의 ytcfg에서만 읽는다 — 소스에 박아두지 않는다.
  const FALLBACK_WEB_CLIENT_VERSION = '2.20240101.00.00';

  // ── i18n ─────────────────────────────────────────────────────────────
  // UI 문자열은 사용자 언어로 출력한다. 미수록 언어는 영어로 폴백한다.
  // YouTube가 주는 문자열(정렬 라벨 등)은 buildWebContext의 hl을 따라간다.
  const STRINGS = {
    en: {
      panelTitle: 'Comments', closeTitle: 'Close',
      toggleButton: '💬 Comments', toggleTitle: 'View comments',
      promptOpen: 'Press the button to load comments.',
      loading: 'Loading comments…', loadingShort: 'Loading…',
      empty: 'No comments.', loadMore: 'Show more comments',
      noVideo: 'No track is currently playing.',
      disabled: 'Comments are unavailable for this track.',
      loadError: (m) => 'Failed to load comments: ' + m,
      repliesShow: (n) => '▼ ' + n + (n === '1' ? ' reply' : ' replies'),
      repliesHide: '▲ Hide replies', repliesMore: 'Show more replies',
      repliesError: 'Failed to load replies.', retry: 'Try again',
      anonymous: 'Anonymous',
    },
    ko: {
      panelTitle: '댓글', closeTitle: '닫기',
      toggleButton: '💬 댓글', toggleTitle: '댓글 보기',
      promptOpen: '댓글을 불러오려면 버튼을 누르세요.',
      loading: '댓글을 불러오는 중…', loadingShort: '불러오는 중…',
      empty: '댓글이 없습니다.', loadMore: '댓글 더보기',
      noVideo: '재생 중인 곡을 찾을 수 없습니다.',
      disabled: '이 곡은 댓글을 불러올 수 없습니다.',
      loadError: (m) => '댓글을 불러오지 못했습니다: ' + m,
      repliesShow: (n) => '▼ 답글 ' + n + '개',
      repliesHide: '▲ 답글 숨기기', repliesMore: '답글 더 보기',
      repliesError: '답글을 불러오지 못했습니다.', retry: '다시 시도',
      anonymous: '익명',
    },
    ja: {
      panelTitle: 'コメント', closeTitle: '閉じる',
      toggleButton: '💬 コメント', toggleTitle: 'コメントを表示',
      promptOpen: 'ボタンを押してコメントを読み込みます。',
      loading: 'コメントを読み込み中…', loadingShort: '読み込み中…',
      empty: 'コメントはありません。', loadMore: 'コメントをもっと見る',
      noVideo: '再生中の曲が見つかりません。',
      disabled: 'この曲のコメントは利用できません。',
      loadError: (m) => 'コメントを読み込めませんでした: ' + m,
      repliesShow: (n) => '▼ 返信 ' + n + '件',
      repliesHide: '▲ 返信を隠す', repliesMore: '返信をもっと見る',
      repliesError: '返信を読み込めませんでした。', retry: '再試行',
      anonymous: '匿名',
    },
    zh: {
      panelTitle: '评论', closeTitle: '关闭',
      toggleButton: '💬 评论', toggleTitle: '查看评论',
      promptOpen: '点击按钮加载评论。',
      loading: '正在加载评论…', loadingShort: '加载中…',
      empty: '暂无评论。', loadMore: '查看更多评论',
      noVideo: '未找到正在播放的曲目。',
      disabled: '此曲目无法加载评论。',
      loadError: (m) => '无法加载评论：' + m,
      repliesShow: (n) => '▼ ' + n + ' 条回复',
      repliesHide: '▲ 隐藏回复', repliesMore: '查看更多回复',
      repliesError: '无法加载回复。', retry: '重试',
      anonymous: '匿名',
    },
    es: {
      panelTitle: 'Comentarios', closeTitle: 'Cerrar',
      toggleButton: '💬 Comentarios', toggleTitle: 'Ver comentarios',
      promptOpen: 'Pulsa el botón para cargar los comentarios.',
      loading: 'Cargando comentarios…', loadingShort: 'Cargando…',
      empty: 'No hay comentarios.', loadMore: 'Ver más comentarios',
      noVideo: 'No hay ninguna canción en reproducción.',
      disabled: 'Los comentarios no están disponibles para esta canción.',
      loadError: (m) => 'No se pudieron cargar los comentarios: ' + m,
      repliesShow: (n) => '▼ ' + n + (n === '1' ? ' respuesta' : ' respuestas'),
      repliesHide: '▲ Ocultar respuestas', repliesMore: 'Ver más respuestas',
      repliesError: 'No se pudieron cargar las respuestas.', retry: 'Reintentar',
      anonymous: 'Anónimo',
    },
    fr: {
      panelTitle: 'Commentaires', closeTitle: 'Fermer',
      toggleButton: '💬 Commentaires', toggleTitle: 'Voir les commentaires',
      promptOpen: 'Appuyez sur le bouton pour charger les commentaires.',
      loading: 'Chargement des commentaires…', loadingShort: 'Chargement…',
      empty: 'Aucun commentaire.', loadMore: 'Afficher plus de commentaires',
      noVideo: 'Aucun titre en cours de lecture.',
      disabled: 'Les commentaires ne sont pas disponibles pour ce titre.',
      loadError: (m) => 'Échec du chargement des commentaires : ' + m,
      repliesShow: (n) => '▼ ' + n + (n === '1' ? ' réponse' : ' réponses'),
      repliesHide: '▲ Masquer les réponses', repliesMore: 'Afficher plus de réponses',
      repliesError: 'Échec du chargement des réponses.', retry: 'Réessayer',
      anonymous: 'Anonyme',
    },
    de: {
      panelTitle: 'Kommentare', closeTitle: 'Schließen',
      toggleButton: '💬 Kommentare', toggleTitle: 'Kommentare anzeigen',
      promptOpen: 'Klicke auf die Schaltfläche, um Kommentare zu laden.',
      loading: 'Kommentare werden geladen…', loadingShort: 'Wird geladen…',
      empty: 'Keine Kommentare.', loadMore: 'Weitere Kommentare anzeigen',
      noVideo: 'Es wird gerade kein Titel abgespielt.',
      disabled: 'Für diesen Titel sind keine Kommentare verfügbar.',
      loadError: (m) => 'Kommentare konnten nicht geladen werden: ' + m,
      repliesShow: (n) => '▼ ' + n + (n === '1' ? ' Antwort' : ' Antworten'),
      repliesHide: '▲ Antworten ausblenden', repliesMore: 'Weitere Antworten anzeigen',
      repliesError: 'Antworten konnten nicht geladen werden.', retry: 'Erneut versuchen',
      anonymous: 'Anonym',
    },
  };

  // 사용자 언어 코드(기본 서브태그). YT 계정 언어를 우선하고 브라우저로 폴백.
  let _dict = null;
  function uiLang() {
    const ctx = getYtcfg('INNERTUBE_CONTEXT');
    const hl = (ctx && ctx.client && ctx.client.hl) || navigator.language || 'en';
    return hl.split('-')[0].toLowerCase();
  }
  function t(key, arg) {
    if (!_dict) _dict = STRINGS[uiLang()] || STRINGS.en;
    const v = _dict[key] != null ? _dict[key] : STRINGS.en[key];
    return typeof v === 'function' ? v(arg) : v;
  }

  // ── InnerTube 응답 탐색 유틸 ─────────────────────────────────────────
  // InnerTube의 JSON 스키마는 비공개이고 예고 없이 바뀐다. 전체 경로를
  // 하드코딩하면 작은 변경에도 깨지므로, predicate에 맞는 노드를 깊이
  // 우선으로 찾아 느슨하게 결합한다. limit으로 조기 종료를 지원한다.
  function deepFind(obj, predicate, results, limit) {
    results = results || [];
    if (limit && results.length >= limit) return results;
    if (!obj || typeof obj !== 'object') return results;
    if (Array.isArray(obj)) {
      for (const item of obj) {
        deepFind(item, predicate, results, limit);
        if (limit && results.length >= limit) return results;
      }
      return results;
    }
    if (predicate(obj)) {
      results.push(obj);
      if (limit && results.length >= limit) return results;
    }
    for (const key of Object.keys(obj)) {
      deepFind(obj[key], predicate, results, limit);
      if (limit && results.length >= limit) return results;
    }
    return results;
  }

  function deepFindFirst(obj, predicate) {
    const r = deepFind(obj, predicate, [], 1);
    return r.length ? r[0] : null;
  }

  // InnerTube 텍스트 노드(simpleText 또는 runs[])를 평문으로 평탄화한다.
  function readText(node) {
    if (!node) return '';
    if (typeof node === 'string') return node;
    if (node.simpleText) return node.simpleText;
    if (Array.isArray(node.runs)) return node.runs.map((r) => r.text || '').join('');
    return '';
  }

  // ── InnerTube 클라이언트 ─────────────────────────────────────────────
  // ytcfg는 YT Music이 페이지에 심어두는 전역 설정. 버전에 따라 get()
  // 접근자 또는 raw data_ 객체 형태라 둘 다 시도한다.
  function getYtcfg(key) {
    try {
      if (window.ytcfg && typeof window.ytcfg.get === 'function') {
        return window.ytcfg.get(key);
      }
      if (window.ytcfg && window.ytcfg.data_) {
        return window.ytcfg.data_[key];
      }
    } catch (e) {
      /* ignore */
    }
    return undefined;
  }

  function getApiKey() {
    return getYtcfg('INNERTUBE_API_KEY');
  }

  // 댓글 엔드포인트는 WEB_REMIX(YT Music) 컨텍스트로는 빈 패널을 돌려준다.
  // 일반 YouTube의 WEB 클라이언트로 위장해야 댓글 트리가 내려온다.
  function buildWebContext() {
    const ctx = getYtcfg('INNERTUBE_CONTEXT');
    const visitorData =
      (ctx && ctx.client && ctx.client.visitorData) ||
      getYtcfg('VISITOR_DATA') ||
      undefined;
    return {
      client: {
        clientName: 'WEB',
        clientVersion: FALLBACK_WEB_CLIENT_VERSION,
        hl: (ctx && ctx.client && ctx.client.hl) || navigator.language || 'en',
        gl: (ctx && ctx.client && ctx.client.gl) || 'US',
        visitorData: visitorData,
      },
      user: { lockedSafetyMode: false },
      request: { useSsl: true },
    };
  }

  // youtube.com으로의 InnerTube POST. music.youtube.com에서 보내는
  // 교차 출처 요청이라 fetch는 CORS에 막힌다 → GM_xmlhttpRequest(+@connect)로 우회.
  function innertubeFetch(endpoint, body) {
    const key = getApiKey();
    if (!key) return Promise.reject(new Error('INNERTUBE_API_KEY not found in ytcfg'));
    const url =
      'https://www.youtube.com/youtubei/v1/' +
      endpoint +
      '?key=' +
      encodeURIComponent(key) +
      '&prettyPrint=false';
    const context = buildWebContext();
    const payload = Object.assign({ context }, body);

    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'POST',
        url: url,
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Visitor-Id': context.client.visitorData || '',
        },
        data: JSON.stringify(payload),
        responseType: 'json',
        onload: (res) => {
          if (DEBUG) console.log(LOG, endpoint, 'HTTP', res.status);
          if (res.status >= 200 && res.status < 300) {
            const data =
              res.response ||
              (res.responseText ? safeParse(res.responseText) : null);
            if (data) {
              if (DEBUG) console.log(LOG, endpoint, 'response:', data);
              resolve(data);
            } else {
              reject(new Error('empty or invalid JSON response'));
            }
          } else {
            const snippet = (res.responseText || '').slice(0, 300);
            console.warn(LOG, endpoint, 'HTTP', res.status, snippet);
            reject(new Error('HTTP ' + res.status));
          }
        },
        onerror: () => reject(new Error('network error')),
        ontimeout: () => reject(new Error('request timed out')),
        timeout: 15000,
      });
    });
  }

  function safeParse(text) {
    try {
      return JSON.parse(text);
    } catch (e) {
      return null;
    }
  }

  // ── 댓글 조회 (2단계) ────────────────────────────────────────────────
  // 1단계: videoId로 watch 페이지를 받아 (a) 댓글 패널의 첫 continuation
  // 토큰과 (b) 정렬 메뉴 토큰을 추출한다. 댓글 본문은 아직 오지 않는다.
  async function fetchCommentToken(videoId) {
    const data = await innertubeFetch('next', { videoId: videoId });

    // 댓글 패널은 targetId로 식별한다. 구버전 응답을 위해
    // comment-item-section(itemSectionRenderer)으로 폴백한다.
    const panel = deepFindFirst(
      data,
      (n) =>
        n.engagementPanelSectionListRenderer &&
        n.engagementPanelSectionListRenderer.targetId ===
          'engagement-panel-comments-section'
    );

    let tokenNode = null;
    if (panel) {
      tokenNode = deepFindFirst(
        panel,
        (n) => n.continuationItemRenderer || n.reloadContinuationData
      );
    }
    if (!tokenNode) {
      const section = deepFindFirst(
        data,
        (n) =>
          n.itemSectionRenderer &&
          n.itemSectionRenderer.sectionIdentifier === 'comment-item-section'
      );
      if (section) {
        tokenNode = deepFindFirst(
          section,
          (n) => n.continuationItemRenderer || n.continuationEndpoint
        );
      }
    }

    const token = extractToken(tokenNode);

    // 정렬 메뉴는 댓글 응답이 아니라 패널 헤더에만 들어있다. 여기서 함께
    // 뽑아두지 않으면 정렬 토큰을 받을 기회가 없다. (subMenuItems[0]=인기순)
    const sortTokens = extractSortTokens(data);

    if (DEBUG)
      console.log(
        LOG, 'token:', token ? 'ok' : 'missing',
        '| panel:', panel ? 'O' : 'X',
        '| sort:', sortTokens ? sortTokens.map((s) => s.title).join('/') : 'none'
      );
    if (!token) {
      console.warn(LOG, 'comment continuation token not found; inspect response:', data);
    }
    return { token, sortTokens };
  }

  // 정렬 메뉴를 [{title, token}]로 추출(없으면 null). 알려진 래퍼명을 먼저
  // 노리고, 이름이 바뀐 경우를 대비해 subMenuItems 배열 자체로 폴백한다.
  function extractSortTokens(data) {
    let subItems = null;
    const sm = deepFindFirst(
      data,
      (n) => n.sortFilterSubMenuRenderer && Array.isArray(n.sortFilterSubMenuRenderer.subMenuItems)
    );
    if (sm) subItems = sm.sortFilterSubMenuRenderer.subMenuItems;
    if (!subItems) {
      const alt = deepFindFirst(data, (n) => Array.isArray(n.subMenuItems));
      if (alt) subItems = alt.subMenuItems;
    }
    if (!subItems) return null;
    const tokens = subItems
      .map((it) => ({ title: readText(it.title) || it.title || '', token: extractToken(it) }))
      .filter((s) => s.token);
    return tokens.length ? tokens : null;
  }

  // continuation 토큰은 위치(continuationCommand / reloadContinuationData /
  // 평문 token)가 제각각이라 알려진 형태를 순서대로 시도한다.
  function extractToken(node) {
    if (!node) return null;
    const ep = deepFindFirst(
      node,
      (n) => n.continuationCommand && n.continuationCommand.token
    );
    if (ep) return ep.continuationCommand.token;
    const reload = deepFindFirst(
      node,
      (n) => n.reloadContinuationData && n.reloadContinuationData.continuation
    );
    if (reload) return reload.reloadContinuationData.continuation;
    const raw = deepFindFirst(node, (n) => typeof n.token === 'string');
    return raw ? raw.token : null;
  }

  // 2단계: continuation 토큰으로 실제 댓글 페이지(또는 답글 페이지)를 받는다.
  // 같은 함수가 최상위 댓글·답글·다음 페이지·정렬 변경을 모두 처리한다.
  async function fetchComments(token) {
    const data = await innertubeFetch('next', { continuation: token });

    // 응답은 헤더/본문 섹션마다 continuationItems 배열을 따로 둔다 → 전부 합친다.
    const buckets = deepFind(data, (n) => Array.isArray(n.continuationItems));
    let items = [];
    for (const b of buckets) items = items.concat(b.continuationItems);

    // 끝에 달려오는 continuationItemRenderer가 다음 페이지 토큰을 들고 있다.
    let nextToken = null;
    for (const it of items) {
      if (it.continuationItemRenderer) {
        const t = extractToken(it.continuationItemRenderer);
        if (t) nextToken = t;
      }
    }

    // 정렬 메뉴는 보통 1단계 응답에만 있지만, 빌드에 따라 여기 실리기도 해 폴백 시도.
    const sortTokens = extractSortTokens(data);

    // 최신 스키마는 댓글 메타(thread)와 본문(entity)을 분리해 내려준다.
    // thread = 순서/답글 토큰, entity = 작성자/본문. commentId로 둘을 잇는다.
    const entities = {};
    for (const n of deepFind(data, (x) => x.commentEntityPayload)) {
      const e = n.commentEntityPayload;
      const id = e.properties && e.properties.commentId;
      if (id) entities[id] = e;
    }

    let comments = [];
    const threads = deepFind(data, (x) => x.commentThreadRenderer);
    if (threads.length && Object.keys(entities).length) {
      // 최상위 댓글: 표시 순서를 보장하기 위해 thread를 기준으로 순회한다.
      // 매칭되는 entity가 없는 thread(삭제·검토대기 등)는 건너뛴다.
      for (const t of threads) {
        const tr = t.commentThreadRenderer;
        const idNode = deepFindFirst(tr, (x) => typeof x.commentId === 'string');
        const e = idNode && entities[idNode.commentId];
        if (!e) continue;
        const c = parseEntity(e);
        c.replyToken = tr.replies ? extractToken(tr.replies) : null;
        comments.push(c);
      }
    } else if (Object.keys(entities).length) {
      // 답글 페이지에는 thread 래퍼가 없다 → entity를 순서대로 평면 사용.
      comments = deepFind(data, (x) => x.commentEntityPayload).map((n) =>
        parseEntity(n.commentEntityPayload)
      );
    }

    // entity 스키마가 안 잡히면 구 commentRenderer 구조로 폴백한다.
    if (!comments.length) {
      comments = deepFind(data, (n) => n.authorText || n.contentText)
        .map(parseLegacyComment)
        .filter(Boolean);
    }

    if (DEBUG)
      console.log(
        LOG,
        'items:', items.length,
        '| comments:', comments.length,
        '| sort:', sortTokens ? sortTokens.map((s) => s.title).join('/') : '-',
        '| next:', nextToken ? 'O' : 'X'
      );
    return { comments, nextToken, sortTokens };
  }

  // commentEntityPayload(최신 스키마) → 뷰 모델.
  function parseEntity(p) {
    const props = p.properties || {};
    const author = p.author || {};
    const toolbar = p.toolbar || {};
    const text =
      (props.content && (props.content.content || readText(props.content))) || '';
    return {
      author: author.displayName || t('anonymous'),
      text: text,
      likes: toolbar.likeCountNotliked || toolbar.likeCountLiked || '',
      replyCount: toolbar.replyCount || '',
      time: props.publishedTime || '',
      avatar: author.avatarThumbnailUrl || '',
    };
  }

  // commentRenderer(구 스키마) → 뷰 모델.
  function parseLegacyComment(cr) {
    return {
      author: readText(cr.authorText) || t('anonymous'),
      text: readText(cr.contentText),
      likes: readText(cr.voteCount) || '',
      time: readText(cr.publishedTimeText) || '',
      avatar:
        (cr.authorThumbnail &&
          cr.authorThumbnail.thumbnails &&
          cr.authorThumbnail.thumbnails[0] &&
          cr.authorThumbnail.thumbnails[0].url) ||
        '',
    };
  }

  // ── UI ───────────────────────────────────────────────────────────────
  GM_addStyle(`
    #ymcs-toggle {
      position: fixed; right: 20px; bottom: 90px; z-index: 9998;
      background: #1f1f1f; border: 1px solid #383838; cursor: pointer;
      color: #fff; font-size: 13px; padding: 10px 14px; border-radius: 22px;
      box-shadow: 0 2px 10px rgba(0,0,0,.5);
      display: inline-flex; align-items: center; gap: 6px;
      font-family: Roboto, Arial, sans-serif;
    }
    #ymcs-toggle:hover { background: #2f2f2f; }
    #ymcs-panel {
      position: fixed; top: 0; right: 0; width: 380px; height: calc(100% - 72px);
      background: #030303; color: #fff; z-index: 9999; box-shadow: -2px 0 12px rgba(0,0,0,.5);
      display: flex; flex-direction: column; font-family: Roboto, Arial, sans-serif;
      transform: translateX(100%); transition: transform .2s ease;
    }
    #ymcs-panel.open { transform: translateX(0); }
    #ymcs-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 16px; border-bottom: 1px solid #272727; font-size: 16px; font-weight: 500;
    }
    #ymcs-close { background: none; border: none; color: #aaa; font-size: 20px; cursor: pointer; }
    #ymcs-close:hover { color: #fff; }
    #ymcs-list { overflow-y: auto; padding: 8px 16px; flex: 1; }
    .ymcs-comment { display: flex; gap: 10px; padding: 12px 0; border-bottom: 1px solid #1a1a1a; }
    .ymcs-avatar { width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0; background: #272727; }
    .ymcs-body { font-size: 13px; line-height: 1.4; min-width: 0; }
    .ymcs-meta { color: #aaa; font-size: 12px; margin-bottom: 2px; }
    .ymcs-author { color: #fff; font-weight: 500; }
    .ymcs-text { white-space: pre-wrap; word-break: break-word; }
    .ymcs-likes { color: #aaa; font-size: 12px; margin-top: 4px; }
    #ymcs-status { padding: 24px 16px; text-align: center; color: #aaa; font-size: 13px; }
    #ymcs-more {
      margin: 12px auto; padding: 8px 16px; background: #272727; color: #fff;
      border: none; border-radius: 18px; cursor: pointer; font-size: 13px;
    }
    #ymcs-more:hover { background: #383838; }
    #ymcs-sortbar { display: flex; gap: 8px; padding: 8px 16px; border-bottom: 1px solid #272727; }
    #ymcs-sortbar.hidden { display: none; }
    .ymcs-sort {
      background: none; border: none; color: #aaa; cursor: pointer;
      font-size: 13px; padding: 4px 10px; border-radius: 14px;
    }
    .ymcs-sort:hover { color: #fff; }
    .ymcs-sort.active { background: #272727; color: #fff; }
    .ymcs-reply-toggle {
      background: none; border: none; color: #3ea6ff; cursor: pointer;
      font-size: 12px; font-weight: 500; padding: 6px 0; margin-top: 2px;
    }
    .ymcs-reply-toggle:disabled { color: #888; cursor: default; }
    .ymcs-replies { display: none; margin-top: 6px; padding-left: 10px; border-left: 2px solid #272727; }
    .ymcs-replies .ymcs-comment { border-bottom: none; padding: 8px 0; }
    .ymcs-replies .ymcs-avatar { width: 28px; height: 28px; }
    .ymcs-reply-more {
      background: none; border: none; color: #3ea6ff; cursor: pointer;
      font-size: 12px; padding: 4px 0;
    }
  `);

  const state = {
    videoId: null,
    nextToken: null,
    loading: false,
    open: false,
    loadedOnce: false,
    baseToken: null,
    sortTokens: null, // [{ title, token }]
    sortIndex: 0,
  };

  let panelEl, listEl, statusEl, moreEl, titleEl, sortBarEl;

  // 작은 DOM 빌더. YT Music은 Trusted Types(require-trusted-types-for 'script')를
  // 강제해 innerHTML 대입이 차단되므로, 모든 노드를 명령형으로 만든다.
  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      for (const k of Object.keys(props)) {
        if (k === 'class') node.className = props[k];
        else if (k === 'text') node.textContent = props[k];
        else node.setAttribute(k, props[k]);
      }
    }
    if (children) for (const c of children) if (c) node.appendChild(c);
    return node;
  }

  function ensurePanel() {
    if (panelEl) return;
    panelEl = el('div', { id: 'ymcs-panel' });

    titleEl = el('span', { id: 'ymcs-title', text: t('panelTitle') });
    const closeBtn = el('button', { id: 'ymcs-close', title: t('closeTitle'), text: '×' });
    closeBtn.addEventListener('click', closePanel);
    const header = el('div', { id: 'ymcs-header' }, [titleEl, closeBtn]);

    sortBarEl = el('div', { id: 'ymcs-sortbar', class: 'hidden' });

    statusEl = el('div', { id: 'ymcs-status', text: t('promptOpen') });
    listEl = el('div', { id: 'ymcs-list' }, [statusEl]);

    panelEl.appendChild(header);
    panelEl.appendChild(sortBarEl);
    panelEl.appendChild(listEl);
    document.body.appendChild(panelEl);

    // 무한 스크롤: 바닥 근처에 닿으면 다음 페이지를 당겨온다.
    listEl.addEventListener('scroll', () => {
      if (
        state.nextToken &&
        !state.loading &&
        listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 120
      ) {
        loadMore();
      }
    });
  }

  function setStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.display = msg ? 'block' : 'none';
  }

  function clearList() {
    if (!listEl) return;
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    statusEl = el('div', { id: 'ymcs-status' });
    listEl.appendChild(statusEl);
    moreEl = null;
  }

  function renderComments(comments) {
    const frag = document.createDocumentFragment();
    for (const c of comments) frag.appendChild(buildCommentEl(c, false));
    if (moreEl) moreEl.remove();
    listEl.appendChild(frag);
    updateMoreButton();
  }

  // 댓글 한 건을 렌더한다. 답글(isReply)은 한 단계만 중첩하고 더 깊은
  // 답글 컨트롤은 두지 않는다 — YouTube도 답글 트리를 1단계로 평탄화한다.
  function buildCommentEl(c, isReply) {
    const avatar = c.avatar
      ? el('img', { class: 'ymcs-avatar', src: c.avatar, loading: 'lazy' })
      : el('div', { class: 'ymcs-avatar' });

    const meta = el('div', { class: 'ymcs-meta' }, [
      el('span', { class: 'ymcs-author', text: c.author }),
      document.createTextNode(' · '),
      el('span', { class: 'ymcs-time', text: c.time }),
    ]);
    const bodyChildren = [meta, el('div', { class: 'ymcs-text', text: c.text })];
    if (c.likes) bodyChildren.push(el('div', { class: 'ymcs-likes', text: '👍 ' + c.likes }));
    const body = el('div', { class: 'ymcs-body' }, bodyChildren);

    // 답글은 펼칠 때 지연 로드한다(토글 핸들러가 처음 한 번만 요청).
    if (!isReply && c.replyToken && c.replyCount && c.replyCount !== '0') {
      const repliesBox = el('div', { class: 'ymcs-replies' });
      const toggle = el('button', {
        class: 'ymcs-reply-toggle',
        text: t('repliesShow', c.replyCount),
      });
      const st = { open: false, loaded: false, next: null };
      toggle.addEventListener('click', () => toggleReplies(c, repliesBox, toggle, st));
      body.appendChild(toggle);
      body.appendChild(repliesBox);
    }
    return el('div', { class: 'ymcs-comment' }, [avatar, body]);
  }

  async function toggleReplies(c, box, toggle, st) {
    st.open = !st.open;
    if (!st.open) {
      box.style.display = 'none';
      toggle.textContent = t('repliesShow', c.replyCount);
      return;
    }
    box.style.display = 'block';
    toggle.textContent = t('repliesHide');
    if (st.loaded) return;
    toggle.disabled = true;
    try {
      const r = await fetchComments(c.replyToken);
      st.next = r.nextToken;
      appendReplies(box, r.comments, st);
      st.loaded = true;
    } catch (e) {
      console.warn(LOG, 'Failed to load replies:', e);
      box.appendChild(el('div', { class: 'ymcs-reply-more', text: t('repliesError') }));
    } finally {
      toggle.disabled = false;
    }
  }

  function appendReplies(box, replies, st) {
    const oldMore = box.querySelector('.ymcs-reply-more');
    if (oldMore) oldMore.remove();
    for (const r of replies) box.appendChild(buildCommentEl(r, true));
    if (st.next) {
      const more = el('button', { class: 'ymcs-reply-more', text: t('repliesMore') });
      more.addEventListener('click', async () => {
        more.textContent = t('loadingShort');
        more.disabled = true;
        try {
          const r = await fetchComments(st.next);
          st.next = r.nextToken;
          appendReplies(box, r.comments, st);
        } catch (e) {
          more.textContent = t('retry');
          more.disabled = false;
        }
      });
      box.appendChild(more);
    }
  }

  function renderSortBar() {
    if (!sortBarEl) return;
    while (sortBarEl.firstChild) sortBarEl.removeChild(sortBarEl.firstChild);
    if (!state.sortTokens || !state.sortTokens.length) {
      sortBarEl.classList.add('hidden');
      return;
    }
    sortBarEl.classList.remove('hidden');
    state.sortTokens.forEach((s, i) => {
      const b = el('button', {
        class: 'ymcs-sort' + (i === state.sortIndex ? ' active' : ''),
        text: s.title,
      });
      b.addEventListener('click', () => onSortClick(i));
      sortBarEl.appendChild(b);
    });
  }

  function onSortClick(index) {
    if (state.loading || index === state.sortIndex || !state.sortTokens[index]) return;
    state.sortIndex = index;
    renderSortBar();
    loadFirstPage(state.sortTokens[index].token);
  }

  function updateMoreButton() {
    if (moreEl) moreEl.remove();
    if (!state.nextToken) return;
    moreEl = document.createElement('button');
    moreEl.id = 'ymcs-more';
    moreEl.textContent = t('loadMore');
    moreEl.addEventListener('click', loadMore);
    listEl.appendChild(moreEl);
  }

  async function loadInitial() {
    const videoId = getCurrentVideoId();
    if (!videoId) {
      setStatus(t('noVideo'));
      return;
    }
    state.videoId = videoId;
    state.loadedOnce = true;
    state.sortTokens = null;
    state.sortIndex = 0;
    renderSortBar();
    clearList();
    setStatus(t('loading'));
    let token, sortTokens;
    try {
      ({ token, sortTokens } = await fetchCommentToken(videoId));
    } catch (e) {
      setStatus(t('loadError', e.message));
      return;
    }
    if (!token) {
      setStatus(t('disabled'));
      return;
    }
    state.baseToken = token;
    if (sortTokens && sortTokens.length) {
      state.sortTokens = sortTokens;
      renderSortBar();
    }
    await loadFirstPage(token);
  }

  // 목록을 비우고 첫 페이지를 그린다. 초기 로드와 정렬 전환이 공유한다.
  async function loadFirstPage(token) {
    state.nextToken = null;
    clearList();
    setStatus(t('loading'));
    state.loading = true;
    try {
      const { comments, nextToken, sortTokens } = await fetchComments(token);
      state.nextToken = nextToken;
      if (sortTokens && sortTokens.length) {
        state.sortTokens = sortTokens;
        renderSortBar();
      }
      setStatus(comments.length ? '' : t('empty'));
      if (comments.length) renderComments(comments);
    } catch (e) {
      console.warn(LOG, 'Failed to load comments:', e);
      setStatus(t('loadError', e.message));
    } finally {
      state.loading = false;
    }
  }

  async function loadMore() {
    if (!state.nextToken || state.loading) return;
    state.loading = true;
    if (moreEl) moreEl.textContent = t('loadingShort');
    try {
      const { comments, nextToken } = await fetchComments(state.nextToken);
      state.nextToken = nextToken;
      if (comments.length) renderComments(comments);
      else updateMoreButton();
    } catch (e) {
      console.warn(LOG, 'Failed to load more:', e);
      if (moreEl) moreEl.textContent = t('retry');
    } finally {
      state.loading = false;
    }
  }

  function openPanel() {
    ensurePanel();
    state.open = true;
    panelEl.classList.add('open');
    // 첫 열림이거나 그 사이 곡이 바뀐 경우에만 다시 불러온다.
    if (!state.loadedOnce || state.videoId !== getCurrentVideoId()) {
      loadInitial();
    }
  }

  function closePanel() {
    state.open = false;
    if (panelEl) panelEl.classList.remove('open');
  }

  function togglePanel() {
    if (state.open) closePanel();
    else openPanel();
  }

  // ── 현재 곡 추적 ─────────────────────────────────────────────────────
  // YT Music은 SPA라 곡이 바뀌어도 URL이 항상 갱신되진 않는다. 신뢰도
  // 순으로 출처를 시도한다: URL → 플레이어 API → DOM 링크.
  // 매초 폴링되는 경로라 여기서는 로그를 남기지 않는다(변경 시 onVideoChange에서 기록).
  function getCurrentVideoId() {
    const m = location.search.match(/[?&]v=([^&]+)/);
    if (m) return decodeURIComponent(m[1]);

    // 플레이어 API가 가장 정확하다. 단 getVideoData()는 페이지 컨텍스트에
    // 사는 메서드라 샌드박스에서 보려면 unsafeWindow로 건너가야 한다.
    try {
      const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      const player = win.document.getElementById('movie_player');
      if (player) {
        if (typeof player.getVideoData === 'function') {
          const vd = player.getVideoData();
          if (vd && vd.video_id) return vd.video_id;
        }
        if (typeof player.getPlayerResponse === 'function') {
          const pr = player.getPlayerResponse();
          const id = pr && pr.videoDetails && pr.videoDetails.videoId;
          if (id) return id;
        }
      }
    } catch (e) {
      /* 페이지 컨텍스트 접근 실패 시 DOM 폴백으로 넘어간다 */
    }

    // 플레이어 바에 노출된 watch 링크.
    const link = document.querySelector('ytmusic-player-bar a[href*="watch?v="]');
    if (link) {
      const lm = link.getAttribute('href').match(/[?&]v=([^&]+)/);
      if (lm) return decodeURIComponent(lm[1]);
    }

    // 최후 폴백: 페이지 어디든 watch 링크.
    const anyLink = document.querySelector('a[href*="watch?v="]');
    if (anyLink) {
      const am = anyLink.getAttribute('href').match(/[?&]v=([^&]+)/);
      if (am) return decodeURIComponent(am[1]);
    }

    return null;
  }

  function onVideoChange() {
    const id = getCurrentVideoId();
    if (id && id !== state.videoId) {
      if (DEBUG) console.log(LOG, 'track changed:', id);
      state.videoId = id;
      state.loadedOnce = false;
      if (state.open) loadInitial();
    }
  }

  // ── 부트스트랩 ───────────────────────────────────────────────────────
  // 플레이어 바 내부는 Shadow DOM/커스텀 엘리먼트라 안정적인 주입 지점이
  // 없다. body에 고정 플로팅 버튼을 얹어 DOM 구조 변화에 영향받지 않게 한다.
  function injectToggleButton() {
    if (document.getElementById('ymcs-toggle')) return true;
    const btn = document.createElement('button');
    btn.id = 'ymcs-toggle';
    btn.title = t('toggleTitle');
    btn.textContent = t('toggleButton');
    btn.addEventListener('click', togglePanel);
    document.body.appendChild(btn);
    return true;
  }

  function init() {
    // body가 늦게 준비될 수 있어 버튼이 붙을 때까지(최대 ~20초) 재시도한다.
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (injectToggleButton() || tries > 40) clearInterval(timer);
    }, 500);

    // 곡 전환 감지: yt-navigate-finish는 놓치는 경우가 있어 폴링과 병행한다.
    setInterval(onVideoChange, 1000);
    window.addEventListener('yt-navigate-finish', onVideoChange);

    console.log(LOG, 'ready');
  }

  init();
})();
