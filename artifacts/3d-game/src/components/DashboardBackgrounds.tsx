import { useEffect, useRef } from "react";

export type ThemeVariant = "cyberpunk" | "minimalist" | "gaming";

export function CyberpunkBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let offset = 0;

    const particles: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number }[] = [];

    function resize() {
      canvas!.width = canvas!.offsetWidth;
      canvas!.height = canvas!.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function draw() {
      const w = canvas!.width;
      const h = canvas!.height;
      ctx!.clearRect(0, 0, w, h);

      ctx!.strokeStyle = "rgba(0, 217, 255, 0.06)";
      ctx!.lineWidth = 1;
      const spacing = 40;
      const yo = offset % spacing;
      for (let y = -spacing + yo; y < h + spacing; y += spacing) {
        ctx!.beginPath();
        ctx!.moveTo(0, y);
        ctx!.lineTo(w, y);
        ctx!.stroke();
      }
      for (let x = 0; x < w; x += spacing) {
        ctx!.beginPath();
        ctx!.moveTo(x, 0);
        ctx!.lineTo(x, h);
        ctx!.stroke();
      }

      if (Math.random() < 0.15) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -Math.random() * 0.5 - 0.2,
          life: 0,
          maxLife: 60 + Math.random() * 60,
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life++;
        const alpha = 1 - p.life / p.maxLife;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(0, 217, 255, ${alpha * 0.6})`;
        ctx!.fill();
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }

      offset += 0.3;
      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

export function MinimalistBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(135deg, #050510 0%, #0A0E27 50%, #050510 100%)",
          backgroundSize: "400% 400%",
          animation: "gradientShift 8s ease infinite",
        }}
      />
      <style>{`
        @keyframes gradientShift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}

export function GamingBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const icons = ["🎮", "🕹️", "⚔️", "🏆", "🎯", "🎲"];
    const floating = Array.from({ length: 12 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 14 + Math.random() * 10,
      speed: 0.0003 + Math.random() * 0.0005,
      icon: icons[Math.floor(Math.random() * icons.length)],
      phase: Math.random() * Math.PI * 2,
    }));

    function resize() {
      canvas!.width = canvas!.offsetWidth;
      canvas!.height = canvas!.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function draw() {
      const w = canvas!.width;
      const h = canvas!.height;
      ctx!.clearRect(0, 0, w, h);

      const hue = (time * 0.5) % 360;
      const r = Math.round(128 + 127 * Math.sin((hue * Math.PI) / 180));
      const g = Math.round(128 + 127 * Math.sin(((hue + 120) * Math.PI) / 180));
      const b = Math.round(128 + 127 * Math.sin(((hue + 240) * Math.PI) / 180));

      for (let i = 0; i < 3; i++) {
        const cx = w * (0.2 + i * 0.3);
        const cy = h * 0.5 + Math.sin(time * 0.01 + i) * 30;
        const grad = ctx!.createRadialGradient(cx, cy, 0, cx, cy, 150);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.03)`);
        grad.addColorStop(1, "transparent");
        ctx!.fillStyle = grad;
        ctx!.fillRect(0, 0, w, h);
      }

      for (const f of floating) {
        const fx = f.x * w;
        const fy = ((f.y + time * f.speed) % 1.2 - 0.1) * h;
        const wobble = Math.sin(time * 0.02 + f.phase) * 10;
        ctx!.globalAlpha = 0.15;
        ctx!.font = `${f.size}px serif`;
        ctx!.fillText(f.icon, fx + wobble, fy);
      }
      ctx!.globalAlpha = 1;

      time++;
      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

export function DashboardBackground({ variant }: { variant: ThemeVariant }) {
  if (variant === "cyberpunk") return <CyberpunkBackground />;
  if (variant === "minimalist") return <MinimalistBackground />;
  if (variant === "gaming") return <GamingBackground />;
  return null;
}
