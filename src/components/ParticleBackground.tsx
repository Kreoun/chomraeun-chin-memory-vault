import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getTheme } from '../utils/themes';
import {
  FloatingHeartsEventDetail,
  subscribeToFloatingHearts,
} from '../utils/floatingHearts';

interface ParticleBackgroundProps {
  active: boolean;
  colorScheme?: string;
}

interface DriftingHeart {
  id: number;
  startX: number; // viewport px
  startY: number; // viewport px
  size: number;
  color: string;
  driftX: number; // primary horizontal sway px
  secondarySway: number;
  riseDistance: number; // total upward distance px
  duration: number;
  delay: number;
  rotateStart: number;
  rotateEnd: number;
  styleVariant: 'solid' | 'gloss' | 'outline';
}

const MAX_ACTIVE_HEARTS = 64;

const ROMANTIC_FALLBACK_COLORS = [
  '#f43f5e',
  '#fb7185',
  '#ec4899',
  '#f472b6',
  '#fbbf24',
  '#fda4af',
];

const HeartSvg = ({
  size,
  color,
  variant,
}: {
  size: number;
  color: string;
  variant: DriftingHeart['styleVariant'];
}) => {
  if (variant === 'outline') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      {variant === 'gloss' && (
        <ellipse
          cx="8.4"
          cy="7.8"
          rx="2.1"
          ry="1.15"
          transform="rotate(-28 8.4 7.8)"
          fill="rgba(255,255,255,0.55)"
        />
      )}
    </svg>
  );
};

