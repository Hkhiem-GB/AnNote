import { motion } from 'motion/react';
import { APP_INFO, type ThemeMode } from '../../utils/constants';
import { BrandLogo } from '../common/BrandLogo';

interface SplashOverlayProps {
  theme: ThemeMode;
}

export function SplashOverlay({ theme }: SplashOverlayProps) {
  return (
    <motion.div
      className="splash-overlay"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
      aria-label="Đang khởi động ĂnNote"
    >
      <motion.div
        className="splash-glow"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.85, 1.12, 1], opacity: [0.35, 0.9, 0.65] }}
        transition={{ duration: 1.5, ease: 'easeOut' }}
        aria-hidden="true"
      />

      <div className="splash-center">
        <motion.div
          className="splash-logo-stage"
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20, delay: 0.06 }}
        >
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: 0.45 }}
          >
            <BrandLogo theme={theme} className="splash-logo-img" />
          </motion.div>

          <motion.span
            className="splash-sheen"
            initial={{ x: '-130%' }}
            animate={{ x: '230%' }}
            transition={{ duration: 1.15, delay: 0.42, ease: 'easeInOut' }}
            aria-hidden="true"
          />
        </motion.div>

        <motion.div
          className="splash-accent-bar"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.45, ease: 'easeOut' }}
          aria-hidden="true"
        />

        <motion.p
          className="splash-slogan"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.62 }}
        >
          {APP_INFO.slogan}
        </motion.p>
      </div>

      <motion.div
        className="splash-dots"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.78 }}
        aria-hidden="true"
      >
        <span />
        <span />
        <span />
      </motion.div>
    </motion.div>
  );
}
