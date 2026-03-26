import { useState, useCallback, useEffect } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function rollDice(): number { return Math.floor(Math.random() * 6) + 1; }

function ThinkingIndicator() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-red-300 text-xs font-medium">AI rolling{dots}</span>
    </div>
  );
}

function TumblingDie({ value, rolling, index }: { value: number; rolling: boolean; index: number }) {
  const isOne = value === 1;
  return (
    <div className={`w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-3xl relative overflow-hidden ${
      isOne ? "text-red-400" : "text-white"
    }`}>
      {rolling ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="text-3xl"
            style={{
              animation: `tumble${index} 0.15s linear infinite`,
            }}
          >
            {DICE_FACES[Math.floor(Math.random() * 6)]}
          </div>
        </div>
      ) : (
        <span className="transition-all duration-300 transform scale-100">{DICE_FACES[value - 1]}</span>
      )}
      <style>{`
        @keyframes tumble${index} {
          0% { transform: rotateX(0deg) rotateZ(0deg) scale(1); }
          25% { transform: rotateX(90deg) rotateZ(45deg) scale(1.1); }
          50% { transform: rotateX(180deg) rotateZ(90deg) scale(0.9); }
          75% { transform: rotateX(270deg) rotateZ(135deg) scale(1.1); }
          100% { transform: rotateX(360deg) rotateZ(180deg) scale(1); }
        }
      `}</style>
    </div>
  );
}

