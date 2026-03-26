import { useEffect, useState, useRef } from "react";
import Confetti from "./Confetti";
import { SFX } from "@/lib/sounds";

interface Props {
  show: boolean;
  title: string;
  subtitle?: string;
  isWin: boolean;
  score?: number;
  scoreLabel?: string;
  onRestart: () => void;
  onBack: () => void;
  extraContent?: React.ReactNode;
  coinsEarned?: number;
  xpEarned?: number;
  streak?: number;
}

function CountUp({ target, duration = 800 }: { target: number; duration?: number }) {
  const [val, setVal] = useState(0);
  const startRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = performance.now();
    const animate = () => {
      const elapsed = performance.now() - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [target, duration]);

  return <>{val}</>;
}

export default function GameOverModal({
  show,
  title,
  subtitle,
  isWin,
  score,
  scoreLabel,
  onRestart,
  onBack,
  extraContent,
  coinsEarned = 0,
  xpEarned = 0,
  streak = 0,
}: Props) {
  const [shakeClass, setShakeClass] = useState("");
  const soundPlayed = useRef(false);

  useEffect(() => {
    if (!show) {
      soundPlayed.current = false;
      return undefined;
    }
    if (soundPlayed.current) return undefined;
    soundPlayed.current = true;

    if (isWin) {
      SFX.win();
      return undefined;
    } else {
      SFX.lose();
      setShakeClass("animate-shake");
      const timer = setTimeout(() => setShakeClass(""), 500);
      return () => clearTimeout(timer);
    }
  }, [show, isWin]);

  if (!show) return null;

  return (
    <>
      <Confetti active={isWin && show} />
      <div className={`fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm ${shakeClass}`}>
        <div className="text-center p-6 sm:p-8 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 max-w-sm w-full animate-modal-in">
          <div className={`text-4xl mb-3 ${isWin ? "animate-bounce" : ""}`}>
            {isWin ? "🏆" : "😞"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1">{title}</h2>
          {subtitle && <p className="text-white/50 text-sm mb-2">{subtitle}</p>}
          {score !== undefined && (
            <p className="text-2xl font-bold text-[#00D9FF] mb-1">
              <CountUp target={score} /> {scoreLabel || "pts"}
            </p>
          )}
          {(coinsEarned > 0 || xpEarned > 0) && (
            <div className="flex items-center justify-center gap-4 my-3">
              {coinsEarned > 0 && (
                <div className="animate-reward-pop flex items-center gap-1 px-3 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20">
                  <span className="text-yellow-400 text-sm">🪙</span>
                  <span className="text-yellow-400 font-bold text-sm">+<CountUp target={coinsEarned} /></span>
                </div>
              )}
              {xpEarned > 0 && (
                <div className="animate-reward-pop flex items-center gap-1 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20" style={{ animationDelay: "0.15s" }}>
                  <span className="text-cyan-400 text-sm">⚡</span>
                  <span className="text-cyan-400 font-bold text-sm">+<CountUp target={xpEarned} /> XP</span>
                </div>
              )}
            </div>
          )}
          {streak > 1 && isWin && (
            <div className="flex items-center justify-center gap-1 mb-2 animate-streak-fire">
              <span className="text-orange-400 font-bold text-sm">🔥 {streak} Win Streak!</span>
            </div>
          )}
          {extraContent}
          <div className="flex gap-3 justify-center mt-5">
            <button
              onClick={onRestart}
              className="px-6 py-2.5 bg-gradient-to-r from-[#00D9FF] to-[#8b5cf6] hover:brightness-110 rounded-xl text-white font-bold text-sm transition-all active:scale-95 shadow-lg shadow-[#00D9FF]/20 animate-nudge"
            >
              Play Again
            </button>
            <button
              onClick={onBack}
              className="px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-white font-medium text-sm transition-all active:scale-95"
            >
              Lobby
            </button>
          </div>
          {isWin && (
            <p className="text-[10px] text-white/20 mt-3">Keep playing to increase your streak bonus!</p>
          )}
        </div>
      </div>
    </>
  );
}
