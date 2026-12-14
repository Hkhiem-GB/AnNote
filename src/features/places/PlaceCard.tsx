import { ChevronRight, Heart, MapPin, Star, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import type { Place } from '../../types';
import { AppImage } from '../../components/common/AppImage';

interface PlaceCardProps {
  place: Place;
  index: number;
  onOpen: (placeId: number) => void;
  onToggleFavorite: (placeId: number) => void;
}

export function PlaceCard({
  place,
  index,
  onOpen,
  onToggleFavorite,
}: PlaceCardProps) {
  const categoryText =
    place.categories.length > 0
      ? place.categories.map((c) => `${c.icon} ${c.name}`).join(' · ')
      : 'Chưa phân loại';

  const displayRating =
    place.average_rating !== null ? place.average_rating.toFixed(1) : null;

  return (
    <motion.article
      className="place-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.3) }}
      whileTap={{ scale: 0.985 }}
      onClick={() => onOpen(place.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(place.id);
        }
      }}
    >
      <div className="place-thumb">
        <AppImage
          src={place.cover_photo_path}
          alt={place.name}
          className="place-thumb-img"
          fallback={
            <div className="place-thumb-fallback" aria-hidden="true">
              <Utensils size={26} />
            </div>
          }
        />
        <button
          type="button"
          className={`place-fav-badge ${place.is_favorite ? 'active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(place.id);
          }}
          aria-label={place.is_favorite ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích'}
        >
          <Heart size={13} fill={place.is_favorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="place-info">
        <span className="category-label">{categoryText}</span>
        <h3>{place.name}</h3>
        <p>
          <MapPin size={13} />
          <span>{place.address || 'Chưa có địa chỉ'}</span>
        </p>
        <div className="place-meta-row">
          <div className="rating">
            <Star size={14} fill={displayRating ? 'currentColor' : 'none'} />
            <span>{displayRating ?? 'Chưa đánh giá'}</span>
          </div>
          <span className="dish-count-pill">
            <Utensils size={11} />
            {place.dish_count} món
          </span>
        </div>
      </div>

      <ChevronRight className="place-arrow" size={19} />
    </motion.article>
  );
}
