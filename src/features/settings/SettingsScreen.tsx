import { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  Database,
  HardDrive,
  Info,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { placeRepository } from '../../database/repositories/placeRepository';
import { imageService } from '../../services/imageService';
import { checkForAppUpdate } from '../../services/updateService';
import type { JournalStats } from '../../types';
import { APP_INFO, type ThemeMode } from '../../utils/constants';
import { formatBytes } from '../../utils/format';
import { BrandLogo } from '../../components/common/BrandLogo';
import { VietnamFlag } from '../../components/common/VietnamFlag';
import { UpdateCheckModal, type UpdateModalState } from '../../components/ui/UpdateCheckModal';

interface SettingsScreenProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  stats: JournalStats;
  onOpenAbout: () => void;
  onOpenBackupRestore: () => void;
  onOpenPrivacyPolicy: () => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function SettingsScreen({
  theme,
  onChangeTheme,
  stats,
  onOpenAbout,
  onOpenBackupRestore,
  onOpenPrivacyPolicy,
  onNotify,
}: SettingsScreenProps) {
  const [storageInfo, setStorageInfo] = useState<{ fileCount: number; totalBytes: number }>({
    fileCount: 0,
    totalBytes: 0,
  });
  const [isCleaning, setIsCleaning] = useState(false);
  const [updateModal, setUpdateModal] = useState<UpdateModalState>({ open: false });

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

  const handleCleanupOrphans = async () => {
    setIsCleaning(true);
    try {
      const refs = await placeRepository.getAllReferencedPhotoPaths();
      const removed = await imageService.cleanupOrphanedImages(refs);
      await loadDiagnostics();
      onNotify(
        removed > 0 ? `Đã dọn dẹp ${removed} ảnh dư thừa.` : 'Không có ảnh dư thừa nào cần dọn.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể dọn dẹp bộ nhớ lúc này.', 'error');
    } finally {
      setIsCleaning(false);
    }
  };

  const handleCheckUpdate = async () => {
    setUpdateModal({ open: true, phase: 'checking' });
    const result = await checkForAppUpdate();
    setUpdateModal((prev) =>
      prev.open ? { open: true, phase: 'result', result } : prev
    );
  };

  return (
    <motion.div
      className="screen-content settings-screen"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
    >
      <header className="tab-header settings-header-row">
        <h1>Cài đặt</h1>
        <VietnamFlag />
      </header>

      {/* Centered Logo without card box */}
      <div className="settings-brand-hero">
        <div className="settings-logo">
          <BrandLogo theme={theme} />
        </div>
      </div>

      {/* 1. Giới thiệu (navigates to detail view) */}
      <button type="button" className="settings-nav-row" onClick={onOpenAbout}>
        <span className="settings-nav-icon">
          <Info size={18} />
        </span>
        <span className="settings-nav-label">Giới thiệu</span>
        <ChevronRight size={18} className="settings-nav-arrow" />
      </button>

      {/* 2. Sáng / Tối (inline toggle, no hard outer card) */}
      <section className="settings-inline-block" aria-label="Chế độ giao diện">
        <div className="settings-inline-head">
          <Palette size={17} />
          <span>Giao diện</span>
        </div>
        <div className="theme-pill-switch" role="radiogroup" aria-label="Chọn giao diện">
          <button
            type="button"
            className={`theme-option-btn ${theme === 'dark' ? 'active' : ''}`}
            onClick={() => onChangeTheme('dark')}
            aria-pressed={theme === 'dark'}
          >
            <Moon size={16} />
            <span>Tối</span>
          </button>
          <button
            type="button"
            className={`theme-option-btn ${theme === 'light' ? 'active' : ''}`}
            onClick={() => onChangeTheme('light')}
            aria-pressed={theme === 'light'}
          >
            <Sun size={16} />
            <span>Sáng</span>
          </button>
        </div>
      </section>

      {/* 3. Dữ liệu (inline stats + red Dọn dẹp button) */}
      <section className="settings-data-block" aria-label="Dữ liệu và bộ nhớ">
        <div className="settings-inline-head">
          <HardDrive size={17} />
          <span>Dữ liệu</span>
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
            <span>Ảnh đã lưu</span>
          </div>
          <div className="mini-stat">
            <strong>{formatBytes(storageInfo.totalBytes)}</strong>
            <span>Dung lượng</span>
          </div>
        </div>

        <button
          type="button"
          className="btn-primary full settings-cleanup-btn"
          onClick={handleCleanupOrphans}
          disabled={isCleaning}
        >
          <Sparkles size={17} />
          <span>{isCleaning ? 'Đang dọn dẹp...' : 'Dọn dẹp'}</span>
        </button>
      </section>

      {/* 4. Sao lưu & Khôi phục (navigates to detail view) */}
      <button type="button" className="settings-nav-row" onClick={onOpenBackupRestore}>
        <span className="settings-nav-icon">
          <Database size={18} />
        </span>
        <span className="settings-nav-label">Sao lưu và khôi phục</span>
        <ChevronRight size={18} className="settings-nav-arrow" />
      </button>

      {/* 5. Chính sách bảo mật (navigates to detail view) */}
      <button type="button" className="settings-nav-row" onClick={onOpenPrivacyPolicy}>
        <span className="settings-nav-icon">
          <ShieldCheck size={18} />
        </span>
        <span className="settings-nav-label">Chính sách bảo mật</span>
        <ChevronRight size={18} className="settings-nav-arrow" />
      </button>

      {/* 6. Kiểm tra cập nhật (checks internet first -> checks GitHub releases) */}
      <button type="button" className="settings-nav-row" onClick={handleCheckUpdate}>
        <span className="settings-nav-icon">
          <RefreshCw size={18} />
        </span>
        <span className="settings-nav-label">Kiểm tra cập nhật</span>
        <ChevronRight size={18} className="settings-nav-arrow" />
      </button>

      {/* Bottom Version */}
      <footer className="settings-version-footer">
        Phiên bản {APP_INFO.version}
      </footer>

      <UpdateCheckModal
        state={updateModal}
        onRetry={handleCheckUpdate}
        onClose={() => setUpdateModal({ open: false })}
      />
    </motion.div>
  );
}
