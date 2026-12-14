import type { ThemeMode } from '../../utils/constants';

export function BrandLogo({
  theme,
  className,
}: {
  theme: ThemeMode;
  className?: string;
}) {
  const src =
    theme === 'light'
      ? '/assets/logo/primary-logo-black.png'
      : '/assets/logo/primary-logo-white.png';

  return (
    <img
      src={src}
      alt="ĂnNote - Sổ Tay Ẩm Thực"
      className={className}
      draggable={false}
    />
  );
}
