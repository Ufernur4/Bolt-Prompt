# 🔥 BRUTAL TECHNICAL SPECIFICATION
## X-Play: Exakte Anforderungen für Plato-Überlegenheit

---

## EXECUTIVE SUMMARY

Die Friendzone Games App (Lovable-Prototype) zeigt die **minimale Architektur** einer Social Gaming Plattform. X-Play muss diese nicht nur erreichen, sondern **übertreffen**. Dieser Report definiert die exakten technischen Anforderungen für Plato-Parity und darüber hinaus.

**KRITISCHE ERKENNTNISSE:**
- Friendzone = Web-basiert (React) → X-Play = Mobile-native (React Native) = **Vorteil**
- Friendzone = 14 Spiele → X-Play = 5 Spiele = **NACHTEIL: 9 Spiele fehlen**
- Friendzone = Multiplayer-First → X-Play = Noch nicht implementiert = **KRITISCHER BLOCKER**
- Friendzone = Social Features vorhanden → X-Play = UI only = **KRITISCHER BLOCKER**

---

## PART 1: GAME CATALOG SPECIFICATION

### 1.1 Friendzone Game Portfolio (14+ Spiele)

```
TURN-BASED GAMES (7):
1. Tic-Tac-Toe (3x3 Grid, Perfect Draw)
2. Schach (8x8 Board, Complex Rules)
3. Dame/Checkers (8x8 Board, Jump Mechanics)
4. Ludo (4 Players, Dice-based)
5. Memory (Card Matching)
6. Trivia (Q&A, Multiple Choice)
7. Bowling (Physics-based)

REAL-TIME GAMES (3):
8. Darts (Aim & Throw)
9. Vier Gewinnt (Connect 4)
10. Snake (Classic Arcade)

PARTY GAMES (4+):
11. Würfelspiel (Dice Game)
12. Roulette (Luck-based)
13. Blackjack (Card Game)
14. Poker (Card Game)
```

### 1.2 X-Play Current Portfolio (5 Spiele)

```
✅ Connect 4 (Implemented)
✅ Tic-Tac-Toe (Implemented)
✅ Checkers/Dame (Implemented)
✅ Reversi/Othello (Implemented)
✅ Minesweeper (Implemented)

❌ MISSING 9 GAMES:
- Schach (Complex, High-Value)
- Memory (Simple, High-Engagement)
- Trivia (Social, High-Retention)
- Bowling (Physics, Unique)
- Darts (Skill-based, Competitive)
- Ludo (Party, 4-Player)
- Snake (Arcade, Casual)
- Würfelspiel (Simple, Social)
- Roulette (Luck-based, Quick)
```

### 1.3 REQUIREMENT: Add 9 Games (Priority Order)

```
PRIORITY 1 (MUST-HAVE):
1. Schach
   - 8x8 Board, Full Rules (Castling, En Passant, Promotion)
   - Minimax AI (Depth 6-8)
   - Difficulty: Easy/Medium/Hard
   - Estimated Dev Time: 60 hours
   - Backend: Game State (JSONB), Move Validation
   - Frontend: Drag-Drop UI, Move Hints
   - Engagement: High (Skill-based)

2. Memory
   - 4x4 or 6x6 Grid, Card Matching
   - Simple AI (Random Matching)
   - Multiplayer: Turn-based
   - Estimated Dev Time: 20 hours
   - Backend: Card Positions (Hashed), Match Tracking
   - Frontend: Card Flip Animation, Particle Effects
   - Engagement: High (Casual, Quick)

3. Trivia
   - 10 Questions per Game, Multiple Choice
   - 5 Categories (Sports, Movies, Science, History, Geography)
   - 1000+ Questions Database
   - Multiplayer: Real-time Scoring
   - Estimated Dev Time: 40 hours
   - Backend: Question Pool, Score Calculation, Leaderboards
   - Frontend: Question Display, Timer (30s), Answer Animation
   - Engagement: Very High (Social, Competitive)

PRIORITY 2 (HIGH-VALUE):
4. Bowling
   - Physics Engine (Gravity, Friction, Collision)
   - 10 Frames, Strike/Spare Scoring
   - Multiplayer: Turn-based
   - Estimated Dev Time: 50 hours
   - Backend: Physics Validation, Score Calculation
   - Frontend: 3D Rendering (or 2D Physics), Aim UI
   - Engagement: High (Skill-based, Unique)

5. Darts
   - Dartboard (20 Sectors), Aim & Throw Mechanic
   - 501 Mode (Countdown from 501)
   - Multiplayer: Real-time
   - Estimated Dev Time: 35 hours
   - Backend: Hit Validation, Score Calculation
   - Frontend: Aim Reticle, Throw Animation
   - Engagement: High (Skill-based, Competitive)

PRIORITY 3 (NICE-TO-HAVE):
6. Ludo (4-Player)
7. Snake (Arcade)
8. Würfelspiel (Dice)
9. Roulette (Luck-based)
```

