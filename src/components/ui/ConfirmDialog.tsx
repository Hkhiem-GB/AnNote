import { AnimatePresence, motion } from 'motion/react';
import { useRegisterBackOverlay } from '../../hooks/useBackRegistry';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  destructive = false,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useRegisterBackOverlay(isOpen && !isBusy, onCancel);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isBusy ? undefined : onCancel}
        >
          <motion.div
            className="dialog-card"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <h3 id="confirm-dialog-title">{title}</h3>
            <p>{message}</p>
            <div className="dialog-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onCancel}
                disabled={isBusy}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={destructive ? 'btn-danger' : 'btn-primary'}
                onClick={onConfirm}
                disabled={isBusy}
              >
                {isBusy ? 'Đang xử lý...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
