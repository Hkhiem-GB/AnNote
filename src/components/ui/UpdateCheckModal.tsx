import { CheckCircle2, Download, ExternalLink, RefreshCw, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRegisterBackOverlay } from '../../hooks/useBackRegistry';
import {
  GITHUB_RELEASES_PAGE_URL,
  openUpdateDownload,
  type UpdateCheckResult,
} from '../../services/updateService';

export type UpdateModalState =
  | { open: false }
  | { open: true; phase: 'checking' }
  | { open: true; phase: 'result'; result: UpdateCheckResult };

interface UpdateCheckModalProps {
  state: UpdateModalState;
  onRetry: () => void;
  onClose: () => void;
}

function CulinaryOfflineIllustration() {
  return (
    <div className="food-modal-hero offline" aria-hidden="true">
      <svg viewBox="0 0 120 100" className="food-modal-svg">
        {/* Rising steam curls */}
        <motion.path
          d="M42 28 C39 20, 46 15, 43 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ opacity: 0.25, y: 4 }}
          animate={{ opacity: [0.25, 0.85, 0.25], y: [4, -4, 4] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M60 24 C57 16, 64 11, 61 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ opacity: 0.3, y: 5 }}
          animate={{ opacity: [0.3, 0.95, 0.3], y: [5, -5, 5] }}
          transition={{ duration: 2.1, delay: 0.35, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M78 28 C75 20, 82 15, 79 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ opacity: 0.25, y: 4 }}
          animate={{ opacity: [0.25, 0.85, 0.25], y: [4, -4, 4] }}
          transition={{ duration: 2.1, delay: 0.7, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Chopsticks gently bobbing */}
        <motion.g
          animate={{ rotate: [-3, 3, -3] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '60px 44px' }}
        >
          <line x1="30" y1="36" x2="94" y2="43" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="28" y1="43" x2="95" y2="47" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        </motion.g>

        {/* Warm noodle bowl */}
        <path
          d="M24 48 H96 C95 72, 79 84, 60 84 C41 84, 25 72, 24 48 Z"
          fill="#E61C39"
        />
        <path
          d="M32 54 C42 62, 58 62, 66 56"
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="44" y="83" width="32" height="6" rx="3" fill="#B91530" />
      </svg>
      <span className="food-modal-badge">
        <WifiOff size={14} />
      </span>
    </div>
  );
}

function CulinaryCheckingIllustration() {
  return (
    <div className="food-modal-hero checking" aria-hidden="true">
      <motion.div
        className="food-modal-spinner-ring"
        animate={{ rotate: 360 }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
      />
      <motion.svg
        viewBox="0 0 80 80"
        className="food-modal-svg-sm"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="40" cy="40" r="26" fill="rgba(230, 28, 57, 0.14)" />
        <path
          d="M22 44 H58 C57 55, 49 62, 40 62 C31 62, 23 55, 22 44 Z"
          fill="#E61C39"
        />
        <path
          d="M32 34 C30 28, 35 24, 33 19 M40 32 C38 26, 43 22, 41 17 M48 34 C46 28, 51 24, 49 19"
          fill="none"
          stroke="#E61C39"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </motion.svg>
    </div>
  );
}

function CulinarySuccessIllustration({ isUpdate }: { isUpdate: boolean }) {
  return (
    <div className={`food-modal-hero ${isUpdate ? 'update' : 'uptodate'}`} aria-hidden="true">
      <motion.svg
        viewBox="0 0 100 90"
        className="food-modal-svg-md"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 20 }}
      >
        {/* Cloche lid lifting slightly for celebration */}
        <motion.g
          animate={isUpdate ? { y: [0, -5, 0] } : { y: 0 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle cx="50" cy="20" r="5" fill={isUpdate ? '#E61C39' : '#22C55E'} />
          <path
            d="M22 56 C22 36, 35 24, 50 24 C65 24, 78 36, 78 56 Z"
            fill={isUpdate ? '#E61C39' : '#22C55E'}
            opacity="0.92"
          />
          <path
            d="M33 44 C36 35, 43 31, 49 30"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </motion.g>
        <rect x="16" y="59" width="68" height="7" rx="3.5" fill={isUpdate ? '#B91530' : '#16A34A'} />
      </motion.svg>
    </div>
  );
}

export function UpdateCheckModal({ state, onRetry, onClose }: UpdateCheckModalProps) {
  const isOpen = state.open;
  const isChecking = state.open && state.phase === 'checking';
  useRegisterBackOverlay(isOpen && !isChecking, onClose);

  return (
    <AnimatePresence>
      {state.open && (
        <motion.div
          className="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isChecking ? undefined : onClose}
        >
          <motion.div
            className="dialog-card update-modal-card"
            initial={{ scale: 0.9, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="update-modal-title"
          >
            {!isChecking && (
              <button
                type="button"
                className="update-modal-close"
                onClick={onClose}
                aria-label="Đóng"
              >
                <X size={17} />
              </button>
            )}

            {state.phase === 'checking' && (
              <div className="update-modal-body">
                <CulinaryCheckingIllustration />
                <h3 id="update-modal-title">Đang kiểm tra phiên bản...</h3>
                <p>Đang kiểm tra kết nối mạng và tìm bản cập nhật mới cho ĂnNote.</p>
              </div>
            )}

            {state.phase === 'result' && state.result.status === 'offline' && (
              <div className="update-modal-body">
                <CulinaryOfflineIllustration />
                <h3 id="update-modal-title">Chưa có kết nối mạng</h3>
                <p>
                  Thiết bị hiện chưa kết nối Internet nên chưa thể kiểm tra bản cập nhật mới. Quán ăn, món ngon và ảnh của bạn vẫn sử dụng bình thường khi không có mạng.
                </p>
                <div className="dialog-actions mt-14">
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Đóng
                  </button>
                  <button type="button" className="btn-primary" onClick={onRetry}>
                    <RefreshCw size={16} />
                    <span>Thử lại</span>
                  </button>
                </div>
              </div>
            )}

            {state.phase === 'result' && state.result.status === 'update-available' && (
              <div className="update-modal-body">
                <CulinarySuccessIllustration isUpdate />
                <h3 id="update-modal-title">Đã có phiên bản mới — {state.result.releaseName}</h3>
                <div className="update-version-pill-row">
                  <span className="ver-chip old">v{state.result.currentVersion}</span>
                  <span className="ver-arrow">→</span>
                  <span className="ver-chip new">v{state.result.latestVersion}</span>
                </div>
                {state.result.notes ? (
                  <div className="update-notes-box">{state.result.notes}</div>
                ) : (
                  <p>Phiên bản mới đã sẵn sàng để tải về và cập nhật trực tiếp mà vẫn giữ nguyên dữ liệu của bạn.</p>
                )}
                <div className="dialog-actions mt-14">
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Để sau
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      if (state.result.status === 'update-available') {
                        openUpdateDownload(state.result.downloadUrl);
                      }
                      onClose();
                    }}
                  >
                    <Download size={16} />
                    <span>Cập nhật ngay</span>
                  </button>
                </div>
              </div>
            )}

            {state.phase === 'result' && state.result.status === 'up-to-date' && (
              <div className="update-modal-body">
                <CulinarySuccessIllustration isUpdate={false} />
                <h3 id="update-modal-title">Bạn đang dùng bản mới nhất</h3>
                <p>
                  ĂnNote phiên bản <strong>{state.result.currentVersion}</strong> đã được cập nhật đầy đủ và sẵn sàng đồng hành cùng bạn.
                </p>
                <div className="dialog-actions single mt-14">
                  <button type="button" className="btn-primary full" onClick={onClose}>
                    <CheckCircle2 size={16} />
                    <span>Tuyệt vời</span>
                  </button>
                </div>
              </div>
            )}

            {state.phase === 'result' && state.result.status === 'error' && (
              <div className="update-modal-body">
                <CulinaryOfflineIllustration />
                <h3 id="update-modal-title">Không thể kiểm tra lúc này</h3>
                <p>{state.result.message}</p>
                <div className="dialog-actions mt-14">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => openUpdateDownload(GITHUB_RELEASES_PAGE_URL)}
                  >
                    <ExternalLink size={15} />
                    <span>Xem bản phát hành</span>
                  </button>
                  <button type="button" className="btn-primary" onClick={onRetry}>
                    <RefreshCw size={15} />
                    <span>Thử lại</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