**TOTAL GAME DEVELOPMENT: 245 hours (~6 weeks with 1 developer)**

---

## PART 2: MULTIPLAYER INFRASTRUCTURE SPECIFICATION

### 2.1 WebSocket Architecture (CRITICAL)

**Current State:** Backend WebSocket Server defined, Frontend NOT connected

**Requirement:** Full Real-time Synchronization

```typescript
// BACKEND: Socket.IO Server (Node.js)
const io = require('socket.io')(server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
  pingInterval: 25000,
  pingTimeout: 60000,
  maxHttpBufferSize: 1e6,
});

// GAME NAMESPACE
io.of('/games').on('connection', (socket) => {
  // Game Events
  socket.on('game:join', (gameId, playerId) => {})
  socket.on('game:move', (gameId, moveData) => {})
  socket.on('game:resign', (gameId) => {})
  socket.on('game:disconnect', (gameId) => {})
  
  // Broadcast Events
  socket.emit('game:state-update', gameState)
  socket.emit('game:opponent-move', moveData)
  socket.emit('game:end', result)
  socket.emit('game:opponent-disconnect', {})
  socket.emit('game:opponent-reconnect', {})
});

// CHAT NAMESPACE
io.of('/chat').on('connection', (socket) => {
  socket.on('message:send', (roomId, message) => {})
  socket.on('typing:start', (roomId) => {})
  socket.on('typing:stop', (roomId) => {})
  socket.emit('message:new', message)
  socket.emit('user:typing', userId)
});

// SOCIAL NAMESPACE
io.of('/social').on('connection', (socket) => {
  socket.on('user:online', (userId) => {})
  socket.on('user:offline', (userId) => {})
  socket.emit('friend:online', userId)
  socket.emit('friend:offline', userId)
  socket.emit('notification:new', notification)
});
```

```typescript
// FRONTEND: React Native Socket.IO Client
import io from 'socket.io-client';

const gameSocket = io('wss://api.x-play.com/games', {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5,
});

// Join Game Session
gameSocket.emit('game:join', gameId, playerId);

// Listen for Opponent Moves
gameSocket.on('game:opponent-move', (moveData) => {
  updateGameState(moveData);
  playMoveAnimation();
});

// Listen for Game End
gameSocket.on('game:end', (result) => {
  showGameResult(result);
  updateELO(result);
  updateLeaderboard(result);
});

// Handle Disconnect
gameSocket.on('disconnect', () => {
  showReconnectingUI();
});

gameSocket.on('connect', () => {
  hideReconnectingUI();
  resyncGameState();
});
```

**REQUIREMENT CHECKLIST:**
- [ ] Socket.IO Server: 99.9% Uptime
- [ ] Connection Pooling: 100k+ concurrent connections
- [ ] Message Latency: < 100ms (p95)
- [ ] Automatic Reconnection: < 3 seconds
- [ ] State Synchronization: Conflict-free
- [ ] Scalability: Horizontal (Redis Adapter)
- [ ] Security: JWT Authentication per socket
- [ ] Rate Limiting: 1000 messages/min per user

**ESTIMATED EFFORT: 80 hours**

---

## PART 3: FRIEND SYSTEM SPECIFICATION

### 3.1 Database Schema

```sql
-- FRIENDSHIPS TABLE
CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status ENUM('pending', 'accepted', 'blocked') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  blocked_at TIMESTAMP,
  UNIQUE(user_id, friend_id),
  CHECK (user_id != friend_id),
  INDEX idx_user_status (user_id, status),
  INDEX idx_friend_status (friend_id, status)
);

-- FRIEND REQUESTS TABLE
CREATE TABLE friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  responded_at TIMESTAMP,
  UNIQUE(sender_id, recipient_id),
  INDEX idx_recipient_pending (recipient_id, status)
);

-- ONLINE STATUS TABLE
CREATE TABLE user_presence (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status ENUM('online', 'away', 'offline') DEFAULT 'offline',
  last_seen TIMESTAMP DEFAULT NOW(),
  current_game_id UUID REFERENCES games(id),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- PRIVATE MESSAGES TABLE
CREATE TABLE private_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  read_at TIMESTAMP,
  deleted_at TIMESTAMP,
  INDEX idx_conversation (sender_id, recipient_id, created_at DESC),
  INDEX idx_unread (recipient_id, read_at)
);
```

### 3.2 API Endpoints

