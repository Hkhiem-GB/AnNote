import { useCallback, useEffect, useState } from 'react';
import { categoryRepository } from '../database/repositories/categoryRepository';
import { placeRepository } from '../database/repositories/placeRepository';
import { sqliteClient } from '../database/sqliteClient';
import { imageService } from '../services/imageService';
import type { Category, JournalStats, Place } from '../types';

export interface JournalDataState {
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  categories: Category[];
  places: Place[];
  stats: JournalStats;
  searchQuery: string;
  selectedCategoryIds: number[];
  favoritesOnly: boolean;
  setSearchQuery: (q: string) => void;
  toggleCategoryFilter: (categoryId: number) => void;
  setFavoritesOnly: (val: boolean) => void;
  clearFilters: () => void;
  refresh: () => Promise<void>;
  toggleFavorite: (placeId: number) => Promise<void>;
  deletePlace: (placeId: number) => Promise<void>;
}

export function useJournalData(): JournalDataState {
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [stats, setStats] = useState<JournalStats>({
    placeCount: 0,
    dishCount: 0,
    photoCount: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const fetchJournal = useCallback(async () => {
    await sqliteClient.init();
    const [cats, list, nextStats] = await Promise.all([
      categoryRepository.getAll(),
      placeRepository.list({
        search: searchQuery,
        categoryIds: selectedCategoryIds,
        favoritesOnly,
      }),
      placeRepository.getStats(),
    ]);
    return { cats, list, nextStats };
  }, [searchQuery, selectedCategoryIds, favoritesOnly]);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const { cats, list, nextStats } = await fetchJournal();
      setCategories(cats);
      setPlaces(list);
      setStats(nextStats);
      setIsReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể khởi tạo dữ liệu SQLite');
    } finally {
      setIsLoading(false);
    }
  }, [fetchJournal]);

  useEffect(() => {
    let active = true;
    fetchJournal()
      .then(({ cats, list, nextStats }) => {
        if (!active) return;
        setCategories(cats);
        setPlaces(list);
        setStats(nextStats);
        setError(null);
        setIsReady(true);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Không thể khởi tạo dữ liệu SQLite');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchJournal]);

  const toggleCategoryFilter = useCallback((categoryId: number) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }, []);

  const clearFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategoryIds([]);
    setFavoritesOnly(false);
  }, []);

  const toggleFavorite = useCallback(
    async (placeId: number) => {
      await placeRepository.toggleFavorite(placeId);
      await loadData();
    },
    [loadData]
  );

  const deletePlace = useCallback(
    async (placeId: number) => {
      const removedPaths = await placeRepository.delete(placeId);
      await imageService.deleteImages(removedPaths);
      await loadData();
    },
    [loadData]
  );

  return {
    isReady,
    isLoading,
    error,
    categories,
    places,
    stats,
    searchQuery,
    selectedCategoryIds,
    favoritesOnly,
    setSearchQuery,
    toggleCategoryFilter,
    setFavoritesOnly,
    clearFilters,
    refresh: loadData,
    toggleFavorite,
    deletePlace,
  };
}
