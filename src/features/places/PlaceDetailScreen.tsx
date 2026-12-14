import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Heart,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import { dishRepository } from '../../database/repositories/dishRepository';
import { placeRepository } from '../../database/repositories/placeRepository';
import { imageService } from '../../services/imageService';
import { mapsService } from '../../services/mapsService';
import type { Dish, Place } from '../../types';
import { formatDateTimeVi, formatVnd } from '../../utils/format';
import { AppImage } from '../../components/common/AppImage';
import { StarRating } from '../../components/common/StarRating';
import { EmptyView, ErrorView, LoadingView } from '../../components/common/StateViews';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Lightbox, type LightboxSlide } from '../../components/ui/Lightbox';

interface PlaceDetailScreenProps {
  placeId: number;
  onBack: () => void;
  onEditPlace: (placeId: number) => void;
  onAddDish: (placeId: number) => void;
  onOpenDish: (dishId: number) => void;
  onEditDish: (dishId: number) => void;
  onDeleted: () => Promise<void>;
  onDataChanged: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function PlaceDetailScreen({
  placeId,
  onBack,
  onEditPlace,
  onAddDish,
  onOpenDish,
  onEditDish,
  onDeleted,
  onDataChanged,
  onNotify,
}: PlaceDetailScreenProps) {
  const [place, setPlace] = useState<Place | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [confirmDeletePlace, setConfirmDeletePlace] = useState(false);
  const [deletingPlace, setDeletingPlace] = useState(false);
  const [dishPendingDelete, setDishPendingDelete] = useState<Dish | null>(null);
  const [deletingDish, setDeletingDish] = useState(false);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [loadedPlace, loadedDishes] = await Promise.all([
        placeRepository.getById(placeId),
        dishRepository.getByPlaceId(placeId),
      ]);
      if (!loadedPlace) {
        setError('Không tìm thấy địa điểm này.');
      } else {
        setPlace(loadedPlace);
        setDishes(loadedDishes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải chi tiết quán');
    } finally {
      setLoading(false);
    }
  }, [placeId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      placeRepository.getById(placeId),
      dishRepository.getByPlaceId(placeId),
    ])
      .then(([loadedPlace, loadedDishes]) => {
        if (!active) return;
        if (!loadedPlace) {
          setError('Không tìm thấy địa điểm này.');
        } else {
          setPlace(loadedPlace);
          setDishes(loadedDishes);
          setError(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải chi tiết quán');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [placeId]);

  const handleToggleFavorite = async () => {
    if (!place) return;
    const nextFav = await placeRepository.toggleFavorite(place.id);
    setPlace((prev) => (prev ? { ...prev, is_favorite: nextFav } : prev));
    await onDataChanged();
  };

  const handleDeletePlace = async () => {
    if (!place) return;
    setDeletingPlace(true);
    try {
      const removedPaths = await placeRepository.delete(place.id);
      await imageService.deleteImages(removedPaths);
      await onDeleted();
      onNotify('Đã xóa quán', 'success');
      onBack();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa quán', 'error');
    } finally {
      setDeletingPlace(false);
      setConfirmDeletePlace(false);
    }
  };

  const handleDeleteDish = async () => {
    if (!dishPendingDelete) return;
    setDeletingDish(true);
    try {
      const removedPaths = await dishRepository.delete(dishPendingDelete.id);
      await imageService.deleteImages(removedPaths);
      setDishes((prev) => prev.filter((d) => d.id !== dishPendingDelete.id));
      await onDataChanged();
      onNotify(`Đã xóa món "${dishPendingDelete.name}"`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa món', 'error');
    } finally {
      setDeletingDish(false);
      setDishPendingDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Chi tiết quán" onBack={onBack} />
        <LoadingView />
      </div>
    );
  }

  if (error || !place) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Chi tiết quán" onBack={onBack} />
        <ErrorView message={error ?? 'Không tìm thấy quán'} onRetry={loadDetails} />
      </div>
    );
  }

  const allPhotos: string[] = [];
  if (place.cover_photo_path) allPhotos.push(place.cover_photo_path);
  for (const p of place.photos) {
    if (p.file_path && !allPhotos.includes(p.file_path)) {
      allPhotos.push(p.file_path);
    }
  }

  const lightboxSlides: LightboxSlide[] = allPhotos.map((src) => ({
    src,
    title: place.name,
    subtitle: place.address ?? undefined,
  }));

  return (
    <div className="sub-screen">
      <SubScreenHeader
        title={place.name}
        subtitle={`${dishes.length} món · ${allPhotos.length} ảnh`}
        onBack={onBack}
        actions={
          <>
            <button
              type="button"
              className={`icon-btn ${place.is_favorite ? 'fav-active' : ''}`}
              onClick={handleToggleFavorite}
              aria-label="Yêu thích"
            >
              <Heart size={19} fill={place.is_favorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEditPlace(place.id)}
              aria-label="Chỉnh sửa quán"
            >
              <Pencil size={18} />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => setConfirmDeletePlace(true)}
              aria-label="Xóa quán"
            >
              <Trash2 size={18} />
            </button>
          </>
        }
      />

      <div className="detail-scroll">
        {/* Hero Image */}
        <div
          className="detail-hero"
          onClick={() => {
            if (allPhotos.length > 0) setLightboxIndex(0);
          }}
        >
          <AppImage
            src={allPhotos[0]}
            alt={place.name}
            className="detail-hero-img"
            fallback={
              <div className="detail-hero-fallback">
                <Utensils size={38} />
              </div>
            }
          />
          {allPhotos.length > 1 && (
            <span className="photo-count-pill">{allPhotos.length} ảnh</span>
          )}
        </div>

        {/* Album strip */}
        {allPhotos.length > 1 && (
          <div className="album-strip">
            {allPhotos.map((path, idx) => (
              <button
                key={path}
                type="button"
                className="album-strip-item"
                onClick={() => setLightboxIndex(idx)}
              >
                <AppImage src={path} alt={`${place.name} ${idx + 1}`} className="album-strip-img" />
              </button>
            ))}
          </div>
        )}

        {/* Info Card */}
        <section className="detail-card">
          <div className="detail-title-row">
            <h2>{place.name}</h2>
            {place.average_rating !== null && (
              <div className="rating-pill">
                <span>★</span>
                <strong>{place.average_rating.toFixed(1)}</strong>
              </div>
            )}
          </div>

          {place.categories.length > 0 && (
            <div className="detail-cats">
              {place.categories.map((cat) => (
                <span key={cat.id} className="cat-badge">
                  {cat.icon} {cat.name}
                </span>
              ))}
            </div>
          )}

          <div className="detail-meta-list">
            <div className="detail-meta-item">
              <MapPin size={16} />
              <span>{place.address || 'Chưa cập nhật địa chỉ'}</span>
            </div>
            {place.phone && (
              <a className="detail-meta-item link" href={`tel:${place.phone}`}>
                <Phone size={16} />
                <span>{place.phone}</span>
              </a>
            )}
            <div className="detail-meta-item muted">
              <Calendar size={15} />
              <span>Cập nhật: {formatDateTimeVi(place.updated_at)}</span>
            </div>
          </div>

          {place.notes && (
            <div className="detail-notes">
              <p>{place.notes}</p>
            </div>
          )}

          <div className="detail-cta-row">
            <button
              type="button"
              className="btn-secondary flex-1"
              onClick={() => mapsService.openInGoogleMaps(place)}
              disabled={!place.address && (place.latitude === null || place.longitude === null)}
            >
              <Navigation size={17} />
              <span>Tới quán</span>
            </button>
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => onAddDish(place.id)}
            >
              <Plus size={17} />
              <span>Thêm món</span>
            </button>
          </div>
        </section>

        {/* Dishes Section (Single Add button kept in middle CTA row above) */}
        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Món ăn &amp; Đồ uống ({dishes.length})</h2>
            </div>
          </div>

          {dishes.length === 0 ? (
            <EmptyView
              icon={<Utensils size={26} />}
              title="Chưa có món nào"
            />
          ) : (
            <div className="dish-list">
              {dishes.map((dish) => {
                const thumb = dish.photos[0]?.file_path;
                return (
                  <article
                    key={dish.id}
                    className="dish-card"
                    onClick={() => onOpenDish(dish.id)}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="dish-thumb">
                      <AppImage
                        src={thumb}
                        alt={dish.name}
                        className="dish-thumb-img"
                        fallback={
                          <div className="dish-thumb-fallback">
                            <Utensils size={22} />
                          </div>
                        }
                      />
                    </div>
                    <div className="dish-info">
                      <h3>{dish.name}</h3>
                      <div className="dish-sub-row">
                        <StarRating value={dish.rating} readonly size={13} />
                        {dish.price !== null && (
                          <span className="dish-price">{formatVnd(dish.price)}</span>
                        )}
                      </div>
                      {dish.notes && <p className="dish-note-line">{dish.notes}</p>}
                    </div>
                    <div className="dish-actions">
                      <button
                        type="button"
                        className="mini-icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditDish(dish.id);
                        }}
                        aria-label="Sửa món"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="mini-icon-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDishPendingDelete(dish);
                        }}
                        aria-label="Xóa món"
                      >
                        <Trash2 size={14} />
                      </button>
                      <ChevronRight size={17} className="place-arrow" />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        isOpen={confirmDeletePlace}
        title="Xóa quán này?"
        message={`Quán "${place.name}" cùng toàn bộ ${dishes.length} món và hình ảnh liên quan sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa quán"
        destructive
        isBusy={deletingPlace}
        onConfirm={handleDeletePlace}
        onCancel={() => setConfirmDeletePlace(false)}
      />

      <ConfirmDialog
        isOpen={dishPendingDelete !== null}
        title="Xóa món ăn?"
        message={`Bạn có chắc muốn xóa "${dishPendingDelete?.name ?? ''}"?`}
        confirmLabel="Xóa món"
        destructive
        isBusy={deletingDish}
        onConfirm={handleDeleteDish}
        onCancel={() => setDishPendingDelete(null)}
      />

      <Lightbox
        slides={lightboxSlides}
        initialIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
