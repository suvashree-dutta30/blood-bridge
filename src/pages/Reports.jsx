import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Database, RefreshCw, Search, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import { BLOOD_GROUPS } from '../data/mockData';
import { API_BASE_URL, fetchFacilitySummary, fetchPublicAvailability } from '../services/api';

const unavailable = 'Unavailable';

export function ReportsContent() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [backendUp, setBackendUp] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [districtQuery, setDistrictQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    let healthOk = false;
    try {
      if (!API_BASE_URL) throw new Error('Backend API is not configured for this deployment.');
      const health = await fetch(`${API_BASE_URL}/api/health`);
      healthOk = health.ok;
    } catch {
      healthOk = false;
    }
    setBackendUp(healthOk);

    const [summaryResult, availabilityResult] = await Promise.allSettled([
      fetchFacilitySummary(),
      fetchPublicAvailability(),
    ]);
    setSummary(summaryResult.status === 'fulfilled' ? summaryResult.value : null);
    setAvailability(availabilityResult.status === 'fulfilled' ? availabilityResult.value : null);

    if (summaryResult.status === 'rejected' && availabilityResult.status === 'rejected') {
      setError('Backend data is unavailable right now. Check that the Spring Boot backend is running, then retry.');
    } else {
      setLastRefresh(new Date());
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const hospitalStats = summary?.hospitals || null;
  const bankStats = summary?.bloodBanks || null;
  const districts = summary?.districts || [];
  const districtBreakdown = summary?.districtBreakdown || [];

  const groupValues = useMemo(() => {
    const map = availability?.byBloodGroup || null;
    return BLOOD_GROUPS.map((group) => ({
      group,
      units: map && Object.prototype.hasOwnProperty.call(map, group) ? Number(map[group]) || 0 : null,
    }));
  }, [availability]);

  const maxUnits = Math.max(1, ...groupValues.map((entry) => entry.units ?? 0));

  const filteredDistricts = useMemo(() => {
    const query = districtQuery.trim().toLowerCase();
    if (!query) return districtBreakdown;
    return districtBreakdown.filter((entry) => String(entry.district || '').toLowerCase().includes(query));
  }, [districtBreakdown, districtQuery]);

  const value = (v) => (loading ? '…' : (v === null || v === undefined ? unavailable : v));

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <div className="card-title" style={{ margin: 0 }}>Reports &amp; Analytics</div>
          <div className="card-subtitle">Database-backed West Bengal directory and stock statistics</div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
          <RefreshCw size={13} /> {loading ? 'Refreshing…' : 'Refresh data'}
        </button>
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginBottom: 16 }}>
          {error}{' '}
          <button type="button" className="link-button" onClick={load}>Retry</button>
        </div>
      )}

      {/* A. Network overview */}
      <div className="stats-grid">
        <StatCard label="Hospitals (directory)" value={value(hospitalStats?.total)} helper={hospitalStats ? `${hospitalStats.verified} verified · ${hospitalStats.pending} pending` : 'Backend unavailable'} icon={Database} tone="primary" />
        <StatCard label="Blood banks (directory)" value={value(bankStats?.total)} helper={bankStats ? `${bankStats.verified} verified · ${bankStats.pending} pending` : 'Backend unavailable'} icon={Database} tone="secondary" />
        <StatCard label="Available blood units" value={loading ? '…' : (availability ? availability.totalAvailableUnits : unavailable)} helper={availability ? 'Public aggregate from recorded inventory' : 'Live availability data is currently unavailable'} icon={BarChart3} tone="info" />
        <StatCard label="Districts covered" value={value(summary ? districts.length : null)} helper="Distinct districts in directory records" icon={ShieldCheck} tone="success" />
      </div>

      {/* B. Blood-group availability */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Units by Blood Group</div>
            <div className="card-subtitle">Public aggregate availability · groups without recorded data are not shown as zero</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading ? (
            <p>Loading inventory data…</p>
          ) : !availability ? (
            <p role="status">Live availability data is currently unavailable. Retry when the backend is running.</p>
          ) : (
            groupValues.map((entry) => (
              <div key={entry.group} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 110px', alignItems: 'center', gap: 12 }}>
                <span className="badge badge-blood">{entry.group}</span>
                <div style={{ height: 10, borderRadius: 'var(--radius-full)', background: 'var(--color-surface-muted)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${entry.units === null ? 0 : Math.max((entry.units / maxUnits) * 100, entry.units > 0 ? 4 : 0)}%`,
                      height: '100%',
                      borderRadius: 'var(--radius-full)',
                      background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
                      opacity: entry.units === null ? 0.3 : 1,
                    }}
                  />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-secondary)', textAlign: 'right' }}>
                  {entry.units === null ? 'No data' : `${entry.units} units`}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* C. District coverage */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">West Bengal District Coverage</div>
            <div className="card-subtitle">Hospital and blood-bank directory records per district (verified and pending)</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="filter-bar">
            <div className="filter-field" style={{ flex: '1 1 260px' }}>
              <label className="form-label" htmlFor="district-search">Search district</label>
              <div style={{ position: 'relative' }}>
                <input id="district-search" className="form-control" style={{ paddingLeft: '34px' }} placeholder="e.g. Kolkata" value={districtQuery} onChange={(e) => setDistrictQuery(e.target.value)} />
                <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
              </div>
            </div>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>District</th>
                  <th>Hospitals</th>
                  <th>Blood Banks</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredDistricts.map((entry) => (
                  <tr key={entry.district}>
                    <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{entry.district}</td>
                    <td>{entry.hospitals}</td>
                    <td>{entry.bloodBanks}</td>
                    <td>{entry.hospitals + entry.bloodBanks}</td>
                  </tr>
                ))}
                {!loading && filteredDistricts.length === 0 && (
                  <tr><td colSpan={4}><div className="empty-state">{districtBreakdown.length === 0 ? 'No district records are available from the backend.' : 'No district matches your search.'}</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* D. Data source and freshness */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Data Source &amp; Freshness</div>
            <div className="card-subtitle">Only successfully fetched data is labelled live</div>
          </div>
        </div>
        <div className="card-body role-stack">
          <div className="history-row">
            {backendUp ? <Wifi size={15} aria-hidden="true" /> : <WifiOff size={15} aria-hidden="true" />}
            <div>
              <strong>Backend connection: {loading ? 'checking…' : (backendUp ? 'connected' : 'unavailable')}</strong>
              <div className="form-hint">{API_BASE_URL || 'No API base URL configured for this deployment'}</div>
            </div>
          </div>
          <div className="history-row">
            <Database size={15} aria-hidden="true" />
            <div>
              <strong>Database-backed data: {summary || availability ? 'yes' : 'unavailable'}</strong>
              <div className="form-hint">Sources: /api/facilities/summary and /api/inventory/public-availability (aggregate only)</div>
            </div>
          </div>
          <div className="history-row">
            <RefreshCw size={15} aria-hidden="true" />
            <div>
              <strong>Last successful refresh: {lastRefresh ? lastRefresh.toLocaleString() : 'not yet'}</strong>
              <div className="form-hint">Press “Refresh data” to reload.</div>
            </div>
          </div>
          <div className="history-row">
            <ShieldCheck size={15} aria-hidden="true" />
            <div>
              <strong>Verification status</strong>
              <div className="form-hint">
                Directory totals include PENDING (unverified) records. Only APPROVED records count as verified.
                No patient, batch or private facility details are exposed here.
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