```
FRIEND MANAGEMENT:
POST   /api/friends/add
       { friend_id: UUID }
       → Returns: { status: 'pending' | 'accepted' }

DELETE /api/friends/:friend_id
       → Returns: { success: true }

POST   /api/friends/:friend_id/block
       → Returns: { blocked: true }

POST   /api/friends/:friend_id/unblock
       → Returns: { blocked: false }

GET    /api/friends
       → Returns: { friends: Friend[] }

GET    /api/friends/online
       → Returns: { online_friends: Friend[] }

FRIEND REQUESTS:
GET    /api/friend-requests/pending
       → Returns: { requests: FriendRequest[] }

POST   /api/friend-requests/:request_id/accept
       → Returns: { status: 'accepted' }

POST   /api/friend-requests/:request_id/reject
       → Returns: { status: 'rejected' }

PRESENCE:
POST   /api/presence/online
       → Returns: { status: 'online' }

POST   /api/presence/offline
       → Returns: { status: 'offline' }

GET    /api/presence/:user_id
       → Returns: { status: 'online' | 'offline', last_seen: timestamp }

MESSAGING:
GET    /api/messages/:friend_id?limit=50&offset=0
       → Returns: { messages: Message[], total: number }

POST   /api/messages/:friend_id
       { content: string }
       → Returns: { message: Message }

PUT    /api/messages/:message_id/read
       → Returns: { read_at: timestamp }

DELETE /api/messages/:message_id
       → Returns: { deleted_at: timestamp }

GET    /api/messages/unread
       → Returns: { unread_count: number }
```

### 3.3 WebSocket Events

```typescript
// FRIEND EVENTS
socket.on('friend:request-sent', (friendId) => {})
socket.on('friend:request-received', (request) => {})
socket.on('friend:request-accepted', (friendId) => {})
socket.on('friend:added', (friend) => {})
socket.on('friend:removed', (friendId) => {})
socket.on('friend:blocked', (userId) => {})
socket.on('friend:unblocked', (userId) => {})

// PRESENCE EVENTS
socket.on('friend:online', (userId) => {})
socket.on('friend:offline', (userId) => {})
socket.on('friend:in-game', (userId, gameId) => {})

// MESSAGE EVENTS
socket.on('message:new', (message) => {})
socket.on('message:typing', (userId) => {})
socket.on('message:read', (messageId) => {})
socket.on('message:deleted', (messageId) => {})
```

**REQUIREMENT CHECKLIST:**
- [ ] Friend List: < 100ms query time
- [ ] Online Status: Real-time updates (< 1s)
- [ ] Message Delivery: Guaranteed (Retry Logic)
- [ ] Message History: Searchable
- [ ] Block List: Enforced on all endpoints
- [ ] Presence Sync: Across all devices
- [ ] Unread Count: Accurate

**ESTIMATED EFFORT: 60 hours**

---

## PART 4: ACHIEVEMENTS & LEADERBOARDS SPECIFICATION

### 4.1 Achievements System

```sql
-- ACHIEVEMENTS DEFINITION
CREATE TABLE achievements (
  id UUID PRIMARY KEY,
  name VARCHAR NOT NULL UNIQUE,
  description TEXT,
  icon_url VARCHAR,
  rarity ENUM('common', 'rare', 'epic', 'legendary'),
  category VARCHAR,
  points INT DEFAULT 10,
  created_at TIMESTAMP
);

-- USER ACHIEVEMENTS (Progress)
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  achievement_id UUID NOT NULL REFERENCES achievements(id),
  progress INT DEFAULT 0,
  target INT,
  unlocked_at TIMESTAMP,
  UNIQUE(user_id, achievement_id),
  INDEX idx_user_unlocked (user_id, unlocked_at DESC)
);

-- ACHIEVEMENT UNLOCKS (History)
CREATE TABLE achievement_unlocks (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  achievement_id UUID NOT NULL,
  unlocked_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_time (user_id, unlocked_at DESC)
);
```

### 4.2 Achievement Definitions (50+ Total)

