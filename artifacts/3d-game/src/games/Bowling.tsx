import { useState, useRef, useCallback } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const PIN_POSITIONS: [number, number][] = [
  [0, 0], [-0.5, 1], [0.5, 1], [-1, 2], [0, 2], [1, 2], [-1.5, 3], [-0.5, 3], [0.5, 3], [1.5, 3],
];

function calculateScore(frames: { rolls: number[]; pins: boolean[] }[]): number {
  let total = 0;
  const allRolls: number[] = [];
  for (const f of frames) allRolls.push(...f.rolls);
  let rollIdx = 0;
  for (let f = 0; f < Math.min(frames.length, 10); f++) {
    if (rollIdx >= allRolls.length) break;
    if (f < 9) {
      if (allRolls[rollIdx] === 10) { total += 10 + (allRolls[rollIdx + 1] || 0) + (allRolls[rollIdx + 2] || 0); rollIdx++; }
      else if ((allRolls[rollIdx] || 0) + (allRolls[rollIdx + 1] || 0) === 10) { total += 10 + (allRolls[rollIdx + 2] || 0); rollIdx += 2; }
      else { total += (allRolls[rollIdx] || 0) + (allRolls[rollIdx + 1] || 0); rollIdx += 2; }
    } else { total += frames[f].rolls.reduce((a, b) => a + b, 0); rollIdx += frames[f].rolls.length; }
  }
  return total;
}

