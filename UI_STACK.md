import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

// Magic UI-inspired Magic Card interaction: subtle pointer-reactive glow + lift.
export function MagicCard({ className, children, onClick }) {
  return (
    <motion.article
      className={cn('magic-card', className)}
      onClick={onClick}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 350, damping: 24 }}
    >
      <div className="magic-card-glow" aria-hidden="true" />
      <div className="magic-card-content">{children}</div>
    </motion.article>
  );
}