```typescript
const ACHIEVEMENTS = {
  // GAMEPLAY ACHIEVEMENTS
  'first-game': {
    name: 'First Steps',
    description: 'Play your first game',
    rarity: 'common',
    points: 5,
    condition: (stats) => stats.total_games >= 1,
  },
  'ten-games': {
    name: 'Gamer',
    description: 'Play 10 games',
    rarity: 'common',
    points: 10,
    condition: (stats) => stats.total_games >= 10,
  },
  'hundred-games': {
    name: 'Veteran',
    description: 'Play 100 games',
    rarity: 'rare',
    points: 50,
    condition: (stats) => stats.total_games >= 100,
  },
  'thousand-games': {
    name: 'Legend',
    description: 'Play 1000 games',
    rarity: 'epic',
    points: 200,
    condition: (stats) => stats.total_games >= 1000,
  },

  // WIN ACHIEVEMENTS
  'first-win': {
    name: 'Victory',
    description: 'Win your first game',
    rarity: 'common',
    points: 10,
    condition: (stats) => stats.wins >= 1,
  },
  'ten-wins': {
    name: 'Dominator',
    description: 'Win 10 games',
    rarity: 'common',
    points: 20,
    condition: (stats) => stats.wins >= 10,
  },
  'fifty-wins': {
    name: 'Champion',
    description: 'Win 50 games',
    rarity: 'rare',
    points: 100,
    condition: (stats) => stats.wins >= 50,
  },
  'hundred-wins': {
    name: 'Unstoppable',
    description: 'Win 100 games',
    rarity: 'epic',
    points: 250,
    condition: (stats) => stats.wins >= 100,
  },

  // STREAK ACHIEVEMENTS
  'five-streak': {
    name: 'On Fire',
    description: 'Win 5 games in a row',
    rarity: 'rare',
    points: 50,
    condition: (stats) => stats.current_streak >= 5,
  },
  'ten-streak': {
    name: 'Unstoppable Force',
    description: 'Win 10 games in a row',
    rarity: 'epic',
    points: 150,
    condition: (stats) => stats.current_streak >= 10,
  },
  'twenty-streak': {
    name: 'God Mode',
    description: 'Win 20 games in a row',
    rarity: 'legendary',
    points: 500,
    condition: (stats) => stats.current_streak >= 20,
  },

  // ELO ACHIEVEMENTS
  'elo-1000': {
    name: 'Rising Star',
    description: 'Reach 1000 ELO',
    rarity: 'rare',
    points: 75,
    condition: (stats) => stats.elo >= 1000,
  },
  'elo-1500': {
    name: 'Master',
    description: 'Reach 1500 ELO',
    rarity: 'epic',
    points: 200,
    condition: (stats) => stats.elo >= 1500,
  },
  'elo-2000': {
    name: 'Grandmaster',
    description: 'Reach 2000 ELO',
    rarity: 'legendary',
    points: 500,
    condition: (stats) => stats.elo >= 2000,
  },

  // GAME-SPECIFIC ACHIEVEMENTS
  'chess-master': {
    name: 'Chess Master',
    description: 'Win 10 Chess games',
    rarity: 'rare',
    points: 75,
    condition: (stats) => stats.chess_wins >= 10,
  },
  'connect4-genius': {
    name: 'Connect 4 Genius',
    description: 'Win 20 Connect 4 games',
    rarity: 'epic',
    points: 150,
    condition: (stats) => stats.connect4_wins >= 20,
  },
  'trivia-expert': {
    name: 'Trivia Expert',
    description: 'Score 100% on 5 Trivia games',
    rarity: 'epic',
    points: 150,
    condition: (stats) => stats.trivia_perfect >= 5,
  },

  // SOCIAL ACHIEVEMENTS
  'first-friend': {
    name: 'Social Butterfly',
    description: 'Add your first friend',
    rarity: 'common',
    points: 5,
    condition: (stats) => stats.friends >= 1,
  },
  'ten-friends': {
    name: 'Popular',
    description: 'Have 10 friends',
    rarity: 'rare',
    points: 50,
    condition: (stats) => stats.friends >= 10,
  },
  'fifty-friends': {
    name: 'Social Network',
    description: 'Have 50 friends',
    rarity: 'epic',
    points: 200,
    condition: (stats) => stats.friends >= 50,
  },

  // DAILY ACHIEVEMENTS
  'seven-day-streak': {
    name: 'Dedicated',
    description: 'Play 7 days in a row',
    rarity: 'rare',
    points: 75,
    condition: (stats) => stats.daily_streak >= 7,
  },
  'thirty-day-streak': {
    name: 'Obsessed',
    description: 'Play 30 days in a row',
    rarity: 'epic',
    points: 300,
    condition: (stats) => stats.daily_streak >= 30,
  },

  // SPECIAL ACHIEVEMENTS
  'first-purchase': {
    name: 'Supporter',
    description: 'Make your first purchase',
    rarity: 'rare',
    points: 50,
    condition: (stats) => stats.total_spent > 0,
  },
  'leaderboard-top-10': {
    name: 'Top 10',
    description: 'Reach Top 10 Global Leaderboard',
    rarity: 'legendary',
    points: 500,
    condition: (stats) => stats.global_rank <= 10,
  },
};
```

### 4.3 Leaderboards System

```sql
-- LEADERBOARDS TABLE (Cached, Updated Every Hour)
CREATE TABLE leaderboards (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id),
  game_type VARCHAR, -- 'global', 'chess', 'connect4', etc.
  rank INT,
  elo INT,
  wins INT,
  losses INT,
  win_rate DECIMAL(5,2),
  updated_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_rank (game_type, rank),
  INDEX idx_elo (game_type, elo DESC)
);

-- WEEKLY LEADERBOARDS (Snapshot)
CREATE TABLE weekly_leaderboards (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  week_start DATE,
  rank INT,
  elo INT,
  wins INT,
  created_at TIMESTAMP,
  UNIQUE(user_id, week_start),
  INDEX idx_week_rank (week_start, rank)
);

-- MONTHLY LEADERBOARDS (Snapshot)
CREATE TABLE monthly_leaderboards (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  month_start DATE,
  rank INT,
  elo INT,
  wins INT,
  created_at TIMESTAMP,
  UNIQUE(user_id, month_start),
  INDEX idx_month_rank (month_start, rank)
);
```

