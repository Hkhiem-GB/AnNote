import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers, Loader2, Minus, Plus } from 'lucide-react';
import type { ThemeMode } from '../../utils/constants';

export interface MapPinItem {
  id: number;
  label: string;
  latitude: number;
  longitude: number;
}

type MapStyleMode = 'satellite' | 'street';

interface InteractiveMapPickerProps {
  theme: ThemeMode;
  selectedPosition: { latitude: number; longitude: number } | null;
  markers?: MapPinItem[];
  activeMarkerId?: number | null;
  height?: number;
  locating?: boolean;
  onSelectPosition?: (latitude: number, longitude: number) => void;
  onSelectMarker?: (markerId: number) => void;
  onRequestMyLocation?: () => void;
}

const DEFAULT_CENTER: [number, number] = [21.0285, 105.8542];

const GOOGLE_HYBRID_URL = 'https://mt{s}.google.com/vt/lyrs=y&hl=vi&x={x}&y={y}&z={z}';
const GOOGLE_STREET_URL = 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&x={x}&y={y}&z={z}';
const GOOGLE_SUBDOMAINS = ['0', '1', '2', '3'];

const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_LABELS_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const OSM_STREET_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function createPinIcon(active: boolean, numberLabel?: number): L.DivIcon {
  const size = active ? 32 : 26;
  const bg = active ? '#E61C39' : '#2E2B2B';
  const border = active ? '#FFFFFF' : '#F5F1EC';
  const content =
    typeof numberLabel === 'number'
      ? `<span style="font-size:11px;font-weight:800;color:#fff;">${numberLabel}</span>`
      : `<span style="width:8px;height:8px;border-radius:999px;background:#fff;display:block;"></span>`;

  return L.divIcon({
    className: 'annote-map-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${bg};border:2.5px solid ${border};box-shadow:0 4px 12px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;">${content}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function InteractiveMapPicker({
  theme,
  selectedPosition,
  markers,
  activeMarkerId,
  height = 210,
  locating = false,
  onSelectPosition,
  onSelectMarker,
  onRequestMyLocation,
}: InteractiveMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseTileGroupRef = useRef<L.LayerGroup | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectPosRef = useRef(onSelectPosition);
  const onSelectMarkerRef = useRef(onSelectMarker);
  const [mapStyle, setMapStyle] = useState<MapStyleMode>('satellite');

  useEffect(() => {
    onSelectPosRef.current = onSelectPosition;
    onSelectMarkerRef.current = onSelectMarker;
  }, [onSelectPosition, onSelectMarker]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = selectedPosition
      ? [selectedPosition.latitude, selectedPosition.longitude]
      : markers && markers.length > 0
      ? [markers[0].latitude, markers[0].longitude]
      : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: selectedPosition || (markers && markers.length > 0) ? 17 : 15,
      zoomControl: false,
      attributionControl: false,
    });

    const baseTileGroup = L.layerGroup().addTo(map);
    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    baseTileGroupRef.current = baseTileGroup;
    layerGroupRef.current = layerGroup;

    map.on('click', (e: L.LeafletMouseEvent) => {
      onSelectPosRef.current?.(e.latlng.lat, e.latlng.lng);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      baseTileGroupRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Google Hybrid Satellite (default, includes street names + POIs) or Street map tile layers
  useEffect(() => {
    const baseGroup = baseTileGroupRef.current;
    if (!baseGroup) return;

    baseGroup.clearLayers();
    let fallbackActivated = false;

    const attachSatelliteFallback = () => {
      if (fallbackActivated || !baseTileGroupRef.current) return;
      fallbackActivated = true;
      baseGroup.clearLayers();
      L.tileLayer(ESRI_SATELLITE_URL, { maxZoom: 19 }).addTo(baseGroup);
      L.tileLayer(ESRI_LABELS_URL, { maxZoom: 19, opacity: 0.95 }).addTo(baseGroup);
    };

    const attachStreetFallback = () => {
      if (fallbackActivated || !baseTileGroupRef.current) return;
      fallbackActivated = true;
      baseGroup.clearLayers();
      L.tileLayer(OSM_STREET_URL, { maxZoom: 19 }).addTo(baseGroup);
    };

    if (mapStyle === 'satellite') {
      const hybridLayer = L.tileLayer(GOOGLE_HYBRID_URL, {
        subdomains: GOOGLE_SUBDOMAINS,
        maxZoom: 21,
        maxNativeZoom: 20,
      });
      hybridLayer.on('tileerror', attachSatelliteFallback);
      hybridLayer.addTo(baseGroup);
    } else {
      const streetLayer = L.tileLayer(GOOGLE_STREET_URL, {
        subdomains: GOOGLE_SUBDOMAINS,
        maxZoom: 21,
        maxNativeZoom: 20,
      });
      streetLayer.on('tileerror', attachStreetFallback);
      streetLayer.addTo(baseGroup);
    }
  }, [mapStyle]);

  // Sync markers / selected position
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (markers && markers.length > 0) {
      markers.forEach((m, idx) => {
        const isActive = m.id === activeMarkerId;
        const marker = L.marker([m.latitude, m.longitude], {
          icon: createPinIcon(isActive, idx + 1),
        });
        marker.on('click', () => {
          onSelectMarkerRef.current?.(m.id);
        });
        marker.addTo(group);
      });

      const active = markers.find((m) => m.id === activeMarkerId) ?? markers[0];
      if (active) {
        map.setView([active.latitude, active.longitude], Math.max(map.getZoom(), 16), {
          animate: true,
        });
      }
      return;
    }

    if (selectedPosition) {
      const marker = L.marker([selectedPosition.latitude, selectedPosition.longitude], {
        icon: createPinIcon(true),
        draggable: Boolean(onSelectPosRef.current),
      });
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onSelectPosRef.current?.(pos.lat, pos.lng);
      });
      marker.addTo(group);
      map.setView([selectedPosition.latitude, selectedPosition.longitude], Math.max(map.getZoom(), 17), {
        animate: true,
      });
    }
  }, [selectedPosition, markers, activeMarkerId]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    if (delta > 0) {
      map.zoomIn();
    } else {
      map.zoomOut();
    }
  };

  return (
    <div
      className="interactive-map-box"
      style={{ height }}
      data-map-style={mapStyle}
      data-map-theme={theme}
    >
      <div ref={containerRef} className="interactive-map-canvas" />

      <div className="map-zoom-controls">
        <button
          type="button"
          className="map-zoom-btn"
          onClick={() => handleZoom(1)}
          aria-label="Phóng to bản đồ"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          className="map-zoom-btn"
          onClick={() => handleZoom(-1)}
          aria-label="Thu nhỏ bản đồ"
        >
          <Minus size={15} />
        </button>
      </div>

      <button
        type="button"
        className="map-layer-btn"
        onClick={() => setMapStyle((prev) => (prev === 'satellite' ? 'street' : 'satellite'))}
        aria-label={
          mapStyle === 'satellite' ? 'Chuyển sang bản đồ đường phố' : 'Chuyển sang bản đồ vệ tinh'
        }
      >
        <Layers size={15} />
        <span>{mapStyle === 'satellite' ? 'Vệ tinh' : 'Đường phố'}</span>
      </button>

      {onRequestMyLocation && (
        <button
          type="button"
          className="map-locate-btn"
          onClick={onRequestMyLocation}
          disabled={locating}
          aria-label="Lấy vị trí hiện tại"
        >
          {locating ? <Loader2 size={16} className="spin" /> : <Crosshair size={16} />}
          <span>Vị trí của tôi</span>
        </button>
      )}
    </div>
  );
}
