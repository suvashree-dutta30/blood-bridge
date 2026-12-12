import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Database, RefreshCw, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import StatCard from '../components/common/StatCard';
import { fetchFacilityDirectory, fetchFacilitySummary } from '../services/api';

const PAGE_SIZE = 20;

const STATUS_LABEL = {
  APPROVED: 'Verified',
  PENDING: 'Unverified — Pending Verification',
  REJECTED: 'Rejected',
};

export default function Directory() {
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [facilityType, setFacilityType] = useState(() => {
    try {
      const requested = (new URLSearchParams(window.location.search).get('type') || '').toUpperCase();
      return requested === 'HOSPITAL' || requested === 'BLOOD_BANK' ? requested : '';
    } catch {
      return '';
    }
  });
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await fetchFacilitySummary());
    } catch {
      setSummary(null);
    }
  }, []);

  useEffect(() => { loadSummary(); }, [loadSummary, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchFacilityDirectory({
      page,
      size: PAGE_SIZE,
      q: query.trim() || undefined,
      district: district || undefined,
      facilityType: facilityType || undefined,
      status: status || undefined,
    })
      .then((data) => { if (!cancelled) setRecords(data); })
      .catch(() => { if (!cancelled) { setRecords(null); setError('The facility directory is unavailable right now. Check the backend connection and retry.'); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, query, district, facilityType, status, reloadKey]);

  const districts = summary?.districts || [];
  const content = records?.content || [];
  const total = records?.totalElements ?? null;
  const totalPages = records?.totalPages ?? 0;

  const hospitalStats = summary?.hospitals || null;
  const bankStats = summary?.bloodBanks || null;

  const resetPage = (setter) => (event) => { setter(event.target.value); setPage(0); setExpanded(null); };

  const activeFilters = useMemo(() => [query, district, facilityType, status].filter(Boolean).length, [query, district, facilityType, status]);

  return (
    <PublicLayout>
      <section className="bb-section">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">West Bengal directory</span>
            <h1 className="bb-section-title sheen-heading">Hospitals &amp; blood banks</h1>
            <p className="bb-section-sub">
              All listed facility directory records, including entries still pending verification.
              Only records marked <strong>Verified</strong> have been approved by an administrator.
            </p>
          </div>

          <div className="stats-grid">
            <StatCard label="Hospitals listed" value={hospitalStats ? hospitalStats.total : 'Unavailable'} helper={hospitalStats ? `${hospitalStats.verified} verified · ${hospitalStats.pending} pending` : 'Backend unavailable'} icon={Database} tone="primary" />
            <StatCard label="Blood banks listed" value={bankStats ? bankStats.total : 'Unavailable'} helper={bankStats ? `${bankStats.verified} verified · ${bankStats.pending} pending` : 'Backend unavailable'} icon={Database} tone="secondary" />
            <StatCard label="Districts represented" value={summary ? districts.length : 'Unavailable'} helper="From directory records" icon={ShieldCheck} tone="info" />
            <StatCard label="Matching records" value={loading ? '…' : (total ?? 'Unavailable')} helper={activeFilters ? `${activeFilters} filter(s) active` : 'All records'} icon={ShieldAlert} tone="warning" />
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <div className="card-header">
              <div>
                <div className="card-title">Directory records</div>
                <div className="card-subtitle">Pending records are publicly listed but are not approved facilities.</div>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="filter-bar">
                <div className="filter-field" style={{ flex: '2 1 240px' }}>
                  <label className="form-label" htmlFor="dir-search">Search facility name</label>
                  <div style={{ position: 'relative' }}>
                    <input id="dir-search" className="form-control" style={{ paddingLeft: 34 }} placeholder="e.g. Medical College" value={query} onChange={resetPage(setQuery)} />
                    <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                  </div>
                </div>
                <div className="filter-field">
                  <label className="form-label" htmlFor="dir-district">District</label>
                  <select id="dir-district" className="form-control" value={district} onChange={resetPage(setDistrict)}>
                    <option value="">All districts</option>
                    {districts.map((entry) => (
                      <option key={entry.district} value={entry.district}>{entry.district}</option>
                    ))}
                  </select>
                </div>
                <div className="filter-field">
                  <label className="form-label" htmlFor="dir-type">Type</label>
                  <select id="dir-type" className="form-control" value={facilityType} onChange={resetPage(setFacilityType)}>
                    <option value="">All types</option>
                    <option value="HOSPITAL">Hospital</option>
                    <option value="BLOOD_BANK">Blood bank</option>
                  </select>
                </div>
                <div className="filter-field">
                  <label className="form-label" htmlFor="dir-status">Verification</label>
                  <select id="dir-status" className="form-control" value={status} onChange={resetPage(setStatus)}>
                    <option value="">All statuses</option>
                    <option value="PENDING">Pending verification</option>
                    <option value="APPROVED">Verified</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="form-error" role="alert">
                  {error} <button type="button" className="link-button" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
                </div>
              )}

              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Facility</th>
                      <th>Type</th>
                      <th>District</th>
                      <th>Contact</th>
                      <th>Verification</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && (
                      <tr><td colSpan={6}><div className="table-empty">Loading directory records…</div></td></tr>
                    )}
                    {!loading && content.map((record) => {
                      const isOpen = expanded === record.id;
                      const statusKey = String(record.verificationStatus || '').toUpperCase();
                      return (
                        <React.Fragment key={record.id}>
                          <tr>
                            <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{record.name}</td>
                            <td><span className="badge badge-blood">{record.facilityType === 'BLOOD_BANK' ? 'Blood bank' : 'Hospital'}</span></td>
                            <td>{record.district || 'Unknown'}</td>
                            <td>{record.contactPhone || '—'}</td>
                            <td>
                              <span className={`badge ${statusKey === 'APPROVED' ? 'badge-success' : statusKey === 'PENDING' ? 'badge-warning' : 'badge-neutral'}`}>
                                {STATUS_LABEL[statusKey] || statusKey || 'Unknown'}
                              </span>
                            </td>
                            <td>
                              <button type="button" className="link-button" onClick={() => setExpanded(isOpen ? null : record.id)}>
                                {isOpen ? 'Hide' : 'View'}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={6}>
                                <div className="role-stack" style={{ fontSize: '0.85rem' }}>
                                  <div><strong>Address:</strong> {record.address || 'Not provided'}</div>
                                  <div><strong>City / District / State:</strong> {[record.city, record.district, record.state].filter(Boolean).join(' · ') || 'Not provided'}</div>
                                  <div><strong>Contact email:</strong> {record.contactEmail || 'Not provided'}</div>
                                  <div><strong>Coordinates:</strong> {record.latitude != null && record.longitude != null ? `${record.latitude}, ${record.longitude}` : 'Not available (no marker shown on the map)'}</div>
                                  <div><strong>Source:</strong> {record.dataSource || 'Unknown'}{record.sourceRecordId ? ` · record ${record.sourceRecordId}` : ''}</div>
                                  <div><strong>Imported:</strong> {record.importedAt ? new Date(record.importedAt).toLocaleString() : 'Unknown'}</div>
                                  <div><strong>Verification:</strong> {STATUS_LABEL[statusKey] || statusKey}</div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                    {!loading && content.length === 0 && (
                      <tr><td colSpan={6}><div className="table-empty">{error ? 'Directory unavailable.' : 'No directory records match these filters.'}</div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span className="form-hint">
                  {total === null ? 'Total unavailable' : `Page ${page + 1} of ${Math.max(totalPages, 1)} · ${total} record(s)`}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" disabled={loading || page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" disabled={loading || page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
