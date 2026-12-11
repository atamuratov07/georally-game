# GeoRally

GeoRally is a real-time geography quiz game: a player sees a country prompt, finds it on a real map, gets immediate feedback, and repeats short rounds until the country, flag, capital, currency, and region stick. It supports solo practice and live multiplayer rooms, including a classroom mode built for a teacher running a session with a class, in English, Russian, and Uzbek (Latin script). It's a pnpm workspaces monorepo with a React client, an Express + Socket.IO realtime server, and a set of framework-free shared packages that hold the actual game rules.

> **Status:** live in production at [georally.world](https://georally.world), actively developed.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Monorepo layout](#monorepo-layout)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Internationalization](#internationalization)
- [Analytics](#analytics)
- [Testing](#testing)
- [Performance](#performance)
- [Deployment](#deployment)
- [Architecture](#architecture)
- [Scripts](#scripts)
- [Contributing](#contributing)

## Features

- **Singleplayer training, in two modes.** Fully client-side, no server needed, and a game survives a page refresh. *Find it*: pick what each question shows (the country's name, flag or capital), question count, difficulty, region and attempts per question, then click the country on an interactive map; a wrong guess costs an attempt (`Hearts`), and running out or giving up reveals the answer. *Name it*: the map highlights a country and a timer runs; type its name or say it (speech recognition where the browser supports it), with typos tolerated and faster answers scoring more.
- **Two distinct multiplayer modes.** **Group**, where the host also competes and the game is self-driving (rounds auto-advance on a timer, ~3s reveal/leaderboard windows), and **Classroom**, where the host is a monitor only (doesn't occupy a player slot, doesn't compete) and controls pacing manually, round by round.
- **Realtime multiplayer rooms.** A host creates a room and shares a short code or link; players join from their own devices and everyone answers the same round. On every state change the server sends the part everyone shares once per room and each member's own part to that member; a resume returns the full state, so the client never has to patch deltas.
- **Reconnect support with mode-aware amnesty.** Host and player sessions persist a `memberSessionToken` in `localStorage`, so a refresh or dropped connection doesn't kick you out of a room: the client resumes the session as soon as Socket.IO reconnects, and opening the same session in a second tab moves it there instead of fighting over it. How long a room tolerates a disconnected host differs by mode (shorter for classroom, since the teacher is the pacing authority) and is configurable server-side.
- **Multi-language UI.** English, Russian, and Uzbek (Latin script), with locale-prefixed routes (`/en`, `/ru`, `/uz`) and automatic language detection/redirect for unprefixed URLs.
- **Typed realtime protocol.** Rooms are created and looked up over a small HTTP API (`/api`); everything inside a room runs over Socket.IO. Every request and socket event is schema-validated with `zod`, and every response is an explicit `{ ok, data }` / `{ ok: false, error }` ack, over HTTP and sockets alike; the server never sends raw internal room state, only role-specific projected views.
- **Self-built map data.** The playable country catalog and vector map tiles are generated offline from open data sources (Natural Earth, REST Countries, Wikidata) rather than pulled from a paid map provider at runtime.
- **Product analytics.** GA4 event tracking across both singleplayer and multiplayer, covering visits, game starts/completions, per-question outcomes, room size, and room mode, without relying on GA4's automatic page-view tracking alone (see [Analytics](#analytics)).
- **Automated server tests.** Unit tests for the room service and integration tests that boot a real server and drive its HTTP API and socket flows, run with Vitest.
- **Load-tested realtime layer.** A harness plays full games with up to 930 sockets and checks every answer and final result (see [Performance](#performance)).

## Tech stack

| Layer                   | Technology                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| Web client              | React 18, Vite 7, TypeScript, Tailwind CSS 4, MapLibre GL + `react-map-gl`, `react-router-dom` 7             |
| Internationalization    | `i18next`, `react-i18next`, `i18next-browser-languagedetector`                                               |
| Realtime client         | `socket.io-client`                                                                                           |
| UI extras               | `motion` (animation), `lucide-react` (icons), Fontsource variable Rubik                                      |
| Realtime server         | Node.js, Express 5, Socket.IO 4, `tsx` (dev runner), `tsup` (build)                                          |
| Validation / contracts  | Zod                                                                                                          |
| Testing                 | Vitest, Supertest (server unit + HTTP integration tests)                                                     |
| Game rules              | Hand-written TypeScript state machines (no game engine/framework)                                            |
| Monorepo tooling        | pnpm workspaces                                                                                              |
| Map/data build pipeline | Natural Earth, REST Countries, Wikidata (SPARQL/WDQS), Tippecanoe/tile-join (Dockerized) |
| Analytics               | Google Analytics 4 (`gtag.js`, custom event tracking)                                                        |
| Deployment              | Docker Compose (server + nginx) behind a shared Caddy proxy with Let's Encrypt                               |

## Monorepo layout

```text
georally-game/
├── apps/
│   ├── web/       # React + Vite client: singleplayer, review and multiplayer UI, built as one Vite entry per locale
│   └── server/    # Express + Socket.IO realtime server (multiplayer only)
├── packages/
│   ├── game-domain/       # pure game rules & state machines, no framework deps
│   ├── game-protocol/     # socket event names, ack types, zod schemas
│   ├── country-catalog/   # generated playable-country metadata
│   ├── mastery/           # spaced review: rules, FSRS scheduler, IndexedDB storage
│   └── country-build/     # offline pipeline that produces the catalog + map tiles
├── docs/
│   ├── architecture/      # deep-dive docs, see Architecture below
│   └── proposals/         # reviewed improvements, not yet implemented
├── docker-compose.yaml    # server + nginx, used for the production deploy
└── pnpm-workspace.yaml
```

The full annotated source tree lives in [`docs/architecture/source-tree.md`](docs/architecture/source-tree.md).

## Getting started

**Prerequisites:** Node.js (LTS) and pnpm (the repo pins `pnpm@12.9.1` via `packageManager`; `corepack enable` will pick that up automatically).

```bash
git clone https://github.com/atamuratov07/georally-game.git
cd georally-game
pnpm install
```

**Run the web client** (singleplayer works with this alone, no server needed; Vite serves at `http://localhost:5173` by default):

```bash
pnpm dev:web
```

**Run the realtime server** (only needed for multiplayer; listens on `0.0.0.0:3001` by default):

```bash
pnpm dev:server
```

**Web configuration:** `VITE_GAME_SERVER_ORIGIN` optionally points the client at a separate server origin, for both the HTTP API (`<origin>/api/...`) and Socket.IO (`<origin>/game`); if unset, both use the page's own origin. A separate origin must be listed in the server's `CORS_ORIGIN`.

**Regenerating map data** (only needed if you're changing the country catalog or tiles, not for normal development):

```bash
pnpm build:data                  # country-build's data step
pnpm build:country-registry      # write packages/country-catalog/generated/countries.json
pnpm build:regions               # write packages/country-catalog/generated/regions.geojson
pnpm build:map-tiles             # write tiles into apps/web/public/map/tiles
```

## Configuration

Server configuration (`apps/server/src/config/env.ts`, parsed with `zod`):

| Variable                                  | Default                 | Notes                                                                                                    |
| ----------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `PORT`                                    | `3001`                  |                                                                                                          |
| `HOST`                                    | `0.0.0.0`               |                                                                                                          |
| `CORS_ORIGIN`                             | `http://localhost:5173` | Comma-separated list; production sets this to `https://georally.world`                                   |
| `LOG_LEVEL`                               | `info`                  | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`; logs are JSON lines on stdout            |
| `STATS_INTERVAL_MS`                       | `60000`                 | How often the `stats` log line is written (min `1000`)                                                   |
| `REVEAL_DURATION_MS`                      | `3000`                  | Group mode auto-advance timing                                                                           |
| `LEADERBOARD_DURATION_MS`                 | `3000`                  | Group mode auto-advance timing                                                                           |
| `ROOM_CAPACITY_LIMIT`                     | `40`                    | Max members per room; everyone who has joined counts, including members who have since disconnected      |
| `SOCKET_PER_MESSAGE_DEFLATE`              | `false`                 | `true` turns on WebSocket permessage-deflate                                                             |
| `SOCKET_PER_MESSAGE_DEFLATE_THRESHOLD`    | `1024`                  | Smallest compressed message in bytes; `0` compresses every message and keeps context takeover            |
| `ROOM_NO_CONNECTED_MEMBERS_TTL`           | `600000` (10 min)       | How long an empty room is kept alive                                                                     |
| `ROOM_HOST_DISCONNECTED_IN_GROUP_TTL`     | `300000` (5 min)        | Amnesty window for a disconnected host, group mode                                                       |
| `ROOM_HOST_DISCONNECTED_IN_CLASSROOM_TTL` | `180000` (3 min)        | Amnesty window for a disconnected host, classroom mode (shorter, since the host is the pacing authority) |
| `ROOM_FINISHED_TTL`                       | `900000` (15 min)       | How long a finished room's result stays viewable                                                         |
| `TELEGRAM_BOT_TOKEN`                      | unset                   | Feedback bot, see [`feedback.md`](docs/architecture/feedback.md#bot-setup); unset turns feedback off     |
| `TELEGRAM_FEEDBACK_CHAT_ID`               | unset                   | The group that receives feedback; set together with the token                                            |

## Internationalization

The client is built as one Vite entry per locale (`index.html`, `locales/en.html`, `locales/ru.html`, `locales/uz.html`), each bootstrapping the same app. Routes are locale-prefixed (`/en/...`, `/ru/...`, `/uz/...`); a client-side gate (`LocaleGate`) detects the browser's language and redirects unprefixed URLs to the right one. Supported locales: `en`, `ru`, `uz-Latn` (the last served under the `/uz` URL segment).

## Analytics

Game and site usage is tracked via GA4 (`gtag.js`), loaded from each locale's HTML entry. Custom events are prefixed `sp_` for singleplayer and `mp_` for multiplayer where the same concept exists in both modes; room-lifecycle events that have no singleplayer equivalent are unprefixed. Tracking helpers live in `apps/web/src/shared/analytics/`.

| Event                                                    | Fires when                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `room_created` / `room_joined` / `room_closed`           | A multiplayer room is created, joined, or closed (with the reason and phase at close) |
| `mp_game_start`                                          | The host successfully starts a multiplayer game                                       |
| `game_entered`                                           | A viewer's own room view shows the game as active (per connected client)              |
| `mp_question_answered`                                   | A multiplayer round resolves for the viewer                                           |
| `mp_game_end`                                            | A multiplayer game finishes                                                           |
| `sp_game_start` / `sp_question_answered` / `sp_game_end` | Equivalent lifecycle points in a singleplayer run                                     |

## Testing

Automated tests currently live in `apps/server` only. `game-domain`, `game-protocol`, and the web app don't have their own suites yet.

Unit tests (`src/**/*.test.ts`) exercise `RoomsService` directly. Integration tests (`tests/integration/`) boot a real server on a random port through `tests/setup.ts`, then drive it with Supertest (`/health`, `/api/rooms`) and `socket.io-client` (join, resume, broadcasts, reconnection, tab takeover).

```bash
pnpm -F @georally/server test             # everything (unit + integration)
pnpm -F @georally/server test:unit        # apps/server/src
pnpm -F @georally/server test:integration # apps/server/tests/integration
pnpm -F @georally/server test:coverage
```

There's no root-level `pnpm test` proxy yet. Run via the filtered command above, or `cd apps/server && pnpm test`.

## Performance

Every state change in a room used to be serialized and sent separately to each player. Now each update is split into a shared part, serialized once and sent to the whole room, and a small per-player part (your answer, score and rank) that is sent only when it changes. Per-game constants go out once at game start, and the member list only when membership changes.

**Traffic per answer and per game** (before → after):

| Metric                                           | 30 players              | 80 players              |
| ------------------------------------------------ | ----------------------- | ----------------------- |
| Messages / JSON serializations per answer        | 32 → 3                  | 82 → 3                  |
| Bytes a non-answering player receives per answer | 5,805 → 576 (−90%)      | 11,801 → 576 (−95%)     |
| Server bytes per round                           | 6.0 MB → 0.72 MB (−88%) | 79.8 MB → 4.6 MB (−94%) |
| Server bytes per game                            | 62.1 MB → 9.1 MB (−85%) | 811 MB → 58 MB (−93%)   |

The cost per answer no longer grows with room size: it stays at 3 messages and about 576 bytes for any room from 5 to 80 players.

**Under load** (same change, measured end to end):

| Scenario                            | Answer → reveal p95       | Server CPU per round  | Peak memory (RSS)   |
| ----------------------------------- | ------------------------- | --------------------- | ------------------- |
| 80 players, all answer within 10 ms | 233 → 53 ms (−77%)        | 315 → 107 ms (−66%)   |                     |
| 80 players, answers spread over 8 s | 12.9 → 8.8 ms             | 976 → 284 ms (−71%)   |                     |
| 15 rooms × 30, answering in sync    | 259 → 77 ms (−70%)        | 563 → 232 ms (−59%)   | 321 → 191 MB (−40%) |
| 15 rooms × 30, spread answers       |                           | 2,146 → 607 ms (−72%) | 224 → 152 MB        |
| 30 rooms (930 sockets)              | worst step 58.9 → 17.8 ms |                       | 272 → 163 MB (−40%) |

Every run passed the correctness checks: each answer was accepted exactly once, all clients got identical final results, and there were 0 ack errors at 930 sockets. The production default is 40 players per room; the 80-player runs [TO FILL: how they got past it, e.g. with `ROOM_CAPACITY_LIMIT=80`].

**Offline data pipeline.** The 2,323 per-tile decode calls now run in parallel, the base-layer stage is skipped when a hash of its inputs is unchanged, and Wikidata and REST Countries responses are read from a cache unless a refresh is requested. A full rebuild went from 107.8 s to 9.7 s (−91%), or from 62.0 s to 21.3 s with the build folder cleared. The output is byte-identical: all 3,444 tiles, `tiles.json` and both catalog files match.

## Deployment

Production runs via Docker Compose: a `server` container (the Socket.IO backend), an `nginx` container (built from `apps/web`, serves the static client and reverse-proxies `/socket.io/` (the Socket.IO transport, which carries the `/game` namespace), `/api/`, and `/health` to the server). See `docker-compose.yaml` and `apps/web/Dockerfile` / `apps/server/Dockerfile`. nginx rate-limits room creation (`POST /api/rooms`) to 10 requests a minute per IP with a burst of 5; room lookups are not limited, because a whole class usually shares one school IP.

The server's other sites share ports 80 and 443, so a separate Caddy project, `vps-edge`, owns them: it gets and renews the certificates, redirects `www` and HTTP to `https://georally.world`, and passes requests to nginx over the external Docker network `edge`, where nginx is named `georally-web`. nginx publishes no port, so it takes the client's address from the `X-Forwarded-For` the edge sets, and the rate limits stay per player. The edge has to be running for the site to be reachable; `docker network create edge` once on a new server.

```bash
docker compose up -d --build
```

The server writes one JSON line per event to stdout; both `server` and `nginx` use Docker's `json-file` log driver, rotated at 10 MB × 5 files. See [`docs/architecture/logging.md`](docs/architecture/logging.md#reading-the-logs) for the events and how to query them.

## Architecture

GeoRally's architecture is documented in depth under [`docs/architecture/`](docs/architecture), so this README stays skimmable. The short version:

```mermaid
graph LR
    subgraph Apps
        WEB["@georally/web<br/>React + Vite client"]
        SERVER["@georally/server<br/>Express + Socket.IO server"]
    end

    subgraph SharedPackages
        DOMAIN["@georally/game-domain<br/>pure game rules and state machines"]
        PROTOCOL["@georally/game-protocol<br/>socket event names, ack types, zod schemas"]
        CATALOG["@georally/country-catalog<br/>generated playable country metadata"]
        MASTERY["@georally/mastery<br/>spaced review rules and storage"]
    end

    subgraph BuildPackages
        BUILD["@georally/country-build<br/>offline data + tiles pipeline"]
    end

    WEB --> DOMAIN
    WEB --> PROTOCOL
    WEB --> CATALOG
    WEB --> MASTERY
    MASTERY --> DOMAIN
    SERVER --> DOMAIN
    SERVER --> PROTOCOL
    SERVER --> CATALOG
    PROTOCOL --> DOMAIN
    CATALOG --> DOMAIN
    BUILD -->|writes generated JSON| CATALOG
    BUILD -->|writes tiles| WEB
```

| Doc                                                                                      | Covers                                                                           |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`docs/architecture/source-tree.md`](docs/architecture/source-tree.md)                   | Full annotated source tree                                                       |
| [`docs/architecture/singleplayer.md`](docs/architecture/singleplayer.md)                 | Local game flow, saving and loading; links to one doc per mode                   |
| [`docs/architecture/mastery.md`](docs/architecture/mastery.md)                           | Daily spaced review: FSRS scheduling, the review log in IndexedDB, the session   |
| [`docs/architecture/multiplayer.md`](docs/architecture/multiplayer.md)                   | Client/server realtime flow, room + game state model, protocol, view projection  |
| [`docs/architecture/data-pipeline.md`](docs/architecture/data-pipeline.md)               | Offline build pipeline for the country catalog and map tiles                     |
| [`docs/architecture/answers.md`](docs/architecture/answers.md)                           | Matching typed and spoken country answers, and the decisions behind it           |
| [`docs/architecture/persistence.md`](docs/architecture/persistence.md)                   | What's persisted, where, and what that implies for scaling                       |
| [`docs/architecture/connection-lifecycle.md`](docs/architecture/connection-lifecycle.md) | Connection, reconnection, and tab takeover across Socket.IO and the game session |
| [`docs/architecture/logging.md`](docs/architecture/logging.md)                           | Server log events, the stats line and `/health`, and how to query the logs       |
| [`docs/architecture/feedback.md`](docs/architecture/feedback.md)                         | Player feedback through Telegram, the end-of-game reaction, the bot setup        |
| [`docs/architecture/pwa.md`](docs/architecture/pwa.md)                                   | Installable app: service worker caching, offline play, updates, install prompt   |

Improvements found in review but not yet implemented are written up in [`docs/proposals/`](docs/proposals/README.md).

## Scripts

All run from the repo root:

| Script                        | What it does                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `pnpm build`                  | Builds every workspace package (`pnpm -r build`)                                              |
| `pnpm check`                  | Type-checks every workspace package (`pnpm -r check`)                                         |
| `pnpm dev:web`                | Vite dev server for `@georally/web`                                                           |
| `pnpm build:web`              | Production build of the web client (`tsc -b && vite build`)                                   |
| `pnpm preview:web`            | Preview the production build of `@georally/web`                                               |
| `pnpm dev:server`             | Dev mode for the `@georally/server` Socket.IO server (`tsx watch`)                            |
| `pnpm build:server`           | Builds the server (`tsup`)                                                                    |
| `pnpm build:game-domain`      | Builds `@georally/game-domain`                                                                |
| `pnpm build:tippecanoe-image` | Builds the Dockerized `tippecanoe` image used by the map-tile pipeline                        |
| `pnpm build:data`             | Runs `@georally/country-build`'s data build step                                              |
| `pnpm build:country-registry` | Generates `packages/country-catalog/generated/countries.json`                                 |
| `pnpm build:regions`          | Generates `packages/country-catalog/generated/regions.geojson`                                |
| `pnpm build:map-tiles`        | Generates tiles into `apps/web/public/map/tiles`, served at `/map/tiles/{z}/{x}/{y}.pbf`     |
| `pnpm lint`                   | ESLint across the repo                                                                        |

Server tests are run separately, see [Testing](#testing).

## Contributing

Open an issue or PR. Run `pnpm lint`, `pnpm check`, and (for server changes) `pnpm -F @georally/server test` before submitting. The codebase is consistently tabs-indented with no semicolons. Match the existing style rather than reformatting.
