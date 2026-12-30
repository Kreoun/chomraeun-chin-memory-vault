import React, { useEffect, useRef } from 'react';
import { AccentColor } from '../types';
import { getTheme } from '../utils/themes';
import { ConfettiBurstEventDetail, subscribeToConfettiBursts } from '../utils/confetti';

type ParticleShape = 'ribbon' | 'circle' | 'heart' | 'star';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  tilt: number;
  vtilt: number;
  gravity: number;
  drag: number;
  alpha: number;
  life: number;
  maxLife: number;
  shape: ParticleShape;
}

interface ConfettiBurstProps {
  accentColor?: AccentColor;
}

function drawHeart(ctx: CanvasRenderingContext2D, size: number) {
  const s = size * 0.6;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s, -s * 0.55, -s * 1.15, s * 0.45, 0, s * 1.15);
  ctx.bezierCurveTo(s * 1.15, s * 0.45, s, -s * 0.55, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, size: number) {
  const outer = size * 0.65;
  const inner = outer * 0.42;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ accentColor = 'rose' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ConfettiParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const accentColorRef = useRef<AccentColor>(accentColor);

  useEffect(() => {
    accentColorRef.current = accentColor;
  }, [accentColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const animate = (timestamp: number) => {
      const dt = lastTimeRef.current
        ? Math.min((timestamp - lastTimeRef.current) / 1000, 0.05)
        : 1 / 60;
      lastTimeRef.current = timestamp;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const nextParticles: ConfettiParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife || p.y > window.innerHeight + 60) continue;

        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;
        p.tilt += p.vtilt * dt;

        const progress = p.life / p.maxLife;
        p.alpha = progress < 0.72 ? 1 : Math.max(0, 1 - (progress - 0.72) / 0.28);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          const flutter = Math.max(0.25, Math.abs(Math.cos(p.tilt)));
          ctx.fillRect(-p.size * 0.5, -p.size * 0.22 * flutter, p.size, p.size * 0.44 * flutter);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'heart') {
          drawHeart(ctx, p.size);
        } else {
          drawStar(ctx, p.size);
        }

        ctx.restore();
        nextParticles.push(p);
      }

      particlesRef.current = nextParticles;
      if (nextParticles.length > 0) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        rafRef.current = null;
        lastTimeRef.current = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        lastTimeRef.current = 0;
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    const spawnBurst = (
      x: number,
      y: number,
      count: number,
      baseAngle: number,
      spread: number,
      speedMin: number,
      speedMax: number,
      colors: string[],
      shapes: ParticleShape[],
      gravity: number,
      maxLifeMin: number,
      maxLifeMax: number
    ) => {
      for (let i = 0; i < count; i += 1) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 7 + Math.random() * 8,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 11,
          tilt: Math.random() * Math.PI * 2,
          vtilt: 5 + Math.random() * 7,
          gravity,
          drag: 0.965 + Math.random() * 0.02,
          alpha: 1,
          life: 0,
          maxLife: maxLifeMin + Math.random() * (maxLifeMax - maxLifeMin),
          shape: shapes[Math.floor(Math.random() * shapes.length)],
        });
      }
    };

    const handleBurst = (detail: ConfettiBurstEventDetail) => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const theme = getTheme(accentColorRef.current);
      const colors = detail.colors && detail.colors.length > 0 ? detail.colors : theme.confettiColors;
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (detail.variant === 'upload') {
        const cannonCount = reducedMotion ? 18 : 42;
        const centerCount = reducedMotion ? 12 : 34;
        const shapes: ParticleShape[] = ['ribbon', 'ribbon', 'heart', 'star', 'circle'];
        // Left cannon
        spawnBurst(w * 0.14, h * 0.85, cannonCount, -Math.PI * 0.34, 0.72, 520, 960, colors, shapes, 640, 2.2, 3.6);
        // Right cannon
        spawnBurst(w * 0.86, h * 0.85, cannonCount, -Math.PI * 0.66, 0.72, 520, 960, colors, shapes, 640, 2.2, 3.6);
        // Center celebration pop
        spawnBurst(w * 0.5, h * 0.42, centerCount, -Math.PI * 0.5, Math.PI * 1.4, 240, 620, colors, shapes, 520, 1.8, 3.0);
      } else {
        const ox = detail.origin?.x ?? w * 0.5;
        const oy = detail.origin?.y ?? h * 0.5;
        const count = reducedMotion ? 12 : 30;
        const shapes: ParticleShape[] = ['heart', 'heart', 'star', 'ribbon', 'circle'];
        spawnBurst(ox, oy, count, -Math.PI * 0.5, Math.PI * 1.5, 190, 460, colors, shapes, 580, 0.9, 1.65);
      }

      // Cap total particles to protect frame rate on rapid clicking
      if (particlesRef.current.length > 320) {
        particlesRef.current = particlesRef.current.slice(-320);
      }
      ensureLoop();
    };

    const unsubscribe = subscribeToConfettiBursts(handleBurst);

    return () => {
      unsubscribe();
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] pointer-events-none"
    />
  );
};
