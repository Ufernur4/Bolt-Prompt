import { useRef, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useIsTouchDevice } from "@/hooks/useGameInput";
import { DPad, TouchOverlay } from "@/components/game/TouchControls";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const GRID_SIZE = 20;

interface Pos { x: number; z: number; }

type SpeedOption = "slow" | "normal" | "fast";
const SPEED_VALUES: Record<SpeedOption, number> = { slow: 220, normal: 150, fast: 90 };

function SnakeSegment({ position, isHead, index }: { position: [number, number, number]; isHead: boolean; index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (ref.current && isHead) ref.current.position.y = 0.3 + Math.sin(state.clock.elapsedTime * 3) * 0.05; });
  const color = new THREE.Color().setHSL(Math.max(0.75 - index * 0.01, 0.45), 0.8, 0.55);
  return (<mesh ref={ref} position={position} castShadow><boxGeometry args={isHead ? [0.9, 0.5, 0.9] : [0.8, 0.4, 0.8]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={isHead ? 0.4 : 0.15} roughness={0.4} /></mesh>);
}

function Food({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (ref.current) { ref.current.position.y = 0.3 + Math.sin(state.clock.elapsedTime * 4) * 0.15; ref.current.rotation.y = state.clock.elapsedTime * 2; } });
  return (<mesh ref={ref} position={position}><octahedronGeometry args={[0.3, 0]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} /></mesh>);
}

function Scene({ snake, food }: { snake: Pos[]; food: Pos }) {
  const head = snake[0];
  useFrame(({ camera }) => { camera.position.lerp(new THREE.Vector3(head.x, 12, head.z + 8), 0.05); camera.lookAt(head.x, 0, head.z); });
  return (
    <>
      <ambientLight intensity={0.3} /><directionalLight position={[10, 15, 10]} intensity={0.7} castShadow />
      <pointLight position={[head.x, 3, head.z]} color="#00D9FF" intensity={1.5} distance={6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GRID_SIZE / 2 - 0.5, -0.01, GRID_SIZE / 2 - 0.5]} receiveShadow><planeGeometry args={[GRID_SIZE + 1, GRID_SIZE + 1]} /><meshStandardMaterial color="#0f0524" roughness={0.9} /></mesh>
      {snake.map((seg, i) => <SnakeSegment key={i} position={[seg.x, 0.25, seg.z]} isHead={i === 0} index={i} />)}
      <Food position={[food.x, 0.3, food.z]} />
      <fog attach="fog" args={["#050210", 8, 25]} />
    </>
  );
}

function randomFood(snake: Pos[]): Pos {
  let pos: Pos;
  do { pos = { x: Math.floor(Math.random() * GRID_SIZE), z: Math.floor(Math.random() * GRID_SIZE) }; } while (snake.some((s) => s.x === pos.x && s.z === pos.z));
  return pos;
}

