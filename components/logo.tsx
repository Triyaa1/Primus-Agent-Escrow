'use client';

import { useId } from 'react';

export interface LogoProps {
  size?: number;
  showText?: boolean;
  variant?: 'dark' | 'light';
  className?: string;
  alwaysShowText?: boolean;
}

export function Logo({
  size = 40,
  showText = true,
  variant = 'dark',
  className = '',
  alwaysShowText = false,
}: LogoProps) {
  const reactId = useId();
  const safeId = reactId.replace(/:/g, '');
  const shieldStrokeId = `pae-shield-stroke-${safeId}`;
  const shieldFillId = `pae-shield-fill-${safeId}`;

  const isDark = variant === 'dark';
  const primaryText = isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]';
  const subText = isDark ? 'text-[#94A3B8]' : 'text-[#475569]';
  const shackleColor = isDark ? '#A7F3D0' : '#047857';
  const keyholeColor = isDark ? '#FFFFFF' : '#022C22';

  return (
    <span
      role="img"
      aria-label="Primus Agent Escrow"
      className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={shieldStrokeId} x1="10" y1="5" x2="54" y2="59" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="52%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient id={shieldFillId} x1="10" y1="5" x2="54" y2="59" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(16,185,129,0.14)" />
            <stop offset="100%" stopColor="rgba(13,148,136,0.05)" />
          </linearGradient>
        </defs>

        {/* Shield outline */}
        <path
          d="M32 5C39.5 8.5 47 10.5 54 11.5V31C54 44 45.5 53.5 32 59C18.5 53.5 10 44 10 31V11.5C17 10.5 24.5 8.5 32 5Z"
          fill={isDark ? 'rgba(16,185,129,0.08)' : `url(#${shieldFillId})`}
          stroke={`url(#${shieldStrokeId})`}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Agent pulse lines on both sides */}
        <g stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
          <path d="M14 33H18" />
          <path d="M14 39H17" />
          <path d="M50 33H46" />
          <path d="M50 39H47" />
        </g>

        {/* Smart lock shackle */}
        <path
          d="M24.5 28V22.5C24.5 18.4 27.8 15 32 15C36.2 15 39.5 18.4 39.5 22.5V28"
          stroke={shackleColor}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Lock body */}
        <rect
          x="21"
          y="28"
          width="22"
          height="18"
          rx="5"
          fill="rgba(20,184,166,0.22)"
          stroke="#34D399"
          strokeWidth="2.2"
        />

        {/* Keyhole / verified center */}
        <circle cx="32" cy="36" r="3" fill={keyholeColor} />
        <path
          d="M32 38.5V42"
          stroke={keyholeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Small node dots */}
        <circle cx="32" cy="9.5" r="2" fill="#6EE7B7" />
        <circle cx="54" cy="31" r="2" fill="#2DD4BF" />
      </svg>

      {showText && (
        <span
          className={`${alwaysShowText ? 'flex' : 'hidden sm:flex'} flex-col leading-none whitespace-nowrap`}
        >
          <span className={`text-[15px] font-semibold tracking-tight ${primaryText}`}>
            Primus{' '}
            <span className="bg-gradient-to-r from-[#6EE7B7] via-[#10B981] to-[#14B8A6] bg-clip-text text-transparent">
              Agent Escrow
            </span>
          </span>
          <span
            className={`mt-1 font-mono text-[9px] font-medium tracking-[0.14em] uppercase ${subText}`}
          >
            SMART LOCK · ZKTLS VERIFIED
          </span>
        </span>
      )}
    </span>
  );
}
