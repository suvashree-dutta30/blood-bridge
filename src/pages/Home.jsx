import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Droplets,
  FlaskConical,
  HeartPulse,
  RefreshCw,
  Mail,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import CountUp from '../components/common/CountUp';
import { fetchFacilitySummary, fetchPublicAvailability } from '../services/api';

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
  {
    icon: Users,
    title: 'Donation is captured',
    text: 'Verified donors register with a blood bank and every screened donation enters the ledger.',
  },
  {
    icon: FlaskConical,
    title: 'Stock is reconciled',
    text: 'Blood banks confirm components, groups, and expiry dates against the central record.',
  },
  {
    icon: HeartPulse,
    title: 'A hospital requests',
    text: 'Authorised staff raise a request; the network matches it against compatible available units.',
  },
  {
    icon: Truck,
    title: 'The right unit travels',
    text: 'Matched stock is reserved and coordinated for delivery with urgency built in.',
  },
];

const PROMISES = [
  'Hospital-mediated clinical decision support',
  'A single stock ledger — no double counting',
  'Expiry-first allocation to reduce waste',
  'Institution-scoped, auditable reporting',
];

export default function Home() {
  const [snapshot, setSnapshot] = useState({ hospitals: null, banks: null, districts: [], loading: true, error: false });
  const [availability, setAvailability] = useState({ data: null, loading: true, error: false });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadDirectory() {
      try {
        const summary = await fetchFacilitySummary();
        if (!cancelled) {
          setSnapshot({
            hospitals: summary?.hospitals || null,
            banks: summary?.bloodBanks || null,
            districts: summary?.districts || [],
            loading: false,
            error: false,
          });
        }
      } catch {
        if (!cancelled) setSnapshot({ hospitals: null, banks: null, districts: [], loading: false, error: true });
      }
    }

    async function loadAvailability() {
      try {
        const data = await fetchPublicAvailability();
        if (!cancelled) setAvailability({ data, loading: false, error: false });
      } catch {
        if (!cancelled) setAvailability((prev) => ({ data: prev.data, loading: false, error: true }));
      }
    }

    loadDirectory();
    loadAvailability();
    // Keep public aggregate figures fresh without exposing any private data.
    const timer = setInterval(loadAvailability, 60000);
    const onFocus = () => loadAvailability();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [reloadKey]);

  const metricValue = (value) => (snapshot.loading ? '…' : (value === null ? '—' : value));
  const unitsTracked = availability.data ? availability.data.totalAvailableUnits : null;
  const unitsDisplay = availability.loading
    ? '…'
    : (availability.error && unitsTracked === null ? 'Unavailable' : (unitsTracked ?? 'Unavailable'));
  const hospitalCount = snapshot.hospitals?.total ?? null;
  const bankCount = snapshot.banks?.total ?? null;
  const statusNote = (entry) => {
    if (!entry) return snapshot.error ? 'Backend unavailable' : 'Directory records from the backend';
    return `${entry.verified} verified · ${entry.pending} pending verification`;
  };
  const ledger = [
    { metric: 'Hospital directory records', value: metricValue(hospitalCount), note: statusNote(snapshot.hospitals) },
    { metric: 'Blood-bank directory records', value: metricValue(bankCount), note: statusNote(snapshot.banks) },
    { metric: 'Available blood units', value: unitsDisplay, note: availability.error ? 'Live availability data is currently unavailable' : 'Public aggregate from recorded inventory' },
    { metric: 'Districts covered', value: snapshot.loading ? '…' : (snapshot.districts.length || '0'), note: 'Distinct districts in the directory records' },
  ];
  const groupEntries = availability.data?.byBloodGroup
    ? Object.entries(availability.data.byBloodGroup)
    : [];

  return (
    <>
      {/* ── Nocturne hero ─────────────────────────────────────────────── */}
      <section id="home" className="bb-hero">
        <div className="bb-hero-art" role="img" aria-label="Two hands holding a glowing blood droplet, symbolizing donated blood saving a life" />
        <div className="bb-hero-scrim" aria-hidden="true" />

        <div className="container bb-hero-inner">
          <div className="bb-hero-copy">
            <span className="bb-eyebrow">
              <span className="bb-eyebrow-dot" aria-hidden="true" />
              Centralised hospital &amp; blood bank network
            </span>

            <h1 className="bb-hero-title sheen-heading">
              <span>Blood</span>
              <em>Bridge</em>
            </h1>

            <p className="bb-hero-tagline">One Network. Every Drop. Every Emergency.</p>
            <p className="bb-hero-motto">Donate Blood. Save Lives.</p>

            <p className="bb-hero-lede">
              A single, authoritative blood inventory connecting hospitals, blood banks, and donors —
              so the right unit reaches the right patient without losing time to fragmented records.
            </p>

            <div className="bb-hero-actions">
              <Link to="/login" className="btn btn-primary btn-lg">
                Enter the network
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/register" className="btn btn-ghost btn-lg">
                Register an institution
              </Link>
            </div>

            <p className="bb-hero-note">
              <ShieldCheck size={13} aria-hidden="true" />
              Official network interface · No patient data shown
            </p>
          </div>

          <div className="bb-hero-metrics" aria-label="Network snapshot">
            <div className="bb-metric">
              <span className="bb-metric-value">{snapshot.loading ? '…' : (hospitalCount ?? '—')}</span>
              <span className="bb-metric-label">Hospitals</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{snapshot.loading ? '…' : (bankCount ?? '—')}</span>
              <span className="bb-metric-label">Blood banks</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{unitsDisplay}</span>
              <span className="bb-metric-label">Units available</span>
            </div>
          </div>
        </div>

        <div className="bb-scroll-cue" aria-hidden="true">
          <span>Explore the network</span>
          <span className="bb-scroll-line" />
        </div>
      </section>

      {/* ── Pillars ────────────────────────────────────────────────────── */}
      <section id="services" className="bb-section">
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

      {/* ── Process ────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="bb-section bb-section--tint">
        <div className="container">
          <div className="bb-section-head">
            <span className="bb-kicker">How it works</span>
            <h2 className="bb-section-title sheen-heading">From a donation to a delivery</h2>
            <p className="bb-section-sub">
              Four deliberate steps keep clinical need, compatible stock, and expiry urgency in the
              same conversation.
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

      {/* ── Network ledger ────────────────────────────────────────────────── */}
      <section id="network" className="bb-section">
        <div className="container bb-ledger-layout">
          <div className="bb-ledger-intro">
            <span className="bb-kicker">Network snapshot</span>
            <h2 className="bb-section-title sheen-heading">A clear view of network records</h2>
            <p className="bb-section-sub">
              Figures below come from the live backend directory and public aggregate inventory.
              Private operational data stays behind role-protected sign-in.
            </p>
            <span className="bb-data-flag">
              <ShieldCheck size={13} aria-hidden="true" />
              Live backend data · no fabricated figures
            </span>
            {(snapshot.error || availability.error) && (
              <div style={{ marginTop: 14 }}>
                <p className="form-hint" style={{ marginBottom: 8 }}>
                  The backend is not reachable right now. Counts and availability will appear once it is running.
                </p>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={13} /> Retry
                </button>
              </div>
            )}
          </div>

          <div className="bb-ledger">
            <table className="data-table">
              <caption className="sr-only">Live network figures</caption>
              <thead>
                <tr>
                  <th scope="col">Metric</th>
                  <th scope="col">Value</th>
                  <th scope="col">Context</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((row) => (
                  <tr key={row.metric}>
                    <td>{row.metric}</td>
                    <td><strong>{typeof row.value === 'number' ? <CountUp value={row.value} /> : row.value}</strong></td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="bb-ledger" style={{ marginTop: 20 }}>
              <div className="card-header" style={{ padding: '0 0 10px' }}>
                <div>
                  <div className="card-title" style={{ fontSize: '1rem' }}>Available units by blood group</div>
                  <div className="card-subtitle">Public aggregate · updated automatically</div>
                </div>
              </div>
              {availability.loading ? (
                <p className="form-hint">Loading availability…</p>
              ) : groupEntries.length === 0 ? (
                <p className="form-hint">
                  {availability.error
                    ? 'Live availability data is currently unavailable.'
                    : 'No blood units are currently recorded in inventory.'}
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {groupEntries.map(([group, units]) => (
                    <span key={group} className="badge badge-blood" style={{ padding: '8px 12px' }}>
                      {group}: {units} units
                    </span>
                  ))}
                </div>
              )}
              {availability.data?.asOf && (
                <p className="form-hint" style={{ marginTop: 8 }}>
                  As of {new Date(availability.data.asOf).toLocaleString()}
                </p>
              )}
            </div>

            <div className="bb-ledger" style={{ marginTop: 20 }}>
              <div className="card-header" style={{ padding: '0 0 10px' }}>
                <div>
                  <div className="card-title" style={{ fontSize: '1rem' }}>District-wise facility coverage</div>
                  <div className="card-subtitle">From directory records (verified and pending)</div>
                </div>
              </div>
              {snapshot.districts.length === 0 ? (
                <p className="form-hint">No district information is available from the backend records.</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {snapshot.districts.slice(0, 12).map((entry) => {
                    const name = entry.district || entry.name;
                    return (
                      <span key={name} className="badge badge-neutral" style={{ padding: '8px 12px' }}>
                        {name}: {entry.count}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── About ──────────────────────────────────────────────────────── */}
      <section id="about" className="bb-section bb-section--tint">
        <div className="container bb-split">
          <div className="bb-story">
            <span className="bb-kicker">About the network</span>
            <h2 className="bb-section-title sheen-heading">One nervous system for blood supply</h2>
            <p className="bb-section-sub">
              BloodBridge is a central coordination layer for hospitals, blood banks, and donors.
              Stock, demand, and delivery stay visible to every authorised institution while patient
              details remain out of the public surface.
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
            <div className="bb-promise-signature">Central Medical Grid · Mumbai</div>
          </aside>
        </div>
      </section>

      {/* ── Closing CTA ────────────────────────────────────────────────── */}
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
