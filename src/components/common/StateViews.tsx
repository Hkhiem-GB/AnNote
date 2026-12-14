import type { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

export function LoadingView({ message = 'Đang tải dữ liệu...' }: { message?: string }) {
  return (
    <div className="state-box">
      <Loader2 size={28} className="spin" />
      <p>{message}</p>
    </div>
  );
}

export function EmptyView({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-box">
      <div className="state-icon">{icon}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state-box">
      <div className="state-icon error">
        <AlertTriangle size={28} />
      </div>
      <h3>Đã có lỗi xảy ra</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn-primary state-action" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
