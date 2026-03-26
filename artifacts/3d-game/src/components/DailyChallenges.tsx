import { useState } from "react";
import { Target, Check, Gift } from "lucide-react";
import { getDailyData, claimChallengeReward, type DailyChallenge } from "@/stores/dailyStore";
import { addCoins, addXP } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface DailyChallengesProps {
  onUserChange: () => void;
}

export default function DailyChallenges({ onUserChange }: DailyChallengesProps) {
  const [data, setData] = useState(getDailyData);

  const handleClaim = (id: string) => {
    const reward = claimChallengeReward(id);
    if (reward) {
      addCoins(reward.coins);
      addXP(reward.xp);
      SFX.win();
      setData(getDailyData());
      onUserChange();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-1">
        <Target className="w-4 h-4 text-cyan-400" />
        <h3 className="text-sm font-semibold text-white/80">Daily Challenges</h3>
      </div>
      {data.challenges.map((ch) => {
        const complete = ch.progress >= ch.target;
        const claimed = ch.claimed === true;
        const pct = Math.min((ch.progress / ch.target) * 100, 100);

        return (
          <div
            key={ch.id}
            className={`p-3 rounded-xl border transition-all ${
              claimed
                ? "bg-green-500/5 border-green-500/20 opacity-60"
                : complete
                  ? "bg-yellow-500/5 border-yellow-500/30"
                  : "bg-white/[0.03] border-white/[0.06]"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div>
                <div className="text-sm font-medium text-white/80">{ch.title}</div>
                <div className="text-xs text-white/40">{ch.description}</div>
              </div>
              <div className="text-xs text-right text-white/50">
                <span className="text-cyan-400">{ch.reward.coins}</span> 🪙
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    complete ? "bg-green-400" : "bg-cyan-400"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[10px] text-white/40 min-w-[40px] text-right">
                {Math.min(ch.progress, ch.target)}/{ch.target}
              </span>

              {complete && !claimed && (
                <button
                  onClick={() => handleClaim(ch.id)}
                  className="px-2 py-0.5 rounded-lg bg-yellow-500/20 text-yellow-400 text-[10px] font-medium hover:bg-yellow-500/30 transition-colors"
                >
                  Claim
                </button>
              )}
              {claimed && <Check className="w-3.5 h-3.5 text-green-400" />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