### 4.4 API Endpoints

```
GET /api/leaderboards/global?limit=100&offset=0
    → Returns: { leaderboard: LeaderboardEntry[], total: number }

GET /api/leaderboards/friends?limit=100
    → Returns: { leaderboard: LeaderboardEntry[] }

GET /api/leaderboards/:game_type?limit=100&offset=0
    → Returns: { leaderboard: LeaderboardEntry[] }

GET /api/leaderboards/weekly?limit=100&offset=0
    → Returns: { leaderboard: WeeklyEntry[] }

GET /api/leaderboards/monthly?limit=100&offset=0
    → Returns: { leaderboard: MonthlyEntry[] }

GET /api/leaderboards/my-rank
    → Returns: { rank: number, elo: number, percentile: number }

GET /api/achievements
    → Returns: { achievements: Achievement[], unlocked: number }

GET /api/achievements/progress
    → Returns: { progress: AchievementProgress[] }

POST /api/achievements/:achievement_id/share
    → Returns: { shared: true, url: string }
```

**REQUIREMENT CHECKLIST:**
- [ ] Leaderboard Update: Hourly (Batch Job)
- [ ] Rank Calculation: Accurate ELO formula
- [ ] Achievement Detection: Real-time (< 1s)
- [ ] Achievement Unlock Animation: 2-3 seconds
- [ ] Leaderboard Caching: Redis (1 hour TTL)
- [ ] Friend Leaderboard: < 500ms query
- [ ] Achievement Progress: Visible & Trackable
- [ ] Share Achievement: Social Integration

**ESTIMATED EFFORT: 50 hours**

---

## PART 5: NOTIFICATIONS SPECIFICATION

### 5.1 Push Notification System

```typescript
// FIREBASE CLOUD MESSAGING SETUP
import admin from 'firebase-admin';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// NOTIFICATION TYPES
const NOTIFICATION_TYPES = {
  'friend-online': {
    title: '{{friend_name}} is online!',
    body: 'Challenge them to a game',
    icon: 'friend-online',
    priority: 'high',
    ttl: 3600,
  },
  'game-invite': {
    title: '{{friend_name}} invited you to {{game_name}}',
    body: 'Accept the challenge',
    icon: 'game-invite',
    priority: 'high',
    ttl: 86400,
  },
  'achievement-unlock': {
    title: 'Achievement Unlocked!',
    body: '{{achievement_name}} - {{achievement_description}}',
    icon: 'achievement',
    priority: 'normal',
    ttl: 3600,
  },
  'daily-reward': {
    title: 'Daily Reward Ready!',
    body: 'Claim {{coins}} coins and {{xp}} XP',
    icon: 'reward',
    priority: 'high',
    ttl: 86400,
  },
  'streak-warning': {
    title: 'Your {{streak}}-day streak is ending!',
    body: 'Play a game in the next 2 hours',
    icon: 'warning',
    priority: 'high',
    ttl: 7200,
  },
  'leaderboard-update': {
    title: 'You ranked up!',
    body: 'You\'re now {{rank}} on the leaderboard',
    icon: 'rank-up',
    priority: 'normal',
    ttl: 3600,
  },
  'friend-request': {
    title: '{{friend_name}} sent you a friend request',
    body: 'Accept to start playing together',
    icon: 'friend-request',
    priority: 'normal',
    ttl: 604800,
  },
};

// SEND NOTIFICATION
async function sendNotification(userId, type, data) {
  const user = await db.query('SELECT fcm_token FROM users WHERE id = ?', [userId]);
  if (!user.fcm_token) return;

  const template = NOTIFICATION_TYPES[type];
  const title = interpolate(template.title, data);
  const body = interpolate(template.body, data);

  const message = {
    notification: { title, body },
    data: {
      type,
      ...data,
      timestamp: Date.now().toString(),
    },
    android: {
      priority: template.priority,
      ttl: template.ttl,
      notification: {
        sound: 'default',
        channelId: 'x-play-notifications',
      },
    },
    apns: {
      headers: {
        'apns-priority': template.priority === 'high' ? '10' : '5',
        'apns-expiration': (Date.now() + template.ttl * 1000).toString(),
      },
      payload: {
        aps: {
          sound: 'default',
          badge: 1,
        },
      },
    },
    token: user.fcm_token,
  };

  return admin.messaging().send(message);
}

// BATCH NOTIFICATIONS (Prevent Spam)
async function sendBatchNotifications(userIds, type, data) {
  const messages = userIds.map(userId => ({
    notification: { title, body },
    data: { type, ...data },
    token: getTokenForUser(userId),
  }));

  return admin.messaging().sendAll(messages);
}

// SCHEDULED NOTIFICATIONS
const schedule = require('node-schedule');

// Daily Reward Reminder (9 AM)
schedule.scheduleJob('0 9 * * *', async () => {
  const users = await db.query('SELECT id FROM users WHERE daily_claimed = false');
  await sendBatchNotifications(
    users.map(u => u.id),
    'daily-reward',
    { coins: 500, xp: 25 }
  );
});

// Streak Warning (9 PM)
schedule.scheduleJob('0 21 * * *', async () => {
  const users = await db.query(`
    SELECT id, current_streak FROM user_streaks 
    WHERE last_played < NOW() - INTERVAL 1 DAY
  `);
  for (const user of users) {
    await sendNotification(user.id, 'streak-warning', {
      streak: user.current_streak,
    });
  }
});

// Weekly Leaderboard Update (Monday 10 AM)
schedule.scheduleJob('0 10 * * 1', async () => {
  const topPlayers = await db.query(`
    SELECT id FROM users ORDER BY elo DESC LIMIT 100
  `);
  for (const user of topPlayers) {
    const rank = await getLeaderboardRank(user.id);
    if (rank <= 10) {
      await sendNotification(user.id, 'leaderboard-update', {
        rank: rank,
      });
    }
  }
});
```

