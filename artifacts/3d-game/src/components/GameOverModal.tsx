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
}: Props) {
  const [shakeClass, setShakeClass] = useState("");
  const soundPlayed = useRef(false);

  useEffect(() => {
    if (!show) {
      soundPlayed.current = false;
      return;
    }
    if (soundPlayed.current) return;
    soundPlayed.current = true;

    if (isWin) {
      SFX.win();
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
          {extraContent}
          <div className="flex gap-3 justify-center mt-5">
            <button
              onClick={onRestart}
              className="px-6 py-2.5 bg-gradient-to-r from-[#00D9FF] to-[#8b5cf6] hover:brightness-110 rounded-xl text-white font-bold text-sm transition-all active:scale-95 shadow-lg shadow-[#00D9FF]/20"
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
        </div>
      </div>
    </>
  );
}
