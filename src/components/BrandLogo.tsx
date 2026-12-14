import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    className={`shrink-0 rounded-xl shadow-md ${className}`}
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ewrGoldLogo" x1="0%" x2="100%" y1="0%" y2="100%">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <rect
      fill="#090d16"
      height="60"
      rx="14"
      stroke="url(#ewrGoldLogo)"
      strokeWidth="3"
      width="60"
      x="2"
      y="2"
    />
    <path
      d="M22 18 C22 11, 42 11, 42 18"
      fill="none"
      stroke="url(#ewrGoldLogo)"
      strokeLinecap="round"
      strokeWidth="3"
    />
    <text
      fill="url(#ewrGoldLogo)"
      fontFamily="sans-serif"
      fontSize="18"
      fontWeight="900"
      letterSpacing="0.5"
      textAnchor="middle"
      x="32"
      y="39"
    >
      EWR
    </text>
    <text
      fill="#ffffff"
      fontFamily="sans-serif"
      fontSize="7.5"
      fontWeight="800"
      letterSpacing="1.5"
      textAnchor="middle"
      x="32"
      y="50"
    >
      FASHION
    </text>
  </svg>
);
