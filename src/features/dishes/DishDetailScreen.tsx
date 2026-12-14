import { useCallback, useEffect, useState } from 'react';
import { Calendar, ChevronRight, Pencil, Store, Trash2, Utensils } from 'lucide-react';
import { dishRepository } from '../../database/repositories/dishRepository';
import { imageService } from '../../services/imageService';
import type { Dish } from '../../types';
import { formatDateTimeVi, formatVnd } from '../../utils/format';
import { AppImage } from '../../components/common/AppImage';
import { StarRating } from '../../components/common/StarRating';
import { ErrorView, LoadingView } from '../../components/common/StateViews';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Lightbox, type LightboxSlide } from '../../components/ui/Lightbox';

interface DishDetailScreenProps {
  dishId: number;
  onBack: () => void;
  onEditDish: (dishId: number) => void;
  onOpenPlace: (placeId: number) => void;
  onDeleted: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function DishDetailScreen({
  dishId,
  onBack,
  onEditDish,
  onOpenPlace,
  onDeleted,
  onNotify,
}: DishDetailScreenProps) {
  const [dish, setDish] = useState<Dish | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadDish = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await dishRepository.getById(dishId);
      if (!found) {
        setError('Không tìm thấy món ăn này.');
      } else {
        setDish(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải chi tiết món');
    } finally {
      setLoading(false);
    }
  }, [dishId]);

  useEffect(() => {
    let active = true;
    dishRepository
      .getById(dishId)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setError('Không tìm thấy món ăn này.');
        } else {
          setDish(found);
          setError(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Lỗi tải chi tiết món');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dishId]);

  const handleDelete = async () => {
    if (!dish) return;
    setDeleting(true);
    try {
      const removedPaths = await dishRepository.delete(dish.id);
      await imageService.deleteImages(removedPaths);
      await onDeleted();
      onNotify(`Đã xóa món "${dish.name}"`, 'success');
      onBack();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa món', 'error');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Chi tiết món" onBack={onBack} />
        <LoadingView />
      </div>
    );
  }

  if (error || !dish) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Chi tiết món" onBack={onBack} />
        <ErrorView message={error ?? 'Không tìm thấy món'} onRetry={loadDish} />
      </div>
    );
  }

  const slides: LightboxSlide[] = dish.photos.map((p) => ({
    src: p.file_path,
    title: dish.name,
    subtitle: dish.place_name,
  }));

  return (
    <div className="sub-screen">
      <SubScreenHeader
        title={dish.name}
        subtitle={dish.place_name}
        onBack={onBack}
        actions={
          <>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEditDish(dish.id)}
              aria-label="Chỉnh sửa món"
            >
              <Pencil size={18} />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => setConfirmDelete(true)}
              aria-label="Xóa món"
            >
              <Trash2 size={18} />
            </button>
          </>
        }
      />

      <div className="detail-scroll">
        <div
          className="detail-hero"
          onClick={() => {
            if (dish.photos.length > 0) setLightboxIndex(0);
          }}
        >
          <AppImage
            src={dish.photos[0]?.file_path}
            alt={dish.name}
            className="detail-hero-img"
            fallback={
              <div className="detail-hero-fallback">
                <Utensils size={40} />
                <span>Chưa có ảnh món</span>
              </div>
            }
          />
          {dish.photos.length > 1 && (
            <span className="photo-count-pill">{dish.photos.length} ảnh</span>
          )}
        </div>

        {dish.photos.length > 1 && (
          <div className="album-strip">
            {dish.photos.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className="album-strip-item"
                onClick={() => setLightboxIndex(idx)}
              >
                <AppImage src={p.file_path} alt={`${dish.name} ${idx + 1}`} className="album-strip-img" />
              </button>
            ))}
          </div>
        )}

        <section className="detail-card">
          <div className="detail-title-row">
            <h2>{dish.name}</h2>
            {dish.price !== null && (
              <span className="dish-price-large">{formatVnd(dish.price)}</span>
            )}
          </div>

          <div className="dish-detail-rating-row">
            <StarRating value={dish.rating} readonly size={20} />
            <span>{dish.rating}/5 sao</span>
          </div>

          <button
            type="button"
            className="parent-place-link"
            onClick={() => onOpenPlace(dish.place_id)}
          >
            <Store size={17} />
            <span>{dish.place_name || 'Xem quán gốc'}</span>
            <ChevronRight size={17} />
          </button>

          {dish.notes && (
            <div className="detail-notes">
              <span className="eyebrow">CẢM NHẬN &amp; GHI CHÚ</span>
              <p>{dish.notes}</p>
            </div>
          )}

          <div className="detail-meta-list">
            <div className="detail-meta-item muted">
              <Calendar size={15} />
              <span>Ngày thêm: {formatDateTimeVi(dish.created_at)}</span>
            </div>
            <div className="detail-meta-item muted">
              <Calendar size={15} />
              <span>Cập nhật: {formatDateTimeVi(dish.updated_at)}</span>
            </div>
          </div>
        </section>
      </div>

      <ConfirmDialog
        isOpen={confirmDelete}
        title="Xóa món ăn?"
        message={`Bạn có chắc muốn xóa "${dish.name}" và các ảnh của món này?`}
        confirmLabel="Xóa món"
        destructive
        isBusy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />

      <Lightbox
        slides={slides}
        initialIndex={lightboxIndex ?? 0}
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
