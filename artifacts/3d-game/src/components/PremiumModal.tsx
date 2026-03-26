import { useState } from "react";
import { Crown, X, Check, Zap, Shield, Palette, Star } from "lucide-react";
import { setPremium } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface PremiumModalProps {
  onClose: () => void;
  onUserChange: () => void;
}

const PERKS = [
  { icon: <Shield className="w-4 h-4" />, text: "Ad-free experience" },
  { icon: <Zap className="w-4 h-4" />, text: "2x XP & coin earnings" },
  { icon: <Palette className="w-4 h-4" />, text: "Exclusive avatars & badges" },
  { icon: <Star className="w-4 h-4" />, text: "Premium badge on profile" },
  { icon: <Crown className="w-4 h-4" />, text: "Early access to new games" },
];

export default function PremiumModal({ onClose, onUserChange }: PremiumModalProps) {
  const [activated, setActivated] = useState(false);

  const handleActivate = () => {
    setPremium(true);
    SFX.win();
    setActivated(true);
    onUserChange();
    setTimeout(() => onClose(), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-[#0e0628] border border-yellow-500/20 rounded-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gradient-to-r from-yellow-500/15 to-amber-500/15 border-b border-yellow-500/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center animate-premium-glow">
              <Crown className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">X-Play Premium</h2>
              <p className="text-[10px] text-yellow-400/60">Unlock the full experience</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {PERKS.map((perk, i) => (
            <div key={i} className="flex items-center gap-3 text-sm" style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="w-7 h-7 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                {perk.icon}
              </div>
              <span className="text-white/70">{perk.text}</span>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-white/5">
          {activated ? (
            <div className="flex items-center justify-center gap-2 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 font-bold animate-reward-pop">
              <Check className="w-5 h-5" />
              Premium Activated!
            </div>
          ) : (
            <button
              onClick={handleActivate}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-white font-bold text-sm hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-yellow-500/20"
            >
              Activate Premium — Free Trial
            </button>
          )}
          <p className="text-[10px] text-white/20 text-center mt-2">No payment required during beta</p>
        </div>
      </div>
    </div>
  );
}