### 5.2 In-App Notification Center

```typescript
// NOTIFICATION CENTER UI COMPONENT
interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  icon: string;
  created_at: timestamp;
  read_at?: timestamp;
  action_url?: string;
}

// NOTIFICATION STORE (Zustand)
const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,
  
  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications],
    unreadCount: state.unreadCount + 1,
  })),
  
  markAsRead: (notificationId) => set((state) => ({
    notifications: state.notifications.map(n =>
      n.id === notificationId ? { ...n, read_at: Date.now() } : n
    ),
    unreadCount: Math.max(0, state.unreadCount - 1),
  })),
  
  clearAll: () => set({
    notifications: [],
    unreadCount: 0,
  }),
}));

// NOTIFICATION CENTER SCREEN
export function NotificationCenter() {
  const { notifications, unreadCount, markAsRead } = useNotificationStore();
  
  return (
    <View className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row justify-between items-center p-4 border-b border-border">
        <Text className="text-xl font-bold text-foreground">Notifications</Text>
        <Badge count={unreadCount} />
      </View>

      {/* Notification List */}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => markAsRead(item.id)}
          />
        )}
      />
    </View>
  );
}

// NOTIFICATION ITEM COMPONENT
function NotificationItem({ notification, onPress }) {
  const colors = useColors();
  const isUnread = !notification.read_at;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: isUnread ? colors.surface : 'transparent',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View className="flex-row gap-3">
        {/* Icon */}
        <View className="w-10 h-10 rounded-full bg-primary/20 items-center justify-center">
          <Text className="text-lg">{getIcon(notification.type)}</Text>
        </View>

        {/* Content */}
        <View className="flex-1">
          <Text className="font-semibold text-foreground">
            {notification.title}
          </Text>
          <Text className="text-sm text-muted mt-1">
            {notification.body}
          </Text>
          <Text className="text-xs text-muted mt-2">
            {formatTime(notification.created_at)}
          </Text>
        </View>

        {/* Unread Indicator */}
        {isUnread && (
          <View className="w-2 h-2 rounded-full bg-primary mt-2" />
        )}
      </View>
    </Pressable>
  );
}
```

**REQUIREMENT CHECKLIST:**
- [ ] FCM Integration: Android & iOS
- [ ] Device Token Management: Secure Storage
- [ ] Notification Scheduling: Cron Jobs
- [ ] Batch Notifications: No Spam (Max 3/hour)
- [ ] Notification Preferences: User Control
- [ ] Deep Linking: Action URLs
- [ ] Analytics: Notification CTR Tracking
- [ ] Opt-out: GDPR Compliant

**ESTIMATED EFFORT: 40 hours**

---

## PART 6: AI OPPONENTS SPECIFICATION

### 6.1 Minimax Algorithm

