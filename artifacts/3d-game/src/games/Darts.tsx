import { useRef, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const RING_SCORES = [
  { inner: 0, outer: 0.15, score: 50, label: "Bullseye!", color: "#ef4444" },
  { inner: 0.15, outer: 0.35, score: 25, label: "Bull", color: "#22c55e" },
  { inner: 0.35, outer: 0.7, score: 20, label: "Triple Ring!", color: "#ef4444" },
  { inner: 0.7, outer: 1.2, score: 10, label: "Single", color: "#fbbf24" },
  { inner: 1.2, outer: 1.5, score: 15, label: "Double Ring!", color: "#22c55e" },
  { inner: 1.5, outer: 2.0, score: 5, label: "Outer", color: "#94a3b8" },
  { inner: 2.0, outer: 3.0, score: 1, label: "Edge", color: "#64748b" },
];

function Dartboard() {
  return (
    <group rotation={[0, 0, 0]}>
      <mesh position={[0, 0, -0.1]}>
        <cylinderGeometry args={[2.2, 2.2, 0.15, 48]} />
        <meshStandardMaterial color="#1a1a2e" roughness={0.8} />
      </mesh>
      {RING_SCORES.map((ring, i) => (
        <mesh key={i} position={[0, 0, -0.02 + i * 0.005]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ring.inner, ring.outer, 48]} />
          <meshStandardMaterial color={ring.color} transparent opacity={0.3 + (RING_SCORES.length - i) * 0.08} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0]}>
        <ringGeometry args={[2.0, 2.05, 48]} />
        <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={0.3} side={THREE.DoubleSide} />
      </mesh>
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
    const tx = posRef.current.x + w.x;
    const ty = posRef.current.y + w.y;
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, tx, 0.1);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, ty, 0.1);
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
  return (
    <group position={position}>
      <mesh><coneGeometry args={[0.03, 0.15, 8]} /><meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} /></mesh>
    </group>
  );
}

function Scene({ aimRef, darts }: { aimRef: React.RefObject<{ x: number; y: number }>; darts: { x: number; y: number }[] }) {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 5]} intensity={0.8} />
      <pointLight position={[0, 0, 2]} color="#8b5cf6" intensity={1} distance={5} />
      <Dartboard />
      <Crosshair posRef={aimRef} />
      {darts.map((d, i) => <DartPin key={i} position={[d.x, d.y, 0.05]} />)}
      <fog attach="fog" args={["#0a0520", 5, 15]} />
    </>
  );
}

function getScore(x: number, y: number): { score: number; label: string } {
  const dist = Math.sqrt(x * x + y * y);
  for (const ring of RING_SCORES) {
    if (dist >= ring.inner && dist < ring.outer) return { score: ring.score, label: ring.label };
  }
  return { score: 0, label: "Miss!" };
}

export default function Darts({ onBack }: { onBack: () => void }) {
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [round, setRound] = useState(1);
  const [throwsLeft, setThrowsLeft] = useState(3);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [darts, setDarts] = useState<{ x: number; y: number }[]>([]);
  const [lastHit, setLastHit] = useState("");
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const aimRef = useRef({ x: 0, y: 0 });
  const MAX_ROUNDS = 5;

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      aimRef.current.x = ((e.clientX - cx) / (window.innerWidth / 2)) * 2;
      aimRef.current.y = -((e.clientY - cy) / (window.innerHeight / 2)) * 2;
    };
    const handleTouch = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const t = e.touches[0];
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        aimRef.current.x = ((t.clientX - cx) / (window.innerWidth / 2)) * 2;
        aimRef.current.y = -((t.clientY - cy) / (window.innerHeight / 2)) * 2;
      }
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("touchmove", handleTouch, { passive: true });
    return () => { window.removeEventListener("mousemove", handleMove); window.removeEventListener("touchmove", handleTouch); };
  }, []);

  const throwDart = useCallback(() => {
    if (!isPlayerTurn || gameOver) return;
    const wobbleX = (Math.random() - 0.5) * 0.2;
    const wobbleY = (Math.random() - 0.5) * 0.2;
    const x = aimRef.current.x + wobbleX;
    const y = aimRef.current.y + wobbleY;
    const hit = getScore(x, y);
    setDarts((prev) => [...prev, { x, y }]);
    setPlayerScore((s) => s + hit.score);
    setLastHit(`${hit.label} +${hit.score}`);
    const newThrows = throwsLeft - 1;

    if (newThrows <= 0) {
      setIsPlayerTurn(false);
      setTimeout(() => {
        let aiRoundScore = 0;
        const aiDarts: { x: number; y: number }[] = [];
        for (let i = 0; i < 3; i++) {
          const ax = (Math.random() - 0.5) * 1.6;
          const ay = (Math.random() - 0.5) * 1.6;
          const aiHit = getScore(ax, ay);
          aiRoundScore += aiHit.score;
          aiDarts.push({ x: ax, y: ay });
        }
        setAiScore((s) => s + aiRoundScore);
        setDarts(aiDarts);
        setLastHit(`AI scored ${aiRoundScore} this round`);

        setTimeout(() => {
          if (round >= MAX_ROUNDS) { setGameOver(true); }
          else { setRound((r) => r + 1); setThrowsLeft(3); setDarts([]); setIsPlayerTurn(true); }
        }, 1500);
      }, 800);
    } else {
      setThrowsLeft(newThrows);
    }
  }, [isPlayerTurn, gameOver, throwsLeft, round]);

  useEffect(() => {
    const handleClick = () => throwDart();
    const handleKey = (e: KeyboardEvent) => { if (e.code === "Space") throwDart(); };
    window.addEventListener("click", handleClick);
    window.addEventListener("keydown", handleKey);
    return () => { window.removeEventListener("click", handleClick); window.removeEventListener("keydown", handleKey); };
  }, [throwDart]);

  const handleRestart = () => { setPlayerScore(0); setAiScore(0); setRound(1); setThrowsLeft(3); setIsPlayerTurn(true); setDarts([]); setLastHit(""); setGameOver(false); setGameKey((k) => k + 1); };
  const winner = playerScore > aiScore ? "You" : aiScore > playerScore ? "AI" : "Draw";

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-emerald-400 text-sm font-medium">You: {playerScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-red-400 text-sm font-medium">AI: {aiScore}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Rnd {round}/{MAX_ROUNDS}</div>
      </div>
      {lastHit && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-purple-600/50 backdrop-blur-md rounded-lg text-white text-sm font-bold animate-pulse">
          {lastHit}
        </div>
      )}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
        {isPlayerTurn ? `Aim & tap/click to throw · ${throwsLeft} throws left` : "AI throwing..."}
      </div>
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">{winner === "You" ? "You Win!" : winner === "AI" ? "AI Wins!" : "Draw!"}</h2>
            <p className="text-white/50 mb-1">Final: {playerScore} - {aiScore}</p>
            <div className="flex gap-3 justify-center mt-6">
              <button onClick={(e) => { e.stopPropagation(); handleRestart(); }} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Play Again</button>
              <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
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
