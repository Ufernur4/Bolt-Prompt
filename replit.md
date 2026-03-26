# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.

### `artifacts/3d-game` (`@workspace/3d-game`)

X-Play — a Plato-style gaming platform with 14 mini-games, built with React + Vite, Three.js for 3D games, HTML/CSS for 2D games.

- **Sound System** (`src/lib/sounds.ts`): Web Audio API synthesized SFX — no external files. Centralized `SFX` object with tap, click, move, place, capture, flip, match, correct, wrong, roll, throw, hit, strike, spin, tick, win, lose, streak, achievement, eat, reveal, flag, explosion, coinWin, coinLose. Mute toggle persisted in localStorage (`xplay-muted`).
- **Engagement Design**: Confetti canvas animation on wins (`src/components/Confetti.tsx`), GameOverModal with score count-up, shake-on-loss, trophy/sad emoji, Play Again/Lobby buttons (`src/components/GameOverModal.tsx`). Streak glow animation for trivia 3x+ streaks.
- **OLED Color Palette**: Background `#050210`, neon cyan accent `#00D9FF`, gradient header glow. All games and lobby use this palette.
- **Lobby**: OLED dark theme (#050210), compact grid tiles (3 cols mobile, 4 cols desktop), category filters (All, Board, Sport, Party, Puzzle, Arcade). "X-Play" branding with cyan accents. Global mute toggle in header (Volume2/VolumeX icons). Tap sounds on all buttons.
- **AI System**: All board game AIs use minimax with alpha-beta pruning. Configurable difficulty (Easy/Medium/Hard) controls search depth. Chess uses piece-square tables for positional evaluation. Reversi uses corner/edge position weights. Checkers supports multi-jump sequences. All AI games show an animated "AI thinking..." spinner during computation.
- **Settings System**: Every game has a ⚙️ gear icon that opens a settings modal with game-specific options (difficulty, grid size, game mode, speed, etc.).
- **Games** (14 total, matching user spec):
  - **Tic Tac Toe** (Board) — 3D X/O vs AI (minimax, 3 difficulty levels, 3×3/4×4/5×5 grid sizes). Touch: tap cells.
  - **Chess** (Board) — 2D chess with all rules, unicode pieces, AI with minimax+alpha-beta+PST (depth 2/3/4), 3 difficulty levels (Easy/Medium/Hard). Touch: tap to select/move.
  - **Checkers** (Board) — 3D checkers vs AI with minimax (multi-jump sequences + king positioning, depth 1-5), 3 difficulty levels. Touch: tap pieces/squares.
  - **Connect 4** (Board) — 3D disc-drop vs AI with minimax alpha-beta (threat detection, center preference, depth 2-6), 3 difficulty levels. Touch: tap columns.
  - **Memory** (Party) — 3D card matching (4×4/6×6/8×8 grid sizes). Touch: tap cards.
  - **Trivia** (Party) — 10-question quiz, 15s timer, 20 questions pool, streak scoring.
  - **Bowling** (Sport) — aim slider + power bar, 10 frames, AI opponent scoring, lane width settings.
  - **Darts** (Sport) — 3D dartboard with crosshair, Classic/501/301 game modes vs AI. Touch: aim + tap to throw.
  - **Reversi** (Board) — 3D Othello vs AI with minimax (positional weighting matrix, mobility scoring, depth 1-5), proper pass-turn handling, 3 difficulty levels.
  - **Minesweeper** (Puzzle) — classic minesweeper, 3 difficulty levels. Touch: tap to reveal, right-click to flag.
  - **Snake** (Arcade) — 3D snake with growing tail, speed settings, wall-wrap toggle. Touch: DPad.
  - **Ludo** (Party) — 4-player (3 AI), dice rolling, token movement, captures.
  - **Würfelspiel** (Party) — dice roll-or-hold game with CSS tumbling dice animation, first to 100, AI opponent.
  - **Roulette** (Party) — spinning wheel with rAF-based smooth physics + ball animation, coin-based betting.
- **Touch Controls** (`src/components/game/TouchControls.tsx`): VirtualJoystick, DPad, ActionButton — auto-detect touch devices.
- **Game Settings** (`src/components/GameSettings.tsx`): Shared settings modal (gear icon) for per-game rules/difficulty. Used by Chess, Connect4, Checkers, Reversi. Supports select and toggle options with dark-themed UI.
- **AI Lifecycle**: All AI games use `useRef` timeout tracking + `mountedRef` pattern to prevent race conditions and state updates after unmount/restart.
- **Lazy Loading**: Each game is lazy-loaded via `React.lazy()` with `ErrorBoundary` for fast initial load.
- **Sidebar Navigation** (`src/components/AppSidebar.tsx`): Slide-in sidebar with hamburger trigger. Sections: Home, Rankings, Profile, Settings, Premium.
- **User System** (`src/stores/userStore.ts`): Guest access (auto-created), login/signup (localStorage-based), "stay logged in" toggle, premium badge, bonus code redemption (10 hardcoded codes).
- **Rankings/Leaderboard** (`src/pages/Rankings.tsx`): Top players per game and overall, user rank highlighted, win streaks, fake bot entries to fill leaderboard.
- **Profile** (`src/pages/Profile.tsx`): Stats (games played, wins, losses, win rate, favorite game, streak), 10 achievements, recent games list.
- **Settings** (`src/pages/Settings.tsx`): Premium toggle (placeholder UI), bonus code input, 10 dashboard layout presets.
- **Score Tracking** (`src/stores/gameStore.ts`): Game results saved to localStorage on each game exit (score, win/loss, date). Updates leaderboard and profile.
- **Dashboard Layouts** (`src/stores/settingsStore.ts`): 10 presets (default-grid, compact-grid, large-cards, list-view, two-col, four-col, icon-only, minimal, detailed, cozy) with different card styles.
- **Login** (`src/pages/Login.tsx`): Login/signup modal with "stay logged in" checkbox, localStorage-based auth.
