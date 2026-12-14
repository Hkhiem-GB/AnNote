import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  HardDrive,
  Moon,
  Palette,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import { placeRepository } from '../../database/repositories/placeRepository';
import { backupService, type BackupPreviewInfo } from '../../services/backupService';
import { imageService } from '../../services/imageService';
import type { JournalStats } from '../../types';
import { APP_INFO, type ThemeMode } from '../../utils/constants';
import { formatBytes, formatDateTimeVi } from '../../utils/format';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

interface SettingsScreenProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  stats: JournalStats;
  onDataRestored: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function SettingsScreen({
  theme,
  onChangeTheme,
  stats,
  onDataRestored,
  onNotify,
}: SettingsScreenProps) {
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const [storageInfo, setStorageInfo] = useState<{ fileCount: number; totalBytes: number }>({
    fileCount: 0,
    totalBytes: 0,
  });
  const [busyAction, setBusyAction] = useState<'backup' | 'restore' | 'cleanup' | 'clear' | null>(
    null
  );

  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewInfo | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadDiagnostics = useCallback(async () => {
    const usage = await imageService.getStorageUsage();
    setStorageInfo(usage);
  }, []);

  useEffect(() => {
    let active = true;
    imageService.getStorageUsage().then((usage) => {
      if (active) setStorageInfo(usage);
    });
    return () => {
      active = false;
    };
  }, [stats]);

  const handleBackup = async () => {
    setBusyAction('backup');
    try {
      const res = await backupService.createBackupZip();
      const missingNote =
        res.missingImageCount > 0 ? ` (${res.missingImageCount} ảnh bị thiếu)` : '';
      onNotify(
        res.shared
          ? `Đã tạo file ${res.fileName} (${res.imageCount} ảnh)${missingNote}`
          : `Đã tải xuống ${res.fileName} (${res.imageCount} ảnh)${missingNote}`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Sao lưu thất bại', 'error');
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
      onNotify(err instanceof Error ? err.message : 'File sao lưu không hợp lệ', 'error');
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
      await loadDiagnostics();
      const warn =
        res.missingImageFiles.length > 0
          ? ` (${res.missingImageFiles.length} ảnh không có trong ZIP)`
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

  const handleCleanupOrphans = async () => {
    setBusyAction('cleanup');
    try {
      const refs = await placeRepository.getAllReferencedPhotoPaths();
      const removed = await imageService.cleanupOrphanedImages(refs);
      await loadDiagnostics();
      onNotify(
        removed > 0
          ? `Đã dọn ${removed} file ảnh thừa.`
          : 'Không có file ảnh thừa.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể dọn bộ nhớ ảnh', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAll = async () => {
    setBusyAction('clear');
    try {
      await backupService.clearAllData();
      await onDataRestored();
      await loadDiagnostics();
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
      className="screen-content settings-screen"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
    >
      <header className="tab-header">
        <div>
          <h1>Cài đặt</h1>
        </div>
      </header>

      {/* Logo only (no card) */}
      <div className="settings-brand-hero">
        <div className="settings-logo">
          <BrandLogo theme={theme} />
        </div>
      </div>

      {/* Theme Switcher (Light / Dark) */}
      <section className="settings-card">
        <div className="settings-card-head">
          <Palette size={18} />
          <h2>Giao diện</h2>
        </div>

        <div className="theme-toggle-grid" role="radiogroup" aria-label="Chọn giao diện">
          <button
            type="button"
            className={`theme-option-btn ${theme === 'dark' ? 'active' : ''}`}
            onClick={() => onChangeTheme('dark')}
            aria-pressed={theme === 'dark'}
          >
            <Moon size={17} />
            <span>Giao diện Tối</span>
          </button>
          <button
            type="button"
            className={`theme-option-btn ${theme === 'light' ? 'active' : ''}`}
            onClick={() => onChangeTheme('light')}
            aria-pressed={theme === 'light'}
          >
            <Sun size={17} />
            <span>Giao diện Sáng</span>
          </button>
        </div>
      </section>

      {/* Data & Storage Overview */}
      <section className="settings-card">
        <div className="settings-card-head">
          <HardDrive size={18} />
          <h2>Dữ liệu &amp; Bộ nhớ</h2>
        </div>

        <div className="settings-stats-grid">
          <div className="mini-stat">
            <strong>{stats.placeCount}</strong>
            <span>Quán đã lưu</span>
          </div>
          <div className="mini-stat">
            <strong>{stats.dishCount}</strong>
            <span>Món ăn</span>
          </div>
          <div className="mini-stat">
            <strong>{storageInfo.fileCount}</strong>
            <span>File ảnh</span>
          </div>
          <div className="mini-stat">
            <strong>{formatBytes(storageInfo.totalBytes)}</strong>
            <span>Dung lượng ảnh</span>
          </div>
        </div>

        <button
          type="button"
          className="settings-action-row"
          onClick={handleCleanupOrphans}
          disabled={busyAction !== null}
        >
          <Sparkles size={18} />
          <div>
            <strong>Dọn dẹp ảnh thừa</strong>
          </div>
        </button>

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

      {/* Backup & Restore */}
      <section className="settings-card">
        <div className="settings-card-head">
          <Database size={18} />
          <h2>Sao lưu &amp; Khôi phục</h2>
        </div>

        <div className="settings-btn-stack">
          <button
            type="button"
            className="btn-primary full"
            onClick={handleBackup}
            disabled={busyAction !== null}
          >
            <Download size={18} />
            <span>
              {busyAction === 'backup' ? 'Đang đóng gói ZIP...' : 'Sao lưu dữ liệu (.zip)'}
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
              {busyAction === 'restore' ? 'Đang kiểm tra file...' : 'Khôi phục từ file ZIP'}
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

      {/* Version at bottom */}
      <footer className="settings-version-footer">
        Phiên bản {APP_INFO.version}
      </footer>

      {/* Confirm Restore Dialog */}
      <ConfirmDialog
        isOpen={restorePreview !== null}
        title="Khôi phục dữ liệu?"
        message={
          restorePreview
            ? `Bản sao lưu lúc ${formatDateTimeVi(restorePreview.manifest.exportedAt)}: ${restorePreview.manifest.counts.places} quán, ${restorePreview.manifest.counts.dishes} món, ${restorePreview.manifest.counts.images} ảnh.${
                restorePreview.missingImagesInArchive.length > 0
                  ? ` (${restorePreview.missingImagesInArchive.length} ảnh thiếu trong ZIP)`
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

      {/* Confirm Clear All Dialog */}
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
