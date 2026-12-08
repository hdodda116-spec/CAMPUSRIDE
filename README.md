import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

// Aceternity UI-inspired Spotlight pattern, adapted for CAMPUSRIDE's Vite app.
export function Spotlight({ className, children }) {
  return (
    <div className={cn('spotlight-wrap', className)}>
      <motion.div
        className="spotlight-orb"
        animate={{ x: [0, 22, -12, 0], y: [0, -14, 12, 0], opacity: [0.28, 0.42, 0.25, 0.28] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      {children}
    </div>
  );
}
