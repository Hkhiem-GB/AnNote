import type { Place } from '../types';

interface PhotonReverseResponse {
  features?: Array<{
    properties?: {
      name?: string;
      housenumber?: string;
      street?: string;
      locality?: string;
      suburb?: string;
      district?: string;
      city?: string;
      state?: string;
      country?: string;
    };
  }>;
}

interface BigDataCloudResponse {
  locality?: string;
  city?: string;
  principalSubdivision?: string;
  countryName?: string;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function formatPhotonAddress(
  props?: NonNullable<PhotonReverseResponse['features']>[number]['properties']
): string | null {
  if (!props) return null;
  const streetLine = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const rawParts = [
    streetLine || props.name,
    props.locality,
    props.suburb,
    props.district,
    props.city,
    props.state,
    props.country,
  ].filter((p): p is string => Boolean(p && p.trim()));

  const uniqueParts = Array.from(new Set(rawParts));
  return uniqueParts.length > 0 ? uniqueParts.join(', ') : null;
}

function formatBigDataCloudAddress(data: BigDataCloudResponse): string | null {
  const parts = [
    data.locality,
    data.city,
    data.principalSubdivision,
    data.countryName,
  ].filter((p): p is string => Boolean(p && p.trim()));

  const uniqueParts = Array.from(new Set(parts));
  return uniqueParts.length > 0 ? uniqueParts.join(', ') : null;
}

export const mapsService = {
  async reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return null;
    }

    // 1. Try OpenStreetMap Nominatim
    try {
      const res = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=vi`
      );
      if (res.ok) {
        const data = (await res.json()) as { display_name?: string };
        if (data.display_name?.trim()) {
          return data.display_name.trim();
        }
      }
    } catch {
      // Fall through to Photon
    }

    // 2. Fallback to Photon Reverse (CORS-friendly, fast on Android WebView)
    try {
      const res = await fetchWithTimeout(
        `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`
      );
      if (res.ok) {
        const data = (await res.json()) as PhotonReverseResponse;
        const addr = formatPhotonAddress(data.features?.[0]?.properties);
        if (addr) return addr;
      }
    } catch {
      // Fall through to BigDataCloud
    }

    // 3. Fallback to BigDataCloud free mobile/client reverse geocode
    try {
      const res = await fetchWithTimeout(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=vi`
      );
      if (res.ok) {
        const data = (await res.json()) as BigDataCloudResponse;
        const addr = formatBigDataCloudAddress(data);
        if (addr) return addr;
      }
    } catch {
      return null;
    }

    return null;
  },

  buildGoogleMapsDirectionsUrl(
    place: Pick<Place, 'name' | 'address' | 'latitude' | 'longitude' | 'place_id'>
  ): string {
    if (place.latitude !== null && place.longitude !== null) {
      const params = new URLSearchParams({
        api: '1',
        destination: `${place.latitude},${place.longitude}`,
      });
      if (
        place.place_id &&
        !place.place_id.startsWith('osm:') &&
        !place.place_id.startsWith('photon:')
      ) {
        params.set('destination_place_id', place.place_id);
      }
      return `https://www.google.com/maps/dir/?${params.toString()}`;
    }

    const query = [place.name, place.address].filter(Boolean).join(', ');
    const params = new URLSearchParams({
      api: '1',
      query: query || place.name,
    });
    if (
      place.place_id &&
      !place.place_id.startsWith('osm:') &&
      !place.place_id.startsWith('photon:')
    ) {
      params.set('query_place_id', place.place_id);
    }
    return `https://www.google.com/maps/search/?${params.toString()}`;
  },

  openInGoogleMaps(
    place: Pick<Place, 'name' | 'address' | 'latitude' | 'longitude' | 'place_id'>
  ): void {
    const url = mapsService.buildGoogleMapsDirectionsUrl(place);
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = url;
    }
  },
};
