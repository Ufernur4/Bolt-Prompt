import { useState, useMemo } from "react";
import { Trophy, Medal, Flame, Star, ChevronDown } from "lucide-react";
import { getLeaderboard } from "@/stores/gameStore";
import { getUser } from "@/stores/userStore";

const GAME_OPTIONS = [
  { id: "", label: "Overall" },
  { id: "tictactoe", label: "Tic Tac Toe" },
  { id: "chess", label: "Chess" },
  { id: "checkers", label: "Checkers" },
  { id: "connect4", label: "Connect 4" },
  { id: "memory", label: "Memory" },
  { id: "trivia", label: "Trivia" },
  { id: "bowling", label: "Bowling" },
  { id: "darts", label: "Darts" },
  { id: "reversi", label: "Reversi" },
  { id: "minesweeper", label: "Minesweeper" },
  { id: "snake", label: "Snake" },
  { id: "ludo", label: "Ludo" },
  { id: "dice", label: "Würfelspiel" },
  { id: "roulette", label: "Roulette" },
];

function getRankIcon(rank: number) {
  if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-400" />;
  if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
  if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
  return <span className="text-white/30 text-sm font-mono w-5 text-center">{rank}</span>;
}

export default function Rankings() {
  const [selectedGame, setSelectedGame] = useState("");
  const user = useMemo(() => getUser(), []);
  const leaderboard = useMemo(() => getLeaderboard(selectedGame || undefined), [selectedGame]);

  const userRank = leaderboard.findIndex((e) => e.userId === user.id) + 1;

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Rankings</h1>
            <p className="text-white/40 text-xs">Top players leaderboard</p>
          </div>
        </div>

        <div className="relative mb-4">
          <select
            value={selectedGame}
            onChange={(e) => setSelectedGame(e.target.value)}
            className="w-full appearance-none bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500/50"
          >
            {GAME_OPTIONS.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#1a1040]">
                {g.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
        </div>

        {userRank > 0 && (
          <div className="mb-4 p-3 rounded-xl bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-cyan-400" />
                <span className="text-sm text-white">Your Rank</span>
              </div>
              <span className="text-lg font-bold text-cyan-400">#{userRank}</span>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          {leaderboard.slice(0, 20).map((entry, i) => {
            const rank = i + 1;
            const isCurrentUser = entry.userId === user.id;
            return (
              <div
                key={entry.userId}
                className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                  isCurrentUser
                    ? "bg-cyan-500/10 border border-cyan-500/30"
                    : rank <= 3
                      ? "bg-white/[0.04] border border-white/[0.06]"
                      : "bg-white/[0.02] border border-transparent"
                }`}
              >
                <div className="w-8 flex justify-center">{getRankIcon(rank)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium truncate ${isCurrentUser ? "text-cyan-300" : "text-white/80"}`}>
                      {entry.username}
                      {isCurrentUser && <span className="text-cyan-400 text-xs ml-1">(You)</span>}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-white/30 mt-0.5">
                    <span>{entry.gamesPlayed} games</span>
                    <span>{entry.winRate}% win</span>
                    {entry.bestStreak > 0 && (
                      <span className="flex items-center gap-0.5">
                        <Flame className="w-3 h-3 text-orange-400" />
                        {entry.bestStreak}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-white/90">{entry.totalScore.toLocaleString()}</div>
                  <div className="text-xs text-white/30">pts</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
