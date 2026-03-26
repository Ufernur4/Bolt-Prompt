import type React from "react";
import { useState, useRef, useCallback, useEffect } from "react";

interface JoystickState {
  x: number;
  y: number;
  active: boolean;
}

export function useTouch() {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    setIsTouchDevice("ontouchstart" in window || navigator.maxTouchPoints > 0);
  }, []);
  return isTouchDevice;
}

export function VirtualJoystick({
  onMove,
  size = 120,
}: {
  onMove: (x: number, y: number) => void;
  size?: number;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const touchIdRef = useRef<number | null>(null);

  const handleStart = useCallback((e: React.TouchEvent) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;
    setActive(true);
  }, []);

  const handleMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      const touch = Array.from(e.changedTouches).find(
        (t) => t.identifier === touchIdRef.current
      );
      if (!touch || !baseRef.current) return;
      const rect = baseRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = touch.clientX - cx;
      let dy = touch.clientY - cy;
      const maxR = size / 2 - 15;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      const nx = dx / maxR;
      const ny = dy / maxR;
      setStick({ x: dx, y: dy });
      onMove(nx, -ny);
    },
    [onMove, size]
  );

  const handleEnd = useCallback(
    (e: React.TouchEvent) => {
      const touch = Array.from(e.changedTouches).find(
        (t) => t.identifier === touchIdRef.current
      );
      if (!touch) return;
      touchIdRef.current = null;
      setStick({ x: 0, y: 0 });
      setActive(false);
      onMove(0, 0);
    },
    [onMove]
  );

  return (
    <div
      ref={baseRef}
      onTouchStart={handleStart}
      onTouchMove={handleMove}
      onTouchEnd={handleEnd}
      onTouchCancel={handleEnd}
      className="relative rounded-full bg-white/10 border border-white/20 backdrop-blur-md"
      style={{ width: size, height: size, touchAction: "none" }}
    >
      <div
        className={`absolute rounded-full transition-colors ${active ? "bg-purple-500/60" : "bg-white/20"}`}
        style={{
          width: size * 0.45,
          height: size * 0.45,
          left: size / 2 - size * 0.225 + stick.x,
          top: size / 2 - size * 0.225 + stick.y,
        }}
      />
    </div>
  );
}

export function ActionButton({
  label,
  onPress,
  onRelease,
  color = "purple",
  size = 56,
}: {
  label: string;
  onPress: () => void;
  onRelease?: () => void;
  color?: string;
  size?: number;
}) {
  const colors: Record<string, string> = {
    purple: "bg-purple-600/50 border-purple-400/30 active:bg-purple-500/70",
    cyan: "bg-cyan-600/50 border-cyan-400/30 active:bg-cyan-500/70",
    red: "bg-red-600/50 border-red-400/30 active:bg-red-500/70",
    amber: "bg-amber-600/50 border-amber-400/30 active:bg-amber-500/70",
  };

  return (
    <button
      onTouchStart={(e) => {
        e.preventDefault();
        onPress();
      }}
      onTouchEnd={(e) => {
        e.preventDefault();
        onRelease?.();
      }}
      onTouchCancel={() => onRelease?.()}
      className={`rounded-full border backdrop-blur-md text-white font-bold text-sm flex items-center justify-center select-none ${colors[color] || colors.purple}`}
      style={{ width: size, height: size, touchAction: "none" }}
    >
      {label}
    </button>
  );
}

export function DPad({
  onDirection,
}: {
  onDirection: (dir: "up" | "down" | "left" | "right" | null) => void;
}) {
  const btnClass =
    "w-14 h-14 flex items-center justify-center rounded-xl bg-white/10 border border-white/20 backdrop-blur-md text-white text-lg active:bg-purple-500/50 select-none";

  const press = (dir: "up" | "down" | "left" | "right") => (e: React.TouchEvent) => {
    e.preventDefault();
    onDirection(dir);
  };
  const release = (e: React.TouchEvent) => {
    e.preventDefault();
    onDirection(null);
  };

  return (
    <div className="grid grid-cols-3 gap-1" style={{ touchAction: "none" }}>
      <div />
      <button
        onTouchStart={press("up")}
        onTouchEnd={release}
        className={btnClass}
      >
        ▲
      </button>
      <div />
      <button
        onTouchStart={press("left")}
        onTouchEnd={release}
        className={btnClass}
      >
        ◀
      </button>
      <div />
      <button
        onTouchStart={press("right")}
        onTouchEnd={release}
        className={btnClass}
      >
        ▶
      </button>
      <div />
      <button
        onTouchStart={press("down")}
        onTouchEnd={release}
        className={btnClass}
      >
        ▼
      </button>
      <div />
    </div>
  );
}

export function TouchOverlay({
  children,
  show,
}: {
  children: React.ReactNode;
  show: boolean;
}) {
  if (!show) return null;
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none px-4"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
    >
      <div className="flex items-end justify-between pointer-events-auto">
        {children}
      </div>
    </div>
  );
}
