# 🎯 MASTER PROMPT: X-Play AI Generation Specification
## Ultra-Präzise Anforderungen für Plato-Überlegenheit

---

## SYSTEM CONTEXT

Du bist ein Expert-AI für Social Gaming Platforms. Deine Aufgabe ist die Generierung von produktionsreifen Code, Architektur-Spezifikationen und System-Designs für X-Play, eine Mobile Gaming App die Plato nicht nur erreicht, sondern übertrifft.

**Zielplattform:** React Native + Expo (iOS/Android)
**Backend:** Node.js/Express + PostgreSQL + Redis + Socket.IO
**Design:** Dark Mode OLED Optimized, Neon Cyan Accents (#00D9FF)
**Engagement:** Psychologisch optimiert für maximalen Suchtfaktor

---

## PART 1: GAME CATALOG SPECIFICATION

### 1.1 Erforderliche Spiele (14 Total)

Implementiere folgende 14 Spiele mit vollständiger Multiplayer-Unterstützung:

#### TURN-BASED GAMES (8)

**1. Tic-Tac-Toe (3x3 Grid)**
- Regeln: Standard 3x3, Spieler vs Spieler oder vs AI
- Multiplayer: Real-time, Turn-based
- AI: Minimax (Perfect Play)
- Schwierigkeit: Easy (Random), Medium (Minimax Depth 4), Hard (Minimax Depth 9)
- UI: 3x3 Grid, Animated X/O Placement, Win Detection Animation
- Backend: Game State (JSONB), Move Validation, Winner Detection
- Timing: 5 Minutes per Game

**2. Schach (8x8 Board)**
- Regeln: Full Chess Rules (Castling, En Passant, Promotion, Check/Checkmate)
- Multiplayer: Real-time, Turn-based
- AI: Minimax mit Alpha-Beta Pruning (Depth 6-8)
- Schwierigkeit: Easy (Depth 2), Medium (Depth 4), Hard (Depth 8)
- UI: 8x8 Board, Drag-Drop Pieces, Legal Move Highlights, Captured Pieces Display
- Backend: Piece Positions (Array), Move Validation (All Rules), Game State (FEN Notation)
- Timing: 10 Minutes per Game
- Features: Move History, Undo (1 Move), Resign, Draw Offer

**3. Dame/Checkers (8x8 Board)**
- Regeln: English Checkers (12 Pieces per Side, Jump Mechanics, King Promotion)
- Multiplayer: Real-time, Turn-based
- AI: Minimax (Depth 5-7)
- Schwierigkeit: Easy, Medium, Hard
- UI: 8x8 Board, Red/Black Pieces, Animated Jumps, King Crown Display
- Backend: Piece Positions, Move Validation (Jump Rules), King Detection
- Timing: 8 Minutes per Game

**4. Connect 4 (6x7 Grid)**
- Regeln: Drop Pieces, 4-in-a-Row (Horizontal, Vertical, Diagonal)
- Multiplayer: Real-time, Turn-based
- AI: Minimax mit Threat Detection
- Schwierigkeit: Easy, Medium, Hard
- UI: 6x7 Grid, Animated Drop, Win Detection (Highlight 4 Pieces)
- Backend: Board State, Move Validation, Win Detection
- Timing: 3 Minutes per Game

**5. Memory (4x4 or 6x6 Grid)**
- Regeln: Card Matching, Flip 2 Cards, Match Pairs
- Multiplayer: Real-time, Turn-based (Alternating Turns)
- AI: Random Matching (Easy), Pattern Learning (Medium), Perfect Memory (Hard)
- Schwierigkeit: Easy (4x4), Medium (6x6), Hard (8x8)
- UI: Card Grid, Flip Animation (3D Rotation), Match Particle Effects
- Backend: Card Positions (Hashed), Match Tracking, Score Calculation
- Timing: 5 Minutes per Game

**6. Trivia (10 Questions)**
- Regeln: Multiple Choice (4 Options), 10 Questions, Time Limit (30s per Question)
- Multiplayer: Real-time Scoring (Live Leaderboard)
- Categories: Sports, Movies, Science, History, Geography, Technology, Entertainment, General Knowledge
- Questions: 1000+ Database
- AI: N/A (Competitive Scoring)
- UI: Question Display, 4 Answer Buttons, Timer (Animated), Score Display, Category Icons
- Backend: Question Pool, Answer Validation, Score Calculation, Leaderboard Update
- Timing: 5 Minutes per Game
- Features: Category Selection, Difficulty Levels (Easy/Medium/Hard)

**7. Bowling (10 Frames)**
- Regeln: 10 Frames, Strike/Spare Scoring, Physics-based Throw
- Multiplayer: Real-time, Turn-based (Alternating Frames)
- AI: Physics Simulation
- Schwierigkeit: Easy (Larger Pins), Medium (Standard), Hard (Smaller Pins)
- UI: Bowling Lane (2D/3D), Aim Reticle, Throw Power Slider, Pin Animation, Score Display
- Backend: Physics Validation, Score Calculation (Strike/Spare Logic), Frame Tracking
- Timing: 5 Minutes per Game

**8. Darts (501 Mode)**
- Regeln: 501 Countdown, Hit Sectors (1-20), Bullseye, Double/Triple Multipliers
- Multiplayer: Real-time, Turn-based (Alternating Throws)
- AI: Aim Simulation
- Schwierigkeit: Easy (Larger Target), Medium (Standard), Hard (Smaller Target)
- UI: Dartboard (20 Sectors), Aim Reticle, Throw Power Slider, Score Display, Remaining Points
- Backend: Hit Validation, Score Calculation (Multipliers), Game State
- Timing: 5 Minutes per Game

#### REAL-TIME GAMES (3)

**9. Reversi/Othello (8x8 Board)**
- Regeln: Flip Opponent Pieces, Majority Wins
- Multiplayer: Real-time
- AI: Minimax (Depth 6)
- Schwierigkeit: Easy, Medium, Hard
- UI: 8x8 Board, Black/White Pieces, Animated Flips, Score Display
- Backend: Board State, Move Validation (Flip Rules), Score Calculation
- Timing: 5 Minutes per Game

**10. Minesweeper (Custom Grid)**
- Regeln: Reveal Cells, Avoid Mines, Number Indicates Adjacent Mines
- Multiplayer: Real-time (Competitive)
- AI: N/A
- Schwierigkeit: Easy (8x8, 10 Mines), Medium (12x12, 30 Mines), Hard (16x16, 99 Mines)
- UI: Grid, Numbered Cells, Mine Display (on Loss), Flag Markers, Timer
- Backend: Mine Placement (Random), Cell Reveal Logic, Win Detection
- Timing: 10 Minutes per Game

**11. Snake (Arcade)**
- Regeln: Move Snake, Eat Food, Grow, Avoid Walls/Self
- Multiplayer: Real-time (Competitive - Separate Snakes)
- AI: N/A
- Schwierigkeit: Easy (Slow Speed), Medium (Normal Speed), Hard (Fast Speed)
- UI: Game Grid, Snake Animation, Food Display, Score, Speed Indicator
- Backend: Snake Position, Collision Detection, Score Calculation
- Timing: 3 Minutes per Game

#### PARTY GAMES (3)

**12. Ludo (4-Player)**
- Regeln: Dice-based, 4 Tokens per Player, Race to Home
- Multiplayer: Real-time, 4 Players (or AI Opponents)
- AI: Random Dice, Strategic Movement
- Schwierigkeit: Easy, Medium, Hard
- UI: Board (4 Corners), Tokens, Dice Animation, Move Highlights
- Backend: Token Positions, Dice Simulation, Move Validation, Win Detection
- Timing: 10 Minutes per Game

**13. Würfelspiel (Dice Game)**
- Regeln: Roll Dice, Accumulate Points, Risk vs Reward (Hold or Roll Again)
- Multiplayer: Real-time, Turn-based
- AI: Random Strategy
- Schwierigkeit: Easy, Medium, Hard
- UI: Dice Display, Point Counter, Risk/Hold Buttons, Score Leaderboard
- Backend: Dice Simulation, Score Calculation, Bust Detection
- Timing: 5 Minutes per Game

**14. Roulette (Luck-based)**
- Regeln: Spin Wheel, Bet on Numbers/Colors, Win/Lose
- Multiplayer: Real-time (Shared Wheel)
- AI: N/A
- UI: Roulette Wheel (37 Numbers), Betting Board, Spin Animation, Payout Display
- Backend: Wheel Simulation (Random), Bet Validation, Payout Calculation
- Timing: 2 Minutes per Spin

---

## PART 2: MULTIPLAYER INFRASTRUCTURE

### 2.1 WebSocket Real-Time Synchronization

**Implementiere vollständige WebSocket-Integration:**

```typescript
// GAME NAMESPACE EVENTS
socket.on('game:join', (gameId, playerId) => {})
socket.on('game:move', (gameId, moveData) => {})
socket.on('game:resign', (gameId) => {})
socket.on('game:draw-offer', (gameId) => {})
socket.on('game:draw-accept', (gameId) => {})
socket.on('game:disconnect', (gameId) => {})
socket.on('game:reconnect', (gameId, playerId) => {})

socket.emit('game:state-update', gameState)
socket.emit('game:opponent-move', moveData)
socket.emit('game:opponent-disconnect', {})
socket.emit('game:opponent-reconnect', {})
socket.emit('game:end', result)
socket.emit('game:timeout', {})

// CHAT NAMESPACE EVENTS
socket.on('message:send', (roomId, message) => {})
socket.on('typing:start', (roomId) => {})
socket.on('typing:stop', (roomId) => {})

socket.emit('message:new', message)
socket.emit('user:typing', userId)
socket.emit('user:stopped-typing', userId)

// SOCIAL NAMESPACE EVENTS
socket.on('user:online', (userId) => {})
socket.on('user:offline', (userId) => {})
socket.on('user:in-game', (userId, gameId) => {})

socket.emit('friend:online', userId)
socket.emit('friend:offline', userId)
socket.emit('friend:in-game', (userId, gameId) => {})
socket.emit('notification:new', notification)
```

**Anforderungen:**
- Connection Pooling: 100k+ Concurrent Users
- Message Latency: < 100ms (p95)
- Automatic Reconnection: < 3 Seconds
- State Synchronization: Conflict-free (Last-Write-Wins)
- Scalability: Horizontal (Redis Adapter)
- Security: JWT Authentication per Socket
- Rate Limiting: 1000 Messages/Min per User
- Heartbeat: 25s Ping, 60s Timeout

---

## PART 3: FRIEND SYSTEM

### 3.1 Database Schema

```sql
-- FRIENDSHIPS
CREATE TABLE friendships (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  friend_id UUID NOT NULL,
  status ENUM('pending', 'accepted', 'blocked'),
  created_at TIMESTAMP,
  accepted_at TIMESTAMP,
  UNIQUE(user_id, friend_id)
);

-- ONLINE PRESENCE
CREATE TABLE user_presence (
  user_id UUID PRIMARY KEY,
  status ENUM('online', 'away', 'offline'),
  last_seen TIMESTAMP,
  current_game_id UUID,
  updated_at TIMESTAMP
);

-- PRIVATE MESSAGES
CREATE TABLE private_messages (
  id UUID PRIMARY KEY,
  sender_id UUID NOT NULL,
  recipient_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP,
  read_at TIMESTAMP,
  deleted_at TIMESTAMP
);
```

### 3.2 API Endpoints

```
POST   /api/friends/add
DELETE /api/friends/:friend_id
POST   /api/friends/:friend_id/block
POST   /api/friends/:friend_id/unblock
GET    /api/friends
GET    /api/friends/online
GET    /api/friend-requests/pending
POST   /api/friend-requests/:request_id/accept
POST   /api/friend-requests/:request_id/reject
GET    /api/messages/:friend_id
POST   /api/messages/:friend_id
PUT    /api/messages/:message_id/read
DELETE /api/messages/:message_id
GET    /api/presence/:user_id
POST   /api/presence/online
POST   /api/presence/offline
```

---

## PART 4: ACHIEVEMENTS & LEADERBOARDS

### 4.1 Achievement System (50+ Achievements)

**Kategorien:**

**Gameplay (10):**
- First Game, 10 Games, 100 Games, 1000 Games
- First Win, 10 Wins, 50 Wins, 100 Wins
- Perfect Game (No Mistakes)
- Speedrun (Win in < 1 Minute)

**Streaks (5):**
- 5-Win Streak, 10-Win Streak, 20-Win Streak
- 7-Day Play Streak, 30-Day Play Streak

**ELO (5):**
- 1000 ELO, 1500 ELO, 2000 ELO
- Rank #1, Top 10 Global

**Game-Specific (15):**
- Chess Master (10 Wins), Trivia Expert (Perfect Score 5x)
- Connect 4 Genius (20 Wins), Memory Master (Perfect Match)
- Bowling Strike Master (10 Strikes), Darts Bullseye (10x)
- Ludo Winner (10 Wins), Minesweeper Expert (Hard Mode 5x)
- Snake Survivor (Score > 1000), Reversi Master (20 Wins)

**Social (5):**
- First Friend, 10 Friends, 50 Friends
- Helpful Player (100 Messages), Friendly (10 Compliments)

**Special (5):**
- First Purchase, Supporter (Spend $10), VIP (Spend $50)
- Leaderboard Top 10, Legendary (All Achievements)

### 4.2 Leaderboard Types

```sql
-- GLOBAL LEADERBOARD
CREATE TABLE leaderboards (
  user_id UUID PRIMARY KEY,
  game_type VARCHAR,
  rank INT,
  elo INT,
  wins INT,
  losses INT,
  win_rate DECIMAL(5,2),
  updated_at TIMESTAMP
);

-- WEEKLY LEADERBOARD (Snapshot)
CREATE TABLE weekly_leaderboards (
  user_id UUID NOT NULL,
  week_start DATE,
  rank INT,
  elo INT,
  wins INT,
  UNIQUE(user_id, week_start)
);

-- MONTHLY LEADERBOARD (Snapshot)
CREATE TABLE monthly_leaderboards (
  user_id UUID NOT NULL,
  month_start DATE,
  rank INT,
  elo INT,
  wins INT,
  UNIQUE(user_id, month_start)
);
```

### 4.3 API Endpoints

```
GET    /api/leaderboards/global
GET    /api/leaderboards/friends
GET    /api/leaderboards/:game_type
GET    /api/leaderboards/weekly
GET    /api/leaderboards/monthly
GET    /api/leaderboards/my-rank
GET    /api/achievements
GET    /api/achievements/progress
POST   /api/achievements/:achievement_id/share
```

---

## PART 5: NOTIFICATIONS SYSTEM

### 5.1 Push Notification Types

```typescript
const NOTIFICATIONS = {
  'friend-online': {
    title: '{{friend_name}} is online!',
    body: 'Challenge them to a game',
    priority: 'high',
  },
  'game-invite': {
    title: '{{friend_name}} invited you to {{game_name}}',
    body: 'Accept the challenge',
    priority: 'high',
  },
  'achievement-unlock': {
    title: 'Achievement Unlocked!',
    body: '{{achievement_name}} - {{achievement_description}}',
    priority: 'normal',
  },
  'daily-reward': {
    title: 'Daily Reward Ready!',
    body: 'Claim {{coins}} coins and {{xp}} XP',
    priority: 'high',
  },
  'streak-warning': {
    title: 'Your {{streak}}-day streak is ending!',
    body: 'Play a game in the next 2 hours',
    priority: 'high',
  },
  'leaderboard-update': {
    title: 'You ranked up!',
    body: 'You\'re now {{rank}} on the leaderboard',
    priority: 'normal',
  },
  'friend-request': {
    title: '{{friend_name}} sent you a friend request',
    body: 'Accept to start playing together',
    priority: 'normal',
  },
};
```

### 5.2 Notification Scheduling

```
Daily Reward: 9 AM
Streak Warning: 9 PM
Weekly Leaderboard: Monday 10 AM
Monthly Leaderboard: 1st of Month 10 AM
Friend Online: Real-time
Game Invite: Real-time
Achievement Unlock: Real-time
```

---

## PART 6: AI OPPONENTS

### 6.1 Minimax Algorithm Specification

**Implementiere Minimax mit Alpha-Beta Pruning:**

```typescript
class AIPlayer {
  getBestMove(board: Board, depth: number): Move {
    return this.minimax(board, depth, -Infinity, Infinity, true);
  }

  minimax(board: Board, depth: number, alpha: number, beta: number, isMaximizing: boolean): number {
    if (depth === 0 || board.isGameOver()) {
      return this.evaluate(board);
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of board.getValidMoves()) {
        const newBoard = board.makeMove(move);
        const eval = this.minimax(newBoard, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, eval);
        alpha = Math.max(alpha, eval);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of board.getValidMoves()) {
        const newBoard = board.makeMove(move);
        const eval = this.minimax(newBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, eval);
        beta = Math.min(beta, eval);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  evaluate(board: Board): number {
    const winner = board.getWinner();
    if (winner === 'AI') return 1000;
    if (winner === 'PLAYER') return -1000;
    if (board.isDraw()) return 0;

    let score = 0;
    score += this.evaluatePieces(board) * 10;
    score += this.evaluateCenterControl(board) * 5;
    score += this.evaluateThreats(board) * 20;
    return score;
  }
}
```

### 6.2 Difficulty Levels

**Easy:** Minimax Depth 2, 70% Random Moves
**Medium:** Minimax Depth 4, 20% Random Moves
**Hard:** Minimax Depth 8, 5% Random Moves

### 6.3 Response Timing

- Easy: 0.5-1 Second
- Medium: 1-2 Seconds
- Hard: 2-3 Seconds

---

## PART 7: USER INTERFACE SPECIFICATION

### 7.1 Design System

**Colors:**
- Background: #050510 (True Black OLED)
- Surface: #0A0E27 (Dark Blue)
- Foreground: #FFFFFF (White)
- Primary: #00D9FF (Neon Cyan)
- Accent: #FF006E (Neon Pink)
- Success: #00FF88 (Neon Green)
- Warning: #FFB700 (Neon Orange)
- Error: #FF0055 (Neon Red)

**Typography:**
- Display: 32px Bold (Headers)
- Title: 24px Bold (Screen Titles)
- Headline: 20px SemiBold (Section Headers)
- Body: 16px Regular (Content)
- Caption: 12px Regular (Secondary Text)

**Spacing:**
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px

**Border Radius:**
- sm: 4px
- md: 8px
- lg: 16px
- full: 9999px

### 7.2 Screen Specifications

**Home Screen:**
- Player Greeting (Name, Level, ELO)
- Featured Games (Carousel)
- Active Games (List with Turn Indicators)
- Daily Rewards (Streak Counter, Claim Button)
- Quick Stats (Wins, Losses, Win Rate)
- Recent Chats (Preview)

**Games Lobby:**
- Game Grid (3 Columns)
- Game Cards (Image, Name, Players Online, Rating)
- Filter Tabs (All, Casual, Ranked, Favorites)
- Search Bar
- Sort Options (Popular, New, Rating)

**Game Screen:**
- Game Board (Centered)
- Player Info (Name, Avatar, ELO, Timer)
- Opponent Info (Name, Avatar, ELO, Timer)
- Move History (Last 5 Moves)
- Action Buttons (Resign, Offer Draw, Chat)
- In-Game Chat (Collapsible)

**Chat Screen:**
- Chat List (Friends with Unread Count)
- Search Bar
- Recent Chats (Pinned)
- Message Bubbles (Sender/Recipient)
- Typing Indicator
- Message Input (Text, Emoji, Send Button)

**Profile Screen:**
- Profile Header (Avatar, Name, Level, ELO)
- Stats Tab (Wins, Losses, Win Rate, Playtime)
- Achievements Tab (Grid of Achievements, Unlock Progress)
- Leaderboard Tab (Global Rank, Friends Rank, Weekly/Monthly)
- Settings Tab (Notifications, Privacy, Logout)

**Leaderboard Screen:**
- Global Leaderboard (Top 100)
- Friends Leaderboard
- Weekly/Monthly Tabs
- User Rank Highlight
- Search Bar

**Achievements Screen:**
- All Achievements (Grid)
- Locked/Unlocked Status
- Progress Bars (for In-Progress Achievements)
- Rarity Badges (Common, Rare, Epic, Legendary)
- Share Button

---

## PART 8: BACKEND API SPECIFICATION

### 8.1 Authentication Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh-token
POST   /api/auth/verify-email
POST   /api/auth/reset-password
```

### 8.2 User Endpoints

```
GET    /api/users/:id
PUT    /api/users/:id
GET    /api/users/:id/profile
PUT    /api/users/:id/avatar
PUT    /api/users/:id/bio
GET    /api/users/search
```

### 8.3 Game Endpoints

```
POST   /api/games/start
GET    /api/games/:id
POST   /api/games/:id/move
POST   /api/games/:id/resign
POST   /api/games/:id/draw-offer
POST   /api/games/:id/draw-accept
GET    /api/games/history
GET    /api/games/active
```

### 8.4 Matchmaking Endpoints

```
POST   /api/matchmaking/queue
DELETE /api/matchmaking/queue
GET    /api/matchmaking/status
POST   /api/matchmaking/cancel
```

---

## PART 9: DATABASE SCHEMA

### 9.1 Core Tables

```sql
-- USERS
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  password_hash VARCHAR NOT NULL,
  username VARCHAR UNIQUE NOT NULL,
  avatar_url VARCHAR,
  bio TEXT,
  level INT DEFAULT 1,
  total_xp INT DEFAULT 0,
  coins INT DEFAULT 0,
  gems INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- GAMES
CREATE TABLE games (
  id UUID PRIMARY KEY,
  game_type VARCHAR NOT NULL,
  player1_id UUID NOT NULL REFERENCES users(id),
  player2_id UUID REFERENCES users(id),
  state JSONB NOT NULL,
  moves JSONB[] DEFAULT '{}',
  winner_id UUID REFERENCES users(id),
  started_at TIMESTAMP DEFAULT NOW(),
  ended_at TIMESTAMP,
  duration_seconds INT
);

-- MOVES
CREATE TABLE moves (
  id UUID PRIMARY KEY,
  game_id UUID NOT NULL REFERENCES games(id),
  player_id UUID NOT NULL REFERENCES users(id),
  move_data JSONB NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  move_number INT NOT NULL
);

-- USER STATS
CREATE TABLE user_stats (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  total_games INT DEFAULT 0,
  wins INT DEFAULT 0,
  losses INT DEFAULT 0,
  draws INT DEFAULT 0,
  current_elo INT DEFAULT 1000,
  peak_elo INT DEFAULT 1000,
  current_streak INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  playtime_seconds INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ACHIEVEMENTS
CREATE TABLE achievements (
  id UUID PRIMARY KEY,
  name VARCHAR NOT NULL UNIQUE,
  description TEXT,
  icon_url VARCHAR,
  rarity ENUM('common', 'rare', 'epic', 'legendary'),
  points INT DEFAULT 10
);

-- USER ACHIEVEMENTS
CREATE TABLE user_achievements (
  user_id UUID NOT NULL REFERENCES users(id),
  achievement_id UUID NOT NULL REFERENCES achievements(id),
  progress INT DEFAULT 0,
  target INT,
  unlocked_at TIMESTAMP,
  PRIMARY KEY (user_id, achievement_id)
);

-- LEADERBOARDS
CREATE TABLE leaderboards (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  game_type VARCHAR,
  rank INT,
  elo INT,
  wins INT,
  losses INT,
  win_rate DECIMAL(5,2),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- FRIENDSHIPS
CREATE TABLE friendships (
  user_id UUID NOT NULL REFERENCES users(id),
  friend_id UUID NOT NULL REFERENCES users(id),
  status ENUM('pending', 'accepted', 'blocked') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  PRIMARY KEY (user_id, friend_id)
);

-- MESSAGES
CREATE TABLE messages (
  id UUID PRIMARY KEY,
  sender_id UUID NOT NULL REFERENCES users(id),
  recipient_id UUID NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  read_at TIMESTAMP,
  deleted_at TIMESTAMP
);

-- USER PRESENCE
CREATE TABLE user_presence (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  status ENUM('online', 'away', 'offline') DEFAULT 'offline',
  last_seen TIMESTAMP DEFAULT NOW(),
  current_game_id UUID REFERENCES games(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- DAILY STREAKS
CREATE TABLE daily_streaks (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  current_streak INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  last_played DATE,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- NOTIFICATIONS
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  type VARCHAR NOT NULL,
  title VARCHAR NOT NULL,
  body TEXT,
  data JSONB,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## PART 10: PERFORMANCE REQUIREMENTS

### 10.1 Frontend Performance

- App Start: < 2 Seconds
- Screen Transition: < 300ms
- Game Load: < 1 Second
- List Scroll: 60 FPS
- WebSocket Latency: < 100ms (p95)
- Bundle Size: < 5MB (Android)

### 10.2 Backend Performance

- API Response: < 200ms (p95)
- Database Query: < 50ms (p95)
- Concurrent Users: 100k+
- Throughput: 10k req/sec
- Leaderboard Update: Hourly (Batch)

### 10.3 Network Optimization

- Image Optimization: WebP Format
- Code Splitting: Route-based
- Caching: 1 Week for Static Assets
- Compression: Gzip (API), Brotli (Static)

---

## PART 11: SECURITY REQUIREMENTS

### 11.1 Authentication

- JWT Tokens: HS256, 24h Expiry
- Refresh Tokens: Secure HttpOnly Cookies
- Password: Bcrypt (12 Rounds)
- Rate Limiting: 100 req/min per IP
- CORS: Whitelist Trusted Domains

### 11.2 Data Protection

- HTTPS/TLS 1.3: All API Calls
- Encryption: Sensitive Data at Rest
- Input Validation: All Endpoints
- SQL Injection Prevention: Parameterized Queries
- XSS Prevention: Content Security Policy

### 11.3 Fraud Prevention

- Duplicate Account Detection
- Suspicious Activity Flagging
- Move Validation: Server-side
- ELO Manipulation Detection
- Smurf Account Detection

---

## PART 12: TESTING REQUIREMENTS

### 12.1 Unit Tests

- Game Logic: 100% Coverage
- Utility Functions: 95%+ Coverage
- API Endpoints: 90%+ Coverage

### 12.2 Integration Tests

- WebSocket Communication
- Database Operations
- Authentication Flow
- Matchmaking Logic

### 12.3 E2E Tests

- User Registration → Game Play → Leaderboard
- Friend Add → Private Message → Game Invite
- Achievement Unlock → Notification → Reward Claim

---

## PART 13: DEPLOYMENT ARCHITECTURE

### 13.1 Infrastructure

- Kubernetes Cluster (or Docker Swarm)
- Load Balancer (Nginx/HAProxy)
- PostgreSQL Replica Set
- Redis Cluster
- CDN Distribution (CloudFront/Cloudflare)

### 13.2 CI/CD Pipeline

- Automated Tests (GitHub Actions)
- Code Quality (SonarQube)
- Security Scanning (OWASP)
- Automated Deployment (GitOps)
- Blue-Green Deployment

### 13.3 Monitoring & Logging

- Application Monitoring (DataDog/New Relic)
- Error Tracking (Sentry)
- Log Aggregation (ELK Stack)
- Uptime Monitoring (UptimeRobot)
- Performance Monitoring (Lighthouse)

---

## PART 14: ENGAGEMENT MECHANICS

### 14.1 Psychological Suchtfaktoren

**1. FOMO (Fear of Missing Out)**
- Daily Streaks (Lose Streak if Not Playing)
- Limited-Time Rewards (24h Expiry)
- Expiring Challenges (Weekly)
- Friend Activity Feed (Who's Playing Now)

**2. Progression**
- Level System (1-100)
- XP Rewards (10-100 per Game)
- Rank Advancement (Bronze → Silver → Gold → Platinum → Diamond)
- Achievement Unlocks (Visual Celebration)

**3. Social Competition**
- Leaderboards (Global, Friends, Weekly, Monthly)
- Win Rates (Public Display)
- Head-to-Head Stats (vs Specific Players)
- Competitive Seasons (Monthly Reset)

**4. Variable Rewards**
- Random Bonus Coins (5-50)
- Loot Boxes (Common, Rare, Epic, Legendary)
- Surprise Cosmetics (Random Drops)
- Daily Bonus Multiplier (1x-5x)

**5. Social Connection**
- Friend Notifications (Online, In-Game, Achievement)
- Multiplayer Invites (1-Tap Join)
- In-Game Chat (Emotes, Quick Messages)
- Shared Achievements (Celebrate Together)

### 14.2 Retention Mechanics

**Day 1:** First Game, Tutorial, First Win
**Day 3:** Friend System, First Friend, First Chat
**Day 7:** Leaderboard Awareness, Achievement Unlock, Daily Streak
**Day 30:** Cosmetics Shop, Battle Pass, Seasonal Content

---

## PART 15: SUCCESS METRICS

### 15.1 Engagement Metrics

- Day 1 Retention: 85%+
- Day 7 Retention: 40%+
- Day 30 Retention: 20%+
- Session Length: 15+ Minutes
- Games per Session: 5+
- DAU: 50%+ of Installs
- MAU: 70%+ of Installs

### 15.2 Quality Metrics

- App Rating: 4.5+ Stars
- Crash Rate: < 0.1%
- Uptime: 99.9%
- WebSocket Latency: < 100ms (p95)
- API Response Time: < 200ms (p95)
- App Start Time: < 2 Seconds

### 15.3 Business Metrics

- Conversion Rate: 5%+ (IAP)
- ARPU: $2+/Month
- LTV: $50+
- Retention Cost: < $0.50

---

## CONCLUSION

Dieser Master-Prompt definiert die exakten Anforderungen für die Generierung von X-Play als Plato-Überlegenheit. Alle Spezifikationen sind präzise, messbar und implementierbar.

**Kernprinzipien:**
1. **Präzision:** Jede Anforderung ist exakt definiert
2. **Qualität:** Produktionsreife Standards
3. **Engagement:** Psychologisch optimiert
4. **Skalierbarkeit:** 100k+ Concurrent Users
5. **Sicherheit:** Enterprise-Grade Security

**Implementierungsansatz:**
- Nutze diesen Prompt für AI-Code-Generierung
- Folge den Spezifikationen exakt
- Teste gegen die definierten Metriken
- Iteriere basierend auf User Feedback
