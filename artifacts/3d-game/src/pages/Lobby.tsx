import { useState } from "react";
import {
  Gamepad2, Rocket, Box, Target, Palette, Mountain, Car,
  Trophy, Star, Zap, Users, TrendingUp, Grid3X3, Circle,
  Bug, Bomb, Crown, Disc, Crosshair,
} from "lucide-react";

interface GameInfo {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  bgColor: string;
  difficulty: string;
  category: string;
}

const GAMES: GameInfo[] = [
  {
    id: "maze", title: "Maze Runner",
    description: "Navigate through a procedurally generated maze. Collect gems and find the exit!",
    icon: <Gamepad2 className="w-8 h-8" />, gradient: "from-purple-600 to-indigo-700",
    bgColor: "bg-purple-600/10", difficulty: "Medium", category: "Puzzle",
  },
  {
    id: "space", title: "Star Blaster",
    description: "Pilot your spacecraft and shoot down alien invaders. Survive as long as you can!",
    icon: <Rocket className="w-8 h-8" />, gradient: "from-cyan-600 to-blue-700",
    bgColor: "bg-cyan-600/10", difficulty: "Hard", category: "Shooter",
  },
  {
    id: "stack", title: "Sky Stacker",
    description: "Stack blocks with precision timing. One wrong move and the tower crumbles!",
    icon: <Box className="w-8 h-8" />, gradient: "from-amber-500 to-orange-600",
    bgColor: "bg-amber-600/10", difficulty: "Easy", category: "Arcade",
  },
  {
    id: "dodge", title: "Ball Dodge",
    description: "Stay in the arena and dodge incoming projectiles. How long can you survive?",
    icon: <Target className="w-8 h-8" />, gradient: "from-red-500 to-pink-600",
    bgColor: "bg-red-600/10", difficulty: "Hard", category: "Survival",
  },
  {
    id: "memory", title: "Color Match",
    description: "Flip 3D cards and match pairs. Complete the board in the fewest moves!",
    icon: <Palette className="w-8 h-8" />, gradient: "from-emerald-500 to-teal-600",
    bgColor: "bg-emerald-600/10", difficulty: "Easy", category: "Puzzle",
  },
  {
    id: "platform", title: "Sky Jumper",
    description: "Leap between platforms as they get smaller and start moving. Climb high!",
    icon: <Mountain className="w-8 h-8" />, gradient: "from-violet-500 to-purple-600",
    bgColor: "bg-violet-600/10", difficulty: "Medium", category: "Platformer",
  },
  {
    id: "racing", title: "Neon Drift",
    description: "Race through checkpoints on a glowing track. Drift around corners at top speed!",
    icon: <Car className="w-8 h-8" />, gradient: "from-blue-500 to-indigo-600",
    bgColor: "bg-blue-600/10", difficulty: "Medium", category: "Racing",
  },
  {
    id: "tictactoe", title: "Tic Tac Toe",
    description: "Classic X and O in beautiful 3D. Challenge the AI on three difficulty levels!",
    icon: <Grid3X3 className="w-8 h-8" />, gradient: "from-rose-500 to-red-600",
    bgColor: "bg-rose-600/10", difficulty: "Easy", category: "Strategy",
  },
  {
    id: "connect4", title: "Connect Four",
    description: "Drop discs to connect four in a row. Outsmart the AI before it outsmarts you!",
    icon: <Circle className="w-8 h-8" />, gradient: "from-yellow-500 to-amber-600",
    bgColor: "bg-yellow-600/10", difficulty: "Medium", category: "Strategy",
  },
  {
    id: "snake", title: "Neon Snake",
    description: "Guide the glowing snake to eat food and grow. Don't crash into yourself!",
    icon: <Bug className="w-8 h-8" />, gradient: "from-green-500 to-emerald-600",
    bgColor: "bg-green-600/10", difficulty: "Medium", category: "Arcade",
  },
  {
    id: "minesweeper", title: "Minefield",
    description: "Reveal safe cells and flag the bombs. One wrong click and it's all over!",
    icon: <Bomb className="w-8 h-8" />, gradient: "from-slate-500 to-zinc-600",
    bgColor: "bg-slate-600/10", difficulty: "Hard", category: "Puzzle",
  },
  {
    id: "checkers", title: "Checkers",
    description: "Classic board game in 3D. Jump over AI pieces and crown your kings!",
    icon: <Crown className="w-8 h-8" />, gradient: "from-red-600 to-rose-700",
    bgColor: "bg-red-600/10", difficulty: "Medium", category: "Strategy",
  },
  {
    id: "reversi", title: "Reversi",
    description: "Flip your opponent's discs by surrounding them. Control the board to win!",
    icon: <Disc className="w-8 h-8" />, gradient: "from-emerald-600 to-green-700",
    bgColor: "bg-emerald-600/10", difficulty: "Medium", category: "Strategy",
  },
  {
    id: "darts", title: "Darts",
    description: "Aim and throw! Hit the bullseye to outscore the AI in 5 rounds of darts.",
    icon: <Crosshair className="w-8 h-8" />, gradient: "from-orange-500 to-red-600",
    bgColor: "bg-orange-600/10", difficulty: "Easy", category: "Arcade",
  },
];

