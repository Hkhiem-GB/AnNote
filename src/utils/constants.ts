export const APP_INFO = {
  appId: 'com.hoka.annote',
  appName: 'ĂnNote',
  version: '1.0.1',
  slogan: 'Ăn ngon · Ghi nhớ · Đi ngay',
  backupFormatVersion: 1,
  imageDirectory: 'annote_images',
  backupDirectory: 'annote_backups',
  dbName: 'annote_db',
} as const;

export type ThemeMode = 'dark' | 'light';

export interface DefaultCategorySeed {
  name: string;
  icon: string;
  color: string;
  sort_order: number;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { name: 'Ăn vặt', icon: '🍢', color: '#FF6B6B', sort_order: 1 },
  { name: 'Cơm', icon: '🍚', color: '#FFB347', sort_order: 2 },
  { name: 'Phở / Bún', icon: '🍜', color: '#FF6B9D', sort_order: 3 },
  { name: 'Mì / Hủ tiếu', icon: '🍝', color: '#FF8A65', sort_order: 4 },
  { name: 'Bánh mì', icon: '🥖', color: '#E6A15C', sort_order: 5 },
  { name: 'Xôi / Cháo', icon: '🥣', color: '#FFD54F', sort_order: 6 },
  { name: 'Lẩu', icon: '🫕', color: '#E61C39', sort_order: 7 },
  { name: 'Nướng', icon: '🔥', color: '#FF7043', sort_order: 8 },
  { name: 'Hải sản', icon: '🦐', color: '#FF5252', sort_order: 9 },
  { name: 'Ốc', icon: '🐚', color: '#26C6DA', sort_order: 10 },
  { name: 'Chay', icon: '🥗', color: '#66BB6A', sort_order: 11 },
  { name: 'Đồ Nhật / Sushi', icon: '🍣', color: '#EF5350', sort_order: 12 },
  { name: 'Đồ Hàn', icon: '🍲', color: '#EC407A', sort_order: 13 },
  { name: 'Gà rán / Fastfood', icon: '🍗', color: '#FFA726', sort_order: 14 },
  { name: 'Pizza / Âu', icon: '🍕', color: '#FFCA28', sort_order: 15 },
  { name: 'Bánh ngọt', icon: '🍰', color: '#F48FB1', sort_order: 16 },
  { name: 'Kem / Chè', icon: '🍨', color: '#80DEEA', sort_order: 17 },
  { name: 'Sữa chua', icon: '🍧', color: '#CE93D8', sort_order: 18 },
  { name: 'Trà sữa', icon: '🧋', color: '#BA68C8', sort_order: 19 },
  { name: 'Cà phê', icon: '☕', color: '#A1887F', sort_order: 20 },
  { name: 'Trà', icon: '🍵', color: '#66BB6A', sort_order: 21 },
  { name: 'Nước ép', icon: '🍊', color: '#FFA726', sort_order: 22 },
  { name: 'Sinh tố', icon: '🥤', color: '#26A69A', sort_order: 23 },
  { name: 'Bia / Nhậu', icon: '🍻', color: '#FBC02D', sort_order: 24 },
  { name: 'Cocktail / Bar', icon: '🍹', color: '#AB47BC', sort_order: 25 },
  { name: 'Đồ uống khác', icon: '🥛', color: '#4FC3F7', sort_order: 26 },
];
