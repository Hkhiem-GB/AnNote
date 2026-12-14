import { motion } from 'motion/react';
import { APP_INFO, type ThemeMode } from '../../utils/constants';

interface SplashOverlayProps {
  theme: ThemeMode;
}

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

export function SplashOverlay({ theme }: SplashOverlayProps) {
  const anColor = theme === 'light' ? '#111216' : '#FFFFFF';

  return (
    <motion.div
      className="splash-overlay"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: 'easeOut' }}
      aria-label="Đang khởi động ĂnNote"
    >
      <motion.div
        className="splash-glow"
        initial={{ scale: 0.8, opacity: 0.25 }}
        animate={{ scale: 1.04, opacity: 0.85 }}
        transition={{ duration: 0.9, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />

      <div className="splash-center">
        <div className="splash-brand-lockup" role="img" aria-label="ĂnNote - Sổ Tay Ẩm Thực">
          {/* Pure vector animated Pin-Notebook Logo (compositor-accelerated transforms) */}
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 220 260"
            className="splash-pin-svg"
            initial={{ opacity: 0, y: 14, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.46, ease: SMOOTH_EASE }}
          >
            <defs>
              <linearGradient id="splashPinBodyGrad" x1="0.15" y1="0.05" x2="0.88" y2="0.95">
                <stop offset="0%" stopColor="#FF234D" />
                <stop offset="55%" stopColor="#F52C38" />
                <stop offset="100%" stopColor="#FF5A24" />
              </linearGradient>
              <linearGradient id="splashGoldRibbon" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FBE7A1" />
                <stop offset="100%" stopColor="#D6A246" />
              </linearGradient>
              <linearGradient id="splashCornerCurl" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF9685" />
                <stop offset="100%" stopColor="#E6283E" />
              </linearGradient>
            </defs>

            {/* Top-right cream notebook corner visible behind page curl */}
            <path
              d="M126 24 H178 Q192 24 192 38 V92 L126 24 Z"
              fill="#F7EBD5"
              stroke="#E63932"
              strokeWidth="4"
              strokeLinejoin="round"
            />

            {/* Main Red Pin-Page Body */}
            <path
              d="M110 24 C56 24 18 63 18 117 C18 168 78 219 102 241 Q110 248 118 241 C142 219 192 170 192 118 V86 C166 86 144 64 134 28 C126 25 118 24 110 24 Z"
              fill="url(#splashPinBodyGrad)"
            />

            {/* Red Page Curl Flap */}
            <motion.path
              d="M134 26 C142 62 162 84 192 86 C167 74 152 54 134 26 Z"
              fill="url(#splashCornerCurl)"
              style={{ transformOrigin: '134px 26px' }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.08, ease: SMOOTH_EASE }}
            />

            {/* Gold Bookmark Ribbon */}
            <motion.path
              d="M97 12 H119 V56 L108 46 L97 56 Z"
              fill="url(#splashGoldRibbon)"
              style={{ transformOrigin: '108px 12px' }}
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: 0.36, delay: 0.1, ease: SMOOTH_EASE }}
            />

            {/* Left Fork forming left leg of "A" */}
            <motion.g
              fill="#FFFFFF"
              initial={{ opacity: 0, x: -6, y: 6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.36, delay: 0.14, ease: SMOOTH_EASE }}
            >
              <rect x="75" y="70" width="4.5" height="27" rx="2.2" transform="rotate(14 77 83)" />
              <rect x="82.5" y="71.5" width="4.5" height="27" rx="2.2" transform="rotate(14 84 85)" />
              <rect x="90" y="73" width="4.5" height="27" rx="2.2" transform="rotate(14 92 86)" />
              <rect x="97.5" y="74.5" width="4.5" height="27" rx="2.2" transform="rotate(14 99 88)" />
              <path d="M72 95 C70 107 76 114 83 115 L71 155 C69.5 160 73 164 77.5 164 C81.5 164 84 161 85.5 156 L95 117 C101 116 105 109 103 97 Z" />
            </motion.g>

            {/* Right Spoon forming right leg of "A" */}
            <motion.g
              fill="#FFFFFF"
              initial={{ opacity: 0, x: 6, y: 6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.36, delay: 0.18, ease: SMOOTH_EASE }}
            >
              <ellipse cx="127" cy="94" rx="14.5" ry="21" transform="rotate(-14 127 94)" />
              <path d="M126 114 L138 156 C139.5 161 136 164 131.5 164 C127 164 124 160 123 155 L117 116 Z" />
            </motion.g>

            {/* Horizontal Bar completing stylized "A" */}
            <motion.rect
              x="79.25"
              y="129.25"
              width="51.5"
              height="9.5"
              rx="4.75"
              fill="#FFFFFF"
              style={{ transformOrigin: '105px 134px' }}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.32, delay: 0.24, ease: SMOOTH_EASE }}
            />

            {/* 4 Notebook Ruled Lines */}
            {[
              { y: 179, x1: 68, x2: 146, d: 0.28 },
              { y: 191, x1: 72, x2: 142, d: 0.33 },
              { y: 203, x1: 80, x2: 134, d: 0.38 },
              { y: 215, x1: 90, x2: 124, d: 0.43 },
            ].map((line) => (
              <motion.line
                key={line.y}
                x1={line.x1}
                y1={line.y}
                x2={line.x2}
                y2={line.y}
                stroke="rgba(165, 22, 16, 0.45)"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{ transformOrigin: `${line.x1}px ${line.y}px` }}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.28, delay: line.d, ease: SMOOTH_EASE }}
              />
            ))}
          </motion.svg>

          {/* Animated Wordmark + Aligned Subtitle */}
          <motion.div
            className="splash-wordmark-col"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.44, delay: 0.14, ease: SMOOTH_EASE }}
          >
            <div className="splash-wordmark-title">
              <span style={{ color: anColor }}>Ăn</span>
              <span className="splash-wordmark-red">Note</span>
            </div>
            <motion.div
              className="splash-wordmark-sub"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.28, ease: SMOOTH_EASE }}
            >
              <span>Sổ</span>
              <span>Tay</span>
              <span>Ẩm</span>
              <span>Thực</span>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          className="splash-accent-bar"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.42, delay: 0.34, ease: SMOOTH_EASE }}
          aria-hidden="true"
        />

        <motion.p
          className="splash-slogan"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.44, ease: SMOOTH_EASE }}
        >
          {APP_INFO.slogan}
        </motion.p>
      </div>

      <motion.div
        className="splash-dots"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.55 }}
        aria-hidden="true"
      >
        <span />
        <span />
        <span />
      </motion.div>
    </motion.div>
  );
}
