import { useState, useRef, useCallback, useEffect } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const PIN_POSITIONS: [number, number][] = [
  [0, 0],
  [-1, 1.2], [1, 1.2],
  [-2, 2.4], [0, 2.4], [2, 2.4],
  [-3, 3.6], [-1, 3.6], [1, 3.6], [3, 3.6],
];

function calculateScore(frames: { rolls: number[] }[]): number {
  let total = 0;
  const allRolls: number[] = [];
  for (const f of frames) allRolls.push(...f.rolls);
  let rollIdx = 0;
  for (let f = 0; f < Math.min(frames.length, 10); f++) {
    if (rollIdx >= allRolls.length) break;
    if (f < 9) {
      if (allRolls[rollIdx] === 10) {
        total += 10 + (allRolls[rollIdx + 1] || 0) + (allRolls[rollIdx + 2] || 0);
        rollIdx++;
      } else if ((allRolls[rollIdx] || 0) + (allRolls[rollIdx + 1] || 0) === 10) {
        total += 10 + (allRolls[rollIdx + 2] || 0);
        rollIdx += 2;
      } else {
        total += (allRolls[rollIdx] || 0) + (allRolls[rollIdx + 1] || 0);
        rollIdx += 2;
      }
    } else {
      total += frames[f].rolls.reduce((a, b) => a + b, 0);
      rollIdx += frames[f].rolls.length;
    }
  }
  return total;
}

