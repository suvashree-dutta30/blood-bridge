import React from 'react';
import CountUp from './CountUp';

const TONE_MAP = {
  primary: { bg: 'var(--color-primary-soft)', color: 'var(--color-primary)' },
  secondary: { bg: 'var(--color-secondary-soft)', color: 'var(--color-secondary)' },
  success: { bg: 'var(--color-success-bg)', color: 'var(--color-success)' },
  warning: { bg: 'var(--color-warning-bg)', color: 'var(--color-warning)' },
  danger: { bg: 'var(--color-danger-bg)', color: 'var(--color-danger)' },
  info: { bg: 'var(--color-info-bg)', color: 'var(--color-info)' },
};

export default function StatCard({ label, value, helper, icon: Icon, tone = 'secondary' }) {
  const palette = TONE_MAP[tone] || TONE_MAP.secondary;
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value"><CountUp value={value} /></div>
        {helper && <div className="stat-helper">{helper}</div>}
      </div>
      {Icon && (
        <div
          className="stat-icon"
          style={{ backgroundColor: palette.bg, color: palette.color }}
          aria-hidden="true"
        >
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