export const ParticleBackground: React.FC<ParticleBackgroundProps> = ({
  active,
  colorScheme = 'rose',
}) => {
  const [driftingHearts, setDriftingHearts] = useState<DriftingHeart[]>([]);
  const nextHeartIdRef = useRef(1);
  const theme = getTheme(colorScheme);

  const particles = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      leftPct: (i * 4.3 + Math.random() * 6) % 100,
      topPct: 68 + Math.random() * 38, // start across lower-to-mid viewport for smooth continuous ascent
      size: Math.random() * 14 + 8,
      duration: Math.random() * 10 + 11,
      delay: -(Math.random() * 14), // negative delay staggers positions immediately on mount
      sway: (Math.random() - 0.5) * 60,
      risePx: 420 + Math.random() * 340,
      type: i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'sparkle' : 'circle',
    }));
  }, []);

  useEffect(() => {
    const buildPalette = (detail: FloatingHeartsEventDetail) => {
      if (detail.colors && detail.colors.length > 0) return detail.colors;
      const themeHexes = theme.confettiColors.filter(
        (c) => c.toLowerCase() !== '#ffffff' && c.toLowerCase() !== '#fff'
      );
      if (detail.variant === 'favorite' || detail.variant === 'bulk-favorite') {
        return ['#f43f5e', '#fb7185', '#fbbf24', '#ec4899', ...themeHexes];
      }
      return [...themeHexes, ...ROMANTIC_FALLBACK_COLORS];
    };

    const unsubscribe = subscribeToFloatingHearts((detail) => {
      const vw = window.innerWidth || 1200;
      const vh = window.innerHeight || 800;
      const palette = buildPalette(detail);
      const isBulk = detail.variant === 'bulk-favorite';
      const isFav = detail.variant === 'favorite';

      const totalCount =
        detail.count ?? (isBulk ? 18 : isFav ? 11 : 8);
      const focalCount = isBulk ? 0 : Math.ceil(totalCount * 0.65);

      const newHearts: DriftingHeart[] = [];

      for (let i = 0; i < totalCount; i++) {
        const useFocalOrigin = Boolean(detail.origin) && i < focalCount;
        const startX = useFocalOrigin
          ? detail.origin!.x + (Math.random() - 0.5) * 44
          : Math.max(24, Math.min(vw - 24, Math.random() * vw));
        const startY = useFocalOrigin
          ? detail.origin!.y + (Math.random() - 0.5) * 20
          : vh - 12 - Math.random() * (isBulk ? 140 : 75);

        const size = useFocalOrigin
          ? 15 + Math.random() * 18
          : 18 + Math.random() * 20;
        const driftSign = Math.random() > 0.5 ? 1 : -1;
        const driftX = driftSign * (24 + Math.random() * 58);
        const secondarySway = -driftSign * (16 + Math.random() * 38);
        const riseDistance = useFocalOrigin
          ? 180 + Math.random() * Math.min(340, vh * 0.5)
          : Math.min(vh * 0.92, 340 + Math.random() * 380);
        const styleRoll = i % 3;

        newHearts.push({
          id: nextHeartIdRef.current++,
          startX,
          startY,
          size,
          color: palette[Math.floor(Math.random() * palette.length)],
          driftX,
          secondarySway,
          riseDistance,
          duration: (useFocalOrigin ? 2.1 : 2.9) + Math.random() * 1.4,
          delay: i * (isBulk ? 0.05 : 0.045) + Math.random() * 0.08,
          rotateStart: (Math.random() - 0.5) * 24,
          rotateEnd: (Math.random() - 0.5) * 52,
          styleVariant:
            styleRoll === 0 ? 'gloss' : styleRoll === 1 ? 'solid' : 'outline',
        });
      }

      setDriftingHearts((prev) => {
        const merged = [...prev, ...newHearts];
        return merged.length > MAX_ACTIVE_HEARTS
          ? merged.slice(merged.length - MAX_ACTIVE_HEARTS)
          : merged;
      });
    });

    return unsubscribe;
  }, [theme.confettiColors]);

  const removeHeart = (id: number) => {
    setDriftingHearts((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <>
      {/* Ambient Background Sparkles & Drifting Shapes */}
      {active && (
        <div
          id="particle-bg-container"
          className="fixed inset-0 pointer-events-none overflow-hidden z-0"
          aria-hidden="true"
        >
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className={`absolute ${theme.particleClass}`}
              style={{
                left: `${p.leftPct}%`,
                top: `${p.topPct}%`,
              }}
              animate={{
                y: [0, -p.risePx],
                x: [0, p.sway, -p.sway * 0.5, 0],
                opacity: [0, 0.72, 0.45, 0],
                scale: [0.65, 1.15, 0.9, 0.55],
                rotate: p.type === 'heart' ? [-10, 12, -8, 10] : [0, 120, 240, 360],
              }}
              transition={{
                duration: p.duration,
                repeat: Infinity,
                delay: p.delay,
                ease: 'easeInOut',
              }}
            >
              {p.type === 'heart' ? (
                <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              ) : p.type === 'sparkle' ? (
                <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
                </svg>
              ) : (
                <div
                  className="rounded-full bg-current"
                  style={{ width: `${p.size / 2}px`, height: `${p.size / 2}px` }}
                />
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Interactive Floating Animated Hearts Layer (drifts upward over cards & lightbox) */}
      <div
        id="floating-hearts-layer"
        className="fixed inset-0 pointer-events-none overflow-hidden z-[60]"
        aria-hidden="true"
      >
        <AnimatePresence>
          {driftingHearts.map((heart) => (
            <motion.div
              key={heart.id}
              className="absolute will-change-transform"
              style={{
                left: heart.startX,
                top: heart.startY,
                marginLeft: -heart.size / 2,
                marginTop: -heart.size / 2,
                filter: `drop-shadow(0 4px 10px ${heart.color}55)`,
              }}
              initial={{
                opacity: 0,
                scale: 0.3,
                x: 0,
                y: 0,
                rotate: heart.rotateStart,
              }}
              animate={{
                opacity: [0, 0.95, 0.9, 0.55, 0],
                scale: [0.3, 1.18, 1.0, 0.92, 0.6],
                x: [0, heart.driftX * 0.6, heart.secondarySway, heart.driftX],
                y: [0, -heart.riseDistance * 0.28, -heart.riseDistance * 0.65, -heart.riseDistance],
                rotate: [heart.rotateStart, heart.rotateStart * -0.6, heart.rotateEnd],
              }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{
                duration: heart.duration,
                delay: heart.delay,
                ease: [0.22, 0.61, 0.36, 1],
              }}
              onAnimationComplete={() => removeHeart(heart.id)}
            >
              <HeartSvg
                size={heart.size}
                color={heart.color}
                variant={heart.styleVariant}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
};
