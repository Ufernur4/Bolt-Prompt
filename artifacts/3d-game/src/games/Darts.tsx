import { useState, useRef, useCallback, useEffect } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

type GameMode = "501" | "301" | "classic";

const BOARD_RADIUS = 140;
const SEGMENTS = 20;
const SEGMENT_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

function getSegmentScore(x: number, y: number, cx: number, cy: number): { score: number; label: string; ring: string } {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > BOARD_RADIUS) return { score: 0, label: "Daneben!", ring: "miss" };
  if (dist <= 6) return { score: 50, label: "Bullseye! 🎯", ring: "bullseye" };
  if (dist <= 16) return { score: 25, label: "Bull!", ring: "bull" };

  let angle = Math.atan2(-dy, dx) * (180 / Math.PI);
  angle = (angle + 360 + 9) % 360;
  const segIdx = Math.floor(angle / 18) % 20;
  const baseScore = SEGMENT_ORDER[segIdx];

  if (dist <= 95 && dist > 85) return { score: baseScore * 3, label: `Triple ${baseScore}!`, ring: "triple" };
  if (dist <= BOARD_RADIUS && dist > BOARD_RADIUS - 10) return { score: baseScore * 2, label: `Double ${baseScore}!`, ring: "double" };
  return { score: baseScore, label: `${baseScore}`, ring: "single" };
}

interface DartStick {
  x: number;
  y: number;
}

function DartboardSVG({ darts, cx, cy }: { darts: DartStick[]; cx: number; cy: number }) {
  const r = BOARD_RADIUS;
  const rings = [
    { inner: 0, outer: 6, fill: "#dc2626" },
    { inner: 6, outer: 16, fill: "#16a34a" },
    { inner: 85, outer: 95, fill: "#dc2626" },
    { inner: r - 10, outer: r, fill: "#dc2626" },
  ];

  return (
    <svg width={r * 2 + 20} height={r * 2 + 20} viewBox={`${-r - 10} ${-r - 10} ${r * 2 + 20} ${r * 2 + 20}`}>
      <circle cx="0" cy="0" r={r + 5} fill="#1a1a2e" />
      <circle cx="0" cy="0" r={r} fill="#0f172a" />

      {SEGMENT_ORDER.map((segVal, i) => {
        const startAngle = (i * 18 - 9) * Math.PI / 180;
        const endAngle = ((i + 1) * 18 - 9) * Math.PI / 180;
        const isEven = i % 2 === 0;

        const outerR = r;
        const tripleOuter = 95;
        const tripleInner = 85;
        const doubleOuter = r;
        const doubleInner = r - 10;
        const bullR = 16;

        const sx1 = Math.cos(startAngle);
        const sy1 = -Math.sin(startAngle);
        const sx2 = Math.cos(endAngle);
        const sy2 = -Math.sin(endAngle);

        return (
          <g key={i}>
            <path
              d={`M ${sx1 * bullR} ${sy1 * bullR} L ${sx1 * tripleInner} ${sy1 * tripleInner} A ${tripleInner} ${tripleInner} 0 0 0 ${sx2 * tripleInner} ${sy2 * tripleInner} L ${sx2 * bullR} ${sy2 * bullR} A ${bullR} ${bullR} 0 0 1 ${sx1 * bullR} ${sy1 * bullR}`}
              fill={isEven ? "#f5e6c8" : "#1e293b"}
            />
            <path
              d={`M ${sx1 * tripleInner} ${sy1 * tripleInner} L ${sx1 * tripleOuter} ${sy1 * tripleOuter} A ${tripleOuter} ${tripleOuter} 0 0 0 ${sx2 * tripleOuter} ${sy2 * tripleOuter} L ${sx2 * tripleInner} ${sy2 * tripleInner} A ${tripleInner} ${tripleInner} 0 0 1 ${sx1 * tripleInner} ${sy1 * tripleInner}`}
              fill={isEven ? "#dc2626" : "#16a34a"}
            />
            <path
              d={`M ${sx1 * tripleOuter} ${sy1 * tripleOuter} L ${sx1 * doubleInner} ${sy1 * doubleInner} A ${doubleInner} ${doubleInner} 0 0 0 ${sx2 * doubleInner} ${sy2 * doubleInner} L ${sx2 * tripleOuter} ${sy2 * tripleOuter} A ${tripleOuter} ${tripleOuter} 0 0 1 ${sx1 * tripleOuter} ${sy1 * tripleOuter}`}
              fill={isEven ? "#f5e6c8" : "#1e293b"}
            />
            <path
              d={`M ${sx1 * doubleInner} ${sy1 * doubleInner} L ${sx1 * doubleOuter} ${sy1 * doubleOuter} A ${doubleOuter} ${doubleOuter} 0 0 0 ${sx2 * doubleOuter} ${sy2 * doubleOuter} L ${sx2 * doubleInner} ${sy2 * doubleInner} A ${doubleInner} ${doubleInner} 0 0 1 ${sx1 * doubleInner} ${sy1 * doubleInner}`}
              fill={isEven ? "#dc2626" : "#16a34a"}
            />
            <text
              x={Math.cos(startAngle + 9 * Math.PI / 180) * (r + 14)}
              y={-Math.sin(startAngle + 9 * Math.PI / 180) * (r + 14)}
              textAnchor="middle" dominantBaseline="middle"
              fill="white" fontSize="10" fontWeight="bold"
            >{segVal}</text>
          </g>
        );
      })}

      <circle cx="0" cy="0" r={16} fill="#16a34a" />
      <circle cx="0" cy="0" r={6} fill="#dc2626" />

      <circle cx="0" cy="0" r={r} fill="none" stroke="#00D9FF" strokeWidth="1.5" opacity="0.3" />

      {darts.map((d, i) => {
        const dx = d.x - cx;
        const dy = d.y - cy;
        return (
          <g key={i}>
            <circle cx={dx} cy={dy} r={3} fill="#c0c0c0" stroke="#888" strokeWidth="1" />
            <line x1={dx} y1={dy} x2={dx} y2={dy + 12} stroke="#8B4513" strokeWidth="2" />
            <polygon points={`${dx - 3},${dy + 10} ${dx},${dy + 15} ${dx + 3},${dy + 10}`} fill="#ef4444" />
          </g>
        );
      })}
    </svg>
  );
}

