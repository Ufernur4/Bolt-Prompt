import { useState, useMemo, useCallback } from "react";
import {
  Grid3X3, Crown, Circle, Palette, Brain, Trophy, Crosshair, Disc,
  Bomb, Bug, Dice5, Target, Zap, Users, Volume2, VolumeX, Gift, Flame, TrendingUp,
} from "lucide-react";
import { getLayoutConfig, getSettings, type LayoutConfig } from "@/stores/settingsStore";
import { SFX, isMuted, toggleMute } from "@/lib/sounds";
import { DashboardBackground } from "@/components/DashboardBackgrounds";
import DailyChallenges from "@/components/DailyChallenges";
import { getDailyData } from "@/stores/dailyStore";
import { getUser } from "@/stores/userStore";

interface GameInfo {
  id: string;
  title: string;
  icon: React.ReactNode;
  color: string;
  category: string;
}

const HOT_GAMES = ["chess", "connect4", "bowling", "darts"];
const PLAYER_COUNTS: Record<string, number> = {
  tictactoe: 342, chess: 1247, checkers: 189, connect4: 876,
  memory: 234, trivia: 567, bowling: 934, darts: 712,
  reversi: 156, minesweeper: 423, snake: 678, ludo: 345,
  dice: 198, roulette: 456,
};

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

interface LobbyProps {
  onSelectGame: (id: string) => void;
  layoutKey?: number;
  onShowDailyReward: () => void;
  onUserChange: () => void;
}

function GameCardDefault({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  const isHot = HOT_GAMES.includes(game.id);
  const players = PLAYER_COUNTS[game.id] || 0;
  return (
    <button onClick={onClick} className="game-card-3d group relative flex flex-col items-center p-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] hover:border-[#00D9FF]/20">
      {isHot && (
        <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full text-[8px] font-bold text-white animate-hot-badge z-10">HOT</span>
      )}
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${game.color} flex items-center justify-center text-white mb-2 group-hover:scale-110 group-hover:shadow-xl transition-all duration-200 shadow-lg`}>
        {game.icon}
      </div>
      <span className="text-xs font-medium text-white/70 text-center leading-tight group-hover:text-white/90 transition-colors">{game.title}</span>
      {players > 0 && (
        <span className="text-[9px] text-white/25 mt-0.5">{players > 999 ? `${(players / 1000).toFixed(1)}k` : players} playing</span>
      )}
    </button>
  );
}

function GameCardCompact({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center p-2 rounded-xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-95 hover:bg-white/[0.06]">
      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center text-white mb-1.5 group-hover:scale-110 transition-transform`}>
        <div className="scale-75">{game.icon}</div>
      </div>
      <span className="text-[10px] font-medium text-white/60 text-center leading-tight truncate w-full">{game.title}</span>
    </button>
  );
}

function GameCardLarge({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex items-center gap-4 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-[0.98] hover:bg-white/[0.06] hover:border-white/[0.12]">
      <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center text-white group-hover:scale-105 transition-transform shadow-lg flex-shrink-0`}>
        {game.icon}
      </div>
      <div className="text-left">
        <span className="text-sm font-semibold text-white/80">{game.title}</span>
        <div className="text-xs text-white/30 mt-0.5">{game.category}</div>
      </div>
    </button>
  );
}

function GameCardList({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex items-center gap-3 p-3 rounded-xl border border-white/[0.04] bg-white/[0.02] transition-all active:scale-[0.99] hover:bg-white/[0.06] w-full">
      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center text-white flex-shrink-0`}>
        <div className="scale-75">{game.icon}</div>
      </div>
      <span className="text-sm font-medium text-white/70 flex-1 text-left">{game.title}</span>
      <span className="text-xs text-white/20 px-2 py-0.5 rounded-full bg-white/5">{game.category}</span>
    </button>
  );
}

function GameCardIcon({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex items-center justify-center p-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-90 hover:bg-white/[0.06]" title={game.title}>
      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center text-white group-hover:scale-110 transition-transform`}>
        <div className="scale-75">{game.icon}</div>
      </div>
    </button>
  );
}

function GameCardMinimal({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center p-3 rounded-xl transition-all active:scale-95 hover:bg-white/[0.04]">
      <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${game.color} flex items-center justify-center text-white mb-2 group-hover:scale-110 transition-transform`}>
        <div className="scale-75">{game.icon}</div>
      </div>
      <span className="text-xs font-medium text-white/60">{game.title}</span>
    </button>
  );
}

function GameCardDetailed({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col p-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-[0.98] hover:bg-white/[0.06] hover:border-white/[0.12]">
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center text-white flex-shrink-0`}>
          <div className="scale-75">{game.icon}</div>
        </div>
        <div className="text-left">
          <span className="text-sm font-medium text-white/80">{game.title}</span>
          <div className="text-[10px] text-white/30">{game.category}</div>
        </div>
      </div>
      <div className="text-[10px] text-white/20">Tap to play</div>
    </button>
  );
}

function GameCardCozy({ game, onClick }: { game: GameInfo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] transition-all active:scale-95 hover:bg-white/[0.06] hover:border-white/[0.12]">
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center text-white mb-3 group-hover:scale-110 transition-transform shadow-lg`}>
        {game.icon}
      </div>
      <span className="text-sm font-medium text-white/70 text-center">{game.title}</span>
      <span className="text-[10px] text-white/30 mt-0.5">{game.category}</span>
    </button>
  );
}

