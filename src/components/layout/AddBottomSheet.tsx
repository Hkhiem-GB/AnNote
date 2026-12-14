import { ChevronRight, MapPin, Utensils, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRegisterBackOverlay } from '../../hooks/useBackRegistry';

interface AddBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPlace: () => void;
  onAddDish: () => void;
}

export function AddBottomSheet({
  isOpen,
  onClose,
  onAddPlace,
  onAddDish,
}: AddBottomSheetProps) {
  useRegisterBackOverlay(isOpen, onClose);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="add-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 27, stiffness: 280 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sheet-handle" />

            <div className="sheet-heading">
              <div>
                <h2>Thêm mới</h2>
              </div>
              <button type="button" className="close-button" onClick={onClose} aria-label="Đóng">
                <X size={20} />
              </button>
            </div>

            <button
              type="button"
              className="add-option"
              onClick={() => {
                onClose();
                onAddPlace();
              }}
            >
              <span className="option-icon">
                <MapPin size={23} />
              </span>
              <span>
                <strong>Thêm quán mới</strong>
                <small>Địa điểm ăn uống</small>
              </span>
              <ChevronRight size={20} />
            </button>

            <button
              type="button"
              className="add-option"
              onClick={() => {
                onClose();
                onAddDish();
              }}
            >
              <span className="option-icon">
                <Utensils size={23} />
              </span>
              <span>
                <strong>Thêm món ăn / đồ uống</strong>
                <small>Món ngon đã thử</small>
              </span>
              <ChevronRight size={20} />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
