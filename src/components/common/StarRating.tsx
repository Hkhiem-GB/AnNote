import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: number;
  readonly?: boolean;
}

export function StarRating({
  value,
  onChange,
  size = 18,
  readonly = false,
}: StarRatingProps) {
  return (
    <div className="star-rating" role={readonly ? undefined : 'radiogroup'} aria-label="Đánh giá sao">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        if (readonly) {
          return (
            <Star
              key={star}
              size={size}
              className={active ? 'star-on' : 'star-off'}
              fill={active ? 'currentColor' : 'none'}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${active ? 'star-on' : 'star-off'}`}
            onClick={() => onChange?.(star === value ? 0 : star)}
            aria-label={`${star} sao`}
            aria-checked={active}
          >
            <Star size={size} fill={active ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
