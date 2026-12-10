import React from 'react';
import { BarChart3, Database, TrendingUp } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import { useMockState } from '../data/mockService';
import { BLOOD_GROUPS } from '../data/mockData';

export function ReportsContent() {
  const { inventory } = useMockState();
  const totalUnits = inventory.reduce((sum, item) => sum + item.units, 0);

  const BY_GROUP = BLOOD_GROUPS.map((group) => ({
    group,
    units: inventory.filter((item) => item.bloodGroup === group).reduce((sum, item) => sum + item.units, 0),
  }));

  const MAX_UNITS = Math.max(...BY_GROUP.map((entry) => entry.units), 1);

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Network Units" value={totalUnits} helper="In central ledger" icon={Database} tone="primary" />
        <StatCard label="Blood Groups Tracked" value={BLOOD_GROUPS.length} helper="Compatibility coverage" icon={BarChart3} tone="info" />
        <StatCard label="Report Period" value="FY 2026-27" helper="Rolling 30-day window" icon={TrendingUp} tone="success" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Units by Blood Group</div>
            <div className="card-subtitle">Network-wide inventory distribution</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {BY_GROUP.map((entry) => (
            <div key={entry.group} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 90px', alignItems: 'center', gap: 12 }}>
              <span className="badge badge-blood">{entry.group}</span>
              <div style={{ height: 10, borderRadius: 'var(--radius-full)', background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max((entry.units / MAX_UNITS) * 100, 4)}%`,
                    height: '100%',
                    borderRadius: 'var(--radius-full)',
                    background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
                  }}
                />
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-secondary)', textAlign: 'right' }}>
                {entry.units} units
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
