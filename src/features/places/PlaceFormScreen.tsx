import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Heart,
  ImagePlus,
  MapPin,
  Phone,
  Trash2,
} from 'lucide-react';
import { placeRepository } from '../../database/repositories/placeRepository';
import { imageService } from '../../services/imageService';
import { locationService, type Coordinates } from '../../services/locationService';
import { mapsService } from '../../services/mapsService';
import type { Category } from '../../types';
import type { ThemeMode } from '../../utils/constants';
import { AppImage } from '../../components/common/AppImage';
import { LoadingView } from '../../components/common/StateViews';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';
import { InteractiveMapPicker } from '../../components/ui/InteractiveMapPicker';
import { PhotoSourceSheet } from '../../components/ui/PhotoSourceSheet';

interface PlaceFormScreenProps {
  placeId?: number;
  theme: ThemeMode;
  categories: Category[];
  onBack: () => void;
  onSaved: (savedPlaceId: number, isEdit: boolean) => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function PlaceFormScreen({
  placeId,
  theme,
  categories,
  onBack,
  onSaved,
  onNotify,
}: PlaceFormScreenProps) {
  const isEdit = typeof placeId === 'number';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [googlePlaceId, setGooglePlaceId] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [coverPhotoPath, setCoverPhotoPath] = useState<string | null>(null);
  const [extraPhotoPaths, setExtraPhotoPaths] = useState<string[]>([]);

  const [photoSheetMode, setPhotoSheetMode] = useState<'cover' | 'album' | null>(null);

  // Maps + Device GPS
  const [locating, setLocating] = useState(false);
  const [deviceCoords, setDeviceCoords] = useState<Coordinates | null>(null);

  const newlyCapturedRef = useRef<string[]>([]);

  // Load existing place if editing
  useEffect(() => {
    if (!isEdit || !placeId) return;
    let active = true;

    placeRepository
      .getById(placeId)
      .then((place) => {
        if (!active) return;
        if (!place) {
          onNotify('Không tìm thấy địa điểm cần sửa', 'error');
          onBack();
          return;
        }
        setName(place.name);
        setAddress(place.address ?? '');
        setLatitude(place.latitude);
        setLongitude(place.longitude);
        setGooglePlaceId(place.place_id);
        setPhone(place.phone ?? '');
        setNotes(place.notes ?? '');
        setIsFavorite(place.is_favorite);
        setSelectedCategoryIds(place.categories.map((c) => c.id));
        setCoverPhotoPath(place.cover_photo_path);
        setExtraPhotoPaths(
          place.photos
            .filter((p) => p.file_path !== place.cover_photo_path)
            .map((p) => p.file_path)
        );
      })
      .catch(() => {
        if (active) {
          onNotify('Lỗi khi tải thông tin quán', 'error');
          onBack();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isEdit, placeId, onBack, onNotify]);

  // Request device location on open to center the map around the user
  useEffect(() => {
    let active = true;
    locationService.requestAndGetCurrentPosition().then((res) => {
      if (!active || !res.coords) return;
      setDeviceCoords(res.coords);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleMapSelect = async (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    const resolvedAddress = await mapsService.reverseGeocode(lat, lng);
    if (resolvedAddress) {
      setAddress(resolvedAddress);
    }
  };

  const handleLocateMe = async () => {
    setLocating(true);
    const res = await locationService.requestAndGetCurrentPosition();
    if (!res.coords) {
      setLocating(false);
      onNotify(res.error ?? 'Không thể lấy vị trí hiện tại', 'error');
      return;
    }

    setDeviceCoords(res.coords);
    setLatitude(res.coords.latitude);
    setLongitude(res.coords.longitude);
    const resolvedAddress = await mapsService.reverseGeocode(
      res.coords.latitude,
      res.coords.longitude
    );
    setLocating(false);
    if (resolvedAddress) {
      setAddress(resolvedAddress);
      onNotify('Đã cập nhật vị trí và địa chỉ', 'success');
    } else {
      onNotify('Đã ghim vị trí hiện tại. Bạn có thể nhập địa chỉ thủ công.', 'info');
    }
  };

  const toggleCategory = (catId: number) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handlePhotosAdded = (paths: string[]) => {
    newlyCapturedRef.current.push(...paths);
    if (photoSheetMode === 'cover') {
      const nextCover = paths[0];
      if (nextCover) {
        if (coverPhotoPath && coverPhotoPath !== nextCover) {
          setExtraPhotoPaths((prev) =>
            prev.includes(coverPhotoPath) ? prev : [...prev, coverPhotoPath]
          );
        }
        setCoverPhotoPath(nextCover);
      }
      if (paths.length > 1) {
        setExtraPhotoPaths((prev) => [...prev, ...paths.slice(1)]);
      }
    } else {
      if (!coverPhotoPath && paths[0]) {
        setCoverPhotoPath(paths[0]);
        if (paths.length > 1) {
          setExtraPhotoPaths((prev) => [...prev, ...paths.slice(1)]);
        }
      } else {
        setExtraPhotoPaths((prev) => [...prev, ...paths]);
      }
    }
  };

  const handleCancel = async () => {
    if (newlyCapturedRef.current.length > 0) {
      await imageService.deleteImages(newlyCapturedRef.current);
    }
    onBack();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setNameError('Vui lòng nhập tên quán.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        address: address.trim(),
        latitude,
        longitude,
        place_id: googlePlaceId,
        phone: phone.trim(),
        cover_photo_path: coverPhotoPath,
        extra_photo_paths: extraPhotoPaths,
        notes: notes.trim(),
        is_favorite: isFavorite,
        category_ids: selectedCategoryIds,
      };

      if (isEdit && placeId) {
        const removedPaths = await placeRepository.update(placeId, payload);
        await imageService.deleteImages(removedPaths);
        newlyCapturedRef.current = [];
        onSaved(placeId, true);
      } else {
        const createdId = await placeRepository.create(payload);
        newlyCapturedRef.current = [];
        onSaved(createdId, false);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể lưu thông tin quán', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="sub-screen">
        <SubScreenHeader title="Chỉnh sửa quán" onBack={onBack} />
        <LoadingView />
      </div>
    );
  }

  const mapPosition =
    latitude !== null && longitude !== null
      ? { latitude, longitude }
      : deviceCoords;

  return (
    <div className="sub-screen">
      <SubScreenHeader
        title={isEdit ? 'Chỉnh sửa quán' : 'Thêm quán mới'}
        onBack={handleCancel}
        actions={
          <button
            type="button"
            className={`icon-btn ${isFavorite ? 'fav-active' : ''}`}
            onClick={() => setIsFavorite((v) => !v)}
            aria-label="Đánh dấu yêu thích"
          >
            <Heart size={20} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        }
      />

      <form className="form-scroll" onSubmit={handleSubmit} noValidate>
        {/* Cover Photo */}
        <section className="form-section">
          <label className="field-label">Ảnh đại diện quán</label>
          <div className="cover-picker-card">
            {coverPhotoPath ? (
              <>
                <AppImage
                  src={coverPhotoPath}
                  alt="Ảnh đại diện quán"
                  className="cover-preview-img"
                />
                <div className="cover-overlay-actions">
                  <button
                    type="button"
                    className="pill-action"
                    onClick={() => setPhotoSheetMode('cover')}
                  >
                    <Camera size={15} />
                    <span>Đổi ảnh</span>
                  </button>
                  <button
                    type="button"
                    className="pill-action danger"
                    onClick={() => setCoverPhotoPath(null)}
                    aria-label="Xóa ảnh đại diện"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="cover-empty-btn"
                onClick={() => setPhotoSheetMode('cover')}
              >
                <div className="cover-empty-icon">
                  <Camera size={24} />
                </div>
                <strong>Chọn hoặc chụp ảnh</strong>
              </button>
            )}
          </div>
        </section>

        {/* Name */}
        <section className="form-section">
          <label className="field-label" htmlFor="place-name">
            Tên quán <span className="req">*</span>
          </label>
          <input
            id="place-name"
            type="text"
            className={`field-input ${nameError ? 'has-error' : ''}`}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            placeholder="Nhập tên quán"
          />
          {nameError && <p className="field-error">{nameError}</p>}
        </section>

        {/* Multi-select Categories */}
        <section className="form-section">
          <div className="field-label-row">
            <label className="field-label">Danh mục</label>
            {selectedCategoryIds.length > 0 && (
              <span className="field-hint-count">Đã chọn {selectedCategoryIds.length}</span>
            )}
          </div>
          <div className="multi-cat-grid">
            {categories.map((cat) => {
              const selected = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-chip ${selected ? 'selected' : ''}`}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  {selected && <Check size={13} />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Chọn vị trí trên bản đồ (Auto-fill Địa chỉ) */}
        <section className="form-section">
          <label className="field-label">Vị trí trên bản đồ</label>

          <div className="quick-map-card">
            <InteractiveMapPicker
              theme={theme}
              selectedPosition={mapPosition}
              height={210}
              locating={locating}
              onSelectPosition={handleMapSelect}
              onRequestMyLocation={handleLocateMe}
            />
          </div>

          <label className="field-label mt-14" htmlFor="place-address">
            Địa chỉ
          </label>
          <div className="inline-input-wrap">
            <MapPin size={17} className="inline-input-icon" />
            <input
              id="place-address"
              type="text"
              className="field-input with-icon"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Địa chỉ quán"
            />
          </div>
        </section>

        {/* Phone */}
        <section className="form-section">
          <label className="field-label" htmlFor="place-phone">
            Số điện thoại
          </label>
          <div className="inline-input-wrap">
            <Phone size={17} className="inline-input-icon" />
            <input
              id="place-phone"
              type="tel"
              className="field-input with-icon"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại"
            />
          </div>
        </section>

        {/* Album Photos */}
        <section className="form-section">
          <div className="field-label-row">
            <label className="field-label">Album ảnh</label>
            {extraPhotoPaths.length > 0 && (
              <span className="field-hint-count">{extraPhotoPaths.length} ảnh</span>
            )}
          </div>
          <div className="album-grid">
            {extraPhotoPaths.map((path) => (
              <div key={path} className="album-tile">
                <AppImage src={path} alt="Ảnh quán" className="album-tile-img" />
                <button
                  type="button"
                  className="album-remove-btn"
                  onClick={() =>
                    setExtraPhotoPaths((prev) => prev.filter((item) => item !== path))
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
              onClick={() => setPhotoSheetMode('album')}
            >
              <ImagePlus size={22} />
              <span>Thêm ảnh</span>
            </button>
          </div>
        </section>

        {/* Notes */}
        <section className="form-section">
          <label className="field-label" htmlFor="place-notes">
            Ghi chú
          </label>
          <textarea
            id="place-notes"
            className="field-textarea"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ghi chú"
          />
        </section>

        <div className="form-sticky-footer">
          <button type="submit" className="btn-primary full" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Cập nhật quán' : 'Lưu quán mới'}
          </button>
        </div>
      </form>

      <PhotoSourceSheet
        isOpen={photoSheetMode !== null}
        prefix="place"
        allowMultiple={photoSheetMode === 'album'}
        title={photoSheetMode === 'cover' ? 'Ảnh đại diện quán' : 'Thêm ảnh quán'}
        onClose={() => setPhotoSheetMode(null)}
        onPhotosAdded={handlePhotosAdded}
        onError={(msg) => onNotify(msg, 'error')}
      />
    </div>
  );
}
