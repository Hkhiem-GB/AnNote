interface VietnamFlagProps {
  className?: string;
}

export function VietnamFlag({ className = 'vn-flag' }: VietnamFlagProps) {
  return (
    <span className={className} role="img" aria-label="Quốc kỳ Việt Nam" title="Việt Nam">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" rx="2.5" fill="#DA251D" />
        <polygon
          points="15,4 16.347,8.146 20.706,8.146 17.18,10.708 18.527,14.854 15,12.292 11.473,14.854 12.82,10.708 9.294,8.146 13.653,8.146"
          fill="#FFFF00"
        />
      </svg>
    </span>
  );
}
