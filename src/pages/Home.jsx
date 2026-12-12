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
  Mail,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import CountUp from '../components/common/CountUp';
import { fetchHospitals, fetchBloodBanks, fetchSharedInventory, getToken } from '../services/api';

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
  const [snapshot, setSnapshot] = useState({ hospitals: null, banks: null, units: null, loading: true, error: false });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [h, b] = await Promise.all([fetchHospitals(0, 1), fetchBloodBanks(0, 1)]);
        let units = null;
        if (getToken()) {
          try {
            const inv = await fetchSharedInventory({ size: 200 });
            units = (inv?.content || []).reduce((sum, item) => sum + (Number(item.availableUnits) || 0), 0);
          } catch {
            units = null;
          }
        }
        if (!cancelled) {
          setSnapshot({
            hospitals: typeof h?.totalElements === 'number' ? h.totalElements : (h?.content?.length ?? 0),
            banks: typeof b?.totalElements === 'number' ? b.totalElements : (b?.content?.length ?? 0),
            units,
            loading: false,
            error: false,
          });
        }
      } catch {
        if (!cancelled) setSnapshot({ hospitals: null, banks: null, units: null, loading: false, error: true });
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const metricValue = (value) => (snapshot.loading ? '…' : (value === null ? '—' : value));
  const unitsTracked = snapshot.units;
  const ledger = [
    { metric: 'Partner hospitals', value: metricValue(snapshot.hospitals), note: snapshot.error ? 'Backend unavailable' : 'Approved institutions from the backend directory' },
    { metric: 'Partner blood banks', value: metricValue(snapshot.banks), note: snapshot.error ? 'Backend unavailable' : 'Approved blood banks from the backend directory' },
    { metric: 'Units in network ledger', value: snapshot.loading ? '…' : (unitsTracked === null ? 'Sign in' : unitsTracked), note: 'Available units from shared inventory (requires sign-in)' },
    { metric: 'Network requests', value: 'Sign in', note: 'Request data is role-protected' },
  ];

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
              <span className="bb-metric-value">{snapshot.loading ? '…' : (snapshot.hospitals ?? '—')}</span>
              <span className="bb-metric-label">Hospitals</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{snapshot.loading ? '…' : (snapshot.banks ?? '—')}</span>
              <span className="bb-metric-label">Blood banks</span>
            </div>
            <div className="bb-metric">
              <span className="bb-metric-value">{snapshot.loading ? '…' : (unitsTracked ?? 'Sign in')}</span>
              <span className="bb-metric-label">Units in ledger</span>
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
              Figures below come from the live backend directory. Stock and request figures require sign-in
              and are shown only when the backend supplies them.
            </p>
            <span className="bb-data-flag">
              <ShieldCheck size={13} aria-hidden="true" />
              Live backend data · no fabricated figures
            </span>
          </div>

          <div className="bb-ledger">
            <table className="data-table">
              <caption className="sr-only">Illustrative network figures</caption>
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
