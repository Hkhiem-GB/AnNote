import { useEffect, useState } from 'react';
import { ChevronRight, Compass, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { motion } from 'motion/react';
import { placeRepository } from '../../database/repositories/placeRepository';
import { locationService } from '../../services/locationService';
import { mapsService } from '../../services/mapsService';
import type { Place } from '../../types';
import type { ThemeMode } from '../../utils/constants';
import { AppImage } from '../../components/common/AppImage';
import { EmptyView, LoadingView } from '../../components/common/StateViews';
import { InteractiveMapPicker } from '../../components/ui/InteractiveMapPicker';

interface MapScreenProps {
  theme: ThemeMode;
  refreshSignal: number;
  onOpenPlace: (placeId: number) => void;
  onEditPlace: (placeId: number) => void;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function MapScreen({
  theme,
  refreshSignal,
  onOpenPlace,
  onEditPlace,
  onNotify,
}: MapScreenProps) {
  const [mappedPlaces, setMappedPlaces] = useState<Place[]>([]);
  const [unmappedPlaces, setUnmappedPlaces] = useState<Place[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [userPosition, setUserPosition] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    placeRepository
      .list()
      .then((all) => {
        if (!active) return;
        const withCoords = all.filter(
          (p) => p.latitude !== null && p.longitude !== null
        );
        const withoutCoords = all.filter(
          (p) => p.latitude === null || p.longitude === null
        );
        setMappedPlaces(withCoords);
        setUnmappedPlaces(withoutCoords);
        setSelectedId((prev) =>
          prev && withCoords.some((p) => p.id === prev)
            ? prev
            : withCoords[0]?.id ?? null
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshSignal]);

  useEffect(() => {
    let active = true;
    locationService.requestAndGetCurrentPosition().then((res) => {
      if (active && res.coords) {
        setUserPosition(res.coords);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleLocateMe = async () => {
    setLocating(true);
    const res = await locationService.requestAndGetCurrentPosition();
    setLocating(false);
    if (!res.coords) {
      onNotify(res.error ?? 'Không thể lấy vị trí hiện tại', 'error');
      return;
    }
    setUserPosition(res.coords);
    onNotify('Đã cập nhật vị trí của bạn', 'success');
  };

  const selectedPlace = mappedPlaces.find((p) => p.id === selectedId) ?? mappedPlaces[0] ?? null;
  const markers = mappedPlaces.map((p) => ({
    id: p.id,
    label: p.name,
    latitude: Number(p.latitude),
    longitude: Number(p.longitude),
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
          <h1>Bản đồ</h1>
        </div>
        <span className="count-pill">{mappedPlaces.length} điểm</span>
      </header>

      {loading ? (
        <LoadingView />
      ) : mappedPlaces.length === 0 ? (
        <EmptyView
          icon={<Compass size={30} />}
          title="Chưa có quán nào có vị trí trên bản đồ"
        />
      ) : (
        <>
          <div className="map-preview-card">
            <InteractiveMapPicker
              theme={theme}
              selectedPosition={userPosition}
              markers={markers}
              activeMarkerId={selectedPlace?.id ?? null}
              height={230}
              locating={locating}
              onSelectMarker={(id) => setSelectedId(id)}
              onRequestMyLocation={handleLocateMe}
            />

            {selectedPlace && (
              <div className="map-selected-bar">
                <div className="map-selected-info">
                  <strong>{selectedPlace.name}</strong>
                  <span>{selectedPlace.address || 'Chưa có địa chỉ'}</span>
                </div>
                <div className="map-selected-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => onOpenPlace(selectedPlace.id)}
                  >
                    Chi tiết
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => mapsService.openInGoogleMaps(selectedPlace)}
                  >
                    <Navigation size={14} />
                    <span>Chỉ đường</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <section className="section-block">
            <div className="section-heading">
              <div>
                <h2>Điểm đã lưu</h2>
              </div>
            </div>

            <div className="map-marker-list">
              {mappedPlaces.map((place, idx) => {
                const isSelected = place.id === selectedPlace?.id;
                return (
                  <article
                    key={place.id}
                    className={`map-marker-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedId(place.id)}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="marker-pin-num">{idx + 1}</div>
                    <div className="map-marker-thumb">
                      <AppImage
                        src={place.cover_photo_path}
                        alt={place.name}
                        className="map-marker-img"
                        fallback={<MapPin size={18} />}
                      />
                    </div>
                    <div className="map-marker-info">
                      <strong>{place.name}</strong>
                      <span>{place.address || 'Đã ghim vị trí'}</span>
                    </div>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        mapsService.openInGoogleMaps(place);
                      }}
                      aria-label={`Chỉ đường tới ${place.name}`}
                    >
                      <ExternalLink size={15} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPlace(place.id);
                      }}
                      aria-label={`Mở chi tiết ${place.name}`}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {unmappedPlaces.length > 0 && (
        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Chưa có vị trí ({unmappedPlaces.length})</h2>
            </div>
          </div>
          <div className="unmapped-list">
            {unmappedPlaces.map((place) => (
              <div key={place.id} className="unmapped-row">
                <div>
                  <strong>{place.name}</strong>
                  <span>{place.address || 'Chưa có địa chỉ'}</span>
                </div>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onEditPlace(place.id)}
                >
                  Chọn vị trí <ChevronRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
