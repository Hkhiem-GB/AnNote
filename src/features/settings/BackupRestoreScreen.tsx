import { useRef, useState } from 'react';
import { Archive, CheckCircle2, Download, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { backupService, type BackupPreviewInfo } from '../../services/backupService';
import { formatDateTimeVi } from '../../utils/format';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

interface BackupRestoreScreenProps {
  onBack: () => void;
  onDataRestored: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function BackupRestoreScreen({
  onBack,
  onDataRestored,
  onNotify,
}: BackupRestoreScreenProps) {
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [busyAction, setBusyAction] = useState<'backup' | 'restore' | 'clear' | null>(null);
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewInfo | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleBackup = async () => {
    setBusyAction('backup');
    try {
      const res = await backupService.createBackupZip();
      const missingNote =
        res.missingImageCount > 0 ? ` (${res.missingImageCount} ảnh bị thiếu)` : '';
      onNotify(
        res.shared
          ? `Đã tạo bản sao lưu ${res.fileName} (${res.imageCount} ảnh)${missingNote}`
          : `Đã tải bản sao lưu ${res.fileName} (${res.imageCount} ảnh)${missingNote}`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Tạo bản sao lưu thất bại', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusyAction('restore');
    try {
      const preview = await backupService.inspectBackupFile(file);
      setPendingRestoreFile(file);
      setRestorePreview(preview);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestoreFile) return;
    setBusyAction('restore');
    try {
      const res = await backupService.restoreFromZip(pendingRestoreFile);
      await onDataRestored();
      const warn =
        res.missingImageFiles.length > 0
          ? ` (${res.missingImageFiles.length} ảnh bị thiếu trong bản sao lưu)`
          : '';
      onNotify(
        `Đã khôi phục ${res.placeCount} quán, ${res.dishCount} món, ${res.restoredImageCount} ảnh${warn}`,
        'success'
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Khôi phục thất bại. Dữ liệu hiện tại được giữ nguyên.',
        'error'
      );
    } finally {
      setBusyAction(null);
      setPendingRestoreFile(null);
      setRestorePreview(null);
    }
  };

  const handleClearAll = async () => {
    setBusyAction('clear');
    try {
      await backupService.clearAllData();
      await onDataRestored();
      onNotify('Đã xóa toàn bộ dữ liệu.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa dữ liệu', 'error');
    } finally {
      setBusyAction(null);
      setConfirmClearOpen(false);
    }
  };

  return (
    <motion.div
      className="sub-screen"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
    >
      <SubScreenHeader title="Sao lưu và khôi phục" onBack={onBack} />

      <div className="form-scroll">
        <section className="detail-card settings-detail-panel">
          <div className="settings-detail-head">
            <Archive size={20} />
            <h2>Bảo vệ dữ liệu sổ tay</h2>
          </div>
          <p className="settings-detail-text">
            Mỗi bản sao lưu sẽ đóng gói trọn vẹn danh sách quán ăn, món ngon, ghi chú, vị trí trên bản đồ cùng tất cả hình ảnh kỷ niệm của bạn thành một tệp duy nhất để lưu trữ an toàn hoặc chuyển sang điện thoại mới.
          </p>

          <ul className="settings-checklist">
            <li>
              <CheckCircle2 size={15} />
              <span>Tự động kiểm tra tính toàn vẹn trước khi khôi phục</span>
            </li>
            <li>
              <CheckCircle2 size={15} />
              <span>Giữ nguyên dữ liệu hiện tại nếu tệp sao lưu bị lỗi</span>
            </li>
            <li>
              <CheckCircle2 size={15} />
              <span>Không giới hạn số lượng quán và ảnh, tùy theo dung lượng trống trên máy</span>
            </li>
          </ul>

          <div className="settings-btn-stack mt-14">
            <button
              type="button"
              className="btn-primary full"
              onClick={handleBackup}
              disabled={busyAction !== null}
            >
              <Download size={18} />
              <span>
                {busyAction === 'backup' ? 'Đang tạo bản sao lưu...' : 'Tạo bản sao lưu'}
              </span>
            </button>

            <button
              type="button"
              className="btn-secondary full"
              onClick={() => restoreInputRef.current?.click()}
              disabled={busyAction !== null}
            >
              <Upload size={18} />
              <span>
                {busyAction === 'restore' ? 'Đang kiểm tra bản sao lưu...' : 'Khôi phục từ bản sao lưu'}
              </span>
            </button>
          </div>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden-input"
            onChange={handleSelectRestoreFile}
          />
        </section>

        <section className="detail-card settings-danger-panel">
          <div className="settings-detail-head danger">
            <ShieldAlert size={19} />
            <h2>Đặt lại dữ liệu</h2>
          </div>
          <p className="settings-detail-text">
            Xóa toàn bộ quán ăn, món ăn, ghi chú và hình ảnh khỏi thiết bị. Bạn nên tạo bản sao lưu trước khi thực hiện thao tác này.
          </p>
          <button
            type="button"
            className="btn-danger full mt-14"
            onClick={() => setConfirmClearOpen(true)}
            disabled={busyAction !== null}
          >
            <Trash2 size={17} />
            <span>Xóa toàn bộ dữ liệu</span>
          </button>
        </section>
      </div>

      <ConfirmDialog
        isOpen={restorePreview !== null}
        title="Khôi phục dữ liệu?"
        message={
          restorePreview
            ? `Bản sao lưu lúc ${formatDateTimeVi(restorePreview.manifest.exportedAt)}: ${restorePreview.manifest.counts.places} quán, ${restorePreview.manifest.counts.dishes} món, ${restorePreview.manifest.counts.images} ảnh.${
                restorePreview.missingImagesInArchive.length > 0
                  ? ` (${restorePreview.missingImagesInArchive.length} ảnh bị thiếu trong bản sao lưu)`
                  : ''
              } Dữ liệu hiện tại sẽ được thay thế.`
            : ''
        }
        confirmLabel="Khôi phục ngay"
        destructive
        isBusy={busyAction === 'restore'}
        onConfirm={handleConfirmRestore}
        onCancel={() => {
          setPendingRestoreFile(null);
          setRestorePreview(null);
        }}
      />

      <ConfirmDialog
        isOpen={confirmClearOpen}
        title="Xóa toàn bộ dữ liệu?"
        message="Tất cả quán ăn, món ăn, ghi chú và hình ảnh sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa tất cả"
        destructive
        isBusy={busyAction === 'clear'}
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </motion.div>
  );
}
