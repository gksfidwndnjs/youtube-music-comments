# YMCS — YouTube Music Comments

A Tampermonkey userscript that shows **song comments on desktop YouTube Music** (`music.youtube.com`).
Comments are normally only visible in the mobile app — this brings them to the PC web player.

![version](https://img.shields.io/badge/version-1.1.0-blue)

## Features

- 💬 Floating **Comments** button injected into YouTube Music
- Top-level comments with **infinite scroll / load more**
- **Sort** by Top / Newest
- **Expand replies** (lazy-loaded, with nested load-more)
- Like & reply counts
- **Multi-language UI** (en, ko, ja, zh, es, fr, de — falls back to English), auto-detected from your YouTube/browser language

## How it works

YouTube Music tracks are ordinary YouTube videos, and their comments are reachable through
YouTube's private **InnerTube API** (`/youtubei/v1/next`) — the same backend the mobile app uses.
The script reads the current `videoId`, requests the comment section with a **WEB** client context,
and renders the results in an injected panel. No login or API key is required (public comments only);
cross-origin requests use `GM_xmlhttpRequest`.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Firefox, etc.).
2. Click to install the script:
   **[ymcs.user.js](https://raw.githubusercontent.com/gksfidwndnjs/youtube-music-comments/main/ymcs.user.js)**
3. Open [music.youtube.com](https://music.youtube.com), play a song, and click the **💬 Comments** button (bottom-right).

Tampermonkey auto-updates from the raw URL when a new version is published.

## Notes & limitations

- InnerTube response shapes are undocumented and change occasionally; the parser is defensive but
  may need maintenance if YouTube changes the schema.
- Comments that are deleted / held for review have no body payload and are skipped.
- Comment text is shown as plain text (links/timestamps are not clickable).

## License

MIT — see [LICENSE](LICENSE).
