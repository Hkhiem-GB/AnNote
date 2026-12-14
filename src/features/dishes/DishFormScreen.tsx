import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, MapPin, Plus, Search, Store, Trash2 } from 'lucide-react';
import { dishRepository } from '../../database/repositories/dishRepository';
import { placeRepository } from '../../database/repositories/placeRepository';
import { imageService } from '../../services/imageService';
import type { Place } from '../../types';
import { formatVnd } from '../../utils/format';
import { AppImage } from '../../components/common/AppImage';
import { StarRating } from '../../components/common/StarRating';
import { EmptyView, LoadingView } from '../../components/common/StateViews';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';
import { PhotoSourceSheet } from '../../components/ui/PhotoSourceSheet';

interface DishFormScreenProps {
  dishId?: number;
  initialPlaceId?: number;
  onBack: () => void;
  onCreatePlaceFirst: () => void;
  onSaved: (dishId: number, placeId: number, isEdit: boolean) => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function DishFormScreen({
  dishId,
  initialPlaceId,
  onBack,
  onCreatePlaceFirst,
  onSaved,
  onNotify,
}: DishFormScreenProps) {
  const isEdit = typeof dishId === 'number';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(
    initialPlaceId ?? null
  );
  const [placeSearch, setPlaceSearch] = useState('');
  const [showPlacePicker, setShowPlacePicker] = useState(!initialPlaceId && !isEdit);

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  const newlyCapturedRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const allPlaces = await placeRepository.list();
        if (!active) return;
        setPlaces(allPlaces);

        if (isEdit && dishId) {
          const dish = await dishRepository.getById(dishId);
          if (!active) return;
          if (!dish) {
            onNotify('Không tìm thấy món ăn', 'error');
            onBack();
            return;
          }
          setSelectedPlaceId(dish.place_id);
          setShowPlacePicker(false);
          setName(dish.name);
          setPriceText(dish.price !== null ? String(dish.price) : '');
          setRating(dish.rating);
          setNotes(dish.notes ?? '');
          setPhotoPaths(dish.photos.map((p) => p.file_path));
        } else if (initialPlaceId) {
          setSelectedPlaceId(initialPlaceId);
          setShowPlacePicker(false);
        }
      } catch {
        if (active) {
          onNotify('Không thể tải dữ liệu món ăn', 'error');
          onBack();
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isEdit, dishId, initialPlaceId, onBack, onNotify]);

  const handleCancel = async () => {
    if (newlyCapturedRef.current.length > 0) {
      await imageService.deleteImages(newlyCapturedRef.current);
    }
    onBack();
  };

  const handlePhotosAdded = (paths: string[]) => {
    newlyCapturedRef.current.push(...paths);
    setPhotoPaths((prev) => Array.from(new Set([...prev, ...paths])));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPlaceId) {
      onNotify('Vui lòng chọn quán trước khi lưu món.', 'error');
      setShowPlacePicker(true);
      return;
    }

    if (!name.trim()) {
      setNameError('Vui lòng nhập tên món.');
      return;
    }

    const cleanedPrice = priceText.replace(/[^\d]/g, '');
    const parsedPrice = cleanedPrice ? Number(cleanedPrice) : null;

    setSaving(true);
    try {
      const payload = {
        place_id: selectedPlaceId,
        name: name.trim(),
        price: parsedPrice,
        rating,
        notes: notes.trim(),
        photo_paths: photoPaths,
      };

      if (isEdit && dishId) {
        const removed = await dishRepository.update(dishId, payload);
        await imageService.deleteImages(removed);
        newlyCapturedRef.current = [];
        onSaved(dishId, selectedPlaceId, true);
      } else {
        const createdId = await dishRepository.create(payload);
        newlyCapturedRef.current = [];
        onSaved(createdId, selectedPlaceId, false);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể lưu món ăn', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title={isEdit ? 'Chỉnh sửa món' : 'Thêm món ăn'} onBack={onBack} />
        <LoadingView />
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Thêm món ăn / đồ uống" onBack={onBack} />
        <div className="detail-scroll">
          <EmptyView
            icon={<Store size={28} />}
            title="Chưa có quán nào"
            action={
              <button type="button" className="btn-primary" onClick={onCreatePlaceFirst}>
                <Plus size={17} />
                <span>Thêm quán mới</span>
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) ?? null;
  const filteredPlaces = places.filter((p) => {
    const q = placeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.address ?? '').toLowerCase().includes(q)
    );
  });

  const numericPreview = priceText.replace(/[^\d]/g, '');

