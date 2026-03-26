# Overview

This project is a pnpm workspace monorepo utilizing TypeScript, designed to build a Plato-style gaming platform called X-Play. The platform aims to offer a rich, engaging user experience with a variety of mini-games (2D and 3D), robust multiplayer capabilities, and extensive user customization.

The core components include an Express API server for backend services and a React-based frontend for the game client. Key features encompass a sophisticated sound system, immersive engagement designs, a distinctive OLED-inspired color palette, and a comprehensive user system with daily rewards, challenges, a cosmetics shop, and a battle pass. The platform also integrates an AI system for single-player games, real-time online multiplayer, and accessibility features.

The business vision is to create a highly addictive and social gaming hub with strong community features and monetization potential through cosmetics and battle passes.

# User Preferences

I want iterative development.
I prefer detailed explanations.
Ask before making major changes.
I want to be communicated with using simple language.
I like functional programming.

# System Architecture

## Monorepo Structure
The project is organized as a pnpm workspace monorepo, separating deployable applications (`artifacts/`) from shared libraries (`lib/`) and utility scripts (`scripts/`).

## Technology Stack
- **Monorepo Tool**: pnpm workspaces
- **Node.js**: Version 24
- **TypeScript**: Version 5.9
- **API Framework**: Express 5
- **Database**: PostgreSQL with Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API Codegen**: Orval (from OpenAPI spec)
- **Build Tool**: esbuild (for CJS bundles)
- **Frontend**: React + Vite, Three.js (for 3D games)

## TypeScript Configuration
The monorepo uses composite TypeScript projects. Each package extends a base `tsconfig.base.json` with `composite: true`. The root `tsconfig.json` manages project references, ensuring proper type-checking and build order across packages. `tsc --build` is used for type-checking and `.d.ts` file generation, while actual JavaScript bundling is handled by esbuild.

## Core Services
### API Server (`artifacts/api-server`)
An Express 5 server handling API requests. Routes are defined under `src/routes/` and leverage `@workspace/api-zod` for validation and `@workspace/db` for data persistence. It also hosts the WebSocket server for real-time multiplayer.

### Database Layer (`lib/db`)
Utilizes Drizzle ORM for PostgreSQL. It exports a Drizzle client instance and schema models. Migrations are managed via Drizzle Kit.

### API Specification & Codegen (`lib/api-spec`)
Manages the OpenAPI 3.1 specification (`openapi.yaml`) and Orval configuration. This package generates:
- React Query hooks and a fetch client into `lib/api-client-react`.
- Zod schemas into `lib/api-zod` for API request/response validation.

## Frontend Architecture (`artifacts/3d-game` - X-Play)
### UI/UX Design
- **Color Palette**: OLED-inspired dark theme (`#050210` background, `#00D9FF` accent) with neon glow effects.
- **Engagement Design**: Features like Confetti animations, `GameOverModal` with score count-up, shake-on-loss, XP/coin reward animations, win streak fire effects, and "Play Again" nudges.
- **Dashboard Themes**: Three selectable lobby themes (Cyberpunk Neon, Minimalist Clean, Dark Gaming) with animated backgrounds, persisted in localStorage.
- **Accessibility**: Colorblind modes (Protanopia, Deuteranopia, Tritanopia) via SVG `feColorMatrix` filters applied to UI wrappers, and adjustable font sizes. Critical consideration for not applying filters to `document.documentElement` or `body` to prevent issues with Canvas/WebGL rendering.
- **CSS 3D Effects**: Extensive use of CSS 3D transforms for game cards, shop items, and various animated UI elements.

### Game System
- **Game Structure**: 14 mini-games (e.g., Tic Tac Toe, Chess, Bowling, Minesweeper, Snake, Roulette), each lazy-loaded via `React.lazy()` with `ErrorBoundary`.
- **Sound System**: Web Audio API synthesized SFX with a centralized `SFX` object for various in-game events. Mute preference persisted locally.
- **AI System**: Minimax with alpha-beta pruning for all board games, configurable difficulty levels controlling search depth. Specific AI logic for Chess (piece-square tables), Reversi (positional weighting), and Checkers (multi-jump sequences).
- **Settings System**: Game-specific settings (difficulty, grid size, game mode, speed) accessible via a gear icon.
- **Controls**: Auto-detecting touch controls (VirtualJoystick, DPad, ActionButton) for mobile devices.

### Multiplayer and Social Features
- **Online Multiplayer**: Real-time WebSocket-based multiplayer for games like Tic Tac Toe and Connect 4. Features room creation/joining, live in-game chat, rematch system, and opponent disconnect detection.
- **Party Room**: Modal-based party system with unique room codes, live chat, and pass-and-play compatible games.
- **User System**: Guest access, localStorage-based login/signup, premium badge, bio field, and bonus code redemption.
- **Daily Rewards & Challenges**: 7-day login reward cycle and daily rotating challenges with progress tracking and claimable rewards.
- **Cosmetics Shop & Battle Pass**: Shop for avatars, badges, and emotes with rarity tiers. Seasonal Battle Pass with free and premium tiers, XP-based progression, and claimable rewards.
- **Ranking/Leaderboard**: Displays top players per game and overall, with user rank highlighting.

### Content & Analytics
- **Story Library & Player**: Text-based stories with categories, and a story player featuring Text-to-Speech (browser SpeechSynthesis API), word-by-word highlighting, and speed control.
- **Analytics Dashboard**: Personal stats (total games, win rate, recent form), win rate by game, and games played distribution.

## External Dependencies

- **PostgreSQL**: Relational database for persistent data storage.
- **Drizzle ORM**: TypeScript ORM for interacting with PostgreSQL.
- **Zod**: Schema declaration and validation library, used for API request/response validation.
- **Orval**: OpenAPI spec code generator for creating API clients and Zod schemas.
- **React**: Frontend UI library.
- **Vite**: Frontend build tool.
- **Three.js**: JavaScript 3D library for rendering 3D games.
- **Web Audio API**: Browser API for generating in-game sound effects.
- **Browser SpeechSynthesis API**: Browser API for Text-to-Speech functionality in the Story Player.
- **WebSocketServer**: Node.js WebSocket implementation for real-time multiplayer.