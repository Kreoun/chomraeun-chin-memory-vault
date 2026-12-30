import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface ToolEffectBurstProps {
  triggerKey: number;
  colors: string[];
  enabled: boolean;
}

export const ToolEffectBurst: React.FC<ToolEffectBurstProps> = ({
  triggerKey,
  colors,
  enabled,
}) => {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const sparks = useMemo(() => {
    if (!triggerKey || !enabled || prefersReduced) return [];
    const palette = colors.length > 0 ? colors : ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6'];
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (i % 2 === 0 ? 0.14 : -0.14);
      const distance = 64 + (i % 4) * 28;
      return {
        id: `${triggerKey}-${i}`,
        tx: Math.cos(angle) * distance,
        ty: Math.sin(angle) * distance,
        size: 6 + (i % 3) * 3,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? 'rounded-sm rotate-45' : 'rounded-full',
        delay: (i % 5) * 0.02,
      };
    });
  }, [triggerKey, colors, enabled, prefersReduced]);

  if (!enabled || prefersReduced || triggerKey === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-20 flex items-center justify-center">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={`ring-${triggerKey}`}
          initial={{ scale: 0.35, opacity: 0.7 }}
          animate={{ scale: 2.8, opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-32 h-32 rounded-full border-2"
          style={{ borderColor: colors[0] || '#f43f5e' }}
        />
        <motion.div
          key={`glow-${triggerKey}`}
          initial={{ scale: 0.4, opacity: 0.5 }}
          animate={{ scale: 2.2, opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="absolute w-40 h-40 rounded-full blur-2xl"
          style={{
            background: `radial-gradient(circle, ${colors[0] || '#f43f5e'}66, ${colors[1] || '#8b5cf6'}33, transparent 70%)`,
          }}
        />
        {sparks.map((s) => (
          <motion.span
            key={s.id}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: s.tx, y: s.ty, scale: [0, 1.25, 0.6], opacity: [1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.68, delay: s.delay, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute ${s.shape}`}
            style={{
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};