```typescript
// MINIMAX WITH ALPHA-BETA PRUNING
class AIPlayer {
  private maxDepth: number;
  private difficulty: 'easy' | 'medium' | 'hard';

  constructor(difficulty: 'easy' | 'medium' | 'hard') {
    this.difficulty = difficulty;
    this.maxDepth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 8;
  }

  // EASY: Random Moves (No AI)
  getEasyMove(board: Board): Move {
    const validMoves = board.getValidMoves();
    return validMoves[Math.floor(Math.random() * validMoves.length)];
  }

  // MEDIUM/HARD: Minimax
  getBestMove(board: Board): Move {
    const validMoves = board.getValidMoves();
    let bestScore = -Infinity;
    let bestMove = validMoves[0];

    for (const move of validMoves) {
      const newBoard = board.makeMove(move);
      const score = this.minimax(newBoard, this.maxDepth - 1, -Infinity, Infinity, false);
      
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  // MINIMAX WITH ALPHA-BETA PRUNING
  private minimax(
    board: Board,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): number {
    // Terminal Node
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
        if (beta <= alpha) break; // Beta Cutoff
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of board.getValidMoves()) {
        const newBoard = board.makeMove(move);
        const eval = this.minimax(newBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, eval);
        beta = Math.min(beta, eval);
        if (beta <= alpha) break; // Alpha Cutoff
      }
      return minEval;
    }
  }

  // EVALUATION FUNCTION
  private evaluate(board: Board): number {
    const winner = board.getWinner();
    if (winner === 'AI') return 1000;
    if (winner === 'PLAYER') return -1000;
    if (board.isDraw()) return 0;

    // Heuristic Evaluation
    let score = 0;
    
    // Piece Count
    score += board.countAIPieces() * 10;
    score -= board.countPlayerPieces() * 10;

    // Center Control
    score += this.evaluateCenterControl(board) * 5;

    // Threat Assessment
    score += this.evaluateThreats(board) * 20;

    return score;
  }

  private evaluateCenterControl(board: Board): number {
    // Favor center positions
    const centerCells = board.getCenterCells();
    return centerCells.filter(cell => cell.owner === 'AI').length -
           centerCells.filter(cell => cell.owner === 'PLAYER').length;
  }

  private evaluateThreats(board: Board): number {
    // Detect winning/losing moves
    const aiWinningMoves = board.getValidMoves().filter(move => {
      const newBoard = board.makeMove(move);
      return newBoard.getWinner() === 'AI';
    }).length;

    const playerWinningMoves = board.getValidMoves().filter(move => {
      const newBoard = board.makeMove(move);
      return newBoard.getWinner() === 'PLAYER';
    }).length;

    return aiWinningMoves - playerWinningMoves;
  }
}

// GAME-SPECIFIC AI IMPLEMENTATIONS
class Connect4AI extends AIPlayer {
  private evaluate(board: Board): number {
    // Connect 4: Favor 4-in-a-row threats
    let score = super.evaluate(board);
    
    // Bonus for creating threats
    const aiThreats = this.countThreats(board, 'AI');
    const playerThreats = this.countThreats(board, 'PLAYER');
    
    score += aiThreats * 50;
    score -= playerThreats * 50;

    return score;
  }

  private countThreats(board: Board, player: string): number {
    let threats = 0;
    // Count 3-in-a-row positions
    // ... implementation
    return threats;
  }
}

class ChessAI extends AIPlayer {
  private evaluate(board: Board): number {
    // Chess: Piece values
    const pieceValues = {
      'pawn': 1,
      'knight': 3,
      'bishop': 3,
      'rook': 5,
      'queen': 9,
      'king': 0, // Infinite value
    };

    let score = 0;
    for (const piece of board.getAllPieces()) {
      if (piece.owner === 'AI') {
        score += pieceValues[piece.type];
      } else {
        score -= pieceValues[piece.type];
      }
    }

    return score;
  }
}
```

### 6.2 AI Response Timing (Simulate Thinking)

```typescript
// SIMULATE THINKING TIME
async function getAIMove(board: Board, difficulty: string): Promise<Move> {
  const ai = new AIPlayer(difficulty);
  
  // Simulate thinking time
  const thinkingTime = {
    'easy': 500 + Math.random() * 500,      // 0.5-1s
    'medium': 1000 + Math.random() * 1000,  // 1-2s
    'hard': 2000 + Math.random() * 1000,    // 2-3s
  }[difficulty];

  const startTime = Date.now();
  const move = ai.getBestMove(board);
  const elapsedTime = Date.now() - startTime;

  // Wait remaining time
  const remainingTime = Math.max(0, thinkingTime - elapsedTime);
  await new Promise(resolve => setTimeout(resolve, remainingTime));

  return move;
}
```

### 6.3 Difficulty Calibration

```typescript
// CALIBRATE WIN RATES BY DIFFICULTY
const DIFFICULTY_CALIBRATION = {
  'easy': {
    maxDepth: 2,
    randomness: 0.7, // 70% random moves
    targetWinRate: 0.3, // AI wins 30% of games
  },
  'medium': {
    maxDepth: 4,
    randomness: 0.2, // 20% random moves
    targetWinRate: 0.5, // AI wins 50% of games
  },
  'hard': {
    maxDepth: 8,
    randomness: 0.05, // 5% random moves
    targetWinRate: 0.8, // AI wins 80% of games
  },
};

// ADAPTIVE DIFFICULTY
class AdaptiveAI {
  private playerWinRate: number = 0;
  private difficulty: string = 'medium';

  updateWinRate(playerWon: boolean) {
    this.playerWinRate = this.playerWinRate * 0.9 + (playerWon ? 1 : 0) * 0.1;

    // Adjust difficulty
    if (this.playerWinRate > 0.7) {
      this.difficulty = 'hard'; // Player winning too much
    } else if (this.playerWinRate < 0.3) {
      this.difficulty = 'easy'; // Player losing too much
    } else {
      this.difficulty = 'medium'; // Balanced
    }
  }
}
```

