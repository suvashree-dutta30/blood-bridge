import React, { useState } from 'react';
import { BedDouble, Building2, FlaskConical, Plus, Search } from 'lucide-react';
import Modal from '../components/common/Modal';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { BLOOD_BANKS, NETWORK_HOSPITALS } from '../data/mockData';

export function HospitalsContent() {
  const [query, setQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filtered = NETWORK_HOSPITALS.filter((hospital) => {
    const haystack = `${hospital.name} ${hospital.code} ${hospital.city} ${hospital.contact}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const totalBeds = NETWORK_HOSPITALS.reduce((sum, hospital) => sum + (hospital.beds || 0), 0);

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Registered Hospitals" value={NETWORK_HOSPITALS.length} helper="On BloodBridge network" icon={Building2} tone="primary" />
        <StatCard label="Total Beds Covered" value={totalBeds} helper="Across network hospitals" icon={BedDouble} tone="info" />
        <StatCard label="Linked Blood Banks" value={BLOOD_BANKS.length} helper="Coordinated supply partners" icon={FlaskConical} tone="success" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Network Hospitals</div>
            <div className="card-subtitle">Hospital partners registered on the BloodBridge network</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>
            <Plus size={14} />
            Add Hospital
          </button>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                  <th>Code</th>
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
                    <td><span className="badge badge-blood">{hospital.code}</span></td>
                    <td>{hospital.city}</td>
                    <td>{hospital.beds}</td>
                    <td>{hospital.contact}</td>
                    <td>{hospital.email}</td>
                    <td>
                      <StatusBadge status="active" />
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Hospital"
        subtitle="Register a new hospital to the BloodBridge network"
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={() => setIsModalOpen(false)}>Save</button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Hospital name</label>
            <input className="form-control" placeholder="City General Hospital" />
          </div>
          <div className="form-group">
            <label className="form-label">Code</label>
            <input className="form-control" placeholder="CGH" />
          </div>
          <div className="form-group">
            <label className="form-label">City</label>
            <input className="form-control" placeholder="Mumbai" />
          </div>
          <div className="form-group">
            <label className="form-label">Total beds</label>
            <input className="form-control" type="number" min={0} placeholder="300" />
          </div>
          <div className="form-group">
            <label className="form-label">Contact</label>
            <input className="form-control" placeholder="+91 22 0000 0000" />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-control" type="email" placeholder="blood@hospital.org" />
          </div>
        </div>
      </Modal>
    </>
  );
}
