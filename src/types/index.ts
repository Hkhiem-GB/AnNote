export type Tab = 'home' | 'map' | 'gallery' | 'settings';

export type RouteView =
  | { name: 'tabs'; tab: Tab }
  | { name: 'place-create' }
  | { name: 'place-edit'; placeId: number }
  | { name: 'place-detail'; placeId: number }
  | { name: 'dish-create'; placeId?: number }
  | { name: 'dish-edit'; dishId: number }
  | { name: 'dish-detail'; dishId: number }
  | { name: 'backup-restore'; mode?: 'backup' | 'restore' }
  | { name: 'settings-about' }
  | { name: 'settings-privacy' };

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
}

export interface PlacePhoto {
  id: number;
  place_id: number;
  file_path: string;
  is_cover: boolean;
  created_at: string;
}

export interface Place {
  id: number;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  place_id: string | null;
  phone: string | null;
  cover_photo_path: string | null;
  notes: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  categories: Category[];
  photos: PlacePhoto[];
  dish_count: number;
  average_rating: number | null;
}

export interface DishPhoto {
  id: number;
  dish_id: number;
  file_path: string;
  created_at: string;
}

export interface Dish {
  id: number;
  place_id: number;
  name: string;
  price: number | null;
  rating: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  photos: DishPhoto[];
  place_name?: string;
}

export interface PlaceFormInput {
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  place_id: string | null;
  phone: string;
  cover_photo_path: string | null;
  extra_photo_paths: string[];
  notes: string;
  is_favorite: boolean;
  category_ids: number[];
}

export interface DishFormInput {
  place_id: number;
  name: string;
  price: number | null;
  rating: number;
  notes: string;
  photo_paths: string[];
}

export interface JournalStats {
  placeCount: number;
  dishCount: number;
  photoCount: number;
}

export interface GalleryItem {
  id: string;
  type: 'place' | 'dish';
  file_path: string;
  place_id: number;
  place_name: string;
  dish_id?: number;
  dish_name?: string;
  created_at: string;
}

export interface BackupManifest {
  appId: string;
  appName: string;
  appVersion: string;
  backupFormatVersion: number;
  exportedAt: string;
  counts: {
    categories: number;
    places: number;
    place_categories: number;
    place_photos: number;
    dishes: number;
    dish_photos: number;
    images: number;
  };
}
