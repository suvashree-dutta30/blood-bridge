import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Droplets,
  FlaskConical,
  HeartPulse,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import CountUp from '../components/common/CountUp';
import StatCard from '../components/common/StatCard';
import { BLOOD_GROUPS } from '../data/mockData';
import { fetchFacilitySummary, fetchHealth, fetchPublicAvailability } from '../services/api';

const PILLARS = [
  {
    icon: Database,
    title: 'One authoritative ledger',
    text: 'Every donation, component, and unit reconciles into a single network-wide inventory — no duplicate counts, no blind spots.',
  },
  {
    icon: ClipboardList,
    title: 'Hospital-mediated requests',
    text: 'Clinical urgency, compatibility, and allocation rules stay consistent from request through release.',
  },
  {
    icon: Clock,
    title: 'Expiry-first allocation',
    text: 'Stock nearing expiry is surfaced early and prioritised, so a gift is never wasted.',
  },
  {
    icon: BarChart3,
    title: 'Audit-ready intelligence',
    text: 'Institution-scoped reporting turns live operations into decisions administrators can defend.',
  },
];

const STEPS = [
  { icon: Users, title: 'Patients', text: 'Browse public hospital and blood-bank information, then submit a blood request after signing in.' },
  { icon: Building2, title: 'Hospitals', text: 'Manage the hospital profile, raise requisitions and follow their status through the network.' },
  { icon: ShieldCheck, title: 'Government blood banks', text: 'Review the request queue, reserve stock and fulfil approved requests under strict ownership rules.' },
  { icon: FlaskConical, title: 'Private blood banks', text: 'Maintain their own inventory and request queue with the same audited workflow.' },
  { icon: HeartPulse, title: 'Central network administration', text: 'Approves institutions, monitors inventory, requests, reports and the West Bengal facility directory.' },
];

const PROMISES = [
  'Hospital-mediated clinical decision support',
  'A single stock ledger — no double counting',
  'Expiry-first allocation to reduce waste',
  'Institution-scoped, auditable reporting',
];

const initialDirectory = { summary: null, loading: true, error: false };
const initialAvailability = { data: null, loading: true, error: false };