export default function Bowling({ onBack }: { onBack: () => void }) {
  const [aimX, setAimX] = useState(50);
  const [power, setPower] = useState(0);
  const [phase, setPhase] = useState<"aim" | "power" | "roll" | "result">("aim");
  const [pins, setPins] = useState<boolean[]>(Array(10).fill(true));
  const [frames, setFrames] = useState<{ rolls: number[]; pins: boolean[] }[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [rollInFrame, setRollInFrame] = useState(0);
  const [message, setMessage] = useState("Swipe to aim, tap to set power");
  const [gameOver, setGameOver] = useState(false);
  const [aiScore, setAiScore] = useState(0);
  const powerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const powerDir = useRef(1);

  const score = calculateScore(frames);

  const startPower = useCallback(() => {
    if (phase !== "aim") return;
    SFX.tap();
    setPhase("power");
    setPower(0);
    powerDir.current = 1;
    powerRef.current = setInterval(() => {
      setPower(p => {
        const next = p + powerDir.current * 2;
        if (next >= 100) powerDir.current = -1;
        if (next <= 0) powerDir.current = 1;
        return Math.max(0, Math.min(100, next));
      });
    }, 20);
  }, [phase]);

  const throwBall = useCallback(() => {
    if (phase !== "power") return;
    clearInterval(powerRef.current);
    setPhase("roll");
    SFX.throw();

    const accuracy = 1 - Math.abs(power - 75) / 100;
    const aimOffset = (aimX - 50) / 50;
    const hitCenter = aimOffset * 2;

    setTimeout(() => {
      const newPins = [...pins];
      let knocked = 0;
      for (let i = 0; i < 10; i++) {
        if (!newPins[i]) continue;
        const [px, py] = PIN_POSITIONS[i];
        const dist = Math.abs(px - hitCenter) + py * 0.15;
        const hitChance = accuracy * (1 - dist * 0.25) + (power / 100) * 0.3;
        if (Math.random() < hitChance * 0.85) { newPins[i] = false; knocked++; }
      }

      setPins(newPins);
      if (knocked > 0) SFX.hit();
      const isStrike = rollInFrame === 0 && knocked === pins.filter(Boolean).length && pins.filter(Boolean).length === 10;
      const pinsLeft = newPins.filter(Boolean).length;
      const isSpare = rollInFrame === 1 && pinsLeft === 0;

      const newFrames = [...frames];
      if (!newFrames[currentFrame]) newFrames[currentFrame] = { rolls: [], pins: [] };
      newFrames[currentFrame].rolls.push(knocked);
      setFrames(newFrames);

      if (isStrike) { setMessage("STRIKE! 🎳"); SFX.strike(); }
      else if (isSpare) { setMessage("SPARE!"); SFX.achievement(); }
      else setMessage(`Knocked ${knocked} pins`);

      setPhase("result");

      setTimeout(() => {
        if (currentFrame >= 9) {
          const isLastFrame = currentFrame === 9;
          const rolls = newFrames[9]?.rolls || [];
          const total = rolls.reduce((a, b) => a + b, 0);
          if (isLastFrame && ((rolls.length === 1 && knocked === (rollInFrame === 0 ? 10 : pinsLeft)) || (rolls.length === 2 && total >= 10))) {
            if (rolls.length < 3) { setPins(Array(10).fill(true)); setRollInFrame(r => r + 1); setPhase("aim"); setMessage("Bonus throw!"); return; }
          }
          if (isLastFrame && rolls.length >= 2 && total < 10) { finishGame(newFrames); return; }
          if (isLastFrame && rolls.length >= 3) { finishGame(newFrames); return; }
        }
        if (isStrike && currentFrame < 9) { setPins(Array(10).fill(true)); setCurrentFrame(f => f + 1); setRollInFrame(0); setPhase("aim"); setMessage("Next frame!"); }
        else if (rollInFrame >= 1 && currentFrame < 9) { setPins(Array(10).fill(true)); setCurrentFrame(f => f + 1); setRollInFrame(0); setPhase("aim"); setMessage("Next frame!"); }
        else { setRollInFrame(1); setPhase("aim"); setMessage("Second throw!"); }
      }, 1200);
    }, 600);
  }, [phase, power, aimX, pins, frames, currentFrame, rollInFrame]);

  const finishGame = (finalFrames: typeof frames) => {
    const aiFrames: typeof frames = [];
    for (let i = 0; i < 10; i++) {
      const r1 = Math.min(10, Math.floor(Math.random() * 6 + 5));
      if (r1 === 10) aiFrames.push({ rolls: [10], pins: [] });
      else { const r2 = Math.min(10 - r1, Math.floor(Math.random() * (11 - r1))); aiFrames.push({ rolls: [r1, r2], pins: [] }); }
    }
    setAiScore(calculateScore(aiFrames));
    setGameOver(true);
  };

  const restart = () => {
    setAimX(50); setPower(0); setPhase("aim"); setPins(Array(10).fill(true));
    setFrames([]); setCurrentFrame(0); setRollInFrame(0); setMessage("Swipe to aim, tap to set power");
    setGameOver(false); setAiScore(0);
  };

  const finalScore = calculateScore(frames);

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center">
      <div className="w-full px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95 transition-transform">Back</button>
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-white/10 rounded-lg text-[#00D9FF] text-xs font-bold">Score: {score}</span>
          <span className="px-2 py-1 bg-white/10 rounded-lg text-white/60 text-xs">Frame {Math.min(currentFrame + 1, 10)}/10</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm px-4">
        <div className="relative w-48 h-56 mb-6">
          <div className="absolute inset-0 bg-gradient-to-b from-[#2a1a0a] to-[#1a0a3e] rounded-t-[40%] rounded-b-lg" />
          {PIN_POSITIONS.map(([px, py], i) => (
            <div key={i}
              className={`absolute w-5 h-5 rounded-full transition-all duration-300 ${pins[i] ? "bg-white border border-white/30 shadow-md shadow-white/20" : "bg-white/10 scale-50 opacity-30"}`}
              style={{ left: `${50 + px * 18}%`, top: `${15 + py * 18}%`, transform: "translate(-50%, -50%)" }}
            />
          ))}
          <div className="absolute bottom-2 w-4 h-4 rounded-full bg-[#00D9FF] shadow-lg shadow-[#00D9FF]/50 transition-all" style={{ left: `${aimX}%`, transform: "translateX(-50%)" }} />
        </div>

        <input type="range" min="10" max="90" value={aimX} onChange={e => setAimX(Number(e.target.value))} className="w-48 mb-4 accent-[#00D9FF]" disabled={phase !== "aim"} />
        <p className="text-white/40 text-xs mb-2">Aim</p>

        {phase === "power" && (
          <div className="w-48 h-4 bg-white/10 rounded-full mb-4 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 transition-all duration-75" style={{ width: `${power}%` }} />
          </div>
        )}

        <button onClick={phase === "aim" ? startPower : phase === "power" ? throwBall : undefined} disabled={phase === "roll" || phase === "result"}
          className="px-8 py-3 bg-[#00D9FF] hover:brightness-110 disabled:bg-white/10 disabled:text-white/30 rounded-xl text-white font-bold text-sm transition-all active:scale-95"
        >{phase === "aim" ? "Set Power" : phase === "power" ? "THROW!" : "..."}</button>

        <p className="text-white/60 text-sm mt-4 text-center font-medium">{message}</p>
      </div>

      <GameOverModal
        show={gameOver}
        title={finalScore > aiScore ? "You Win!" : finalScore < aiScore ? "AI Wins!" : "Draw!"}
        isWin={finalScore > aiScore}
        score={finalScore}
        scoreLabel="pins"
        subtitle={`AI scored: ${aiScore}`}
        onRestart={restart}
        onBack={onBack}
      />
    </div>
  );
}
