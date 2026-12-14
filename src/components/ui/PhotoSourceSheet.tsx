import { useRef, useState } from 'react';
import { Camera, Images, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { useRegisterBackOverlay } from '../../hooks/useBackRegistry';
import { imageService } from '../../services/imageService';

interface PhotoSourceSheetProps {
  isOpen: boolean;
  prefix: 'place' | 'dish';
  allowMultiple?: boolean;
  title?: string;
  onClose: () => void;
  onPhotosAdded: (paths: string[]) => void;
  onError?: (message: string) => void;
}

export function PhotoSourceSheet({
  isOpen,
  prefix,
  allowMultiple = true,
  title = 'Thêm hình ảnh',
  onClose,
  onPhotosAdded,
  onError,
}: PhotoSourceSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  useRegisterBackOverlay(isOpen && !busy, onClose);

  const handleCamera = async () => {
    setBusy(true);
    try {
      const path = await imageService.takePhoto(prefix);
      if (path) {
        onPhotosAdded([path]);
        onClose();
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Không thể mở camera');
    } finally {
      setBusy(false);
    }
  };

  const handleGallery = async () => {
    if (!Capacitor.isNativePlatform()) {
      fileInputRef.current?.click();
      return;
    }

    setBusy(true);
    try {
      const paths = await imageService.pickFromGallery(prefix, allowMultiple, 10);
      if (paths.length > 0) {
        onPhotosAdded(paths);
        onClose();
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Không thể chọn ảnh từ thư viện');
    } finally {
      setBusy(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setBusy(true);
    try {
      const paths = await imageService.saveFilesFromInput(files, prefix);
      if (paths.length > 0) {
        onPhotosAdded(allowMultiple ? paths : [paths[0]]);
      }
      onClose();
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Không thể lưu ảnh đã chọn');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={allowMultiple}
        className="hidden-input"
        onChange={handleFileInputChange}
      />

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={busy ? undefined : onClose}
          >
            <motion.div
              className="add-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 27, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-handle" />
              <div className="sheet-heading">
                <div>
                  <p className="eyebrow">CHỌN NGUỒN ẢNH</p>
                  <h2>{title}</h2>
                </div>
                <button type="button" className="close-button" onClick={onClose} disabled={busy}>
                  <X size={20} />
                </button>
              </div>

              <button
                type="button"
                className="add-option"
                onClick={handleCamera}
                disabled={busy}
              >
                <span className="option-icon">
                  <Camera size={22} />
                </span>
                <span>
                  <strong>Chụp ảnh mới</strong>
                  <small>Mở camera để chụp ngay</small>
                </span>
              </button>

              <button
                type="button"
                className="add-option"
                onClick={handleGallery}
                disabled={busy}
              >
                <span className="option-icon">
                  <Images size={22} />
                </span>
                <span>
                  <strong>Chọn từ thư viện</strong>
                  <small>
                    {allowMultiple ? 'Hỗ trợ chọn nhiều ảnh cùng lúc' : 'Chọn 1 ảnh từ thiết bị'}
                  </small>
                </span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
