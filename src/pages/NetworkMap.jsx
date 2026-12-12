import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, MapPin, Building2, FlaskConical, Search, SlidersHorizontal, RefreshCw } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import FacilityMap from '../components/map/FacilityMap';
import { useAuth } from '../context/AuthContext';
import { fetchHospitals, fetchBloodBanks, getToken } from '../services/api';

const FILTER_TYPES = [
  { value: 'all', label: 'All facilities' },
  { value: 'hospital', label: 'Hospitals only' },
  { value: 'bloodbank', label: 'Blood banks only' },
];

/**
 * Map a backend HospitalDto to the FacilityMap facility shape.
 */
function mapHospitalToFacility(h) {
  return {
    id: `hosp-${h.id}`,
    name: h.name,
    type: 'hospital',
    lat: h.latitude,
    lon: h.longitude,
    address: h.address,
    city: h.city,
    state: h.state,
    contact: h.contactPhone,
    email: h.contactEmail,
    source: 'backend',
    verificationStatus: h.verificationStatus,
    registrationNumber: h.registrationNumber,
    beds: h.beds,
  };
}

/**
 * Map a backend BloodBankDto to the FacilityMap facility shape.
 */
function mapBloodBankToFacility(b) {
  return {
    id: `bank-${b.id}`,
    name: b.name,
    type: 'bloodbank',
    lat: b.latitude,
    lon: b.longitude,
    address: b.address,
    city: b.city,
    state: b.state,
    contact: b.contactPhone,
    email: b.contactEmail,
    source: 'backend',
    ownershipType: b.ownershipType,
    code: b.code,
    verificationStatus: b.verificationStatus,
  };
}

export default function NetworkMap() {
  const { user } = useAuth();
  const [filterType, setFilterType] = useState('all');
  const [district, setDistrict] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null); // 'unauthorized' | 'network' | null
  const [apiLoaded, setApiLoaded] = useState(false); // true once we've attempted the API call
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [hospitals, bloodBanks] = await Promise.all([
          fetchHospitals(),
          fetchBloodBanks(),
        ]);

        if (!cancelled) {
          const mapped = [
            ...hospitals.map(mapHospitalToFacility),
            ...bloodBanks.map(mapBloodBankToFacility),
          ];
          setFacilities(mapped);
          setApiError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          setApiError('unauthorized');
        } else {
          setApiError('network');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setApiLoaded(true);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [reloadKey]);

  // Determine which facilities to display:
  // - If API has been attempted and succeeded → use API data (labelled "Live data from backend")
  // Public map: only real backend facilities are shown; failures show an honest empty state.
  const activeFacilities = facilities;

  // Extract unique districts from active data for the dropdown
  const activeDistricts = useMemo(
    () => [
      ...new Set(activeFacilities.map((f) => f.city).filter(Boolean)),
    ],
    [activeFacilities],
  );

  const filteredFacilities = useMemo(() => {
    return activeFacilities.filter((f) => {
      if (filterType !== 'all' && f.type !== filterType) return false;
      if (district && f.city !== district) return false;
      if (searchQuery) {
        const haystack = `${f.name} ${f.address} ${f.contact}`.toLowerCase();
        if (!haystack.includes(searchQuery.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [filterType, district, searchQuery, activeFacilities]);

  const hospitalCount = filteredFacilities.filter((f) => f.type === 'hospital').length;
  const bloodBankCount = filteredFacilities.filter((f) => f.type === 'bloodbank').length;

  const isLoggedIn = Boolean(user && getToken());

  return (
    <>
      <div className="stats-grid">
        <StatCard
          label={'Live Facilities'}
          value={filteredFacilities.length}
          helper={'Live data from backend API'}
          icon={MapPin}
          tone="primary"
        />
        <StatCard
          label="Hospitals"
          value={hospitalCount}
          helper={'Live hospital locations from backend'}
          icon={Building2}
          tone="info"
        />
        <StatCard
          label="Blood Banks"
          value={bloodBankCount}
          helper={'Live blood bank locations from backend'}
          icon={FlaskConical}
          tone="success"
        />
        <StatCard
          label="Region"
          value="West Bengal"
          helper={'Live facilities from backend'}
          icon={MapPin}
          tone="secondary"
        />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Network Facility Map</div>
            <div className="card-subtitle">
              Interactive map of hospitals and blood banks across West Bengal.
              Markers show facility name, address, and contact on click.
            </div>
          </div>
          <Link to="/login" className="btn btn-outline btn-sm">
            Login to access network directory
          </Link>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading && apiLoaded === false ? (
            <div className="alert alert-info" style={{ padding: '12px 24px', marginBottom: 0 }}>
              <RefreshCw size={16} style={{ marginRight: 8 }} />
              <strong>Loading live facility data from backend...</strong>
            </div>
          ) : apiError === 'unauthorized' ? (
            // 401 — not logged in or token expired
            <div className="alert alert-warning" style={{ padding: '12px 24px', marginBottom: 0 }}>
              <AlertTriangle size={16} style={{ marginRight: 8 }} />
              <strong>Authentication required.</strong>
              Please log in to view live facility data from the backend.
            </div>
          ) : apiError === 'network' ? (
            // Network error
            <div className="alert alert-danger" style={{ padding: '12px 24px', marginBottom: 0 }}>
              <AlertTriangle size={16} style={{ marginRight: 8 }} />
              <strong>Unable to connect to the backend.</strong>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setApiError(null);
                  setApiLoaded(false);
                  setReloadKey((k) => k + 1);
                }}
                className="btn btn-sm btn-outline"
                style={{ marginLeft: 12 }}
              >
                Retry
              </button>
            </div>
          ) : (
            // API data loaded successfully
            <div className="alert alert-success" style={{ padding: '12px 24px', marginBottom: 0 }}>
              <MapPin size={16} style={{ marginRight: 8 }} />
              <strong>Live data from backend API.</strong>
              {facilities.length === 0
                ? 'No facilities with valid coordinates found.'
                : `${facilities.length} facility(ies) loaded from the backend.`}
            </div>
          )}

          {/* Filters */}
          <div className="filter-bar" style={{ padding: '16px 24px', borderBottom: '1px solid var(--color-border)' }}>
            <div className="filter-field" style={{ flex: '1 1 260px' }}>
              <label className="form-label">Facility type</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {FILTER_TYPES.map((ft) => (
                  <button
                    key={ft.value}
                    type="button"
                    onClick={() => setFilterType(ft.value)}
                    className={`btn btn-sm ${
                      filterType === ft.value
                        ? 'btn-primary'
                        : 'btn-outline'
                    }`}
                  >
                    {ft.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-field" style={{ flex: '1 1 200px' }}>
              <label className="form-label">District</label>
              <select
                className="form-control"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              >
                <option value="">All districts</option>
                {activeDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-field" style={{ flex: '1 1 260px' }}>
              <label className="form-label">Search facility name</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="form-control"
                  style={{ paddingLeft: '34px' }}
                  placeholder="Search by name, address, contact"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: '11px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-text-muted)',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ height: '60vh', minHeight: '500px' }}>
            <FacilityMap facilities={filteredFacilities} />
          </div>
        </div>
      </div>
    </>
  );
}
