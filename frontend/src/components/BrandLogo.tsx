import React, { useState } from 'react';

interface BrandLogoProps {
  /** Force light-text rendering when placed on dark Carbon Ink strips */
  inverted?: boolean;
  /** Compact height variant */
  size?: 'sm' | 'md';
  onClick?: () => void;
}

/**
 * Displays the ParcelGoo logo from `/favicon.png` unaltered
 * (no filters or recoloring). Falls back cleanly to the ParcelGoo
 * brand mark if the image is unavailable.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  inverted = false,
  size = 'md',
  onClick,
}) => {
  const [imageMissing, setImageMissing] = useState(false);

  const inner = (
    <span className="inline-flex items-center gap-2.5 select-none">
      {!imageMissing ? (
        <img
          src="/favicon.png"
          alt="ParcelGoo logo"
          className={
            size === 'sm'
              ? 'h-15 w-auto max-w-[350px] object-contain'
              : 'h-15 w-auto max-w-[350px] object-contain'
          }
          onError={() => setImageMissing(true)}
        />
      ) : (
        <>
          <span
            className={`inline-flex items-center justify-center rounded-[7px] shrink-0 ${
              size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
            }`}
            style={{ backgroundColor: '#1565D8' }}
            aria-hidden="true"
          >
            <svg
              width={size === 'sm' ? 15 : 17}
              height={size === 'sm' ? 15 : 17}
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M10 2.5L17 6.3V13.7L10 17.5L3 13.7V6.3L10 2.5Z"
                stroke="#FFFFFF"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <path
                d="M3.4 6.6L10 10.2L16.6 6.6"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M10 10.2V17.2"
                stroke="#C4F013"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span
            className={`font-extrabold tracking-[-0.03em] leading-none ${
              size === 'sm' ? 'text-[17px]' : 'text-[19px]'
            }`}
            style={{ color: inverted ? '#F8FAFC' : 'var(--text-primary)' }}
          >
            Parcel<span style={{ color: inverted ? '#C4F013' : 'var(--brand-blue-accent)' }}>Go</span>
          </span>
        </>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] focus-visible:outline-offset-4 rounded"
        aria-label="ParcelGoo Home"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
