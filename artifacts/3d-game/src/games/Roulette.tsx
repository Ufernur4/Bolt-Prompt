import { useState, useCallback } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const isRed = (n: number) => RED_NUMBERS.includes(n);

type BetType = "red" | "black" | "odd" | "even" | "1-18" | "19-36" | "1-12" | "13-24" | "25-36" | number;

function getPayoutMultiplier(bet: BetType): number {
  if (typeof bet === "number") return 36;
  if (bet === "red" || bet === "black" || bet === "odd" || bet === "even" || bet === "1-18" || bet === "19-36") return 2;
  return 3;
}

function isWinningBet(bet: BetType, result: number): boolean {
  if (result === 0) return bet === 0;
  if (typeof bet === "number") return bet === result;
  if (bet === "red") return isRed(result);
  if (bet === "black") return !isRed(result) && result !== 0;
  if (bet === "odd") return result % 2 === 1;
  if (bet === "even") return result % 2 === 0;
  if (bet === "1-18") return result >= 1 && result <= 18;
  if (bet === "19-36") return result >= 19 && result <= 36;
  if (bet === "1-12") return result >= 1 && result <= 12;
  if (bet === "13-24") return result >= 13 && result <= 24;
  if (bet === "25-36") return result >= 25 && result <= 36;
  return false;
}