export default function Home() {
  const [directory, setDirectory] = useState(initialDirectory);
  const [availability, setAvailability] = useState(initialAvailability);
  const [backendUp, setBackendUp] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [districtQuery, setDistrictQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      const [healthResult, summaryResult, availabilityResult] = await Promise.allSettled([
        fetchHealth(),
        fetchFacilitySummary(),
        fetchPublicAvailability(),
      ]);
      if (cancelled) return;

      setBackendUp(healthResult.status === 'fulfilled');
      setDirectory(summaryResult.status === 'fulfilled'
        ? { summary: summaryResult.value, loading: false, error: false }
        : { summary: null, loading: false, error: true });
      setAvailability(availabilityResult.status === 'fulfilled'
        ? { data: availabilityResult.value, loading: false, error: false }
        : { data: null, loading: false, error: true });
      if (summaryResult.status === 'fulfilled' || availabilityResult.status === 'fulfilled') {
        setLastUpdated(new Date());
      }
    }

    setDirectory((prev) => ({ ...prev, loading: true }));
    setAvailability((prev) => ({ ...prev, loading: true }));
    loadAll();

    const timer = setInterval(loadAll, 60000);
    const onFocus = () => loadAll();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [reloadKey]);

  const summary = directory.summary;
  const hospitalStats = summary?.hospitals || null;
  const bankStats = summary?.bloodBanks || null;
  const districts = summary?.districts || [];
  const districtBreakdown = summary?.districtBreakdown || [];

  const groupValues = useMemo(() => {
    const map = availability.data?.byBloodGroup || null;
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

  const loadingValue = (ready, value) => {
    if (!ready) return '…';
    return value === null || value === undefined ? 'Unavailable' : value;
  };

  const unitsValue = availability.loading
    ? '…'
    : (availability.data ? availability.data.totalAvailableUnits : 'Unavailable');

  const dataNote = directory.error || availability.error
    ? 'Backend data is unavailable right now. No figures are invented.'
    : 'Live aggregate data from the BloodBridge backend.';

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section id="home" className="bb-hero">
        <div className="bb-hero-art" role="img" aria-label="Two hands holding a glowing blood droplet, symbolizing donated blood saving a life" />
        <div className="bb-hero-scrim" aria-hidden="true" />

        <div className="container bb-hero-inner">
          <div className="bb-hero-copy">
            <span className="bb-eyebrow">
              <span className="bb-eyebrow-dot" aria-hidden="true" />
              West Bengal healthcare connectivity network
            </span>

            <h1 className="bb-hero-title sheen-heading">
              <span>Blood</span>
              <em>Bridge</em>
            </h1>

            <p className="bb-hero-tagline">One Network. Every Drop. Every Emergency.</p>
            <p className="bb-hero-motto">Donate Blood. Save Lives.</p>

            <p className="bb-hero-lede">
              A centralized healthcare connectivity platform linking hospitals, blood banks and
              patients across West Bengal into one coordinated digital network — so the right unit
              reaches the right patient without losing time to fragmented records.
            </p>

            <div className="bb-hero-actions">
              <a href="#network" className="btn btn-primary btn-lg">
                Explore Network
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <Link to="/directory?type=HOSPITAL" className="btn btn-ghost btn-lg">Find Hospitals</Link>
              <Link to="/directory?type=BLOOD_BANK" className="btn btn-ghost btn-lg">Find Blood Banks</Link>
            </div>

            <p className="bb-hero-note">
              <ShieldCheck size={13} aria-hidden="true" />
              Public directory and aggregate availability · no patient data shown
            </p>
          </div>

          <div className="bb-hero-metrics" aria-label="Network snapshot">
            <div className="bb-metric">
              <span className="bb-metric-value">{loadingValue(!directory.loading, hospitalStats?.total)}</span>
              <span className="bb-metric-label">Hospitals</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{loadingValue(!directory.loading, bankStats?.total)}</span>
              <span className="bb-metric-label">Blood banks</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{unitsValue}</span>
              <span className="bb-metric-label">Units available</span>
            </div>
          </div>
        </div>

        <div className="bb-scroll-cue" aria-hidden="true">
          <span>Explore the network</span>
          <span className="bb-scroll-line" />
        </div>
      </section>

      {/* ── Live network statistics ──────────────────────────────────── */}
      <section id="network" className="bb-section">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">West Bengal network</span>
            <h2 className="bb-section-title sheen-heading">Live directory and stock statistics</h2>
            <p className="bb-section-sub">
              Figures come from the running backend and database. Directory records include pending
              (unverified) entries; only approved records count as verified facilities.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
              <span className={`badge ${backendUp ? 'badge-info' : backendUp === false ? 'badge-danger' : 'badge-neutral'}`} style={{ padding: '8px 12px' }}>
                {backendUp === null ? 'Checking backend…' : backendUp ? 'Backend connected' : 'Backend unavailable'}
              </span>
              <span className="form-hint">
                {lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : 'Not updated yet'}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setReloadKey((k) => k + 1)} disabled={directory.loading && availability.loading}>
                <RefreshCw size={13} /> Refresh Data
              </button>
            </div>
            {(directory.error || availability.error) && (
              <p className="form-error" role="alert" style={{ marginTop: 12 }}>
                {dataNote} <button type="button" className="link-button" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
              </p>
            )}
          </div>

          <div className="stats-grid">
            <StatCard
              label="Hospitals (directory)"
              value={loadingValue(!directory.loading, hospitalStats?.total)}
              helper={hospitalStats ? `${hospitalStats.verified} verified · ${hospitalStats.pending} pending` : 'Backend unavailable'}
              icon={Building2}
              tone="primary"
            />
            <StatCard
              label="Blood banks (directory)"
              value={loadingValue(!directory.loading, bankStats?.total)}
              helper={bankStats ? `${bankStats.verified} verified · ${bankStats.pending} pending` : 'Backend unavailable'}
              icon={FlaskConical}
              tone="secondary"
            />
            <StatCard
              label="Available blood units"
              value={unitsValue}
              helper={availability.data ? 'Public aggregate from recorded inventory' : 'Live availability data is currently unavailable'}
              icon={Droplets}
              tone="info"
            />
            <StatCard
              label="Districts covered"
              value={loadingValue(!directory.loading, summary ? districts.length : null)}
              helper="Distinct districts in directory records"
              icon={ShieldCheck}
              tone="success"
            />
          </div>
        </div>
      </section>

      {/* ── Blood availability ───────────────────────────────────────── */}
      <section id="availability" className="bb-section bb-section--tint">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">Blood availability</span>
            <h2 className="bb-section-title sheen-heading">Public stock by blood group</h2>
            <p className="bb-section-sub">
              Aggregate available units across the network. No sign-in is required, and no facility,
              batch or patient details are exposed. Groups without recorded data are labelled “No data”
              rather than assumed to be zero.
            </p>
          </div>

          {availability.loading ? (
            <p>Loading availability…</p>
          ) : !availability.data ? (
            <div className="alert alert-danger" role="status">
              Live availability data is currently unavailable.
              <button type="button" className="btn btn-outline btn-sm" style={{ marginLeft: 12 }} onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
            </div>
          ) : (
            <>
              <div className="bb-ledger" style={{ padding: 20 }}>
                {groupValues.map((entry) => (
                  <div key={entry.group} style={{ display: 'grid', gridTemplateColumns: '64px 1fr 110px', alignItems: 'center', gap: 12, marginBottom: 12 }}>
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
                ))}
                <p className="form-hint" style={{ margin: '8px 0 0' }}>
                  {availability.data.asOf ? `As of ${new Date(availability.data.asOf).toLocaleString()}` : 'Public aggregate inventory'}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ── District coverage ────────────────────────────────────────── */}
      <section id="districts" className="bb-section">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">West Bengal coverage</span>
            <h2 className="bb-section-title sheen-heading">District-wise directory coverage</h2>
            <p className="bb-section-sub">
              Hospital and blood-bank records per district, including pending (unverified) directory
              entries. Search to find a district.
            </p>
          </div>

          <div className="bb-ledger" style={{ padding: 20 }}>
            <div className="filter-bar" style={{ marginBottom: 16 }}>
              <div className="filter-field" style={{ flex: '1 1 260px' }}>
                <label className="form-label" htmlFor="home-district-search">Search district</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="home-district-search"
                    className="form-control"
                    style={{ paddingLeft: '34px' }}
                    placeholder="e.g. Kolkata"
                    value={districtQuery}
                    onChange={(e) => setDistrictQuery(e.target.value)}
                  />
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
                  {!directory.loading && filteredDistricts.length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <div className="empty-state">
                          {districtBreakdown.length === 0
                            ? 'No district records are available from the backend.'
                            : 'No district matches your search.'}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="form-hint" style={{ marginTop: 10 }}>
              Total districts represented: {districts.length}. Pending records are not approved facilities.
            </p>
          </div>
        </div>
      </section>

      {/* ── Pillars ──────────────────────────────────────────────────── */}
      <section id="services" className="bb-section bb-section--tint">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">The platform</span>
            <h2 className="bb-section-title sheen-heading">Built around one source of truth</h2>
            <p className="bb-section-sub">
              BloodBridge replaces scattered spreadsheets and phone calls with a calm, coordinated
              operating layer for the entire donor-to-patient journey.
            </p>
          </div>

          <div className="bb-feature-grid">
            {PILLARS.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <article key={pillar.title} className="bb-feature-card">
                  <span className="bb-feature-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="bb-feature-icon"><Icon size={20} aria-hidden="true" /></span>
                  <h3 className="bb-feature-title">{pillar.title}</h3>
                  <p className="bb-feature-text">{pillar.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section id="how-it-works" className="bb-section">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">How BloodBridge works</span>
            <h2 className="bb-section-title sheen-heading">Five roles, one coordinated network</h2>
            <p className="bb-section-sub">
              Every participant works from the same ledger, with permissions scoped to their role.
            </p>
          </div>

          <div className="bb-process">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <article key={step.title} className="bb-process-step">
                  <span className="bb-step-no">{String(index + 1).padStart(2, '0')}</span>
                  <span className="bb-step-icon"><Icon size={19} aria-hidden="true" /></span>
                  <h3 className="bb-step-title">{step.title}</h3>
                  <p className="bb-step-text">{step.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────────────── */}
      <section id="about" className="bb-section bb-section--tint">
        <div className="container bb-split">
          <div className="bb-story">
            <span className="bb-kicker">About the network</span>
            <h2 className="bb-section-title sheen-heading">One nervous system for blood supply</h2>
            <p className="bb-section-sub">
              BloodBridge is a central coordination layer for hospitals, blood banks, and patients
              across West Bengal. Stock, demand, and delivery stay visible to every authorised
              institution while patient details remain out of the public surface.
            </p>
            <ul className="bb-story-list">
              {PROMISES.map((promise) => (
                <li key={promise}>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{promise}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="bb-promise">
            <span className="bb-promise-mark"><Droplets size={20} aria-hidden="true" /></span>
            <h3>Network promise</h3>
            <p>
              A dependable record for every unit, a defensible decision for every request, and a
              faster path from generosity to care.
            </p>
            <div className="bb-promise-signature">West Bengal · India</div>
          </aside>
        </div>
      </section>

      {/* ── Closing CTA ──────────────────────────────────────────────── */}
      <section id="contact" className="bb-cta-wrap">
        <div className="container">
          <div className="bb-cta">
            <div className="bb-cta-copy">
              <span className="bb-kicker">Join the network</span>
              <h2 className="sheen-heading">Ready to coordinate every drop?</h2>
              <p>
                Register your hospital or blood bank and start working from one authoritative blood
                inventory.
              </p>
            </div>
            <div className="bb-cta-actions">
              <Link to="/register" className="btn btn-primary btn-lg">
                Register institution
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a className="btn btn-ghost btn-lg" href="mailto:support@bloodbridge.org">
                <Mail size={16} aria-hidden="true" />
                support@bloodbridge.org
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
