// Copyright (c) 2026 thanhpv. All rights reserved.
// Project: Lớp Học Tin — Brand Logo Component

import React from "react";

interface LogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 38,
  showText = true,
  subtitle = "by thanhpv",
}) => {
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative flex-shrink-0 rounded-xl overflow-hidden shadow-md shadow-blue-600/20 ring-1 ring-black/5 dark:ring-white/10"
        style={{ width: size, height: size }}
      >
        <img
          src="/logo.png"
          alt="Logo Lớp Học Tin"
          className="w-full h-full object-cover"
          onError={(e) => {
            // Clean inline SVG fallback if logo.png is unavailable
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
        <svg
          viewBox="0 0 64 64"
          className="absolute inset-0 w-full h-full -z-10"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lht-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#lht-grad)" />
          <rect x="12" y="15" width="40" height="27" rx="4" fill="none" stroke="#fff" strokeWidth="3.5" />
          <line x1="25" y1="49" x2="39" y2="49" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="32" y1="42" x2="32" y2="49" stroke="#fff" strokeWidth="3.5" />
          <circle cx="24" cy="28" r="2.8" fill="#fff" />
          <circle cx="32" cy="24" r="2.8" fill="#fff" />
          <circle cx="40" cy="30" r="2.8" fill="#fff" />
          <path d="M24 28 L32 24 L40 30" fill="none" stroke="#fff" strokeWidth="2" />
        </svg>
      </div>

      {showText && (
        <div className="leading-tight whitespace-nowrap">
          <div className="text-[14px] font-bold tracking-tight text-slate-900 dark:text-white">
            Lớp Học Tin
          </div>
          {subtitle && (
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
