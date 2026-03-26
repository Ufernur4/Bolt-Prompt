import { useMemo } from "react";
import { BarChart3, TrendingUp, Clock, Award, Gamepad2 } from "lucide-react";
import { getUser } from "@/stores/userStore";
import { getUserStats, getGameHistory } from "@/stores/gameStore";

export default function Analytics() {
  const user = useMemo(() => getUser(), []);
  const stats = useMemo(() => getUserStats(user.id), [user.id]);
  const history = useMemo(() => getGameHistory().filter(g => g.userId === user.id), [user.id]);

  const gameStats = useMemo(() => {
    const map = new Map<string, { wins: number; total: number; totalScore: number }>();
    for (const g of history) {
      const cur = map.get(g.gameName) || { wins: 0, total: 0, totalScore: 0 };
      cur.total++;
      if (g.won) cur.wins++;
      cur.totalScore += g.score;
      map.set(g.gameName, cur);
    }
    return Array.from(map.entries())
      .map(([name, data]) => ({
        name,
        wins: data.wins,
        total: data.total,
        winRate: data.total > 0 ? Math.round((data.wins / data.total) * 100) : 0,
        avgScore: data.total > 0 ? Math.round(data.totalScore / data.total) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [history]);

  const recentTrend = useMemo(() => {
    const recent = history.slice(0, 20);
    const wins = recent.filter((g) => g.won).length;
    const total = recent.length;
    return total > 0 ? Math.round((wins / total) * 100) : 0;
  }, [history]);

  const maxGameTotal = Math.max(...gameStats.map((g) => g.total), 1);

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Analytics</h1>
            <p className="text-white/40 text-xs">Your performance insights</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <OverviewCard
            icon={<Gamepad2 className="w-4 h-4" />}
            label="Total Games"
            value={stats.totalGames}
            color="cyan"
          />
          <OverviewCard
            icon={<Award className="w-4 h-4" />}
            label="Win Rate"
            value={`${stats.winRate}%`}
            color="green"
          />
          <OverviewCard
            icon={<TrendingUp className="w-4 h-4" />}
            label="Recent Form"
            value={`${recentTrend}%`}
            color={recentTrend >= 50 ? "green" : "orange"}
          />
          <OverviewCard
            icon={<Clock className="w-4 h-4" />}
            label="Total Score"
            value={stats.totalScore.toLocaleString()}
            color="purple"
          />
        </div>

        {gameStats.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white/80 mb-3">Win Rate by Game</h2>
            <div className="space-y-2">
              {gameStats.map((g) => (
                <div key={g.name} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-white/70">{g.name}</span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-white/40">{g.total} games</span>
                      <span className={`font-medium ${g.winRate >= 60 ? "text-green-400" : g.winRate >= 40 ? "text-yellow-400" : "text-red-400"}`}>
                        {g.winRate}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        g.winRate >= 60 ? "bg-green-400" : g.winRate >= 40 ? "bg-yellow-400" : "bg-red-400"
                      }`}
                      style={{ width: `${g.winRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {gameStats.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white/80 mb-3">Games Played</h2>
            <div className="space-y-1.5">
              {gameStats.map((g) => (
                <div key={g.name} className="flex items-center gap-2">
                  <span className="text-xs text-white/50 w-24 truncate">{g.name}</span>
                  <div className="flex-1 h-4 rounded bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded bg-gradient-to-r from-cyan-500 to-purple-500 transition-all duration-500 flex items-center justify-end pr-1"
                      style={{ width: `${(g.total / maxGameTotal) * 100}%` }}
                    >
                      {g.total > 1 && <span className="text-[9px] text-white font-medium">{g.total}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {gameStats.length === 0 && (
          <div className="text-center py-12 text-white/30 text-sm">
            Play some games to see your analytics!
          </div>
        )}
      </div>
    </div>
  );
}

function OverviewCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    cyan: "from-cyan-500/10 to-cyan-500/5 border-cyan-500/20 text-cyan-400",
    green: "from-green-500/10 to-green-500/5 border-green-500/20 text-green-400",
    orange: "from-orange-500/10 to-orange-500/5 border-orange-500/20 text-orange-400",
    purple: "from-purple-500/10 to-purple-500/5 border-purple-500/20 text-purple-400",
  };
  return (
    <div className={`p-3 rounded-xl bg-gradient-to-br border ${colors[color]}`}>
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs text-white/40">{label}</span>
      </div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}
