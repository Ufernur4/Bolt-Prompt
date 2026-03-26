import { useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameInput, useIsTouchDevice } from "@/hooks/useGameInput";
import { VirtualJoystick, ActionButton, TouchOverlay } from "@/components/game/TouchControls";

interface CheckpointData { id: number; x: number; z: number; passed: boolean; }

function Checkpoint({ position, passed }: { position: [number, number, number]; passed: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (ref.current && !passed) ref.current.rotation.y = state.clock.elapsedTime; });
  return (<mesh ref={ref} position={[position[0], position[1] + 0.5, position[2]]}><torusGeometry args={[1.5, 0.08, 8, 24]} /><meshStandardMaterial color={passed ? "#10b981" : "#fbbf24"} emissive={passed ? "#10b981" : "#fbbf24"} emissiveIntensity={0.5} /></mesh>);
}

function Car({ carRef }: { carRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={carRef}>
      <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.8, 0.3, 1.6]} /><meshStandardMaterial color="#8b5cf6" roughness={0.3} metalness={0.6} /></mesh>
      <mesh position={[0, 0.45, -0.15]} castShadow><boxGeometry args={[0.7, 0.25, 0.8]} /><meshStandardMaterial color="#6d28d9" roughness={0.3} metalness={0.6} /></mesh>
      {[[-0.4, 0.5], [0.4, 0.5], [-0.4, -0.5], [0.4, -0.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]}><cylinderGeometry args={[0.15, 0.15, 0.1, 12]} /><meshStandardMaterial color="#111" /></mesh>
      ))}
      <pointLight position={[0, 0.3, -0.9]} color="#ffffff" intensity={2} distance={5} />
    </group>
  );
}

function GameScene({ onScore, onLap, checkpoints, setCheckpoints, inputRef }: { onScore: () => void; onLap: () => void; checkpoints: CheckpointData[]; setCheckpoints: React.Dispatch<React.SetStateAction<CheckpointData[]>>; inputRef: React.RefObject<any> }) {
  const carRef = useRef<THREE.Group>(null);
  const speed = useRef(0);
  const angle = useRef(0);

  useFrame((_, delta) => {
    if (!carRef.current || !inputRef.current) return;
    const input = inputRef.current;
    const car = carRef.current;

    const accel = input.up || input.dy > 0.3;
    const brake = input.down || input.dy < -0.3;
    const steerLeft = input.left || input.dx < -0.3;
    const steerRight = input.right || input.dx > 0.3;

    if (accel) speed.current = Math.min(speed.current + 8 * delta, 12);
    else if (brake) speed.current = Math.max(speed.current - 10 * delta, -4);
    else speed.current *= 0.97;

    if (Math.abs(speed.current) > 0.5) {
      const turnSpeed = 2.5 * (speed.current / 12);
      if (steerLeft) angle.current += turnSpeed * delta;
      if (steerRight) angle.current -= turnSpeed * delta;
    }

    car.position.x += Math.sin(angle.current) * speed.current * delta;
    car.position.z += Math.cos(angle.current) * speed.current * delta;
    car.rotation.y = angle.current;

    for (const cp of checkpoints) {
      if (!cp.passed) {
        const dx = car.position.x - cp.x, dz = car.position.z - cp.z;
        if (Math.sqrt(dx * dx + dz * dz) < 2) { setCheckpoints((prev) => prev.map((c) => c.id === cp.id ? { ...c, passed: true } : c)); onScore(); }
      }
    }
    if (checkpoints.every((c) => c.passed)) { onLap(); setCheckpoints((prev) => prev.map((c) => ({ ...c, passed: false }))); }
  });

  useFrame(({ camera }) => {
    if (!carRef.current) return;
    const car = carRef.current;
    const offset = new THREE.Vector3(-Math.sin(angle.current) * 6, 4, -Math.cos(angle.current) * 6);
    camera.position.lerp(car.position.clone().add(offset), 0.05);
    camera.lookAt(car.position);
  });

  return (
    <>
      <ambientLight intensity={0.3} /><directionalLight position={[10, 15, 10]} intensity={0.7} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[100, 100]} /><meshStandardMaterial color="#0a1628" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><ringGeometry args={[12, 18, 64]} /><meshStandardMaterial color="#1a1a2e" roughness={0.7} /></mesh>
      {checkpoints.map((cp) => <Checkpoint key={cp.id} position={[cp.x, 0, cp.z]} passed={cp.passed} />)}
      <Car carRef={carRef} /><fog attach="fog" args={["#0a0520", 15, 45]} />
    </>
  );
}

function generateCheckpoints(): CheckpointData[] {
  return Array.from({ length: 8 }, (_, i) => ({ id: i, x: Math.sin((i / 8) * Math.PI * 2) * 15, z: Math.cos((i / 8) * Math.PI * 2) * 15, passed: false }));
}

export default function RacingDrift({ onBack }: { onBack: () => void }) {
  const [score, setScore] = useState(0);
  const [laps, setLaps] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const [checkpoints, setCheckpoints] = useState<CheckpointData[]>(() => generateCheckpoints());
  const { inputRef, setJoystick } = useGameInput();
  const isTouch = useIsTouchDevice();

  const handleRestart = () => { setScore(0); setLaps(0); setCheckpoints(generateCheckpoints()); setGameKey((k) => k + 1); };

  return (
    <div className="w-full h-screen relative bg-[#0a0520]">
      <div className="absolute top-4 left-4 z-10 flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white hover:bg-white/20 transition-colors text-sm font-medium">Back</button>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Checkpoints: {score}</div>
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white text-sm font-medium">Laps: {laps}</div>
      </div>
      {!isTouch && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 px-4 py-2 bg-white/10 backdrop-blur-md rounded-lg text-white/60 text-xs">W accelerate · S brake · A/D steer</div>}
      <TouchOverlay show={isTouch}>
        <VirtualJoystick onMove={setJoystick} size={130} />
        <div />
      </TouchOverlay>
      <Canvas key={gameKey} shadows camera={{ position: [0, 10, 20], fov: 50 }}>
        <GameScene onScore={() => setScore((s) => s + 1)} onLap={() => setLaps((l) => l + 1)} checkpoints={checkpoints} setCheckpoints={setCheckpoints} inputRef={inputRef} />
      </Canvas>
    </div>
  );
}
