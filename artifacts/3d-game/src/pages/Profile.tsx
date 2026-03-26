import { useMemo } from "react";
import { User, Trophy, Target, Flame, Gamepad2, Star, Lock, TrendingUp } from "lucide-react";
import { getUser } from "@/stores/userStore";
import { getUserStats } from "@/stores/gameStore";

export default function Profile() {
  const user = useMemo(() => getUser(), []);
  const stats = useMemo(() => getUserStats(user.id), [user.id]);

  const unlockedCount = stats.achievements.filter((a) => a.unlocked).length;

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center mx-auto mb-3 relative">
            <User className="w-8 h-8 text-white" />
            {user.isPremium && (
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center border-2 border-[#0a0520]">
                <Star className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>
          <h1 className="text-xl font-bold text-white">{user.username}</h1>
          <div className="flex items-center justify-center gap-2 mt-1">
            {user.isGuest && (
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/50 text-xs">Guest</span>
            )}
            {user.isPremium && (
              <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-500/20 to-amber-500/20 text-yellow-400 text-xs border border-yellow-500/30">
                Premium
              </span>
            )}
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-xs">
              Level {user.level}
            </span>
          </div>
          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-white/40">
            <span>🪙 {user.coins} coins</span>
            <span>⚡ {user.xp} XP</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <StatCard icon={<Gamepad2 className="w-4 h-4" />} label="Games Played" value={stats.totalGames} color="cyan" />
          <StatCard icon={<Trophy className="w-4 h-4" />} label="Wins" value={stats.wins} color="yellow" />
          <StatCard icon={<Target className="w-4 h-4" />} label="Win Rate" value={`${stats.winRate}%`} color="green" />
          <StatCard icon={<Flame className="w-4 h-4" />} label="Best Streak" value={stats.bestStreak} color="orange" />
        </div>

        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-white/60">Favorite Game</span>
            <span className="text-sm font-medium text-white">{stats.favoriteGame}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/60">Total Score</span>
            <span className="text-sm font-medium text-white">{stats.totalScore.toLocaleString()}</span>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white/80">Achievements</h2>
            <span className="text-xs text-white/40">{unlockedCount}/{stats.achievements.length}</span>
          </div>
          <div className="space-y-1.5">
            {stats.achievements.map((a) => (
              <div
                key={a.id}
                className={`flex items-center gap-3 p-2.5 rounded-xl ${
                  a.unlocked ? "bg-white/[0.04] border border-white/[0.08]" : "bg-white/[0.01] border border-white/[0.03] opacity-50"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${a.unlocked ? "bg-yellow-500/20" : "bg-white/5"}`}>
                  {a.unlocked ? <Star className="w-4 h-4 text-yellow-400" /> : <Lock className="w-4 h-4 text-white/20" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white/80">{a.name}</div>
                  <div className="text-xs text-white/30">{a.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {stats.recentGames.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-white/80 mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Recent Games
            </h2>
            <div className="space-y-1">
              {stats.recentGames.map((g) => (
                <div key={g.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <div>
                    <div className="text-sm text-white/70">{g.gameName}</div>
                    <div className="text-xs text-white/30">{new Date(g.date).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-white/80">{g.score} pts</div>
                    <div className={`text-xs ${g.won ? "text-green-400" : "text-red-400"}`}>{g.won ? "Won" : "Lost"}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    cyan: "from-cyan-500/10 to-cyan-500/5 border-cyan-500/20 text-cyan-400",
    yellow: "from-yellow-500/10 to-yellow-500/5 border-yellow-500/20 text-yellow-400",
    green: "from-green-500/10 to-green-500/5 border-green-500/20 text-green-400",
    orange: "from-orange-500/10 to-orange-500/5 border-orange-500/20 text-orange-400",
  };
  return (
    <div className={`p-3 rounded-xl bg-gradient-to-br border ${colors[color]}`}>
      <div className="flex items-center gap-1.5 mb-1">{icon}<span className="text-xs text-white/40">{label}</span></div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}