  return (
    <div className="sub-screen">
      <SubScreenHeader
        title={isEdit ? 'Chỉnh sửa món' : 'Thêm món ăn / đồ uống'}
        onBack={handleCancel}
      />

      <form className="form-scroll" onSubmit={handleSubmit} noValidate>
        {/* Place Selector */}
        <section className="form-section">
          <div className="field-label-row">
            <label className="field-label">
              Quán <span className="req">*</span>
            </label>
            {selectedPlace && (
              <button
                type="button"
                className="text-button"
                onClick={() => setShowPlacePicker((v) => !v)}
              >
                {showPlacePicker ? 'Thu gọn' : 'Đổi quán'}
              </button>
            )}
          </div>

          {selectedPlace && !showPlacePicker ? (
            <button
              type="button"
              className="selected-place-pill"
              onClick={() => setShowPlacePicker(true)}
            >
              <Store size={18} />
              <div>
                <strong>{selectedPlace.name}</strong>
                <span>{selectedPlace.address || 'Chưa có địa chỉ'}</span>
              </div>
              <Check size={17} className="accent-text" />
            </button>
          ) : (
            <div className="place-picker-box">
              <div className="inline-input-wrap">
                <Search size={16} className="inline-input-icon" />
                <input
                  type="search"
                  className="field-input with-icon"
                  value={placeSearch}
                  onChange={(e) => setPlaceSearch(e.target.value)}
                  placeholder="Tìm quán"
                />
              </div>
              <div className="place-picker-list">
                {filteredPlaces.map((place) => {
                  const chosen = place.id === selectedPlaceId;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      className={`place-picker-item ${chosen ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedPlaceId(place.id);
                        setShowPlacePicker(false);
                      }}
                    >
                      <MapPin size={15} />
                      <div>
                        <strong>{place.name}</strong>
                        <span>{place.address || 'Chưa có địa chỉ'}</span>
                      </div>
                      {chosen && <Check size={16} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 1. Dish Photos */}
        <section className="form-section">
          <div className="field-label-row">
            <label className="field-label">Ảnh món</label>
            {photoPaths.length > 0 && (
              <span className="field-hint-count">{photoPaths.length} ảnh</span>
            )}
          </div>
          <div className="album-grid">
            {photoPaths.map((path) => (
              <div key={path} className="album-tile">
                <AppImage src={path} alt="Ảnh món" className="album-tile-img" />
                <button
                  type="button"
                  className="album-remove-btn"
                  onClick={() =>
                    setPhotoPaths((prev) => prev.filter((item) => item !== path))
                  }
                  aria-label="Xóa ảnh"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="album-add-tile"
              onClick={() => setPhotoSheetOpen(true)}
            >
              <ImagePlus size={22} />
              <span>Thêm ảnh</span>
            </button>
          </div>
        </section>

        {/* 2. Dish Name (Required) */}
        <section className="form-section">
          <label className="field-label" htmlFor="dish-name">
            Tên món <span className="req">*</span>
          </label>
          <input
            id="dish-name"
            type="text"
            className={`field-input ${nameError ? 'has-error' : ''}`}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="Nhập tên món"
          />
          {nameError && <p className="field-error">{nameError}</p>}
        </section>

        {/* 3. Price */}
        <section className="form-section">
          <div className="field-label-row">
            <label className="field-label" htmlFor="dish-price">
              Giá tiền (VNĐ)
            </label>
            {numericPreview && (
              <span className="field-hint-count">{formatVnd(Number(numericPreview))}</span>
            )}
          </div>
          <input
            id="dish-price"
            type="text"
            inputMode="numeric"
            className="field-input"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="Giá tiền"
          />
        </section>

        {/* 4. Star Rating (Default 0 stars) */}
        <section className="form-section">
          <label className="field-label">
            Đánh giá ({rating > 0 ? `${rating}/5 sao` : '0/5 sao'})
          </label>
          <div className="rating-box">
            <StarRating value={rating} onChange={setRating} size={28} />
          </div>
        </section>

        {/* 5. Notes */}
        <section className="form-section">
          <label className="field-label" htmlFor="dish-notes">
            Ghi chú
          </label>
          <textarea
            id="dish-notes"
            className="field-textarea"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ghi chú"
          />
        </section>

        {/* 6. Save Dish */}
        <div className="form-sticky-footer">
          <button type="submit" className="btn-primary full" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Cập nhật món ăn' : 'Lưu món ăn'}
          </button>
        </div>
      </form>

      <PhotoSourceSheet
        isOpen={photoSheetOpen}
        prefix="dish"
        allowMultiple
        title="Thêm ảnh món ăn"
        onClose={() => setPhotoSheetOpen(false)}
        onPhotosAdded={handlePhotosAdded}
        onError={(msg) => onNotify(msg, 'error')}
      />
    </div>
  );
}