export default function Roulette({ onBack }: { onBack: () => void }) {
  const [coins, setCoins] = useState(1000);
  const [betAmount, setBetAmount] = useState(10);
  const [bets, setBets] = useState<{ type: BetType; amount: number }[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState("Place your bets!");
  const [history, setHistory] = useState<number[]>([]);
  const [wheelAngle, setWheelAngle] = useState(0);

  const totalBet = bets.reduce((s, b) => s + b.amount, 0);

  const placeBet = useCallback((type: BetType) => {
    if (spinning || coins - totalBet < betAmount) return;
    SFX.tap();
    setBets(prev => {
      const existing = prev.find(b => b.type === type);
      if (existing) return prev.map(b => b.type === type ? { ...b, amount: b.amount + betAmount } : b);
      return [...prev, { type, amount: betAmount }];
    });
  }, [spinning, coins, totalBet, betAmount]);

  const spin = useCallback(() => {
    if (spinning || bets.length === 0) return;
    SFX.spin();
    setSpinning(true);
    setCoins(c => c - totalBet);
    setMessage("Spinning...");
    const num = Math.floor(Math.random() * 37);
    const targetAngle = wheelAngle + 1440 + (num / 37) * 360;
    setWheelAngle(targetAngle);
    setTimeout(() => {
      SFX.hit();
      setResult(num);
      setHistory(h => [num, ...h.slice(0, 9)]);
      let winnings = 0;
      for (const bet of bets) { if (isWinningBet(bet.type, num)) winnings += bet.amount * getPayoutMultiplier(bet.type); }
      if (winnings > 0) { SFX.coinWin(); setCoins(c => c + winnings); setMessage(`${num} ${isRed(num) ? "Red" : num === 0 ? "Green" : "Black"} — You win ${winnings}!`); }
      else { SFX.coinLose(); setMessage(`${num} ${isRed(num) ? "Red" : num === 0 ? "Green" : "Black"} — No win`); }
      setSpinning(false); setBets([]);
    }, 2500);
  }, [spinning, bets, totalBet, wheelAngle]);

  const clearBets = () => { if (!spinning) { SFX.tap(); setBets([]); } };
  const gameOver = coins <= 0 && !spinning && bets.length === 0;
  const restart = () => { setCoins(1000); setBetAmount(10); setBets([]); setResult(null); setSpinning(false); setMessage("Place your bets!"); setHistory([]); setWheelAngle(0); };

  const btnClass = (active?: boolean) => `px-2 py-1.5 rounded-lg text-xs font-medium transition-all active:scale-95 ${active ? "ring-2 ring-[#00D9FF]" : ""}`;

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col">
      <div className="px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95 transition-transform">Back</button>
        <div className="flex gap-2 items-center">
          <span className="text-amber-400 font-bold text-sm">{coins} coins</span>
          {totalBet > 0 && <span className="text-white/40 text-xs">Bet: {totalBet}</span>}
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center px-3 overflow-auto">
        <div className="relative w-48 h-48 mb-3">
          <div className="w-full h-full rounded-full border-4 border-amber-500/30 transition-transform"
            style={{
              background: `conic-gradient(${Array.from({ length: 37 }, (_, i) => { const color = i === 0 ? "#16a34a" : isRed(i) ? "#dc2626" : "#1e1b4b"; return `${color} ${(i / 37) * 100}% ${((i + 1) / 37) * 100}%`; }).join(", ")})`,
              transform: `rotate(${wheelAngle}deg)`, transitionDuration: spinning ? "2.5s" : "0s", transitionTimingFunction: "cubic-bezier(0.17, 0.67, 0.12, 0.99)",
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-[#050210] border-2 border-white/20 flex items-center justify-center">
              <span className="text-lg font-bold text-white">{result !== null ? result : "?"}</span>
            </div>
          </div>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-3 h-5 bg-white clip-triangle" />
        </div>
        {history.length > 0 && (
          <div className="flex gap-1 mb-3 flex-wrap justify-center">
            {history.map((n, i) => (<span key={i} className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${n === 0 ? "bg-green-600" : isRed(n) ? "bg-red-600" : "bg-indigo-900"} text-white`}>{n}</span>))}
          </div>
        )}
        <p className="text-white/60 text-xs mb-3 text-center">{message}</p>
        <div className="flex gap-2 mb-3">
          {[5, 10, 25, 50, 100].map(amt => (
            <button key={amt} onClick={() => { SFX.tap(); setBetAmount(amt); }}
              className={`${btnClass(betAmount === amt)} ${betAmount === amt ? "bg-[#00D9FF] text-white" : "bg-white/10 text-white/60"}`}
            >{amt}</button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5 w-full max-w-xs mb-3">
          <button onClick={() => placeBet("red")} className={`${btnClass()} bg-red-600/30 text-red-400 border border-red-600/30`}>Red</button>
          <button onClick={() => placeBet("black")} className={`${btnClass()} bg-indigo-900/50 text-white border border-indigo-500/30`}>Black</button>
          <button onClick={() => placeBet(0)} className={`${btnClass()} bg-green-600/30 text-green-400 border border-green-600/30`}>0</button>
          <button onClick={() => placeBet("odd")} className={`${btnClass()} bg-white/10 text-white/60`}>Odd</button>
          <button onClick={() => placeBet("even")} className={`${btnClass()} bg-white/10 text-white/60`}>Even</button>
          <button onClick={() => placeBet("1-18")} className={`${btnClass()} bg-white/10 text-white/60`}>1-18</button>
          <button onClick={() => placeBet("19-36")} className={`${btnClass()} bg-white/10 text-white/60`}>19-36</button>
          <button onClick={() => placeBet("1-12")} className={`${btnClass()} bg-white/10 text-white/60`}>1st 12</button>
          <button onClick={() => placeBet("13-24")} className={`${btnClass()} bg-white/10 text-white/60`}>2nd 12</button>
        </div>
        <div className="grid grid-cols-6 gap-1 w-full max-w-xs mb-3">
          {Array.from({ length: 36 }, (_, i) => i + 1).map(n => (
            <button key={n} onClick={() => placeBet(n)}
              className={`${btnClass(bets.some(b => b.type === n))} w-full aspect-square text-[10px] ${isRed(n) ? "bg-red-600/30 text-red-300" : "bg-indigo-900/40 text-indigo-200"}`}
            >{n}</button>
          ))}
        </div>
        <div className="flex gap-2 mb-6">
          <button onClick={spin} disabled={spinning || bets.length === 0}
            className="px-6 py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-white/10 disabled:text-white/30 rounded-xl text-white font-bold text-sm active:scale-95 transition-all"
          >{spinning ? "Spinning..." : "SPIN"}</button>
          <button onClick={clearBets} disabled={spinning}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-30 rounded-xl text-white text-sm active:scale-95 transition-all"
          >Clear</button>
        </div>
      </div>
      <GameOverModal show={gameOver} title="Out of Coins!" subtitle="Better luck next time!" isWin={false} onRestart={restart} onBack={onBack} />
    </div>
  );
}
