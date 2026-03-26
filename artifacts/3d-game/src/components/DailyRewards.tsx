import { useState, useEffect } from "react";
import { Gift, X, Check, Coins } from "lucide-react";
import { getDailyData, claimLoginReward, LOGIN_REWARDS } from "@/stores/dailyStore";
import { addCoins, addXP } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface DailyRewardsProps {
  onClose: () => void;
  onUserChange: () => void;
}

export default function DailyRewards({ onClose, onUserChange }: DailyRewardsProps) {
  const [data, setData] = useState(getDailyData);
  const [claimedNow, setClaimedNow] = useState(false);
  const [animDay, setAnimDay] = useState<number | null>(null);

  const canClaim = data.lastClaimedDay < data.loginStreak;

  const handleClaim = () => {
    const reward = claimLoginReward();
    if (reward) {
      addCoins(reward.coins);
      addXP(reward.xp);
      SFX.win();
      setClaimedNow(true);
      setAnimDay(data.lastClaimedDay + 1);
      setData(getDailyData());
      onUserChange();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-[#0e0628] border border-white/10 rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center animate-premium-glow">
              <Gift className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Daily Rewards</h2>
              <p className="text-[10px] text-yellow-400/50">Don't break your streak!</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          <div className="text-center mb-4">
            <div className="text-sm text-white/60">
              Login Streak: <span className="text-yellow-400 font-bold">{data.loginStreak} days</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-4">
            {LOGIN_REWARDS.map((r) => {
              const claimed = r.day <= data.lastClaimedDay;
              const isToday = r.day === data.lastClaimedDay + 1 && canClaim;
              const isAnimating = animDay === r.day;
              return (
                <div
                  key={r.day}
                  className={`flex flex-col items-center p-1.5 rounded-xl text-center transition-all ${
                    claimed
                      ? "bg-green-500/10 border border-green-500/30"
                      : isToday
                        ? "bg-yellow-500/10 border border-yellow-500/40 animate-pulse"
                        : "bg-white/[0.03] border border-white/[0.06]"
                  } ${isAnimating ? "scale-110" : ""}`}
                >
                  <span className="text-[9px] text-white/40">D{r.day}</span>
                  <span className="text-sm my-0.5">
                    {claimed ? <Check className="w-3.5 h-3.5 text-green-400 mx-auto" /> : "🪙"}
                  </span>
                  <span className="text-[9px] font-medium text-white/60">{r.coins}</span>
                </div>
              );
            })}
          </div>

          {canClaim && !claimedNow && (
            <button
              onClick={handleClaim}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-500 text-white font-bold text-sm hover:brightness-110 transition-all active:scale-[0.98]"
            >
              Claim Day {data.lastClaimedDay + 1} Reward
            </button>
          )}

          {claimedNow && (
            <div className="text-center py-3 animate-reward-pop">
              <div className="text-green-400 font-bold text-sm mb-1">🎉 Reward Claimed!</div>
              <div className="text-white/30 text-xs">Come back tomorrow to keep your streak!</div>
            </div>
          )}

          {!canClaim && !claimedNow && (
            <div className="text-center py-3 text-white/40 text-sm">
              Come back tomorrow for your next reward!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
