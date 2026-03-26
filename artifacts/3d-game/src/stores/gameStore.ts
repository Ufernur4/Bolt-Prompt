const HISTORY_KEY = "xplay_game_history";

export interface GameResult {
  id: string;
  gameId: string;
  gameName: string;
  score: number;
  won: boolean;
  date: string;
  userId: string;
}

export interface LeaderboardEntry {
  username: string;
  userId: string;
  totalScore: number;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  bestStreak: number;
}

export function getGameHistory(): GameResult[] {
  const stored = localStorage.getItem(HISTORY_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

export function saveGameResult(result: Omit<GameResult, "id" | "date">): GameResult {
  const history = getGameHistory();
  const newResult: GameResult = {
    ...result,
    id: Math.random().toString(36).substring(2, 10),
    date: new Date().toISOString(),
  };
  history.push(newResult);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return newResult;
}

export function getLeaderboard(gameId?: string): LeaderboardEntry[] {
  const history = getGameHistory();
  const userMap = new Map<string, { username: string; userId: string; scores: number[]; wins: number; results: boolean[] }>();

  const filtered = gameId ? history.filter((r) => r.gameId === gameId) : history;

  for (const result of filtered) {
    const existing = userMap.get(result.userId) || {
      username: "Player",
      userId: result.userId,
      scores: [],
      wins: 0,
      results: [],
    };
    existing.scores.push(result.score);
    if (result.won) existing.wins++;
    existing.results.push(result.won);
    userMap.set(result.userId, existing);
  }

  const storedUser = localStorage.getItem("xplay_user");
  let currentUsername = "Guest";
  let currentUserId = "";
  if (storedUser) {
    try {
      const u = JSON.parse(storedUser);
      currentUsername = u.username;
      currentUserId = u.id;
    } catch { /* ignore */ }
  }

  const entries: LeaderboardEntry[] = [];
  for (const [, data] of userMap) {
    const totalScore = data.scores.reduce((a, b) => a + b, 0);
    const gamesPlayed = data.scores.length;

    let bestStreak = 0;
    let currentStreak = 0;
    for (const won of data.results) {
      if (won) {
        currentStreak++;
        bestStreak = Math.max(bestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    entries.push({
      username: data.userId === currentUserId ? currentUsername : `Player_${data.userId.slice(0, 4)}`,
      userId: data.userId,
      totalScore,
      gamesPlayed,
      wins: data.wins,
      winRate: gamesPlayed > 0 ? Math.round((data.wins / gamesPlayed) * 100) : 0,
      bestStreak,
    });
  }

  entries.sort((a, b) => b.totalScore - a.totalScore);

  if (entries.length < 10) {
    const fakeNames = ["ProGamer99", "StarPlayer", "GameMaster", "NinjaX", "ThunderBolt", "PixelKing", "ShadowFox", "IceQueen", "DragonSlyr", "CosmicAce"];
    const botData = [
      { score: 4800, games: 45, wins: 28, rate: 62, streak: 6 },
      { score: 4200, games: 38, wins: 22, rate: 58, streak: 5 },
      { score: 3600, games: 35, wins: 19, rate: 54, streak: 4 },
      { score: 3100, games: 30, wins: 16, rate: 53, streak: 4 },
      { score: 2500, games: 28, wins: 14, rate: 50, streak: 3 },
      { score: 2100, games: 25, wins: 12, rate: 48, streak: 3 },
      { score: 1700, games: 22, wins: 10, rate: 45, streak: 2 },
      { score: 1300, games: 20, wins: 8, rate: 40, streak: 2 },
      { score: 900, games: 18, wins: 6, rate: 33, streak: 2 },
      { score: 500, games: 15, wins: 4, rate: 27, streak: 1 },
    ];
    for (let i = entries.length; i < 10; i++) {
      const d = botData[i];
      entries.push({
        username: fakeNames[i] || `Bot_${i}`,
        userId: `bot_${i}`,
        totalScore: d.score,
        gamesPlayed: d.games,
        wins: d.wins,
        winRate: d.rate,
        bestStreak: d.streak,
      });
    }
    entries.sort((a, b) => b.totalScore - a.totalScore);
  }

  return entries;
}

export function getUserStats(userId: string) {
  const history = getGameHistory().filter((r) => r.userId === userId);
  const totalGames = history.length;
  const wins = history.filter((r) => r.won).length;
  const losses = totalGames - wins;
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  const gameCounts: Record<string, number> = {};
  for (const r of history) {
    gameCounts[r.gameName] = (gameCounts[r.gameName] || 0) + 1;
  }
  const favoriteGame = Object.entries(gameCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "None yet";

  let bestStreak = 0;
  let currentStreak = 0;
  for (const r of history) {
    if (r.won) {
      currentStreak++;
      bestStreak = Math.max(bestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  const totalScore = history.reduce((s, r) => s + r.score, 0);

  const achievements = [
    { id: "first_game", name: "First Steps", desc: "Play your first game", unlocked: totalGames >= 1 },
    { id: "five_games", name: "Getting Started", desc: "Play 5 games", unlocked: totalGames >= 5 },
    { id: "ten_wins", name: "Winner", desc: "Win 10 games", unlocked: wins >= 10 },
    { id: "streak3", name: "On Fire", desc: "Win 3 games in a row", unlocked: bestStreak >= 3 },
    { id: "streak5", name: "Unstoppable", desc: "Win 5 games in a row", unlocked: bestStreak >= 5 },
    { id: "score1k", name: "High Scorer", desc: "Reach 1,000 total score", unlocked: totalScore >= 1000 },
    { id: "score5k", name: "Score Master", desc: "Reach 5,000 total score", unlocked: totalScore >= 5000 },
    { id: "allrounder", name: "All-Rounder", desc: "Play 5 different games", unlocked: Object.keys(gameCounts).length >= 5 },
    { id: "fifty_games", name: "Veteran", desc: "Play 50 games", unlocked: totalGames >= 50 },
    { id: "perfect", name: "Perfect Rate", desc: "Maintain 80%+ win rate (10+ games)", unlocked: totalGames >= 10 && winRate >= 80 },
  ];

  return { totalGames, wins, losses, winRate, favoriteGame, bestStreak, currentStreak, totalScore, achievements, recentGames: history.slice(-10).reverse() };
}
