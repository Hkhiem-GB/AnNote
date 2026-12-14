import { AnimatePresence, motion } from 'motion/react';

export interface ToastMessage {
  id: number;
  text: string;
  type?: 'info' | 'success' | 'error';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className={`toast-pill ${toast.type ?? 'info'}`}
          initial={{ opacity: 0, x: 24, y: -6 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 20, y: -4 }}
          transition={{ duration: 0.2 }}
          role="status"
        >
          {toast.text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
