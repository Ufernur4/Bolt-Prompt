import { useState } from "react";
import {
  Grid3X3, Crown, Circle, Palette, Brain, Trophy, Crosshair, Disc,
  Bomb, Bug, Dice5, Target, Zap, Users,
} from "lucide-react";

interface GameInfo {
  id: string;
  title: string;
  icon: React.ReactNode;
  color: string;
  category: string;
}

const GAMES: GameInfo[] = [
  { id: "tictactoe", title: "Tic Tac Toe", icon: <Grid3X3 className="w-6 h-6" />, color: "from-rose-500 to-red-600", category: "Board" },
  { id: "chess", title: "Chess", icon: <Crown className="w-6 h-6" />, color: "from-amber-500 to-orange-600", category: "Board" },
  { id: "checkers", title: "Checkers", icon: <Disc className="w-6 h-6" />, color: "from-red-600 to-rose-700", category: "Board" },
  { id: "connect4", title: "Connect 4", icon: <Circle className="w-6 h-6" />, color: "from-yellow-500 to-amber-600", category: "Board" },
  { id: "memory", title: "Memory", icon: <Palette className="w-6 h-6" />, color: "from-emerald-500 to-teal-600", category: "Party" },
  { id: "trivia", title: "Trivia", icon: <Brain className="w-6 h-6" />, color: "from-violet-500 to-purple-600", category: "Party" },
  { id: "bowling", title: "Bowling", icon: <Target className="w-6 h-6" />, color: "from-cyan-500 to-blue-600", category: "Sport" },
  { id: "darts", title: "Darts", icon: <Crosshair className="w-6 h-6" />, color: "from-orange-500 to-red-600", category: "Sport" },
  { id: "reversi", title: "Reversi", icon: <Disc className="w-6 h-6" />, color: "from-green-500 to-emerald-600", category: "Board" },
  { id: "minesweeper", title: "Minesweeper", icon: <Bomb className="w-6 h-6" />, color: "from-slate-400 to-zinc-600", category: "Puzzle" },
  { id: "snake", title: "Snake", icon: <Bug className="w-6 h-6" />, color: "from-green-400 to-emerald-600", category: "Arcade" },
  { id: "ludo", title: "Ludo", icon: <Dice5 className="w-6 h-6" />, color: "from-blue-500 to-indigo-600", category: "Party" },
  { id: "dice", title: "Würfelspiel", icon: <Dice5 className="w-6 h-6" />, color: "from-purple-500 to-indigo-600", category: "Party" },
  { id: "roulette", title: "Roulette", icon: <Target className="w-6 h-6" />, color: "from-red-500 to-pink-600", category: "Party" },
];

const CATEGORIES = ["All", "Board", "Sport", "Party", "Puzzle", "Arcade"];

export default function Lobby({ onSelectGame }: { onSelectGame: (id: string) => void }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredGames = selectedCategory === "All" ? GAMES : GAMES.filter((g) => g.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#0a0520]">
      <header className="border-b border-white/5 sticky top-0 z-20 bg-[#0a0520]/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto px-3 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-base font-bold text-white">X-Play</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-white/40">
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>2.4k</span>
            </div>
            <div className="flex items-center gap-1 text-cyan-400">
              <Trophy className="w-3.5 h-3.5" />
              <span>{GAMES.length} Games</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-3 py-4">
        <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-cyan-600 text-white"
                  : "bg-white/5 text-white/40 active:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {filteredGames.map((game) => (
            <button
              key={game.id}
              onClick={() => onSelectGame(game.id)}
              className="group flex flex-col items-center p-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-95 hover:bg-white/[0.06] hover:border-white/[0.12]"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${game.color} flex items-center justify-center text-white mb-2 group-hover:scale-110 transition-transform shadow-lg`}>
                {game.icon}
              </div>
              <span className="text-xs font-medium text-white/70 text-center leading-tight">{game.title}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
