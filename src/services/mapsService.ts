import type { Place } from '../types';

export const mapsService = {
  async reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return null;
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=vi`
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { display_name?: string };
      return data.display_name ?? null;
    } catch {
      return null;
    }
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
