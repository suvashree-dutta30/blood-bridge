import React from 'react';
import { Droplets } from 'lucide-react';

export default function BrandLogo({ light = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 18 : 22;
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
          width: size === 'sm' ? 32 : 38,
          height: size === 'sm' ? 32 : 38,
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #B71C2C 0%, #8E1220 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          boxShadow: '0 4px 10px rgba(183, 28, 44, 0.25)',
          flexShrink: 0,
        }}
      >
        <Droplets size={iconSize} strokeWidth={2.3} />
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
