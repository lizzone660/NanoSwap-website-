import React from 'react';

interface NanoLogoProps {
  size?: number;
  className?: string;
}

export const NanoLogo: React.FC<NanoLogoProps> = ({ size = 34, className = '' }) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
        aria-label="NanoSwap logo"
      >
        <defs>
          <linearGradient id="nano-core-grad" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00F5D4" />
            <stop offset="52%" stopColor="#9D4EDD" />
            <stop offset="100%" stopColor="#39FF14" />
          </linearGradient>
          <linearGradient id="nano-inner-grad" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00F5D4" />
            <stop offset="100%" stopColor="#39FF14" />
          </linearGradient>
          <filter id="nano-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer rotating orbital ring */}
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke="url(#nano-core-grad)"
          strokeWidth="1.5"
          strokeDasharray="16 8 6 8"
          opacity="0.75"
          className="origin-center animate-spin-slow"
        />

        {/* Hexagon quantum shield */}
        <path
          d="M32 6L54 19V45L32 58L10 45V19L32 6Z"
          fill="#060B14"
          stroke="url(#nano-core-grad)"
          strokeWidth="2.4"
          filter="url(#nano-glow)"
        />

        {/* Inner counter-rotating ring */}
        <circle
          cx="32"
          cy="32"
          r="15"
          stroke="#00F5D4"
          strokeWidth="1"
          strokeDasharray="5 5"
          opacity="0.5"
          className="origin-center animate-spin-reverse-slow"
        />

        {/* Stylized 'N' / Dual quantum node mark */}
        <path
          d="M22 42V22L42 42V22"
          stroke="url(#nano-inner-grad)"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="22" r="3.1" fill="#00F5D4" />
        <circle cx="42" cy="42" r="3.1" fill="#39FF14" />
      </svg>
    </div>
  );
};
