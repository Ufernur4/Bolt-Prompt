import { useState } from "react";
import { Sword, Lock, Check, Crown, Zap } from "lucide-react";
import { getBattlePass, SEASON_REWARDS, claimBPReward, upgradeToPremium, getXPProgress, type BPReward } from "@/stores/battlePassStore";
import { addCoins, addXP } from "@/stores/userStore";
import { purchaseItem } from "@/stores/shopStore";
import { SFX } from "@/lib/sounds";

interface BattlePassProps {
  onUserChange: () => void;
}

export default function BattlePass({ onUserChange }: BattlePassProps) {
  const [bp, setBp] = useState(getBattlePass);
  const xpProgress = getXPProgress();

  const handleClaim = (level: number, tier: "free" | "premium") => {
    if (claimBPReward(level, tier)) {
      const reward = SEASON_REWARDS.find((r) => r.level === level);
      if (reward) {
        const r = tier === "free" ? reward.free : reward.premium;
        if (r.type === "coins" && r.amount) addCoins(r.amount);
        if (r.type === "xp" && r.amount) addXP(r.amount);
        if ((r.type === "avatar" || r.type === "badge" || r.type === "emote") && r.itemId) {
          purchaseItem(r.itemId);
        }
      }
      SFX.win();
      setBp(getBattlePass());
      onUserChange();
    }
  };

  const handleUpgrade = () => {
    setBp(upgradeToPremium());
    SFX.win();
  };

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
            <Sword className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white">Battle Pass</h1>
            <p className="text-white/40 text-xs">Season {bp.season}</p>
          </div>
          {!bp.isPremium && (
            <button
              onClick={handleUpgrade}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-yellow-500 to-amber-500 text-white text-xs font-bold hover:brightness-110 transition-all"
            >
              <Crown className="w-3 h-3 inline mr-1" />
              Upgrade
            </button>
          )}
          {bp.isPremium && (
            <span className="px-2 py-1 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-medium">
              Premium
            </span>
          )}
        </div>

        <div className="mb-4 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/60">Level {bp.level}</span>
            <span className="text-sm text-white/60">{bp.level < 10 ? `Level ${bp.level + 1}` : "MAX"}</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-500"
              style={{ width: `${bp.level >= 10 ? 100 : xpProgress.percent}%` }}
            />
          </div>
          <div className="text-xs text-white/40 text-center">
            {bp.level >= 10 ? "MAX LEVEL" : `${xpProgress.current} / ${xpProgress.max} XP`}
          </div>
        </div>

        <div className="space-y-2">
          {SEASON_REWARDS.map((reward) => {
            const unlocked = reward.level <= bp.level;
            const freeClaimed = bp.claimedFree.includes(reward.level);
            const premClaimed = bp.claimedPremium.includes(reward.level);

            return (
              <div
                key={reward.level}
                className={`flex items-center gap-2 p-3 rounded-xl border ${
                  unlocked ? "bg-white/[0.04] border-white/[0.08]" : "bg-white/[0.01] border-white/[0.04] opacity-50"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                  unlocked ? "bg-cyan-500/20 text-cyan-400" : "bg-white/5 text-white/20"
                }`}>
                  {reward.level}
                </div>

                <RewardSlot
                  reward={reward.free}
                  unlocked={unlocked}
                  claimed={freeClaimed}
                  onClaim={() => handleClaim(reward.level, "free")}
                  tier="free"
                />

                <div className="w-px h-8 bg-white/10" />

                <RewardSlot
                  reward={reward.premium}
                  unlocked={unlocked && bp.isPremium}
                  claimed={premClaimed}
                  onClaim={() => handleClaim(reward.level, "premium")}
                  tier="premium"
                  locked={!bp.isPremium}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RewardSlot({
  reward,
  unlocked,
  claimed,
  onClaim,
  tier,
  locked,
}: {
  reward: { emoji: string; label: string };
  unlocked: boolean;
  claimed: boolean;
  onClaim: () => void;
  tier: "free" | "premium";
  locked?: boolean;
}) {
  return (
    <div className="flex-1 flex items-center gap-2">
      <span className="text-lg">{reward.emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-white/70 truncate">{reward.label}</div>
        <div className={`text-[9px] ${tier === "premium" ? "text-yellow-400/60" : "text-white/30"}`}>
          {tier === "premium" ? "Premium" : "Free"}
        </div>
      </div>
      {locked && <Lock className="w-3 h-3 text-white/20" />}
      {!locked && unlocked && !claimed && (
        <button
          onClick={onClaim}
          className="px-2 py-0.5 rounded text-[9px] font-medium bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors"
        >
          Claim
        </button>
      )}
      {claimed && <Check className="w-3.5 h-3.5 text-green-400" />}
    </div>
  );
}
