import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ReactionEvent } from '../types';

interface ReactionOverlayProps {
  reactions: ReactionEvent[];
}

export default function ReactionOverlay({ reactions }: ReactionOverlayProps) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: '80%', scale: 0.5, x: `${r.xOffset}%` }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: ['80%', '20%', '-10%'],
              scale: [0.5, 1.4, 1.1, 0.8],
              x: `${r.xOffset + (Math.sin(parseInt(r.id.slice(-3) || '0', 36)) * 10)}%`,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: 'easeOut' }}
            className="absolute bottom-12 flex flex-col items-center"
          >
            <span className="text-4xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] filter">
              {r.emoji}
            </span>
            <span className="text-[10px] font-semibold text-white/90 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full mt-1 border border-white/20 shadow-md whitespace-nowrap">
              {r.displayName}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
