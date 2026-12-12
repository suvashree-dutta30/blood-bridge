import React, { useEffect, useState } from 'react';
import { BarChart3, Database, TrendingUp } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import { API_BASE_URL, getToken } from '../services/api';
import { BLOOD_GROUPS } from '../data/mockData';

export function ReportsContent() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!API_BASE_URL) throw new Error('API not configured');
        const token = getToken();
        const response = await fetch(`${API_BASE_URL}/api/inventory/shared?size=200`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!response.ok) throw new Error('load failed');
        const data = await response.json();
        const items = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : []);
        if (!cancelled) setInventory(items);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const unitsOf = (item) => Number(item.availableUnits ?? item.units ?? 0) || 0;
  const totalUnits = inventory.reduce((sum, item) => sum + unitsOf(item), 0);
  const BY_GROUP = BLOOD_GROUPS.map((group) => ({
    group,
    units: inventory.filter((item) => item.bloodGroup === group).reduce((sum, item) => sum + unitsOf(item), 0),
  }));
  const MAX_UNITS = Math.max(...BY_GROUP.map((entry) => entry.units), 1);
  const hasData = !loading && !loadError && totalUnits > 0;

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Network Units" value={loading ? '—' : totalUnits} helper={loadError ? 'Backend data unavailable' : 'Shared inventory from backend'} icon={Database} tone="primary" />
        <StatCard label="Blood Groups Tracked" value={BLOOD_GROUPS.length} helper="Compatibility coverage" icon={BarChart3} tone="info" />
        <StatCard label="Data Source" value={loadError ? 'Unavailable' : 'Live API'} helper="No hard-coded report period" icon={TrendingUp} tone="success" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Units by Blood Group</div>
            <div className="card-subtitle">Distribution from shared backend inventory</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading ? (
            <p>Loading inventory data…</p>
          ) : loadError ? (
            <p role="status">Inventory data is unavailable right now. Sign in and check that the backend is running, then reload this page.</p>
          ) : !hasData ? (
            <p role="status">No inventory data is available yet. Units will appear here once blood banks record stock through the backend.</p>
          ) : BY_GROUP.map((entry) => (
            <div key={entry.group} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 90px', alignItems: 'center', gap: 12 }}>
              <span className="badge badge-blood">{entry.group}</span>
              <div style={{ height: 10, borderRadius: 'var(--radius-full)', background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                <div style={{ width: `${Math.max((entry.units / MAX_UNITS) * 100, entry.units > 0 ? 4 : 0)}%`, height: '100%', borderRadius: 'var(--radius-full)', background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))' }} />
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-secondary)', textAlign: 'right' }}>{entry.units} units</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
