import React, { useEffect, useState } from 'react';
import { BedDouble, Building2, FlaskConical, Plus, Search } from 'lucide-react';
import Modal from '../components/common/Modal';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { BLOOD_BANKS, NETWORK_HOSPITALS } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import { fetchHospitals, fetchBloodBanks } from '../services/api';

export function HospitalsContent() {
  const { isPreview } = useAuth();
  const [query, setQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [realHospitals, setRealHospitals] = useState([]);
  const [realBanksCount, setRealBanksCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    Promise.all([fetchHospitals(0, 200), fetchBloodBanks(0, 200)])
      .then(([hData, bData]) => {
        setRealHospitals(hData?.content || []);
        setRealBanksCount((bData?.content || []).length);
      })
      .catch(() => setError('Could not load hospitals from server.'))
      .finally(() => setLoading(false));
  }, [isPreview]);

  const hospitals = isPreview ? NETWORK_HOSPITALS : realHospitals;
  const bloodBanksCount = isPreview ? BLOOD_BANKS.length : (realBanksCount ?? 0);

  const filtered = hospitals.filter((hospital) => {
    const haystack = `${hospital.name || ''} ${hospital.code || ''} ${hospital.city || ''} ${hospital.contact || hospital.contactPhone || ''} ${hospital.contactEmail || ''} ${hospital.registrationNumber || ''}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const totalBeds = hospitals.reduce((sum, hospital) => sum + (Number(hospital.beds) || 0), 0);

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Registered Hospitals" value={hospitals.length} helper="On BloodBridge network" icon={Building2} tone="primary" />
        <StatCard label="Total Beds Covered" value={totalBeds} helper="Across network hospitals" icon={BedDouble} tone="info" />
        <StatCard label="Linked Blood Banks" value={bloodBanksCount} helper="Coordinated supply partners" icon={FlaskConical} tone="success" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Network Hospitals</div>
            <div className="card-subtitle">Hospital partners registered on the BloodBridge network</div>
          </div>
          {isPreview && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>
              <Plus size={14} />
              Add Hospital (demo)
            </button>
          )}
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="form-error" role="alert">{error}</div>}
          {loading && <p>Loading hospitals…</p>}
          <div className="filter-bar">
            <div className="filter-field" style={{ flex: '2 1 220px' }}>
              <label className="form-label" htmlFor="hospital-search">Search</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="hospital-search"
                  className="form-control"
                  style={{ paddingLeft: '34px' }}
                  placeholder="Search by name, city, contact"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
              </div>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hospital</th>
                  <th>Reg / Code</th>
                  <th>City</th>
                  <th>Beds</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((hospital) => (
                  <tr key={hospital.id}>
                    <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{hospital.name}</td>
                    <td><span className="badge badge-blood">{hospital.code || hospital.registrationNumber || '—'}</span></td>
                    <td>{hospital.city || '—'}</td>
                    <td>{hospital.beds ?? '—'}</td>
                    <td>{hospital.contact || hospital.contactPhone || '—'}</td>
                    <td>{hospital.email || hospital.contactEmail || '—'}</td>
                    <td>
                      <StatusBadge status={(hospital.verificationStatus || 'active').toString().toLowerCase()} />
                    </td>
                  </tr>
                ))}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">No hospitals match your search.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isPreview && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Add Hospital (demo)"
          subtitle="Demo only — not saved to backend"
          footer={
            <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>Close</button>
          }
        >
          <p className="form-hint">Adding hospitals is not available in this admin view. Use registration/approval workflow or backend tools.</p>
        </Modal>
      )}
    </>
  );
}
