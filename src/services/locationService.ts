import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationFetchResult {
  coords: Coordinates | null;
  error: string | null;
}

export const locationService = {
  async requestAndGetCurrentPosition(): Promise<LocationFetchResult> {
    try {
      if (Capacitor.isNativePlatform()) {
        const perm = await Geolocation.checkPermissions();
        if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
          const requested = await Geolocation.requestPermissions({
            permissions: ['location', 'coarseLocation'],
          });
          if (requested.location !== 'granted' && requested.coarseLocation !== 'granted') {
            return {
              coords: null,
              error: 'Bạn đã từ chối quyền truy cập vị trí thiết bị.',
            };
          }
        }

        try {
          const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 8000,
            maximumAge: 60000,
          });
          return {
            coords: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            error: null,
          };
        } catch {
          // Fallback to network/coarse location (works reliably indoors)
          const fallbackPos = await Geolocation.getCurrentPosition({
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 180000,
          });
          return {
            coords: {
              latitude: fallbackPos.coords.latitude,
              longitude: fallbackPos.coords.longitude,
            },
            error: null,
          };
        }
      }

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return {
          coords: null,
          error: 'Thiết bị hoặc trình duyệt không hỗ trợ định vị GPS.',
        };
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 60000,
        });
      }).catch(
        () =>
          new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: false,
              timeout: 8000,
              maximumAge: 180000,
            });
          })
      );

      return {
        coords: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
        error: null,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (msg.includes('denied') || msg.includes('permission')) {
        return {
          coords: null,
          error: 'Chưa được cấp quyền truy cập vị trí. Hãy bật quyền Vị trí cho ĂnNote.',
        };
      }
      return {
        coords: null,
        error: 'Không thể lấy vị trí hiện tại. Hãy bật GPS và thử lại.',
      };
    }
  },
};
