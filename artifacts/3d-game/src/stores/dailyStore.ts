const DAILY_KEY = "xplay_daily";

export interface DailyData {
  lastLoginDate: string;
  loginStreak: number;
  lastClaimedDay: number;
  challenges: DailyChallenge[];
  challengeDate: string;
}

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  claimed: boolean;
  reward: { coins: number; xp: number };
  type: "wins" | "games" | "score" | "streak";
  gameId?: string;
}

const CHALLENGE_POOL: Omit<DailyChallenge, "progress" | "claimed">[] = [
  { id: "win3", title: "Triple Victory", description: "Win 3 games", target: 3, reward: { coins: 100, xp: 75 }, type: "wins" },
  { id: "play5", title: "Game Marathon", description: "Play 5 games", target: 5, reward: { coins: 75, xp: 50 }, type: "games" },
  { id: "score500", title: "High Scorer", description: "Score 500+ in any game", target: 500, reward: { coins: 150, xp: 100 }, type: "score" },
  { id: "streak3", title: "Win Streak", description: "Win 3 games in a row", target: 3, reward: { coins: 200, xp: 150 }, type: "streak" },
  { id: "chess1", title: "Chess Master", description: "Win a Chess game", target: 1, reward: { coins: 80, xp: 60 }, type: "wins", gameId: "chess" },
  { id: "connect1", title: "Connect Winner", description: "Win a Connect 4 game", target: 1, reward: { coins: 80, xp: 60 }, type: "wins", gameId: "connect4" },
  { id: "play3board", title: "Board Gamer", description: "Play 3 board games", target: 3, reward: { coins: 90, xp: 70 }, type: "games" },
  { id: "win5", title: "Dominant Force", description: "Win 5 games", target: 5, reward: { coins: 250, xp: 200 }, type: "wins" },
  { id: "score1000", title: "Score Legend", description: "Score 1000+ total", target: 1000, reward: { coins: 200, xp: 150 }, type: "score" },
  { id: "play10", title: "Dedicated Player", description: "Play 10 games today", target: 10, reward: { coins: 300, xp: 250 }, type: "games" },
];

export const LOGIN_REWARDS = [
  { day: 1, coins: 50, xp: 25, label: "Day 1" },
  { day: 2, coins: 75, xp: 50, label: "Day 2" },
  { day: 3, coins: 100, xp: 75, label: "Day 3" },
  { day: 4, coins: 150, xp: 100, label: "Day 4" },
  { day: 5, coins: 200, xp: 150, label: "Day 5" },
  { day: 6, coins: 300, xp: 200, label: "Day 6" },
  { day: 7, coins: 500, xp: 350, label: "Day 7" },
];

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function pickChallenges(date: string): DailyChallenge[] {
  let seed = 0;
  for (let i = 0; i < date.length; i++) seed = ((seed << 5) - seed + date.charCodeAt(i)) | 0;
  const shuffled = [...CHALLENGE_POOL].sort((a, b) => {
    const ha = ((seed * 31 + a.id.charCodeAt(0)) | 0) & 0x7fffffff;
    const hb = ((seed * 31 + b.id.charCodeAt(0)) | 0) & 0x7fffffff;
    return ha - hb;
  });
  return shuffled.slice(0, 3).map(c => ({ ...c, progress: 0, claimed: false }));
}

function migrateChallenges(challenges: DailyChallenge[]): DailyChallenge[] {
  return challenges.map(ch => {
    if (typeof ch.claimed !== "boolean") {
      return { ...ch, claimed: ch.progress > ch.target };
    }
    return ch;
  });
}

export function getDailyData(): DailyData {
  const stored = localStorage.getItem(DAILY_KEY);
  const today = getToday();
  let data: DailyData;

  if (stored) {
    try {
      data = JSON.parse(stored);
      data.challenges = migrateChallenges(data.challenges);
    } catch {
      data = { lastLoginDate: "", loginStreak: 0, lastClaimedDay: 0, challenges: [], challengeDate: "" };
    }
  } else {
    data = { lastLoginDate: "", loginStreak: 0, lastClaimedDay: 0, challenges: [], challengeDate: "" };
  }

  if (data.challengeDate !== today) {
    data.challenges = pickChallenges(today);
    data.challengeDate = today;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  if (data.lastLoginDate !== today) {
    if (data.lastLoginDate === yesterdayStr) {
      data.loginStreak = data.loginStreak + 1;
      if (data.loginStreak > 7) {
        data.loginStreak = 1;
        data.lastClaimedDay = 0;
      }
    } else if (data.lastLoginDate !== today) {
      data.loginStreak = 1;
      data.lastClaimedDay = 0;
    }
    data.lastLoginDate = today;
    saveDailyData(data);
  }

  return data;
}

export function saveDailyData(data: DailyData): void {
  localStorage.setItem(DAILY_KEY, JSON.stringify(data));
}

export function claimLoginReward(): { coins: number; xp: number } | null {
  const data = getDailyData();
  const nextDay = data.lastClaimedDay + 1;
  if (nextDay > data.loginStreak) return null;
  const reward = LOGIN_REWARDS[nextDay - 1];
  if (!reward) return null;
  data.lastClaimedDay = nextDay;
  saveDailyData(data);
  return { coins: reward.coins, xp: reward.xp };
}

export function updateChallengeProgress(type: "wins" | "games" | "score" | "streak", amount: number, gameId?: string): void {
  const data = getDailyData();
  for (const ch of data.challenges) {
    if (ch.claimed) continue;
    if (ch.type === type && (!ch.gameId || ch.gameId === gameId)) {
      if (type === "streak") {
        ch.progress = amount;
      } else {
        ch.progress = Math.min(ch.progress + amount, ch.target);
      }
    }
  }
  saveDailyData(data);
}

export function resetStreakProgress(): void {
  const data = getDailyData();
  for (const ch of data.challenges) {
    if (ch.claimed) continue;
    if (ch.type === "streak") {
      ch.progress = 0;
    }
  }
  saveDailyData(data);
}

export function claimChallengeReward(challengeId: string): { coins: number; xp: number } | null {
  const data = getDailyData();
  const ch = data.challenges.find(c => c.id === challengeId);
  if (!ch || ch.claimed || ch.progress < ch.target) return null;
  const reward = { ...ch.reward };
  ch.claimed = true;
  saveDailyData(data);
  return reward;
}
