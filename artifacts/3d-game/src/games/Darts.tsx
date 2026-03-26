import { useState, useRef, useCallback, useEffect } from "react";
import { ArrowLeft, Settings as SettingsIcon } from "lucide-react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

type GameMode = "501" | "301" | "classic";

const BOARD_RADIUS = 140;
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

interface DartStick { x: number; y: number; }

function RealisticDartboard({ darts, cx, cy }: { darts: DartStick[]; cx: number; cy: number }) {
  const r = BOARD_RADIUS;
  const bullR = 16;
  const tripleInner = 85;
  const tripleOuter = 95;
  const doubleInner = r - 10;
  const svgSize = r * 2 + 50;
  const half = svgSize / 2;

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${svgSize} ${svgSize}`} className="drop-shadow-2xl">
      <defs>
        <radialGradient id="boardShadow" cx="50%" cy="50%" r="50%">
          <stop offset="85%" stopColor="transparent" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.4)" />
        </radialGradient>
        <filter id="dartShadow">
          <feDropShadow dx="1" dy="2" stdDeviation="1.5" floodOpacity="0.5" />
        </filter>
        <radialGradient id="bullseyeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff3333" />
          <stop offset="100%" stopColor="#cc0000" />
        </radialGradient>
        <radialGradient id="bullGreen" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22a844" />
          <stop offset="100%" stopColor="#166534" />
        </radialGradient>
        <filter id="wireGlow">
          <feGaussianBlur stdDeviation="0.3" />
        </filter>
      </defs>

      <circle cx={half} cy={half} r={r + 8} fill="#2a2a2a" />
      <circle cx={half} cy={half} r={r + 6} fill="#1a1a1a" stroke="#333" strokeWidth="1" />
      <circle cx={half} cy={half} r={r + 2} fill="url(#boardShadow)" />

      {SEGMENT_ORDER.map((segVal, i) => {
        const startAngle = (i * 18 - 9) * Math.PI / 180;
        const endAngle = ((i + 1) * 18 - 9) * Math.PI / 180;
        const isEven = i % 2 === 0;

        const sx1 = Math.cos(startAngle);
        const sy1 = -Math.sin(startAngle);
        const sx2 = Math.cos(endAngle);
        const sy2 = -Math.sin(endAngle);

        const cream = isEven ? "#F5E6C8" : "#1C1C1C";
        const redGreen = isEven ? "#C41E22" : "#006B3F";

        return (
          <g key={i}>
            <path
              d={`M ${half + sx1 * bullR} ${half + sy1 * bullR} L ${half + sx1 * tripleInner} ${half + sy1 * tripleInner} A ${tripleInner} ${tripleInner} 0 0 0 ${half + sx2 * tripleInner} ${half + sy2 * tripleInner} L ${half + sx2 * bullR} ${half + sy2 * bullR} A ${bullR} ${bullR} 0 0 1 ${half + sx1 * bullR} ${half + sy1 * bullR}`}
              fill={cream} stroke="#888" strokeWidth="0.3"
            />
            <path
              d={`M ${half + sx1 * tripleInner} ${half + sy1 * tripleInner} L ${half + sx1 * tripleOuter} ${half + sy1 * tripleOuter} A ${tripleOuter} ${tripleOuter} 0 0 0 ${half + sx2 * tripleOuter} ${half + sy2 * tripleOuter} L ${half + sx2 * tripleInner} ${half + sy2 * tripleInner} A ${tripleInner} ${tripleInner} 0 0 1 ${half + sx1 * tripleInner} ${half + sy1 * tripleInner}`}
              fill={redGreen} stroke="#888" strokeWidth="0.3"
            />
            <path
              d={`M ${half + sx1 * tripleOuter} ${half + sy1 * tripleOuter} L ${half + sx1 * doubleInner} ${half + sy1 * doubleInner} A ${doubleInner} ${doubleInner} 0 0 0 ${half + sx2 * doubleInner} ${half + sy2 * doubleInner} L ${half + sx2 * tripleOuter} ${half + sy2 * tripleOuter} A ${tripleOuter} ${tripleOuter} 0 0 1 ${half + sx1 * tripleOuter} ${half + sy1 * tripleOuter}`}
              fill={cream} stroke="#888" strokeWidth="0.3"
            />
            <path
              d={`M ${half + sx1 * doubleInner} ${half + sy1 * doubleInner} L ${half + sx1 * r} ${half + sy1 * r} A ${r} ${r} 0 0 0 ${half + sx2 * r} ${half + sy2 * r} L ${half + sx2 * doubleInner} ${half + sy2 * doubleInner} A ${doubleInner} ${doubleInner} 0 0 1 ${half + sx1 * doubleInner} ${half + sy1 * doubleInner}`}
              fill={redGreen} stroke="#888" strokeWidth="0.3"
            />
            <text
              x={half + Math.cos(startAngle + 9 * Math.PI / 180) * (r + 16)}
              y={half + (-Math.sin(startAngle + 9 * Math.PI / 180)) * (r + 16)}
              textAnchor="middle" dominantBaseline="middle"
              fill="#eee" fontSize="12" fontWeight="bold" fontFamily="Arial Black, sans-serif"
              style={{ textShadow: "1px 1px 2px rgba(0,0,0,0.8)" }}
            >{segVal}</text>
          </g>
        );
      })}

      {[bullR, tripleInner, tripleOuter, doubleInner, r].map((ring, i) => (
        <circle key={i} cx={half} cy={half} r={ring} fill="none" stroke="#aaa" strokeWidth="0.5" filter="url(#wireGlow)" />
      ))}
      {SEGMENT_ORDER.map((_, i) => {
        const angle = (i * 18 - 9) * Math.PI / 180;
        return (
          <line key={i}
            x1={half + Math.cos(angle) * bullR}
            y1={half + (-Math.sin(angle)) * bullR}
            x2={half + Math.cos(angle) * r}
            y2={half + (-Math.sin(angle)) * r}
            stroke="#aaa" strokeWidth="0.5" filter="url(#wireGlow)"
          />
        );
      })}

      <circle cx={half} cy={half} r={bullR} fill="url(#bullGreen)" stroke="#aaa" strokeWidth="0.5" />
      <circle cx={half} cy={half} r={6} fill="url(#bullseyeGlow)" stroke="#aaa" strokeWidth="0.5" />
      <circle cx={half} cy={half} r={2} fill="#ff6666" opacity="0.6" />

      {darts.map((d, i) => {
        const dx = d.x - cx + half;
        const dy = d.y - cy + half;
        return (
          <g key={i} filter="url(#dartShadow)">
            <line x1={dx} y1={dy} x2={dx + 1} y2={dy + 22} stroke="#8B6914" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points={`${dx - 5},${dy + 16} ${dx + 1},${dy + 26} ${dx + 7},${dy + 16}`} fill="#DC2626" stroke="#B91C1C" strokeWidth="0.5" />
            <polygon points={`${dx - 4},${dy + 18} ${dx + 1},${dy + 24} ${dx + 6},${dy + 18}`} fill="#EF4444" opacity="0.7" />
            <ellipse cx={dx + 1} cy={dy + 15} rx="1" ry="2" fill="#666" />
            <circle cx={dx} cy={dy} r={2.5} fill="#C0C0C0" stroke="#999" strokeWidth="0.8" />
            <circle cx={dx - 0.5} cy={dy - 0.5} r={1} fill="#E0E0E0" opacity="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

function DartIcon({ active }: { active: boolean }) {
  return (
    <svg width="14" height="42" viewBox="0 0 14 42" className={`transition-all duration-300 ${active ? "opacity-100" : "opacity-20"}`}>
      <line x1="7" y1="0" x2="7" y2="28" stroke={active ? "#C49A3C" : "#555"} strokeWidth="3" strokeLinecap="round" />
      <polygon points="2,22 7,36 12,22" fill={active ? "#DC2626" : "#555"} />
      <polygon points="3,24 7,33 11,24" fill={active ? "#EF4444" : "#666"} opacity="0.7" />
      <circle cx="7" cy="2" r="3" fill={active ? "#C0C0C0" : "#444"} stroke={active ? "#999" : "#333"} strokeWidth="0.8" />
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
  const [showHitFlash, setShowHitFlash] = useState(false);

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
    const scatter = Math.max(0, (100 - power) * 0.3 + 5);
    const finalX = end.x + (Math.random() - 0.5) * scatter;
    const finalY = end.y + (Math.random() - 0.5) * scatter;

    throwDartAt(finalX, finalY, cx, cy);
    touchStartRef.current = null;
    lastTouchRef.current = null;
  }, [isDragging]);

  const throwDartAt = useCallback((x: number, y: number, cx: number, cy: number) => {
    SFX.throw();
    const hit = getSegmentScore(x, y, cx, cy);
    setTimeout(() => SFX.hit(), 150);
    if (hit.score >= 20) setTimeout(() => SFX.streak(), 250);

    setShowHitFlash(true);
    setTimeout(() => setShowHitFlash(false), 200);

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
            if (newRem >= 0) { currentAiRemaining = newRem; aiRoundScore += aiHit.score; }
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
            if (isCountdown) setWinner(playerRemaining < currentAiRemaining ? "Du" : currentAiRemaining < playerRemaining ? "KI" : "Unentschieden");
            else setWinner(playerScore > aiScore + aiRoundScore ? "Du" : aiScore + aiRoundScore > playerScore ? "KI" : "Unentschieden");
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
    setPlayerScore(0); setAiScore(0); setPlayerRemaining(ss); setAiRemaining(ss);
    setRound(1); setThrowsLeft(3); setIsPlayerTurn(true); setDarts([]); setLastHit("");
    setGameOver(false); setWinner(""); setAiThinking(false);
  };

  const displayPlayerScore = isCountdown ? playerRemaining : playerScore;
  const displayAiScore = isCountdown ? aiRemaining : aiScore;

  return (
    <div className="w-full h-screen flex flex-col select-none touch-none overflow-hidden"
      style={{
        background: `
          radial-gradient(ellipse at 50% 30%, rgba(180,120,60,0.15) 0%, transparent 60%),
          repeating-linear-gradient(90deg, #8B4513 0px, #8B4513 1px, transparent 1px, transparent 20px),
          repeating-linear-gradient(0deg, #7a3b10 0px, #7a3b10 1px, transparent 1px, transparent 14px),
          linear-gradient(135deg, #6B3410 0%, #8B4513 25%, #7a3b10 50%, #6B3410 75%, #8B4513 100%)
        `,
      }}
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(circle at 50% 0%, rgba(255,200,100,0.12) 0%, transparent 40%),
            radial-gradient(circle at 50% 50%, rgba(255,220,150,0.08) 0%, transparent 50%)
          `,
        }}
      />

      <div className="relative z-10 flex items-center justify-between px-3 py-2">
        <button onClick={onBack} className="p-2 rounded-full bg-black/40 backdrop-blur-sm text-white/80 hover:text-white active:scale-90 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-sm font-black shadow-lg">
              {displayPlayerScore}
            </div>
            <span className="text-white/90 text-xs font-bold">Du</span>
          </div>

          <div className="text-center">
            <div className="text-white/40 text-[10px] uppercase tracking-wider font-medium">Runde {round}</div>
            <div className="text-white/60 text-[10px]">von {MAX_ROUNDS}</div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-white/90 text-xs font-bold">KI</span>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-sm font-black shadow-lg">
              {displayAiScore}
            </div>
          </div>
        </div>

        <button onClick={() => setSettingsOpen(true)} className="p-2 rounded-full bg-black/40 backdrop-blur-sm text-white/80 hover:text-white active:scale-90 transition-all">
          <SettingsIcon className="w-5 h-5" />
        </button>
      </div>

      {lastHit && (
        <div className="relative z-10 mx-auto">
          <div className={`px-5 py-2 rounded-full font-black text-sm tracking-wide shadow-xl transition-all ${
            lastHit.includes("Bullseye") || lastHit.includes("Triple")
              ? "bg-gradient-to-r from-amber-500 to-yellow-400 text-black animate-pulse"
              : lastHit.includes("Double")
                ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
                : lastHit.includes("Daneben") || lastHit.includes("BUST")
                  ? "bg-red-500/80 text-white"
                  : "bg-black/60 backdrop-blur-sm text-white"
          }`}>
            {lastHit}
          </div>
        </div>
      )}

      <div
        ref={boardRef}
        className="flex-1 flex items-center justify-center relative z-10"
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handleTouchEnd}
        onMouseLeave={() => isDragging && handleTouchEnd()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative" style={{ width: "min(85vw, 85vh, 420px)", height: "min(85vw, 85vh, 420px)" }}>
          <div className="absolute inset-[-20px] rounded-[20px] shadow-2xl"
            style={{
              background: `
                linear-gradient(145deg, #C49A3C 0%, #8B6914 15%, #A0782C 30%, #8B6914 50%, #C49A3C 70%, #8B6914 85%, #A0782C 100%)
              `,
              boxShadow: "inset 0 2px 4px rgba(255,255,255,0.2), inset 0 -2px 4px rgba(0,0,0,0.3), 0 10px 40px rgba(0,0,0,0.5)",
            }}
          />

          <div className={`absolute inset-0 rounded-lg overflow-hidden transition-opacity duration-200 ${showHitFlash ? "opacity-30" : "opacity-0"}`}
            style={{ background: "radial-gradient(circle, white, transparent)" }}
          />

          <RealisticDartboard darts={darts} cx={getBoardCenter().cx} cy={getBoardCenter().cy} />

          {aiThinking && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="px-5 py-3 bg-black/70 backdrop-blur-md rounded-2xl flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-white font-bold text-sm">KI wirft...</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 px-4 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {[1, 2, 3].map(i => (
              <DartIcon key={i} active={i <= throwsLeft} />
            ))}
          </div>

          <div className="text-center">
            {isPlayerTurn && !aiThinking && (
              <div className="flex flex-col items-center">
                <span className="text-amber-400 font-black text-sm tracking-wide uppercase">Dein Zug</span>
                <span className="text-white/40 text-[10px]">Ziehe nach oben zum Werfen</span>
              </div>
            )}
          </div>

          <div className="text-white/30 text-xs font-medium bg-black/30 px-3 py-1.5 rounded-full">
            {throwsLeft}/3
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
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 rounded-2xl border border-white/10 mx-4 min-w-[280px]"
            style={{ background: "linear-gradient(135deg, #1a0a2e 0%, #0a0a1a 100%)" }}
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-white font-bold text-lg mb-4">Darts Einstellungen</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Spielmodus</label>
              <div className="flex gap-2">
                {(["classic", "501", "301"] as GameMode[]).map(m => (
                  <button key={m} onClick={() => setGameMode(m)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex-1 ${
                      gameMode === m
                        ? "bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-lg"
                        : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {m === "classic" ? "Classic" : m}
                    <span className="block text-[10px] opacity-70 font-normal mt-0.5">
                      {m === "classic" ? `${MAX_ROUNDS} Runden` : "Countdown"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { handleRestart(); setSettingsOpen(false); }}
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
