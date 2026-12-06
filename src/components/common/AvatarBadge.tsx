'use client';

import React, { useState } from 'react';

interface AvatarBadgeProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  bgClass?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'h-6 w-6 text-[9px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-11 w-11 text-xs',
  lg: 'h-14 w-14 text-sm',
  xl: 'h-24 w-24 sm:h-28 sm:w-28 text-xl',
  '2xl': 'h-28 w-28 sm:h-32 sm:w-32 text-2xl',
};

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned || cleaned === '—' || cleaned.toLowerCase().includes('đang cập nhật')) {
    return '?';
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AvatarBadge({
  name,
  src,
  size = 'sm',
  className = '',
  bgClass = 'bg-sky-100 text-[#0056A3]',
}: AvatarBadgeProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ring-2 ring-white shadow-2xs ${SIZE_CLASSES[size]} ${
        !src || imgError ? bgClass : 'bg-sky-50'
      } ${className}`}
      title={name}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top"
          loading="lazy"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}