**REQUIREMENT CHECKLIST:**
- [ ] Minimax Algorithm: Correct Implementation
- [ ] Alpha-Beta Pruning: Performance Optimization
- [ ] Difficulty Levels: Calibrated Win Rates
- [ ] Response Timing: 0.5-3 seconds
- [ ] Game-Specific AI: Chess, Connect 4, TTT
- [ ] Adaptive Difficulty: Player Skill Detection
- [ ] No Cheating: AI follows game rules
- [ ] Performance: Move calculation < 2s

**ESTIMATED EFFORT: 30 hours**

---

## PART 7: CRITICAL PATH & TIMELINE

### 7.1 Development Roadmap (8-10 Weeks)

```
WEEK 1-2: MULTIPLAYER FOUNDATION (80 hours)
├─ WebSocket Integration (Frontend ↔ Backend)
├─ Game Session Management
├─ Opponent Matching
└─ Rematch System

WEEK 3-4: SOCIAL INFRASTRUCTURE (60 hours)
├─ Friend System Backend
├─ Private Messaging
├─ Online Status Tracking
└─ Friend Notifications

WEEK 5-6: GAMIFICATION (50 hours)
├─ Achievements Backend
├─ Leaderboards System
├─ Daily Streaks & Rewards
└─ Achievement Unlock Animations

WEEK 7: NOTIFICATIONS (40 hours)
├─ Firebase Cloud Messaging
├─ In-App Notification Center
├─ Scheduled Notifications
└─ Notification Preferences

WEEK 8: AI OPPONENTS (30 hours)
├─ Minimax Algorithm
├─ Difficulty Levels
├─ AI Integration
└─ Response Timing

WEEK 9: COSMETICS & SHOP (40 hours)
├─ Cosmetics System
├─ Shop Implementation
├─ Avatar Selection
└─ Theme Selection

WEEK 10: POLISH & TESTING (50 hours)
├─ Performance Optimization
├─ Bug Fixes & QA
├─ Load Testing
└─ Security Audit

TOTAL: 340 hours (~8-10 weeks with 1 Senior Developer)
```

### 7.2 Parallel Work Streams

```
STREAM A (Backend): 
  Weeks 1-7: API Development
  Weeks 8-10: Optimization & Testing

STREAM B (Frontend):
  Weeks 1-7: UI Implementation
  Weeks 8-10: Integration & Polish

STREAM C (Game Logic):
  Weeks 1-2: Multiplayer Integration
  Weeks 3-4: AI Opponents
  Weeks 5-6: Game-Specific Features
```

---

## PART 8: SUCCESS METRICS

### 8.1 Engagement Metrics

```
Day 1 Retention: 85%+ (vs Plato 80%)
Day 7 Retention: 40%+ (vs Plato 35%)
Day 30 Retention: 20%+ (vs Plato 15%)

Session Length: 15+ minutes
Games per Session: 5+
DAU: 50%+ of installs
MAU: 70%+ of installs

Multiplayer Adoption: 60%+ of players
Friend System Usage: 70%+ of players
Achievement Unlock Rate: 30%+ of players
```

### 8.2 Quality Metrics

```
App Rating: 4.5+ stars (1000+ reviews)
Crash Rate: < 0.1%
Uptime: 99.9%
WebSocket Latency: < 100ms (p95)
API Response Time: < 200ms (p95)
App Start Time: < 2 seconds
```

### 8.3 Business Metrics

```
Conversion Rate: 5%+ (IAP)
ARPU: $2+/month
Retention Cost: < $0.50
LTV: $50+
```

---

## CONCLUSION

**X-Play ist aktuell bei ~25% Plato-Parität.**

Die kritischen Lücken sind:

1. **WebSocket Integration** - Multiplayer funktioniert nicht
2. **Friend System** - Keine Social Features
3. **Achievements Backend** - Nur UI
4. **Leaderboards Backend** - Nur UI
5. **Notifications** - Keine Push-Notifications
6. **AI Opponents** - Kein Single-Player
7. **Game Catalog** - 9 Spiele fehlen

**Geschätzter Aufwand:** 340 Entwicklungsstunden
**Geschätzter Zeitrahmen:** 8-10 Wochen (1 Senior Developer)

**Nach Fertigstellung:** X-Play wird nicht nur Plato-Parity erreichen, sondern es übertreffen durch:
- Besseres Game Design (Mobile-optimiert)
- Überlegene Suchtmechanismen (Variable Rewards, Seasonal Content)
- Bessere Performance (Native App vs Web)
- Überlegene Monetization (Battle Pass, Cosmetics)
- Bessere User Experience (Haptics, Animations, Dark Mode)

**NEXT STEP:** Beginne mit WebSocket Integration (Week 1-2). Das ist der kritische Blocker für alles andere.
