import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const RING_SCORES = [
  { inner: 0, outer: 0.15, score: 50, label: "Bullseye!", color: "#ef4444" },
  { inner: 0.15, outer: 0.35, score: 25, label: "Bull", color: "#22c55e" },
  { inner: 0.35, outer: 0.7, score: 20, label: "Triple Ring!", color: "#ef4444" },
  { inner: 0.7, outer: 1.2, score: 10, label: "Single", color: "#fbbf24" },
  { inner: 1.2, outer: 1.5, score: 15, label: "Double Ring!", color: "#22c55e" },
  { inner: 1.5, outer: 2.0, score: 5, label: "Outer", color: "#94a3b8" },
  { inner: 2.0, outer: 3.0, score: 1, label: "Edge", color: "#64748b" },
];

type GameMode = "501" | "301" | "classic";

function Dartboard() {
  return (
    <group rotation={[0, 0, 0]}>
      <mesh position={[0, 0, -0.1]}><cylinderGeometry args={[2.2, 2.2, 0.15, 48]} /><meshStandardMaterial color="#1a1a2e" roughness={0.8} /></mesh>
      {RING_SCORES.map((ring, i) => (
        <mesh key={i} position={[0, 0, -0.02 + i * 0.005]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ring.inner, ring.outer, 48]} /><meshStandardMaterial color={ring.color} transparent opacity={0.3 + (RING_SCORES.length - i) * 0.08} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0]}><ringGeometry args={[2.0, 2.05, 48]} /><meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={0.3} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function Crosshair({ posRef }: { posRef: React.RefObject<{ x: number; y: number }> }) {
  const ref = useRef<THREE.Group>(null);
  const wobble = useRef({ x: 0, y: 0, speedX: 1.5, speedY: 2.1 });
  useFrame((state) => {
    if (!ref.current || !posRef.current) return;
    const w = wobble.current;
    w.x = Math.sin(state.clock.elapsedTime * w.speedX) * 0.3;
    w.y = Math.cos(state.clock.elapsedTime * w.speedY) * 0.3;
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, posRef.current.x + w.x, 0.1);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, posRef.current.y + w.y, 0.1);
  });
  return (
    <group ref={ref} position={[0, 0, 0.1]}>
      <mesh><ringGeometry args={[0.08, 0.1, 24]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, 0]}><planeGeometry args={[0.02, 0.25]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} transparent opacity={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><planeGeometry args={[0.02, 0.25]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} transparent opacity={0.6} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function DartPin({ position }: { position: [number, number, number] }) {
  return (<group position={position}><mesh><coneGeometry args={[0.03, 0.15, 8]} /><meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} /></mesh></group>);
}

function Scene({ aimRef, darts }: { aimRef: React.RefObject<{ x: number; y: number }>; darts: { x: number; y: number }[] }) {
  return (
    <>
      <ambientLight intensity={0.3} /><directionalLight position={[3, 5, 5]} intensity={0.8} />
      <pointLight position={[0, 0, 2]} color="#00D9FF" intensity={1} distance={5} />
      <Dartboard /><Crosshair posRef={aimRef} />
      {darts.map((d, i) => <DartPin key={i} position={[d.x, d.y, 0.05]} />)}
      <fog attach="fog" args={["#050210", 5, 15]} />
    </>
  );
}

function getScore(x: number, y: number): { score: number; label: string } {
  const dist = Math.sqrt(x * x + y * y);
  for (const ring of RING_SCORES) { if (dist >= ring.inner && dist < ring.outer) return { score: ring.score, label: ring.label }; }
  return { score: 0, label: "Miss!" };
}

function ThinkingIndicator() {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 400);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
      <span className="text-red-300 text-xs font-medium">AI throwing{dots}</span>
    </div>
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
  const [darts, setDarts] = useState<{ x: number; y: number }[]>([]);
  const [lastHit, setLastHit] = useState("");
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [winner, setWinner] = useState("");
  const aimRef = useRef({ x: 0, y: 0 });
  const MAX_ROUNDS = gameMode === "classic" ? 5 : 20;

  const isCountdown = gameMode === "501" || gameMode === "301";

  useEffect(() => {
    const handleMove = (e: MouseEvent) => { aimRef.current.x = ((e.clientX - window.innerWidth / 2) / (window.innerWidth / 2)) * 2; aimRef.current.y = -((e.clientY - window.innerHeight / 2) / (window.innerHeight / 2)) * 2; };
    const handleTouch = (e: TouchEvent) => { if (e.touches.length > 0) { const t = e.touches[0]; aimRef.current.x = ((t.clientX - window.innerWidth / 2) / (window.innerWidth / 2)) * 2; aimRef.current.y = -((t.clientY - window.innerHeight / 2) / (window.innerHeight / 2)) * 2; } };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("touchmove", handleTouch, { passive: true });
    return () => { window.removeEventListener("mousemove", handleMove); window.removeEventListener("touchmove", handleTouch); };
  }, []);

  const throwDart = useCallback(() => {
    if (!isPlayerTurn || gameOver) return;
    SFX.throw();
    const x = aimRef.current.x + (Math.random() - 0.5) * 0.2;
    const y = aimRef.current.y + (Math.random() - 0.5) * 0.2;
    const hit = getScore(x, y);
    setTimeout(() => SFX.hit(), 200);
    if (hit.score >= 20) setTimeout(() => SFX.streak(), 300);
    setDarts((prev) => [...prev, { x, y }]);

    if (isCountdown) {
      const newRemaining = playerRemaining - hit.score;
      if (newRemaining < 0) {
        setLastHit(`BUST! ${hit.label} (${hit.score}) exceeds remaining`);
      } else if (newRemaining === 0) {
        setPlayerRemaining(0);
        setLastHit(`${hit.label} — Checkout!`);
        setWinner("You");
        setGameOver(true);
        return;
      } else {
        setPlayerRemaining(newRemaining);
        setLastHit(`${hit.label} -${hit.score} (${newRemaining} left)`);
      }
    } else {
      setPlayerScore((s) => s + hit.score);
      setLastHit(`${hit.label} +${hit.score}`);
    }

    const newThrows = throwsLeft - 1;
    if (newThrows <= 0) {
      setIsPlayerTurn(false);
      setAiThinking(true);
      setTimeout(() => {
        let aiRoundScore = 0;
        const aiDarts: { x: number; y: number }[] = [];
        let currentAiRemaining = aiRemaining;
        for (let i = 0; i < 3; i++) {
          const ax = (Math.random() - 0.5) * 1.6;
          const ay = (Math.random() - 0.5) * 1.6;
          const aiHit = getScore(ax, ay);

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
          setLastHit(`AI scored ${aiRoundScore} (${currentAiRemaining} left)`);
          if (currentAiRemaining === 0) {
            setWinner("AI");
            setGameOver(true);
            setAiThinking(false);
            setDarts(aiDarts);
            return;
          }
        } else {
          setAiScore((s) => s + aiRoundScore);
          setLastHit(`AI scored ${aiRoundScore} this round`);
        }
        setDarts(aiDarts);
        setAiThinking(false);

        setTimeout(() => {
          if (round >= MAX_ROUNDS) {
            if (isCountdown) {
              setWinner(playerRemaining < currentAiRemaining ? "You" : currentAiRemaining < playerRemaining ? "AI" : "Draw");
            } else {
              setWinner(playerScore > aiScore + aiRoundScore ? "You" : aiScore + aiRoundScore > playerScore ? "AI" : "Draw");
            }
            setGameOver(true);
          } else {
            setRound((r) => r + 1); setThrowsLeft(3); setDarts([]); setIsPlayerTurn(true);
          }
        }, 1500);
      }, 800);
    } else {
      setThrowsLeft(newThrows);
    }
  }, [isPlayerTurn, gameOver, throwsLeft, round, playerRemaining, aiRemaining, isCountdown, playerScore, aiScore, MAX_ROUNDS]);

  useEffect(() => {
    const handleClick = () => throwDart();
    const handleKey = (e: KeyboardEvent) => { if (e.code === "Space") throwDart(); };
    window.addEventListener("click", handleClick);
    window.addEventListener("keydown", handleKey);
    return () => { window.removeEventListener("click", handleClick); window.removeEventListener("keydown", handleKey); };
  }, [throwDart]);

  const handleRestart = () => {
    const ss = gameMode === "501" ? 501 : gameMode === "301" ? 301 : 0;
    setPlayerScore(0); setAiScore(0); setPlayerRemaining(ss); setAiRemaining(ss);
    setRound(1); setThrowsLeft(3); setIsPlayerTurn(true); setDarts([]);
    setLastHit(""); setGameOver(false); setWinner(""); setGameKey((k) => k + 1); setAiThinking(false);
  };

  const displayPlayerScore = isCountdown ? playerRemaining : playerScore;
  const displayAiScore = isCountdown ? aiRemaining : aiScore;

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">Back</button>
        <button onClick={(e) => { e.stopPropagation(); setSettingsOpen(true); }} className="px-2 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm">⚙️</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-emerald-400 text-sm font-medium">You: {displayPlayerScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">AI: {displayAiScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">
          {gameMode === "classic" ? `Rnd ${round}/${MAX_ROUNDS}` : `${gameMode} · Rnd ${round}`}
        </div>
      </div>
      {lastHit && <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-[#00D9FF]/20 backdrop-blur-md rounded-lg text-white text-sm font-bold animate-pulse">{lastHit}</div>}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {aiThinking ? <ThinkingIndicator /> : (isPlayerTurn ? `Aim & tap/click to throw · ${throwsLeft} throws left` : "AI throwing...")}
      </div>
      <GameOverModal
        show={gameOver}
        title={winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : winner === "Draw" ? "Draw!" : playerScore > aiScore ? "You Win!" : aiScore > playerScore ? "AI Wins!" : "Draw!"}
        isWin={winner === "You" || (winner !== "AI" && playerScore > aiScore)}
        score={displayPlayerScore}
        subtitle={isCountdown ? `Remaining: You ${playerRemaining} - AI ${aiRemaining}` : `Final: ${playerScore} - ${aiScore}`}
        onRestart={(e: any) => { e?.stopPropagation?.(); handleRestart(); }}
        onBack={(e: any) => { e?.stopPropagation?.(); onBack(); }}
      />
      {settingsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 bg-[#050210]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Darts Settings</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Game Mode</label>
              <div className="flex gap-2">
                {(["classic", "501", "301"] as GameMode[]).map(m => (
                  <button key={m} onClick={() => setGameMode(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      gameMode === m ? "bg-[#00D9FF] text-[#050210]" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {m === "classic" ? "Classic" : m}
                    <span className="block text-[10px] opacity-60">
                      {m === "classic" ? "5 rounds" : `Count to 0`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { handleRestart(); setSettingsOpen(false); }} className="flex-1 px-4 py-2 bg-[#00D9FF] rounded-lg text-[#050210] text-sm font-medium">New Game</button>
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Close</button>
            </div>
          </div>
        </div>
      )}
      <Canvas key={gameKey} camera={{ position: [0, 0, 4], fov: 50 }}>
        <Scene aimRef={aimRef} darts={darts} />
      </Canvas>
    </div>
  );
}