export default function Darts({ onBack }: { onBack: () => void }) {
  const [gameMode, setGameMode] = useState<GameMode>("classic");
  const startingScore = gameMode === "501" ? 501 : gameMode === "301" ? 301 : 0;

  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [playerRemaining, setPlayerRemaining] = useState(startingScore);
  const [aiRemaining, setAiRemaining] = useState(startingScore);
  const [round, setRound] = useState(1);
  const [throwsLeft, setThrowsLeft] = useState(3);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [darts, setDarts] = useState<DartStick[]>([]);
  const [lastHit, setLastHit] = useState("");
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);

  const [isDragging, setIsDragging] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTouchRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const mountedRef = useRef(true);
  const aiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCountdown = gameMode === "501" || gameMode === "301";
  const MAX_ROUNDS = gameMode === "classic" ? 8 : 20;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    };
  }, []);

  const getBoardCenter = (): { cx: number; cy: number } => {
    if (!boardRef.current) return { cx: 150, cy: 150 };
    const rect = boardRef.current.getBoundingClientRect();
    return { cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
  };

  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isPlayerTurn || gameOver || throwsLeft <= 0) return;
    e.preventDefault();
    const pos = "touches" in e ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : { x: e.clientX, y: e.clientY };
    touchStartRef.current = { ...pos, time: Date.now() };
    lastTouchRef.current = { ...pos, time: Date.now() };
    setIsDragging(true);
  }, [isPlayerTurn, gameOver, throwsLeft]);

  const handleTouchMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const pos = "touches" in e ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : { x: e.clientX, y: e.clientY };
    lastTouchRef.current = { ...pos, time: Date.now() };
  }, [isDragging]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging || !touchStartRef.current || !lastTouchRef.current) return;
    setIsDragging(false);

    const start = touchStartRef.current;
    const end = lastTouchRef.current;
    const timeDiff = Math.max(end.time - start.time, 1);
    const dy = start.y - end.y;
    const speed = Math.abs(dy) / timeDiff;

    const power = Math.min(Math.max(speed * 200, 20), 100);

    const { cx, cy } = getBoardCenter();
    const targetX = end.x;
    const targetY = end.y;

    const scatter = Math.max(0, (100 - power) * 0.3 + 5);
    const finalX = targetX + (Math.random() - 0.5) * scatter;
    const finalY = targetY + (Math.random() - 0.5) * scatter;

    throwDartAt(finalX, finalY, cx, cy);

    touchStartRef.current = null;
    lastTouchRef.current = null;
  }, [isDragging]);

  const throwDartAt = useCallback((x: number, y: number, cx: number, cy: number) => {
    SFX.throw();
    const hit = getSegmentScore(x, y, cx, cy);
    setTimeout(() => SFX.hit(), 150);
    if (hit.score >= 20) setTimeout(() => SFX.streak(), 250);

    setDarts(prev => [...prev, { x, y }]);

    if (isCountdown) {
      const newRemaining = playerRemaining - hit.score;
      if (newRemaining < 0) {
        setLastHit(`BUST! ${hit.label}`);
      } else if (newRemaining === 0) {
        setPlayerRemaining(0);
        setLastHit(`${hit.label} — Checkout!`);
        setWinner("Du");
        setGameOver(true);
        return;
      } else {
        setPlayerRemaining(newRemaining);
        setLastHit(`${hit.label} (${newRemaining} übrig)`);
      }
    } else {
      setPlayerScore(s => s + hit.score);
      setLastHit(`${hit.label} +${hit.score}`);
    }

    const newThrows = throwsLeft - 1;
    if (newThrows <= 0) {
      setIsPlayerTurn(false);
      setAiThinking(true);
      aiTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        const { cx: acx, cy: acy } = getBoardCenter();
        let aiRoundScore = 0;
        const aiDarts: DartStick[] = [];
        let currentAiRemaining = aiRemaining;

        for (let i = 0; i < 3; i++) {
          const ax = acx + (Math.random() - 0.5) * BOARD_RADIUS * 1.2;
          const ay = acy + (Math.random() - 0.5) * BOARD_RADIUS * 1.2;
          const aiHit = getSegmentScore(ax, ay, acx, acy);

          if (isCountdown) {
            const newRem = currentAiRemaining - aiHit.score;
            if (newRem >= 0) {
              currentAiRemaining = newRem;
              aiRoundScore += aiHit.score;
            }
          } else {
            aiRoundScore += aiHit.score;
          }
          aiDarts.push({ x: ax, y: ay });
        }

        if (isCountdown) {
          setAiRemaining(currentAiRemaining);
          setLastHit(`KI: ${aiRoundScore} Punkte (${currentAiRemaining} übrig)`);
          if (currentAiRemaining === 0) {
            setWinner("KI");
            setGameOver(true);
            setAiThinking(false);
            setDarts(aiDarts);
            return;
          }
        } else {
          setAiScore(s => s + aiRoundScore);
          setLastHit(`KI: ${aiRoundScore} Punkte diese Runde`);
        }

        setDarts(aiDarts);
        setAiThinking(false);

        aiTimeoutRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          if (round >= MAX_ROUNDS) {
            if (isCountdown) {
              setWinner(playerRemaining < currentAiRemaining ? "Du" : currentAiRemaining < playerRemaining ? "KI" : "Unentschieden");
            } else {
              setWinner(playerScore > aiScore + aiRoundScore ? "Du" : aiScore + aiRoundScore > playerScore ? "KI" : "Unentschieden");
            }
            setGameOver(true);
          } else {
            setRound(r => r + 1);
            setThrowsLeft(3);
            setDarts([]);
            setIsPlayerTurn(true);
          }
        }, 1500);
      }, 800);
    } else {
      setThrowsLeft(newThrows);
    }
  }, [throwsLeft, round, playerRemaining, aiRemaining, isCountdown, playerScore, aiScore, MAX_ROUNDS, isPlayerTurn, gameOver]);

  const handleRestart = () => {
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    const ss = gameMode === "501" ? 501 : gameMode === "301" ? 301 : 0;
    setPlayerScore(0);
    setAiScore(0);
    setPlayerRemaining(ss);
    setAiRemaining(ss);
    setRound(1);
    setThrowsLeft(3);
    setIsPlayerTurn(true);
    setDarts([]);
    setLastHit("");
    setGameOver(false);
    setWinner("");
    setAiThinking(false);
  };

  const displayPlayerScore = isCountdown ? playerRemaining : playerScore;
  const displayAiScore = isCountdown ? aiRemaining : aiScore;

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center select-none touch-none">
      <div className="w-full px-3 py-3 flex items-center justify-between z-10 flex-wrap gap-1">
        <div className="flex gap-2">
          <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95">Zurück</button>
          <button onClick={() => setSettingsOpen(true)} className="px-2 py-1.5 bg-white/10 rounded-lg text-white text-xs">⚙️</button>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <span className="px-2 py-1 bg-white/10 rounded-lg text-emerald-400 text-xs font-bold">Du: {displayPlayerScore}</span>
          <span className="px-2 py-1 bg-white/10 rounded-lg text-red-400 text-xs font-bold">KI: {displayAiScore}</span>
          <span className="px-2 py-1 bg-white/10 rounded-lg text-white/60 text-xs">Runde {round}/{MAX_ROUNDS}</span>
        </div>
      </div>

      {lastHit && (
        <div className="px-4 py-2 bg-[#00D9FF]/20 backdrop-blur-md rounded-lg text-white text-sm font-bold animate-pulse z-10">
          {lastHit}
        </div>
      )}

      <div
        ref={boardRef}
        className="flex-1 flex items-center justify-center w-full relative"
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handleTouchEnd}
        onMouseLeave={() => isDragging && handleTouchEnd()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <DartboardSVG
          darts={darts}
          cx={getBoardCenter().cx}
          cy={getBoardCenter().cy}
        />
      </div>

      <div className="w-full px-4 pb-4 z-10">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {[1, 2, 3].map(i => (
              <div key={i} className={`w-3 h-8 rounded-sm transition-all ${
                i <= throwsLeft
                  ? "bg-gradient-to-t from-[#8B4513] to-[#c0c0c0]"
                  : "bg-white/10"
              }`} />
            ))}
          </div>
          <div className="text-white/50 text-xs text-center">
            {aiThinking ? (
              <span className="text-red-300 flex items-center gap-1">
                <span className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                KI wirft...
              </span>
            ) : isPlayerTurn ? (
              "Ziehe zum Werfen ↑"
            ) : "Wechsel..."}
          </div>
          <div className="text-white/30 text-[10px]">
            {throwsLeft} Würfe übrig
          </div>
        </div>
      </div>

      <GameOverModal
        show={gameOver}
        title={winner === "Du" ? "Du gewinnst!" : winner === "KI" ? "KI gewinnt!" : "Unentschieden!"}
        isWin={winner === "Du"}
        score={displayPlayerScore}
        subtitle={isCountdown ? `Übrig: Du ${playerRemaining} - KI ${aiRemaining}` : `Endstand: ${playerScore} - ${aiScore}`}
        onRestart={handleRestart}
        onBack={onBack}
      />

      {settingsOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 bg-[#050210]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Darts Einstellungen</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Spielmodus</label>
              <div className="flex gap-2">
                {(["classic", "501", "301"] as GameMode[]).map(m => (
                  <button key={m} onClick={() => setGameMode(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      gameMode === m ? "bg-[#00D9FF] text-[#050210]" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {m === "classic" ? "Classic" : m}
                    <span className="block text-[10px] opacity-60">
                      {m === "classic" ? `${MAX_ROUNDS} Runden` : "Count to 0"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { handleRestart(); setSettingsOpen(false); }} className="flex-1 px-4 py-2 bg-[#00D9FF] rounded-lg text-[#050210] text-sm font-medium">Neues Spiel</button>
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Schließen</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