export default function DiceGame({ onBack }: { onBack: () => void }) {
  const [playerTotal, setPlayerTotal] = useState(0);
  const [aiTotal, setAiTotal] = useState(0);
  const [turnScore, setTurnScore] = useState(0);
  const [dice, setDice] = useState<number[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState("Roll or Hold to bank points");
  const [gameOver, setGameOver] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const TARGET = 100;

  const handleRoll = useCallback(() => {
    if (!isPlayerTurn || rolling || gameOver) return;
    setRolling(true);
    SFX.roll();
    const d1 = rollDice();
    const d2 = rollDice();

    setDice([Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]);

    setTimeout(() => {
      setDice([d1, d2]);
      setRolling(false);
      if (d1 === 1 && d2 === 1) {
        SFX.wrong();
        setPlayerTotal(0);
        setTurnScore(0);
        setMessage("Double 1s! Total reset to 0!");
        setTimeout(() => switchToAI(), 1200);
      } else if (d1 === 1 || d2 === 1) {
        SFX.wrong();
        setTurnScore(0);
        setMessage("Rolled a 1! Turn score lost");
        setTimeout(() => switchToAI(), 1200);
      } else {
        const sum = d1 + d2;
        const bonus = d1 === d2 ? sum * 2 : sum;
        if (d1 === d2) SFX.streak();
        else SFX.hit();
        setTurnScore(t => t + bonus);
        setMessage(d1 === d2 ? `Doubles! +${bonus} points` : `+${sum} points`);
      }
    }, 600);
  }, [isPlayerTurn, rolling, gameOver]);

  const handleHold = useCallback(() => {
    if (!isPlayerTurn || rolling || gameOver || turnScore === 0) return;
    SFX.coinWin();
    const newTotal = playerTotal + turnScore;
    setPlayerTotal(newTotal); setTurnScore(0); setMessage(`Banked ${turnScore} points!`);
    if (newTotal >= TARGET) { setGameOver(true); setMessage("You win!"); return; }
    setTimeout(() => switchToAI(), 800);
  }, [isPlayerTurn, rolling, gameOver, turnScore, playerTotal]);

  const switchToAI = useCallback(() => {
    setIsPlayerTurn(false);
    setAiThinking(true);
    setTurnScore(0);
    setDice([]);
    setTimeout(() => aiPlay(aiTotal, 0), 600);
  }, [aiTotal]);

  const aiPlay = useCallback((total: number, turnPts: number) => {
    SFX.roll();
    const d1 = rollDice(); const d2 = rollDice();
    setRolling(true);
    setDice([Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]);

    setTimeout(() => {
      setDice([d1, d2]);
      setRolling(false);

      if (d1 === 1 && d2 === 1) {
        setAiTotal(0);
        setMessage("AI rolled double 1s! Reset!");
        setTimeout(() => { setIsPlayerTurn(true); setAiThinking(false); setDice([]); setMessage("Your turn"); }, 1000);
        return;
      }
      if (d1 === 1 || d2 === 1) {
        setMessage("AI rolled a 1! Lost turn");
        setTimeout(() => { setIsPlayerTurn(true); setAiThinking(false); setDice([]); setMessage("Your turn"); }, 1000);
        return;
      }

      const sum = d1 === d2 ? (d1 + d2) * 2 : d1 + d2;
      const newTurn = turnPts + sum;
      setTurnScore(newTurn);
      setMessage(`AI rolled ${d1}+${d2} = +${sum}`);

      const shouldHold = newTurn >= 20 || total + newTurn >= TARGET || (total > 70 && newTurn >= 15);
      if (shouldHold) {
        const newTotal = total + newTurn;
        setTimeout(() => {
          setAiTotal(newTotal);
          setTurnScore(0);
          setMessage(`AI banked ${newTurn}`);
          if (newTotal >= TARGET) { setGameOver(true); setMessage("AI wins!"); setAiThinking(false); return; }
          setTimeout(() => { setIsPlayerTurn(true); setAiThinking(false); setDice([]); setMessage("Your turn"); }, 800);
        }, 600);
      } else {
        setTimeout(() => aiPlay(total, newTurn), 700);
      }
    }, 500);
  }, []);

  const restart = () => {
    setPlayerTotal(0); setAiTotal(0); setTurnScore(0); setDice([]);
    setIsPlayerTurn(true); setRolling(false); setMessage("Roll or Hold");
    setGameOver(false); setAiThinking(false);
  };

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center">
      <div className="w-full px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95 transition-transform">Back</button>
        <span className="text-white/40 text-xs">First to {TARGET}</span>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm px-4">
        <div className="grid grid-cols-2 gap-3 w-full mb-6">
          <div className={`rounded-xl p-3 border transition-all duration-300 ${isPlayerTurn ? "border-[#00D9FF]/50 bg-[#00D9FF]/5 shadow-lg shadow-[#00D9FF]/10" : "border-white/10 bg-white/5"}`}>
            <p className="text-xs font-bold text-[#00D9FF] mb-1">You</p>
            <p className="text-2xl font-bold text-white">{playerTotal}</p>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#00D9FF] transition-all duration-500 ease-out" style={{ width: `${Math.min(100, playerTotal)}%` }} />
            </div>
          </div>
          <div className={`rounded-xl p-3 border transition-all duration-300 ${!isPlayerTurn ? "border-red-500/50 bg-red-500/5 shadow-lg shadow-red-500/10" : "border-white/10 bg-white/5"}`}>
            <p className="text-xs font-bold text-red-400 mb-1">AI</p>
            <p className="text-2xl font-bold text-white">{aiTotal}</p>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-red-500 transition-all duration-500 ease-out" style={{ width: `${Math.min(100, aiTotal)}%` }} />
            </div>
          </div>
        </div>
        <div className="flex gap-4 mb-4">
          {dice.length > 0 ? dice.map((d, i) => (
            <TumblingDie key={i} value={d} rolling={rolling} index={i} />
          )) : (
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/20 text-2xl">🎲</div>
          )}
        </div>
        {turnScore > 0 && (
          <div className={`px-4 py-1.5 bg-amber-500/20 rounded-lg mb-4 ${turnScore >= 20 ? "animate-glow-pulse" : "animate-pulse"}`}>
            <span className="text-amber-400 text-sm font-bold">Turn: +{turnScore}</span>
          </div>
        )}

        <div className="h-6 mb-4">
          {aiThinking && !isPlayerTurn ? <ThinkingIndicator /> : (
            <p className="text-white/60 text-sm text-center">{message}</p>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={handleRoll} disabled={!isPlayerTurn || rolling || gameOver}
            className="px-6 py-2.5 bg-[#00D9FF] hover:brightness-110 disabled:bg-white/10 disabled:text-white/30 rounded-xl text-white font-bold text-sm transition-all active:scale-95"
          >{rolling ? "..." : "Roll"}</button>
          <button onClick={handleHold} disabled={!isPlayerTurn || rolling || gameOver || turnScore === 0}
            className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:bg-white/10 disabled:text-white/30 rounded-xl text-white font-bold text-sm transition-all active:scale-95"
          >Hold</button>
        </div>
      </div>
      <GameOverModal show={gameOver} title={playerTotal >= TARGET ? "You Win!" : "AI Wins!"} isWin={playerTotal >= TARGET} subtitle={`${playerTotal} - ${aiTotal}`} onRestart={restart} onBack={onBack} />
    </div>
  );
}
