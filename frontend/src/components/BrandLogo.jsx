import React from 'react';

export const BrandMark = ({ className = 'w-10 h-10' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="CricAuction Emblem"
  >
    <defs>
      <linearGradient id="cricBgGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0f1b33" />
        <stop offset="100%" stopColor="#070d19" />
      </linearGradient>
      <linearGradient id="cricGreenGrad" x1="12" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22c55e" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <linearGradient id="cricGoldGrad" x1="18" y1="16" x2="48" y2="46" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>

    <rect
      x="2"
      y="2"
      width="60"
      height="60"
      rx="16"
      fill="url(#cricBgGrad)"
      stroke="#10b981"
      strokeOpacity="0.45"
      strokeWidth="2"
    />

    {/* Stadium pitch horizon */}
    <path
      d="M14 48 C24 53, 40 53, 50 48"
      stroke="#10b981"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.55"
    />

    {/* Cricket Bat */}
    <g transform="rotate(42 32 32)">
      <rect x="27" y="10" width="10" height="27" rx="3" fill="url(#cricGreenGrad)" />
      <line
        x1="32"
        y1="13"
        x2="32"
        y2="34"
        stroke="#ecfdf5"
        strokeWidth="1.2"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />
      <rect x="30" y="37" width="4" height="12" rx="2" fill="#f8fafc" />
    </g>

    {/* Auction Gavel */}
    <g transform="rotate(-42 32 32)">
      <rect x="30.2" y="24" width="3.6" height="22" rx="1.8" fill="#e2e8f0" />
      <rect
        x="22"
        y="15"
        width="20"
        height="8.5"
        rx="2.5"
        fill="url(#cricGoldGrad)"
        stroke="#070d19"
        strokeWidth="1"
      />
      <line x1="25" y1="15.5" x2="25" y2="23" stroke="#fef3c7" strokeWidth="1.2" strokeOpacity="0.7" />
      <line x1="39" y1="15.5" x2="39" y2="23" stroke="#fef3c7" strokeWidth="1.2" strokeOpacity="0.7" />
    </g>

    {/* Cricket Ball */}
    <circle cx="47" cy="21" r="6.5" fill="#ffffff" stroke="#070d19" strokeWidth="1.5" />
    <circle cx="47" cy="21" r="5.2" fill="#10b981" />
    <path
      d="M43.5 18.2 C46 20, 48 22, 50.5 23.8"
      stroke="#ffffff"
      strokeWidth="1.2"
      strokeDasharray="1.6 1.4"
      strokeLinecap="round"
    />
  </svg>
);

export const BrandLogo = ({ size = 'md', showSubtitle = true }) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className="inline-flex items-center space-x-3 group">
      <div className="rounded-xl shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
        <BrandMark className={iconSizes[size] || iconSizes.md} />
      </div>
      <div className="text-left">
        <span
          className={`${titleSizes[size] || titleSizes.md} font-black tracking-tight bg-gradient-to-r from-white via-emerald-300 to-emerald-400 bg-clip-text text-transparent block leading-none`}
        >
          CricAuction
        </span>
        {showSubtitle && (
          <p className="hidden sm:block text-[10px] text-slate-400 uppercase tracking-widest font-bold mt-1">
            Cricket League Management System
          </p>
        )}
      </div>
    </div>
  );
};