export default function Bowling({ onBack }: { onBack: () => void }) {
  const [aimX, setAimX] = useState(50);
  const [power, setPower] = useState(0);
  const [phase, setPhase] = useState<"aim" | "power" | "rolling" | "result">("aim");
  const [pins, setPins] = useState<boolean[]>(Array(10).fill(true));
  const [fallenPins, setFallenPins] = useState<number[]>([]);
  const [frames, setFrames] = useState<{ rolls: number[] }[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [rollInFrame, setRollInFrame] = useState(0);
  const [message, setMessage] = useState("Ziele und tippe zum Starten");
  const [gameOver, setGameOver] = useState(false);
  const [aiScore, setAiScore] = useState(0);
  const [ballY, setBallY] = useState(100);
  const [ballX, setBallX] = useState(50);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const powerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const powerDir = useRef(1);
  const ballAnimRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (powerRef.current) clearInterval(powerRef.current);
      if (ballAnimRef.current) cancelAnimationFrame(ballAnimRef.current);
    };
  }, []);

  const score = calculateScore(frames);

  const startPower = useCallback(() => {
    if (phase !== "aim") return;
    SFX.tap();
    setPhase("power");
    setPower(0);
    powerDir.current = 1;
    powerRef.current = setInterval(() => {
      setPower(p => {
        const next = p + powerDir.current * 2.5;
        if (next >= 100) powerDir.current = -1;
        if (next <= 0) powerDir.current = 1;
        return Math.max(0, Math.min(100, next));
      });
    }, 20);
  }, [phase]);

  const throwBall = useCallback(() => {
    if (phase !== "power") return;
    if (powerRef.current) clearInterval(powerRef.current);
    SFX.throw();
    setPhase("rolling");
    setBallY(90);
    setBallX(aimX);

    const targetX = aimX;
    const startTime = Date.now();
    const duration = 1200;

    const animate = () => {
      if (!mountedRef.current) return;
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setBallY(90 - eased * 85);

      const curve = (targetX - 50) * 0.002 * elapsed;
      setBallX(targetX + curve * (1 - eased));

      if (progress < 1) {
        ballAnimRef.current = requestAnimationFrame(animate);
      } else {
        resolvePins(targetX, power);
      }
    };
    ballAnimRef.current = requestAnimationFrame(animate);
  }, [phase, power, aimX]);

  const resolvePins = (aimPos: number, pwr: number) => {
    if (!mountedRef.current) return;
    const accuracy = (pwr / 100) * 0.7 + 0.3;
    const aimOffset = (aimPos - 50) / 50;
    const hitCenter = aimOffset * 4;

    const newPins = [...pins];
    const fallen: number[] = [];
    let knocked = 0;

    for (let i = 0; i < 10; i++) {
      if (!newPins[i]) continue;
      const [px, py] = PIN_POSITIONS[i];
      const dist = Math.sqrt(Math.pow(px - hitCenter, 2) + Math.pow(py * 0.3, 2));
      const hitChance = accuracy * Math.max(0, 1 - dist * 0.22) + 0.05;
      if (Math.random() < hitChance) {
        newPins[i] = false;
        fallen.push(i);
        knocked++;
      }
    }

    setPins(newPins);
    setFallenPins(fallen);
    if (knocked > 0) SFX.hit();

    const pinsUp = pins.filter(Boolean).length;
    const isStrike = rollInFrame === 0 && knocked === pinsUp && pinsUp === 10;
    const pinsLeft = newPins.filter(Boolean).length;
    const isSpare = rollInFrame === 1 && pinsLeft === 0;

    const newFrames = [...frames];
    if (!newFrames[currentFrame]) newFrames[currentFrame] = { rolls: [] };
    newFrames[currentFrame].rolls.push(knocked);
    setFrames(newFrames);

    if (isStrike) { setMessage("STRIKE! 🎳🔥"); SFX.strike(); }
    else if (isSpare) { setMessage("SPARE! 🎯"); SFX.achievement(); }
    else if (knocked > 0) setMessage(`${knocked} Pins getroffen!`);
    else setMessage("Daneben!");

    setPhase("result");

    setTimeout(() => {
      if (!mountedRef.current) return;
      setFallenPins([]);
      setBallY(100);

      if (currentFrame >= 9) {
        const rolls = newFrames[9]?.rolls || [];
        const total = rolls.reduce((a, b) => a + b, 0);
        if (rolls.length === 1 && isStrike) {
          setPins(Array(10).fill(true));
          setRollInFrame(1);
          setPhase("aim");
          setMessage("Bonuswurf!");
          return;
        }
        if (rolls.length === 2 && total >= 10) {
          setPins(Array(10).fill(true));
          setRollInFrame(2);
          setPhase("aim");
          setMessage("Letzter Bonuswurf!");
          return;
        }
        if (rolls.length >= 2 && total < 10) { finishGame(newFrames); return; }
        if (rolls.length >= 3) { finishGame(newFrames); return; }
      }

      if (isStrike && currentFrame < 9) {
        setPins(Array(10).fill(true));
        setCurrentFrame(f => f + 1);
        setRollInFrame(0);
        setPhase("aim");
        setMessage("Nächstes Frame!");
      } else if (rollInFrame >= 1 && currentFrame < 9) {
        setPins(Array(10).fill(true));
        setCurrentFrame(f => f + 1);
        setRollInFrame(0);
        setPhase("aim");
        setMessage("Nächstes Frame!");
      } else {
        setRollInFrame(1);
        setPhase("aim");
        setMessage("Zweiter Wurf!");
      }
    }, 1500);
  };

  const finishGame = (finalFrames: typeof frames) => {
    const aiAccuracy = difficulty === "easy" ? 0.5 : difficulty === "hard" ? 0.85 : 0.7;
    const aiFrames: typeof frames = [];
    for (let i = 0; i < 10; i++) {
      const r1 = Math.min(10, Math.floor(Math.random() * (10 * aiAccuracy) + (10 * (1 - aiAccuracy))));
      if (r1 === 10) aiFrames.push({ rolls: [10] });
      else {
        const r2 = Math.min(10 - r1, Math.floor(Math.random() * (11 - r1) * aiAccuracy));
        aiFrames.push({ rolls: [r1, r2] });
      }
    }
    setAiScore(calculateScore(aiFrames));
    setGameOver(true);
  };

  const restart = () => {
    if (powerRef.current) clearInterval(powerRef.current);
    if (ballAnimRef.current) cancelAnimationFrame(ballAnimRef.current);
    setAimX(50);
    setPower(0);
    setPhase("aim");
    setPins(Array(10).fill(true));
    setFallenPins([]);
    setFrames([]);
    setCurrentFrame(0);
    setRollInFrame(0);
    setMessage("Ziele und tippe zum Starten");
    setGameOver(false);
    setAiScore(0);
    setBallY(100);
    setBallX(50);
  };

  const finalScore = calculateScore(frames);

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center overflow-hidden">
      <div className="w-full px-3 py-3 flex items-center justify-between z-10">
        <div className="flex gap-2">
          <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95">Zurück</button>
          <button onClick={() => setSettingsOpen(true)} className="px-2 py-1.5 bg-white/10 rounded-lg text-white text-xs">⚙️</button>
        </div>
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-white/10 rounded-lg text-[#00D9FF] text-xs font-bold">Punkte: {score}</span>
          <span className="px-2 py-1 bg-white/10 rounded-lg text-white/60 text-xs">Frame {Math.min(currentFrame + 1, 10)}/10</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full relative" style={{ perspective: "800px" }}>
        <div
          className="relative w-48 overflow-hidden rounded-t-xl"
          style={{
            height: "55vh",
            maxHeight: 420,
            transform: "rotateX(12deg)",
            transformOrigin: "bottom center",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#8B6914] via-[#A0782C] to-[#C49A3C] rounded-t-xl" />

          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-[#5a3e0a] to-[#8B6914]" />
          <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-[#5a3e0a] to-[#8B6914]" />

          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#6b5020]/30" style={{ transform: "translateX(-50%)" }} />
          <div className="absolute left-1/4 top-0 bottom-0 w-px bg-[#6b5020]/15" />
          <div className="absolute left-3/4 top-0 bottom-0 w-px bg-[#6b5020]/15" />

          <div className="absolute top-[25%] left-[30%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[25%] left-[50%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[25%] left-[70%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[30%] left-[40%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[30%] left-[50%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[30%] left-[60%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />
          <div className="absolute top-[35%] left-[45%] w-1 h-1 rounded-full bg-[#5a3e0a]/40" />

          {PIN_POSITIONS.map(([px, py], i) => {
            const isFallen = fallenPins.includes(i);
            return (
              <div
                key={i}
                className={`absolute transition-all duration-500 ${
                  pins[i]
                    ? "scale-100"
                    : isFallen
                      ? "scale-0 opacity-0 rotate-45"
                      : "scale-0 opacity-0"
                }`}
                style={{
                  left: `${50 + px * 8}%`,
                  top: `${6 + py * 5}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <div className="w-4 h-6 relative">
                  <div className="absolute bottom-0 w-4 h-3 bg-white rounded-b-full shadow-sm" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-3 bg-white rounded-t-full" />
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-1.5 bg-red-500 rounded-full" style={{ top: 2 }} />
                </div>
              </div>
            );
          })}

          <div
            className={`absolute transition-all ${phase === "rolling" ? "duration-75" : "duration-200"}`}
            style={{
              left: `${phase === "rolling" ? ballX : aimX}%`,
              bottom: `${100 - ballY}%`,
              transform: "translate(-50%, 50%)",
            }}
          >
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#00D9FF] to-[#0080aa] shadow-lg shadow-[#00D9FF]/40">
              <div className="absolute top-1 left-1.5 w-1 h-1 rounded-full bg-[#005a7a]" />
              <div className="absolute top-2 left-0.5 w-1 h-1 rounded-full bg-[#005a7a]" />
            </div>
          </div>
        </div>

        <div className="w-48 mt-4">
          <p className="text-white/40 text-[10px] text-center mb-1">Zielrichtung</p>
          <input
            type="range" min="15" max="85" value={aimX}
            onChange={e => setAimX(Number(e.target.value))}
            className="w-full accent-[#00D9FF]"
            disabled={phase !== "aim"}
          />
        </div>

        {phase === "power" && (
          <div className="w-48 mt-2">
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-400 via-yellow-400 to-red-500 rounded-full transition-all duration-75"
                style={{ width: `${power}%` }}
              />
            </div>
            <p className="text-white/30 text-[10px] text-center mt-1">Kraft: {Math.round(power)}%</p>
          </div>
        )}

        <button
          onClick={phase === "aim" ? startPower : phase === "power" ? throwBall : undefined}
          disabled={phase === "rolling" || phase === "result"}
          className="mt-3 px-8 py-3 bg-[#00D9FF] hover:brightness-110 disabled:bg-white/10 disabled:text-white/30 rounded-xl text-white font-bold text-sm transition-all active:scale-95"
        >
          {phase === "aim" ? "Kraft einstellen" : phase === "power" ? "WERFEN!" : "..."}
        </button>

        <p className={`text-sm mt-3 text-center font-medium transition-all ${
          message.includes("STRIKE") || message.includes("SPARE") ? "text-amber-400 text-base animate-pulse" : "text-white/60"
        }`}>{message}</p>
      </div>

      <div className="w-full px-4 pb-3">
        <div className="flex gap-0.5 justify-center">
          {Array.from({ length: 10 }).map((_, i) => {
            const f = frames[i];
            const isCurrent = i === currentFrame && !gameOver;
            return (
              <div key={i} className={`w-8 h-8 rounded flex items-center justify-center text-[10px] font-bold border ${
                isCurrent ? "border-[#00D9FF] bg-[#00D9FF]/10 text-[#00D9FF]" : f ? "border-white/20 bg-white/5 text-white/60" : "border-white/5 bg-white/[0.02] text-white/20"
              }`}>
                {f ? (f.rolls[0] === 10 ? "X" : f.rolls.reduce((a, b) => a + b, 0) >= 10 && f.rolls.length >= 2 ? `${f.rolls[0]}/` : f.rolls.join("+")) : i + 1}
              </div>
            );
          })}
        </div>
      </div>

      <GameOverModal
        show={gameOver}
        title={finalScore > aiScore ? "Du gewinnst!" : finalScore < aiScore ? "KI gewinnt!" : "Unentschieden!"}
        isWin={finalScore > aiScore}
        score={finalScore}
        scoreLabel="Punkte"
        subtitle={`KI: ${aiScore} Punkte`}
        onRestart={restart}
        onBack={onBack}
      />

      {settingsOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 bg-[#1a0a3e]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Bowling Einstellungen</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Schwierigkeit</label>
              <div className="flex gap-2">
                {(["easy", "medium", "hard"] as const).map(d => (
                  <button key={d} onClick={() => setDifficulty(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      difficulty === d ? "bg-[#00D9FF] text-[#050210]" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {d === "easy" ? "Leicht" : d === "medium" ? "Mittel" : "Schwer"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { restart(); setSettingsOpen(false); }} className="flex-1 px-4 py-2 bg-[#00D9FF] rounded-lg text-[#050210] text-sm font-medium">Neues Spiel</button>
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Schließen</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