function renderGameCard(game: GameInfo, layout: LayoutConfig, onClick: () => void) {
  const cardComponents: Record<string, typeof GameCardDefault> = {
    default: GameCardDefault,
    compact: GameCardCompact,
    large: GameCardLarge,
    list: GameCardList,
    icon: GameCardIcon,
    minimal: GameCardMinimal,
    detailed: GameCardDetailed,
    cozy: GameCardCozy,
  };
  const Card = cardComponents[layout.cardStyle] || GameCardDefault;
  return <Card key={game.id} game={game} onClick={onClick} />;
}

export default function Lobby({ onSelectGame, layoutKey, onShowDailyReward, onUserChange }: LobbyProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const layout = useMemo(() => getLayoutConfig(), [layoutKey]);
  const settings = useMemo(() => getSettings(), [layoutKey]);
  const [muted, setMuted] = useState(isMuted());
  const user = useMemo(() => getUser(), [layoutKey]);
  const dailyData = useMemo(() => getDailyData(), []);
  const canClaimReward = dailyData.lastClaimedDay < dailyData.loginStreak;

  const filteredGames = selectedCategory === "All" ? GAMES : GAMES.filter((g) => g.category === selectedCategory);

  const handleCategoryClick = useCallback((cat: string) => {
    SFX.tap();
    setSelectedCategory(cat);
  }, []);

  const handleGameSelect = useCallback((id: string) => {
    SFX.click();
    setTimeout(() => onSelectGame(id), 150);
  }, [onSelectGame]);

  const handleMuteToggle = useCallback(() => {
    const newMuted = toggleMute();
    setMuted(newMuted);
    if (!newMuted) SFX.tap();
  }, []);

  return (
    <div className="min-h-screen bg-[#050210] relative overflow-hidden">
      <DashboardBackground variant={settings.theme || "cyberpunk"} />

      <header className="border-b border-white/5 sticky top-0 z-20 bg-[#050210]/80 backdrop-blur-md">
        <div className="max-w-lg mx-auto px-3 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 pl-10">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00D9FF] to-[#8b5cf6] flex items-center justify-center animate-glow-pulse">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-base font-bold text-white tracking-tight">X-Play</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-white/40">
            <button
              onClick={handleMuteToggle}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors active:scale-90"
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX className="w-4 h-4 text-white/40" /> : <Volume2 className="w-4 h-4 text-[#00D9FF]" />}
            </button>
            {canClaimReward && (
              <button
                onClick={onShowDailyReward}
                className="p-1.5 rounded-lg bg-yellow-500/10 hover:bg-yellow-500/20 transition-colors animate-pulse border border-yellow-500/20"
                aria-label="Daily Reward"
              >
                <Gift className="w-4 h-4 text-yellow-400" />
              </button>
            )}
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>2.4k</span>
            </div>
            <div className="flex items-center gap-1 text-[#00D9FF]">
              <Trophy className="w-3.5 h-3.5" />
              <span>{GAMES.length} Games</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-3 py-4 relative">
        <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryClick(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap active:scale-95 ${
                selectedCategory === cat
                  ? "bg-[#00D9FF] text-white shadow-md shadow-[#00D9FF]/20"
                  : "bg-white/5 text-white/40 active:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {!user.isGuest && (
          <div className="mb-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-white/70">{user.username}</span>
                <span className="text-xs text-cyan-400 font-bold">Lv.{user.level}</span>
                {dailyData.loginStreak >= 3 && (
                  <span className="flex items-center gap-0.5 text-[10px] text-orange-400 animate-streak-fire font-bold">
                    <Flame className="w-3 h-3" />{dailyData.loginStreak}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-white/40">
                <span>🪙 {user.coins.toLocaleString()}</span>
                <span className="flex items-center gap-0.5"><TrendingUp className="w-3 h-3 text-green-400" />{user.xp} XP</span>
              </div>
            </div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full animate-xp-fill" style={{ width: `${Math.min((user.xp % 1000) / 10, 100)}%` }} />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[9px] text-white/20">{user.xp % 1000}/1000 XP to next level</span>
              {user.isPremium && <span className="text-[9px] text-yellow-400 font-bold">⭐ PREMIUM</span>}
            </div>
          </div>
        )}

        {selectedCategory === "All" && (
          <button
            onClick={() => handleGameSelect(GAMES[Math.floor(Date.now() / 86400000) % GAMES.length].id)}
            className="game-card-3d w-full mb-3 p-3 rounded-2xl bg-gradient-to-r from-purple-500/10 via-cyan-500/10 to-purple-500/10 border border-cyan-500/20 flex items-center gap-3 hover:border-cyan-500/40 transition-all group"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00D9FF] to-[#8b5cf6] flex items-center justify-center text-white shadow-lg shadow-cyan-500/20 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <div className="flex-1 text-left">
              <div className="text-[10px] text-cyan-400/60 uppercase tracking-wider font-bold">Game of the Day</div>
              <div className="text-sm font-bold text-white">{GAMES[Math.floor(Date.now() / 86400000) % GAMES.length].title}</div>
              <div className="text-[10px] text-white/30">Play now for 2x XP bonus!</div>
            </div>
            <span className="px-2 py-1 rounded-full text-[10px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 animate-nudge">
              Play →
            </span>
          </button>
        )}

        <div className={`grid ${layout.gridCols} gap-2.5 mb-4`}>
          {filteredGames.map((game) => renderGameCard(game, layout, () => handleGameSelect(game.id)))}
        </div>

        <DailyChallenges onUserChange={onUserChange} />
      </main>
    </div>
  );
}