export default function SnakeGame({ onBack }: { onBack: () => void }) {
  const [snake, setSnake] = useState<Pos[]>([{ x: 10, z: 10 }, { x: 9, z: 10 }, { x: 8, z: 10 }]);
  const [food, setFood] = useState<Pos>({ x: 15, z: 10 });
  const [direction, setDirection] = useState<Pos>({ x: 1, z: 0 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [speedOption, setSpeedOption] = useState<SpeedOption>("normal");
  const [wallWrap, setWallWrap] = useState(false);
  const [speed, setSpeed] = useState(SPEED_VALUES.normal);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const dirRef = useRef(direction);
  const snakeRef = useRef(snake);
  const foodRef = useRef(food);
  const gameOverRef = useRef(false);
  const isTouch = useIsTouchDevice();

  dirRef.current = direction;
  snakeRef.current = snake;
  foodRef.current = food;
  gameOverRef.current = gameOver;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const d = dirRef.current;
      if ((e.code === "ArrowUp" || e.code === "KeyW") && d.z !== 1) setDirection({ x: 0, z: -1 });
      if ((e.code === "ArrowDown" || e.code === "KeyS") && d.z !== -1) setDirection({ x: 0, z: 1 });
      if ((e.code === "ArrowLeft" || e.code === "KeyA") && d.x !== 1) setDirection({ x: -1, z: 0 });
      if ((e.code === "ArrowRight" || e.code === "KeyD") && d.x !== -1) setDirection({ x: 1, z: 0 });
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleDPad = useCallback((dir: "up" | "down" | "left" | "right" | null) => {
    if (!dir) return;
    const d = dirRef.current;
    if (dir === "up" && d.z !== 1) setDirection({ x: 0, z: -1 });
    if (dir === "down" && d.z !== -1) setDirection({ x: 0, z: 1 });
    if (dir === "left" && d.x !== 1) setDirection({ x: -1, z: 0 });
    if (dir === "right" && d.x !== -1) setDirection({ x: 1, z: 0 });
  }, []);

  useEffect(() => {
    if (gameOver) return;
    const interval = setInterval(() => {
      if (gameOverRef.current) return;
      const s = snakeRef.current;
      const d = dirRef.current;
      const f = foodRef.current;
      let head = { x: s[0].x + d.x, z: s[0].z + d.z };

      if (wallWrap) {
        head.x = ((head.x % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
        head.z = ((head.z % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      } else {
        if (head.x < 0 || head.x >= GRID_SIZE || head.z < 0 || head.z >= GRID_SIZE) {
          SFX.lose();
          setGameOver(true);
          return;
        }
      }

      if (s.some((seg) => seg.x === head.x && seg.z === head.z)) {
        SFX.lose();
        setGameOver(true);
        return;
      }
      const newSnake = [head, ...s];
      if (head.x === f.x && head.z === f.z) {
        SFX.eat();
        setScore((sc) => sc + 10);
        setFood(randomFood(newSnake));
        setSpeed((sp) => Math.max(sp - 3, 60));
      } else newSnake.pop();
      setSnake(newSnake);
    }, speed);
    return () => clearInterval(interval);
  }, [gameOver, speed, wallWrap]);

  const handleRestart = () => {
    const initSnake = [{ x: 10, z: 10 }, { x: 9, z: 10 }, { x: 8, z: 10 }];
    setSnake(initSnake); setFood(randomFood(initSnake)); setDirection({ x: 1, z: 0 });
    setScore(0); setGameOver(false); setSpeed(SPEED_VALUES[speedOption]); setGameKey((k) => k + 1);
  };

  return (
    <div className="w-full h-screen relative bg-[#050210]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">Back</button>
        <button onClick={() => setSettingsOpen(true)} className="px-2 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium active:scale-95">⚙️</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-[#00D9FF] text-sm font-medium">Score: {score}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Length: {snake.length}</div>
      </div>

      {!isTouch && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">
          WASD or Arrow Keys to steer{wallWrap ? " · Wall Wrap ON" : ""}
        </div>
      )}

      <GameOverModal 
        show={gameOver} 
        title="Game Over!" 
        isWin={score >= 100} 
        score={score} 
        onRestart={handleRestart} 
        onBack={onBack} 
      />

      {settingsOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="p-5 bg-[#050210]/95 backdrop-blur-xl rounded-2xl border border-white/10 mx-4 min-w-[280px]" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-bold text-lg mb-4">Snake Settings</h3>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Speed</label>
              <div className="flex gap-2">
                {(["slow", "normal", "fast"] as SpeedOption[]).map(s => (
                  <button key={s} onClick={() => { setSpeedOption(s); setSpeed(SPEED_VALUES[s]); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex-1 ${
                      speedOption === s ? "bg-[#00D9FF] text-[#050210]" : "bg-white/10 text-white/60 hover:bg-white/20"
                    }`}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="text-white/60 text-xs mb-2 block">Wall Wrap</label>
              <button onClick={() => setWallWrap(!wallWrap)}
                className={`w-full px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  wallWrap ? "bg-emerald-600 text-white" : "bg-white/10 text-white/60"
                }`}>
                {wallWrap ? "ON — Snake wraps through walls" : "OFF — Walls are deadly"}
              </button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { handleRestart(); setSettingsOpen(false); }} className="flex-1 px-4 py-2 bg-[#00D9FF] rounded-lg text-[#050210] text-sm font-medium transition-transform active:scale-95">New Game</button>
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-2 bg-white/10 rounded-lg text-white text-sm font-medium transition-transform active:scale-95">Close</button>
            </div>
          </div>
        </div>
      )}

      <TouchOverlay show={isTouch && !gameOver}>
        <div />
        <DPad onDirection={handleDPad} />
      </TouchOverlay>

      <Canvas key={gameKey} shadows camera={{ position: [10, 12, 18], fov: 50 }}>
        <Scene snake={snake} food={food} />
      </Canvas>
    </div>
  );
}
