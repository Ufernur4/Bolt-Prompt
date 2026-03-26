import { useRef, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useIsTouchDevice } from "@/hooks/useGameInput";
import { DPad, TouchOverlay } from "@/components/game/TouchControls";

const GRID_SIZE = 20;

interface Pos { x: number; z: number; }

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
      <pointLight position={[head.x, 3, head.z]} color="#8b5cf6" intensity={1.5} distance={6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GRID_SIZE / 2 - 0.5, -0.01, GRID_SIZE / 2 - 0.5]} receiveShadow><planeGeometry args={[GRID_SIZE + 1, GRID_SIZE + 1]} /><meshStandardMaterial color="#0f0524" roughness={0.9} /></mesh>
      {snake.map((seg, i) => <SnakeSegment key={i} position={[seg.x, 0.25, seg.z]} isHead={i === 0} index={i} />)}
      <Food position={[food.x, 0.3, food.z]} />
      <fog attach="fog" args={["#0a0520", 8, 25]} />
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
  const [speed, setSpeed] = useState(150);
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
      const head = { x: s[0].x + d.x, z: s[0].z + d.z };
      if (head.x < 0 || head.x >= GRID_SIZE || head.z < 0 || head.z >= GRID_SIZE) { setGameOver(true); return; }
      if (s.some((seg) => seg.x === head.x && seg.z === head.z)) { setGameOver(true); return; }
      const newSnake = [head, ...s];
      if (head.x === f.x && head.z === f.z) { setScore((sc) => sc + 10); setFood(randomFood(newSnake)); setSpeed((sp) => Math.max(sp - 3, 60)); }
      else newSnake.pop();
      setSnake(newSnake);
    }, speed);
    return () => clearInterval(interval);
  }, [gameOver, speed]);

  const handleRestart = () => {
    const initSnake = [{ x: 10, z: 10 }, { x: 9, z: 10 }, { x: 8, z: 10 }];
    setSnake(initSnake); setFood(randomFood(initSnake)); setDirection({ x: 1, z: 0 }); setScore(0); setGameOver(false); setSpeed(150); setGameKey((k) => k + 1);
  };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Score: {score}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Length: {snake.length}</div>
      </div>
      {!isTouch && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">WASD or Arrow Keys to steer</div>}
      {gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-8 bg-card/90 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-2">Game Over!</h2>
            <p className="text-purple-300 mb-1">Score: {score}</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={handleRestart} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors">Play Again</button>
              <button onClick={onBack} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-colors">Back to Lobby</button>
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
