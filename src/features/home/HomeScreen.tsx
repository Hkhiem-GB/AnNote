import { useRef, useState } from 'react';
import {
  ChevronRight,
  Coffee,
  Heart,
  Plus,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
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
              <svg
                className="stats-journey-bg"
                viewBox="0 0 360 170"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="journeyRouteGlow" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
                    <stop offset="55%" stopColor="rgba(255,255,255,0.28)" />
                    <stop offset="100%" stopColor="rgba(255,240,210,0.34)" />
                  </linearGradient>
                </defs>

                {/* Subtle map contour rings */}
                <circle cx="312" cy="40" r="56" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.2" />
                <circle cx="312" cy="40" r="88" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 5" />
                <circle cx="34" cy="146" r="52" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1.2" />

                {/* Winding culinary journey route */}
                <path
                  d="M -10 134 C 52 104, 96 148, 166 98 C 218 62, 260 92, 312 42"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M -10 134 C 52 104, 96 148, 166 98 C 218 62, 260 92, 312 42"
                  fill="none"
                  stroke="url(#journeyRouteGlow)"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />

                {/* Journey stop 1 */}
                <circle cx="62" cy="121" r="8" fill="rgba(255,255,255,0.12)" />
                <circle cx="62" cy="121" r="3.4" fill="rgba(255,255,255,0.42)" />

                {/* Journey stop 2 (mid-route bowl silhouette watermark) */}
                <circle cx="166" cy="98" r="9" fill="rgba(255,255,255,0.12)" />
                <circle cx="166" cy="98" r="3.8" fill="rgba(255,255,255,0.46)" />
                <g transform="translate(153, 56)" opacity="0.16" stroke="#fff" fill="none" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 16 H22 C21 23, 17 26, 13 26 C9 26, 5 23, 4 16 Z" />
                  <path d="M9 11 C8 8, 11 6, 10 3 M14 10 C13 7, 16 5, 15 2" />
                </g>

                {/* Journey destination pin near culinary badge */}
                <g transform="translate(230, 104)" opacity="0.14" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 4 C10.5 4 6 8.5 6 14 C6 21 16 30 16 30 C16 30 26 21 26 14 C26 8.5 21.5 4 16 4 Z" />
                  <circle cx="16" cy="14" r="3.5" />
                </g>

                {/* Small route sparkles */}
                <path d="M114 48 L116 43 L118 48 L123 50 L118 52 L116 57 L114 52 L109 50 Z" fill="rgba(255,255,255,0.20)" />
                <path d="M266 136 L267.5 132 L269 136 L273 137.5 L269 139 L267.5 143 L266 139 L262 137.5 Z" fill="rgba(255,255,255,0.18)" />
              </svg>

              <div className="stats-top">
                <div>
                  <h2>Hành trình ẩm thực</h2>
                </div>
                <div className="stats-icon">
                  <UtensilsCrossed size={21} strokeWidth={2.2} />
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
                  <span>Món đã lưu</span>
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
