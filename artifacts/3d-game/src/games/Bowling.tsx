import { useState, useRef, useCallback, useEffect } from "react";
import { ArrowLeft, Settings as SettingsIcon } from "lucide-react";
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

function BowlingPin({ x, y, standing, fallen }: { x: number; y: number; standing: boolean; fallen: boolean }) {
  return (
    <div
      className={`absolute transition-all duration-500 ${standing ? "scale-100" : fallen ? "scale-0 rotate-[60deg]" : "scale-0"}`}
      style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
    >
      <div className="relative" style={{ width: 18, height: 36 }}>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[16px] h-[14px] rounded-b-[50%] bg-gradient-to-b from-[#f0f0f0] to-[#d8d8d8]"
          style={{ boxShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
        />
        <div className="absolute bottom-[12px] left-1/2 -translate-x-1/2 w-[8px] h-[8px] bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] rounded-sm" />
        <div className="absolute top-[4px] left-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full bg-gradient-to-br from-white to-[#e0e0e0]"
          style={{ boxShadow: "inset 0 -2px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.2)" }}
        />
        <div className="absolute top-[2px] left-1/2 -translate-x-1/2 w-[14px] h-[4px] rounded-full bg-gradient-to-r from-transparent via-[#DC2626] to-transparent opacity-90" />
        <div className="absolute top-[6px] left-1/2 -translate-x-1/2 w-[13px] h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#DC2626] to-transparent opacity-70" />
      </div>
    </div>
  );
}

function Scoreboard({ frames, currentFrame, gameOver }: { frames: { rolls: number[] }[]; currentFrame: number; gameOver: boolean }) {
  return (
    <div className="flex gap-[2px] justify-center px-2 overflow-x-auto">
      {Array.from({ length: 10 }).map((_, i) => {
        const f = frames[i];
        const isCurrent = i === currentFrame && !gameOver;
        const r1 = f?.rolls[0];
        const r2 = f?.rolls[1];
        const isStrike = r1 === 10;
        const isSpare = !isStrike && r1 !== undefined && r2 !== undefined && r1 + r2 === 10;

        return (
          <div key={i}
            className={`flex flex-col items-center min-w-[28px] rounded-md overflow-hidden text-[9px] font-bold ${
              isCurrent
                ? "bg-amber-500/20 border border-amber-500/40"
                : f
                  ? "bg-white/10 border border-white/10"
                  : "bg-white/[0.03] border border-white/[0.05]"
            }`}
          >
            <div className="text-white/30 text-[7px] w-full text-center py-0.5 bg-black/20">{i + 1}</div>
            <div className="flex gap-px py-0.5 px-0.5">
              {f ? (
                <>
                  <span className={`w-3 text-center ${isStrike ? "text-amber-400" : "text-white/70"}`}>
                    {isStrike ? "X" : r1 === 0 ? "-" : r1}
                  </span>
                  {!isStrike && r2 !== undefined && (
                    <span className={`w-3 text-center ${isSpare ? "text-cyan-400" : "text-white/70"}`}>
                      {isSpare ? "/" : r2 === 0 ? "-" : r2}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-white/20 w-3 text-center">-</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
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
  const [message, setMessage] = useState("");
  const [gameOver, setGameOver] = useState(false);
  const [aiScore, setAiScore] = useState(0);
  const [ballY, setBallY] = useState(100);
  const [ballX, setBallX] = useState(50);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [showStrike, setShowStrike] = useState(false);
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

      if (progress < 1) ballAnimRef.current = requestAnimationFrame(animate);
      else resolvePins(targetX, power);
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
      if (Math.random() < hitChance) { newPins[i] = false; fallen.push(i); knocked++; }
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

    if (isStrike) {
      setMessage("STRIKE!");
      setShowStrike(true);
      setTimeout(() => setShowStrike(false), 1500);
      SFX.strike();
    } else if (isSpare) { setMessage("SPARE!"); SFX.achievement(); }
    else if (knocked > 0) setMessage(`${knocked} Pin${knocked > 1 ? "s" : ""} getroffen!`);
    else setMessage("Daneben!");

    setPhase("result");

    setTimeout(() => {
      if (!mountedRef.current) return;
      setFallenPins([]);
      setBallY(100);
      setMessage("");

      if (currentFrame >= 9) {
        const rolls = newFrames[9]?.rolls || [];
        const total = rolls.reduce((a, b) => a + b, 0);
        if (rolls.length === 1 && isStrike) { setPins(Array(10).fill(true)); setRollInFrame(1); setPhase("aim"); return; }
        if (rolls.length === 2 && total >= 10) { setPins(Array(10).fill(true)); setRollInFrame(2); setPhase("aim"); return; }
        if (rolls.length >= 2 && total < 10) { finishGame(newFrames); return; }
        if (rolls.length >= 3) { finishGame(newFrames); return; }
      }

      if (isStrike && currentFrame < 9) {
        setPins(Array(10).fill(true)); setCurrentFrame(f => f + 1); setRollInFrame(0); setPhase("aim");
      } else if (rollInFrame >= 1 && currentFrame < 9) {
        setPins(Array(10).fill(true)); setCurrentFrame(f => f + 1); setRollInFrame(0); setPhase("aim");
      } else {
        setRollInFrame(1); setPhase("aim");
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
    setAimX(50); setPower(0); setPhase("aim"); setPins(Array(10).fill(true));
    setFallenPins([]); setFrames([]); setCurrentFrame(0); setRollInFrame(0);
    setMessage(""); setGameOver(false); setAiScore(0); setBallY(100); setBallX(50);
  };

  const finalScore = calculateScore(frames);

  return (
    <div className="w-full h-screen flex flex-col overflow-hidden" style={{ background: "#1a0e05" }}>
      <div className="relative z-10 flex items-center justify-between px-3 py-2"
        style={{
          background: "linear-gradient(180deg, rgba(60,40,20,0.95) 0%, rgba(30,20,10,0.9) 100%)",
          borderBottom: "2px solid rgba(200,160,80,0.3)",
        }}
      >
        <div className="flex items-center gap-2">
          <button onClick={onBack} className="p-1.5 rounded-full bg-black/40 text-white/80 hover:text-white active:scale-90 transition-all">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-white text-xs font-black shadow-lg">
              {score}
            </div>
            <span className="text-white/60 text-[10px]">Du</span>
          </div>
        </div>

        <Scoreboard frames={frames} currentFrame={currentFrame} gameOver={gameOver} />

        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-amber-400/60 text-[10px] font-bold">FRAME</div>
            <div className="text-white font-black text-sm">{Math.min(currentFrame + 1, 10)}/10</div>
          </div>
          <button onClick={() => setSettingsOpen(true)} className="p-1.5 rounded-full bg-black/40 text-white/80 hover:text-white active:scale-90 transition-all">
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-end relative overflow-hidden" style={{ perspective: "900px" }}>
        <div className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse at 50% 0%, rgba(200,160,80,0.15) 0%, transparent 50%),
              linear-gradient(180deg, #2a1a0a 0%, #1a0e05 100%)
            `,
          }}
        />

        <div className="absolute top-0 left-0 right-0 h-[25%] z-[1]"
          style={{
            background: `
              linear-gradient(180deg, #3a2815 0%, #2a1a0a 60%, transparent 100%),
              repeating-linear-gradient(0deg, transparent 0px, rgba(0,0,0,0.1) 2px, transparent 4px)
            `,
          }}
        >
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[55%] h-[80%]"
            style={{
              background: "radial-gradient(ellipse at 50% 100%, rgba(255,200,100,0.15) 0%, transparent 70%)",
            }}
          />
        </div>

        <div
          className="relative w-[55%] max-w-[260px] z-[2]"
          style={{
            height: "68vh",
            maxHeight: 550,
            transform: "rotateX(15deg)",
            transformOrigin: "bottom center",
          }}
        >
          <div className="absolute inset-0 rounded-t-lg overflow-hidden"
            style={{
              background: `
                repeating-linear-gradient(90deg, 
                  #C49A3C 0px, #B8892E 3px, #C49A3C 6px, #D4A84A 9px, 
                  #C49A3C 12px, #B08020 15px, #C49A3C 18px
                ),
                linear-gradient(180deg, #A0782C 0%, #C49A3C 30%, #D4A84A 60%, #C49A3C 100%)
              `,
              backgroundBlendMode: "multiply",
            }}
          />

          <div className="absolute inset-0"
            style={{
              background: `
                linear-gradient(180deg, rgba(0,0,0,0.3) 0%, transparent 15%, transparent 85%, rgba(0,0,0,0.1) 100%)
              `,
            }}
          />

          <div className="absolute inset-y-0 left-0 w-[10%]"
            style={{ background: "linear-gradient(90deg, #3a2510 0%, #5a3e1a 40%, #8B6914 100%)" }}
          />
          <div className="absolute inset-y-0 right-0 w-[10%]"
            style={{ background: "linear-gradient(270deg, #3a2510 0%, #5a3e1a 40%, #8B6914 100%)" }}
          />

          <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[#8B6914]/20" style={{ transform: "translateX(-50%)" }} />

          {[30, 35, 40, 45, 50].map((top, i) => (
            <div key={i} className="absolute left-1/2 -translate-x-1/2" style={{ top: `${top}%` }}>
              <svg width="40" height="12" viewBox="0 0 40 12">
                <polygon points="20,0 8,12 32,12" fill={`rgba(90,60,20,${0.2 + i * 0.05})`} />
              </svg>
            </div>
          ))}

          <div className="absolute top-[2%] left-1/2 -translate-x-1/2 w-[75%] h-[3px] bg-black/20 rounded-full" />

          {PIN_POSITIONS.map(([px, py], i) => (
            <BowlingPin
              key={i}
              x={50 + px * 7}
              y={5 + py * 4.5}
              standing={pins[i]}
              fallen={fallenPins.includes(i)}
            />
          ))}

          <div
            className={`absolute z-10 transition-all ${phase === "rolling" ? "duration-75" : "duration-200"}`}
            style={{
              left: `${phase === "rolling" ? ballX : aimX}%`,
              bottom: `${100 - ballY}%`,
              transform: "translate(-50%, 50%)",
            }}
          >
            <div className="w-7 h-7 rounded-full relative"
              style={{
                background: `
                  radial-gradient(circle at 35% 35%, #ff6b9d, #e91e63 40%, #880e4f 80%, #4a0028 100%)
                `,
                boxShadow: "0 3px 8px rgba(0,0,0,0.5), inset 0 -2px 4px rgba(0,0,0,0.3), inset 0 2px 4px rgba(255,255,255,0.2)",
              }}
            >
              <div className="absolute top-[4px] left-[6px] w-[3px] h-[3px] rounded-full bg-[#4a0028]" />
              <div className="absolute top-[8px] left-[3px] w-[3px] h-[3px] rounded-full bg-[#4a0028]" />
              <div className="absolute top-[6px] left-[10px] w-[3px] h-[3px] rounded-full bg-[#4a0028]" />
              <div className="absolute top-[2px] left-[8px] w-[4px] h-[3px] rounded-full bg-white/25" />
            </div>
          </div>
        </div>

        {showStrike && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <div className="text-6xl font-black text-amber-400 animate-bounce" style={{
              textShadow: "0 0 20px rgba(251,191,36,0.6), 0 0 40px rgba(251,191,36,0.3), 0 4px 8px rgba(0,0,0,0.5)"
            }}>
              STRIKE!
            </div>
          </div>
        )}

        {message && !showStrike && (
          <div className="absolute top-[40%] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <div className={`px-6 py-3 rounded-2xl font-black text-lg shadow-xl ${
              message.includes("SPARE")
                ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
                : message.includes("Daneben")
                  ? "bg-red-500/80 text-white"
                  : "bg-black/60 backdrop-blur-md text-amber-400"
            }`}>
              {message}
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 px-4 pb-4 pt-2"
        style={{
          background: "linear-gradient(180deg, transparent 0%, rgba(30,20,10,0.95) 30%)",
        }}
      >
        {phase === "aim" && (
          <div className="mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-amber-400/60 text-[10px] font-bold uppercase tracking-wider">Zielrichtung</span>
              <span className="text-white/30 text-[10px]">Wurf {rollInFrame + 1}</span>
            </div>
            <div className="relative h-8 bg-black/30 rounded-full overflow-hidden border border-white/10">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/20 via-green-500/20 to-red-500/20" />
              <div className="absolute top-0 bottom-0 w-[3px] bg-amber-400 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                style={{ left: `${aimX}%`, transform: "translateX(-50%)" }}
              />
              <input
                type="range" min="15" max="85" value={aimX}
                onChange={e => setAimX(Number(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
        )}

        {phase === "power" && (
          <div className="mb-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-amber-400/60 text-[10px] font-bold uppercase tracking-wider">Kraft</span>
              <span className="text-white/40 text-xs font-bold">{Math.round(power)}%</span>
            </div>
            <div className="h-5 bg-black/30 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full transition-all duration-75"
                style={{
                  width: `${power}%`,
                  background: power < 40
                    ? "linear-gradient(90deg, #22c55e, #4ade80)"
                    : power < 70
                      ? "linear-gradient(90deg, #22c55e, #eab308)"
                      : "linear-gradient(90deg, #22c55e, #eab308, #ef4444)",
                  boxShadow: `0 0 10px ${power < 40 ? "rgba(34,197,94,0.5)" : power < 70 ? "rgba(234,179,8,0.5)" : "rgba(239,68,68,0.5)"}`,
                }}
              />
            </div>
          </div>
        )}

        <button
          onClick={phase === "aim" ? startPower : phase === "power" ? throwBall : undefined}
          disabled={phase === "rolling" || phase === "result"}
          className="w-full py-3.5 rounded-2xl font-black text-base tracking-wide transition-all active:scale-[0.97] disabled:opacity-30"
          style={{
            background: phase === "rolling" || phase === "result"
              ? "rgba(255,255,255,0.1)"
              : "linear-gradient(135deg, #C49A3C 0%, #E8C469 50%, #C49A3C 100%)",
            color: phase === "rolling" || phase === "result" ? "rgba(255,255,255,0.3)" : "#1a0e05",
            boxShadow: phase === "rolling" || phase === "result"
              ? "none"
              : "0 4px 15px rgba(196,154,60,0.4), inset 0 1px 2px rgba(255,255,255,0.3)",
          }}
        >
          {phase === "aim" ? "KRAFT EINSTELLEN" : phase === "power" ? "WERFEN!" : "..."}
        </button>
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
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 rounded-2xl border border-white/10 mx-4 min-w-[280px]"
            style={{ background: "linear-gradient(135deg, #2a1a0a 0%, #1a0e05 100%)" }}
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-amber-400 font-bold text-lg mb-4">Bowling Einstellungen</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Schwierigkeit</label>
              <div className="flex gap-2">
                {(["easy", "medium", "hard"] as const).map(d => (
                  <button key={d} onClick={() => setDifficulty(d)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex-1 ${
                      difficulty === d
                        ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-lg"
                        : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {d === "easy" ? "Leicht" : d === "medium" ? "Mittel" : "Schwer"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { restart(); setSettingsOpen(false); }}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 rounded-xl text-black text-sm font-bold shadow-lg active:scale-95 transition-transform">
                Neues Spiel
              </button>
              <button onClick={() => setSettingsOpen(false)}
                className="px-4 py-2.5 bg-white/10 rounded-xl text-white text-sm font-medium hover:bg-white/15">
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
