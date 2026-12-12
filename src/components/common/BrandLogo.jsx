import React from 'react';

export default function BrandLogo({ light = false, size = 'md' }) {
  const boxSize = size === 'sm' ? 32 : 38;
  const dropletSize = size === 'sm' ? 18 : 22;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <div
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #B71C2C 0%, #8E1220 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(183, 28, 44, 0.25)',
          flexShrink: 0,
          padding: size === 'sm' ? '6px' : '7px',
        }}
        aria-hidden="true"
      >
        {/* Original blood droplet mark (restored) */}
        <svg
          viewBox="0 0 64 64"
          width={dropletSize}
          height={dropletSize}
          role="img"
          aria-label="BloodBridge blood droplet"
          focusable="false"
        >
          <path
            d="M32 11c0 0-16 18.6-16 29.9C16 49.6 23.2 57 32 57s16-7.4 16-16.1C48 29.6 32 11 32 11Z"
            fill="#ffffff"
          />
          <path
            d="M24 39c2.6 0 4.6 2 4.6 4.6"
            fill="none"
            stroke="#8E1220"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      </div>
      <div style={{ lineHeight: 1.15 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: size === 'sm' ? '1.02rem' : '1.16rem',
            color: light ? '#ffffff' : 'var(--color-secondary)',
            letterSpacing: '-0.02em',
          }}
        >
          Blood<span style={{ color: light ? '#fca5a5' : 'var(--color-primary)' }}>Bridge</span>
        </div>
        <div
          style={{
            fontSize: '0.66rem',
            fontWeight: 600,
            color: light ? '#cbd5e1' : 'var(--color-text-muted)',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Care Network
        </div>
      </div>
    </div>
  );
}
