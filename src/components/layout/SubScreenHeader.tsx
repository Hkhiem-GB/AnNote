import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface SubScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  actions?: ReactNode;
}

export function SubScreenHeader({
  title,
  subtitle,
  onBack,
  actions,
}: SubScreenHeaderProps) {
  return (
    <header className="sub-header">
      <button
        type="button"
        className="icon-btn"
        onClick={onBack}
        aria-label="Quay lại"
      >
        <ArrowLeft size={20} />
      </button>
      <div className="sub-header-titles">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="sub-header-actions">{actions}</div>}
    </header>
  );
}
