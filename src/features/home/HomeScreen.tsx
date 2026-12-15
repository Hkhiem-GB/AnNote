import { useRef, useState } from 'react';
import {
  ChevronRight,
  Coffee,
  Heart,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { JournalDataState } from '../../hooks/useJournalData';
import type { ThemeMode } from '../../utils/constants';
import { BrandLogo } from '../../components/common/BrandLogo';
import { EmptyView, ErrorView, LoadingView } from '../../components/common/StateViews';
import { PlaceCard } from '../places/PlaceCard';

interface HomeScreenProps {
  theme: ThemeMode;
  journal: JournalDataState;
  onOpenPlace: (placeId: number) => void;
  onCreatePlace: () => void;
}

export function HomeScreen({
  theme,
  journal,
  onOpenPlace,
  onCreatePlace,
}: HomeScreenProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasActiveFilters =
    journal.searchQuery.trim().length > 0 ||
    journal.selectedCategoryIds.length > 0 ||
    journal.favoritesOnly;

  const activeFilterCount =
    journal.selectedCategoryIds.length + (journal.favoritesOnly ? 1 : 0);

  const isSearching = isSearchFocused || journal.searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    journal.clearFilters();
    setIsSearchFocused(false);
    searchInputRef.current?.blur();
  };

  return (
    <motion.div
      className="screen-content"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
    >
      <header className="home-header">
        <div className="avatar">
          <BrandLogo theme={theme} />
        </div>
      </header>

      <div className="search-box">
        <Search size={19} className="search-icon" />
        <input
          ref={searchInputRef}
          type="search"
          value={journal.searchQuery}
          onChange={(e) => journal.setSearchQuery(e.target.value)}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setIsSearchFocused(false)}
          placeholder="Tìm quán, món ăn..."
          aria-label="Tìm quán, món ăn"
          className="search-input"
        />
        {journal.searchQuery && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => {
              journal.setSearchQuery('');
              setIsSearchFocused(false);
              searchInputRef.current?.blur();
            }}
            aria-label="Xóa từ khóa tìm kiếm"
          >
            <X size={16} />
          </button>
        )}
        <button
          type="button"
          className={`filter-toggle-btn ${showFilters || activeFilterCount > 0 ? 'active' : ''}`}
          onClick={() => setShowFilters((v) => !v)}
          aria-label="Bộ lọc danh mục"
          aria-expanded={showFilters}
        >
          <SlidersHorizontal size={18} />
          {activeFilterCount > 0 && (
            <span className="filter-badge">{activeFilterCount}</span>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.section
            className="filter-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="filter-drawer-inner">
              <div className="filter-row-head">
                <span>Danh mục</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={journal.clearFilters}
                  >
                    Xóa lọc
                  </button>
                )}
              </div>

              <div className="category-chip-scroll">
                <button
                  type="button"
                  className={`cat-chip ${journal.favoritesOnly ? 'selected' : ''}`}
                  onClick={() => journal.setFavoritesOnly(!journal.favoritesOnly)}
                >
                  <Heart size={13} fill={journal.favoritesOnly ? 'currentColor' : 'none'} />
                  <span>Yêu thích</span>
                </button>
                {journal.categories.map((cat) => {
                  const selected = journal.selectedCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`cat-chip ${selected ? 'selected' : ''}`}
                      onClick={() => journal.toggleCategoryFilter(cat.id)}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {!showFilters && journal.categories.length > 0 && (
        <div className="quick-cats-row" aria-label="Danh mục nhanh">
          <button
            type="button"
            className={`cat-chip ${journal.favoritesOnly ? 'selected' : ''}`}
            onClick={() => journal.setFavoritesOnly(!journal.favoritesOnly)}
          >
            <Heart size={12} fill={journal.favoritesOnly ? 'currentColor' : 'none'} />
            <span>Yêu thích</span>
          </button>
          {journal.categories.map((cat) => {
            const selected = journal.selectedCategoryIds.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                className={`cat-chip ${selected ? 'selected' : ''}`}
                onClick={() => journal.toggleCategoryFilter(cat.id)}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence initial={false}>
        {!isSearching && (
          <motion.div
            key="home-stats-collapse"
            className="stats-collapse"
            initial={{ opacity: 0, height: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, height: 'auto', y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <section className="stats-card">
              <div className="stats-top">
                <div>
                  <h2>Hành trình ẩm thực</h2>
                </div>
                <div className="stats-icon">
                  <Heart size={21} />
                </div>
              </div>

              <div className="stats-numbers">
                <div>
                  <strong>{journal.stats.placeCount}</strong>
                  <span>Quán đã lưu</span>
                </div>
                <div className="stats-divider" />
                <div>
                  <strong>{journal.stats.dishCount}</strong>
                  <span>Món đã thử</span>
                </div>
                <div className="stats-divider" />
                <div>
                  <strong>{journal.stats.photoCount}</strong>
                  <span>Ảnh kỷ niệm</span>
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="section-block">
        <div className="section-heading">
          <div>
            <h2>Quán của tôi</h2>
          </div>
          {hasActiveFilters ? (
            <button type="button" className="text-button" onClick={handleResetFilters}>
              Xem tất cả <ChevronRight size={16} />
            </button>
          ) : (
            <button type="button" className="text-button" onClick={onCreatePlace}>
              Thêm quán <Plus size={15} />
            </button>
          )}
        </div>

        {journal.isLoading && !journal.isReady ? (
          <LoadingView message="Đang tải dữ liệu..." />
        ) : journal.error ? (
          <ErrorView message={journal.error} onRetry={journal.refresh} />
        ) : journal.places.length === 0 ? (
          hasActiveFilters ? (
            <EmptyView
              icon={<Search size={28} />}
              title="Không tìm thấy quán phù hợp"
              action={
                <button type="button" className="btn-secondary" onClick={handleResetFilters}>
                  Xóa bộ lọc
                </button>
              }
            />
          ) : (
            <section className="empty-hint clickable" onClick={onCreatePlace} role="button" tabIndex={0}>
              <div className="empty-hint-icon">
                <Coffee size={22} />
              </div>
              <div className="empty-hint-body">
                <strong>Chưa có quán nào</strong>
                <p>Thêm địa điểm đầu tiên của bạn.</p>
              </div>
              <ChevronRight size={18} className="place-arrow" />
            </section>
          )
        ) : (
          <div className="place-list">
            {journal.places.map((place, index) => (
              <PlaceCard
                key={place.id}
                place={place}
                index={index}
                onOpen={onOpenPlace}
                onToggleFavorite={journal.toggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