const CATEGORIES = ["All", "Puzzle", "Shooter", "Arcade", "Survival", "Platformer", "Racing", "Strategy"];

function getDifficultyColor(difficulty: string) {
  switch (difficulty) {
    case "Easy": return "text-emerald-400 bg-emerald-400/10";
    case "Medium": return "text-amber-400 bg-amber-400/10";
    case "Hard": return "text-red-400 bg-red-400/10";
    default: return "text-white/50 bg-white/5";
  }
}

export default function Lobby({ onSelectGame }: { onSelectGame: (id: string) => void }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredGames = selectedCategory === "All" ? GAMES : GAMES.filter((g) => g.category === selectedCategory);

  return (
    <div className="min-h-screen bg-background">
      <div className="hero-gradient fixed inset-0 pointer-events-none" />

      <header className="relative z-10 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">GameVerse</h1>
          </div>
          <div className="flex items-center gap-4 sm:gap-6 text-sm text-white/50">
            <div className="hidden sm:flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>2.4k online</span>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="text-amber-400">{GAMES.length} Games</span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-8 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3 tracking-tight">
            Play. Compete. <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">Conquer.</span>
          </h2>
          <p className="text-white/40 text-base sm:text-lg max-w-xl">
            Jump into any of our mini-games. No downloads, no waiting — just pure fun right in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 mb-6 sm:mb-8 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-600/25"
                  : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredGames.map((game) => (
            <button
              key={game.id}
              onClick={() => onSelectGame(game.id)}
              className="group relative rounded-2xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm overflow-hidden text-left transition-all duration-300 hover:border-white/[0.12] hover:bg-white/[0.04] active:scale-[0.98] sm:hover:scale-[1.02] hover:shadow-2xl hover:shadow-purple-600/10"
            >
              <div className={`h-24 sm:h-32 bg-gradient-to-br ${game.gradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
              <div className="absolute top-4 sm:top-6 left-4 sm:left-6">
                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${game.bgColor} backdrop-blur-sm flex items-center justify-center text-white border border-white/10 group-hover:scale-110 transition-transform`}>
                  {game.icon}
                </div>
              </div>
              <div className="p-4 sm:p-6 pt-3 sm:pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white group-hover:text-purple-300 transition-colors">{game.title}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getDifficultyColor(game.difficulty)}`}>
                    {game.difficulty}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-white/40 leading-relaxed mb-3 sm:mb-4">{game.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/30 font-medium uppercase tracking-wider">{game.category}</span>
                  <div className="flex items-center gap-1 text-purple-400 text-sm font-medium opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    Play
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
                <Gamepad2 className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="font-semibold text-white">Instant Play</h3>
            </div>
            <p className="text-sm text-white/40">No downloads needed. All games run directly in your browser with smooth graphics.</p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-600/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="font-semibold text-white">Touch & Keyboard</h3>
            </div>
            <p className="text-sm text-white/40">Play on any device. Full touch controls on mobile with virtual joystick and action buttons.</p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-amber-600/20 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="font-semibold text-white">Growing Library</h3>
            </div>
            <p className="text-sm text-white/40">New games added regularly. From puzzles to shooters, there's something for everyone.</p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/5 mt-8 sm:mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between text-sm text-white/30">
          <span>GameVerse &copy; 2026</span>
          <span className="hidden sm:inline">Built with love and Three.js</span>
        </div>
      </footer>
    </div>
  );
}
