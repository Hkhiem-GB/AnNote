import { useEffect, useState } from 'react';
import { Images, Store, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { galleryRepository } from '../../database/repositories/galleryRepository';
import type { GalleryItem } from '../../types';
import { AppImage } from '../../components/common/AppImage';
import { EmptyView, LoadingView } from '../../components/common/StateViews';
import { Lightbox, type LightboxSlide } from '../../components/ui/Lightbox';

type GalleryTab = 'all' | 'place' | 'dish';

interface GalleryScreenProps {
  refreshSignal: number;
  onOpenPlace: (placeId: number) => void;
  onOpenDish: (dishId: number) => void;
}

export function GalleryScreen({
  refreshSignal,
  onOpenPlace,
  onOpenDish,
}: GalleryScreenProps) {
  const [activeFilter, setActiveFilter] = useState<GalleryTab>('all');
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    galleryRepository
      .getAllPhotos()
      .then((all) => {
        if (active) setItems(all);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshSignal]);

  const placeItems = items.filter((item) => item.type === 'place');
  const dishItems = items.filter((item) => item.type === 'dish');

  const visibleItems =
    activeFilter === 'place'
      ? placeItems
      : activeFilter === 'dish'
      ? dishItems
      : items;

  const slides: LightboxSlide[] = visibleItems.map((item) => ({
    src: item.file_path,
    title: item.type === 'dish' ? item.dish_name ?? item.place_name : item.place_name,
    subtitle: item.type === 'dish' ? `Tại ${item.place_name}` : 'Ảnh quán',
    detailLabel: item.type === 'dish' ? 'Xem món' : 'Xem quán',
    onOpenDetail: () => {
      if (item.type === 'dish' && item.dish_id) {
        onOpenDish(item.dish_id);
      } else {
        onOpenPlace(item.place_id);
      }
    },
  }));

  return (
    <motion.div
      className="screen-content"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
    >
      <header className="tab-header">
        <div>
          <h1>Bộ sưu tập</h1>
        </div>
        <span className="count-pill">{items.length} ảnh</span>
      </header>

      <div className="segmented-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'all'}
          className={`seg-tab ${activeFilter === 'all' ? 'active' : ''}`}
          onClick={() => setActiveFilter('all')}
        >
          <span>Tất cả ({items.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'place'}
          className={`seg-tab ${activeFilter === 'place' ? 'active' : ''}`}
          onClick={() => setActiveFilter('place')}
        >
          <Store size={14} />
          <span>Ảnh quán ({placeItems.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'dish'}
          className={`seg-tab ${activeFilter === 'dish' ? 'active' : ''}`}
          onClick={() => setActiveFilter('dish')}
        >
          <Utensils size={14} />
          <span>Món ăn ({dishItems.length})</span>
        </button>
      </div>

      {loading ? (
        <LoadingView />
      ) : visibleItems.length === 0 ? (
        <EmptyView
          icon={<Images size={30} />}
          title="Chưa có ảnh nào"
        />
      ) : (
        <div className="gallery-grid">
          {visibleItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="gallery-cell"
              onClick={() => setLightboxIndex(idx)}
            >
              <AppImage
                src={item.file_path}
                alt={item.dish_name ?? item.place_name}
                className="gallery-cell-img"
                fallback={
                  <div className="gallery-cell-fallback">
                    <Images size={20} />
                  </div>
                }
              />
              <div className="gallery-cell-caption">
                <span>{item.type === 'dish' ? item.dish_name : item.place_name}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <Lightbox
        slides={slides}
        initialIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
      />
    </motion.div>
  );
}
