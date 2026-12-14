export function FoodBackdrop() {
  return (
    <div className="food-backdrop" aria-hidden="true">
      <div className="food-orb orb-top" />
      <div className="food-orb orb-mid" />
      <div className="food-orb orb-bot" />

      {/* Seamless subtle culinary doodle pattern */}
      <svg className="food-pattern-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="annote-food-pattern"
            width="220"
            height="220"
            patternUnits="userSpaceOnUse"
          >
            {/* Noodle bowl + chopsticks */}
            <g transform="translate(22, 24) rotate(-8 24 24)">
              <path d="M8 22h32a16 16 0 0 1-32 0Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 39h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M18 14c0-3 2-5 0-8M25 13c0-3 2-5 0-8M32 14c0-3 2-5 0-8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M14 19l22-8M16 21l22-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            {/* Coffee cup */}
            <g transform="translate(138, 28) rotate(10 20 20)">
              <path d="M8 14h20v12a10 10 0 0 1-20 0V14Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M28 16h4a4 4 0 0 1 0 8h-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M14 9c0-2 2-4 0-6M21 9c0-2 2-4 0-6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            {/* Boba / Drink cup */}
            <g transform="translate(88, 102) rotate(-6 18 22)">
              <path d="M9 14h18l-2.5 22h-13L9 14Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M7 14h22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M19 4l-2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="15" cy="30" r="1.4" fill="currentColor" />
              <circle cx="20" cy="31" r="1.4" fill="currentColor" />
              <circle cx="18" cy="26" r="1.4" fill="currentColor" />
            </g>

            {/* Croissant / Bread */}
            <g transform="translate(22, 148) rotate(12 22 16)">
              <path d="M6 19c4-8 24-8 28 0-3 5-8 6-14 6s-11-1-14-6Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M15 14l-2 9M25 14l2 9M20 13v11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </g>

            {/* Fork & Spoon */}
            <g transform="translate(152, 140) rotate(-14 20 22)">
              <path d="M12 8v10a4 4 0 0 0 8 0V8M16 8v28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <ellipse cx="29" cy="14" rx="4.5" ry="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M29 21v15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            {/* Small citrus / herb accents */}
            <circle cx="112" cy="38" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M64 88c4-4 9-3 10 2-5 2-9 1-10-2Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="196" cy="98" r="2.8" fill="currentColor" opacity="0.55" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#annote-food-pattern)" />
      </svg>
    </div>
  );
}
