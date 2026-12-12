import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, MapPin, Menu, Phone, ShieldCheck, X } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Directory', to: '/directory' },
  { label: 'Map', to: '/map' },
  { label: 'About', hash: 'about' },
  { label: 'How It Works', hash: 'how-it-works' },
  { label: 'Services', hash: 'services' },
  { label: 'Contact', hash: 'contact' },
];

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const scrollToHash = (hash, delay = 0) => {
    window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, delay);
  };

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (item.to) {
      navigate(item.to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (item.hash) {
      if (location.pathname !== '/') {
        navigate(`/#${item.hash}`);
        scrollToHash(item.hash, 120);
      } else {
        scrollToHash(item.hash);
        if (window.history?.replaceState) {
          window.history.replaceState(null, '', `/#${item.hash}`);
        }
      }
    }
  };

  return (
    <div className="public-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="public-header">
        <div className="container public-header-inner">
          <Link to="/" aria-label="BloodBridge home">
            <BrandLogo />
          </Link>

          <nav className="public-nav-desktop" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="public-nav-link"
                onClick={() => handleNavClick(item)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="public-nav-actions">
            <Link to="/login" className="btn btn-outline btn-sm">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm public-nav-register">
              Register
            </Link>
            <button
              type="button"
              className="public-mobile-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="public-mobile-navigation"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="public-mobile-drawer" id="public-mobile-navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="public-mobile-link"
                onClick={() => handleNavClick(item)}
              >
                {item.label}
              </button>
            ))}
            <div style={{ display: 'flex', gap: '10px', paddingTop: '8px' }}>
              <Link
                to="/login"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => setMobileOpen(false)}
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer id="footer" className="public-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <BrandLogo light />
              <p className="footer-brand-copy">
                A centralized healthcare connectivity network for West Bengal, connecting patients,
                registered hospitals and blood banks around one authoritative blood inventory.
              </p>
              <div className="footer-status-pill">
                <ShieldCheck size={14} />
                Public directory &amp; aggregate availability · no patient data
              </div>
            </div>

            <div>
              <h4 className="footer-heading">Quick Links</h4>
              <ul className="footer-list">
                <li>
                  <button type="button" onClick={() => handleNavClick({ to: '/' })}>
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavClick({ hash: 'about' })}>
                    About Network
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavClick({ hash: 'how-it-works' })}>
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNavClick({ hash: 'services' })}>
                    Services
                  </button>
                </li>
                <li>
                  <Link to="/login">Network Login</Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="footer-heading">Project Information</h4>
              <ul className="footer-list">
                <li>West Bengal healthcare connectivity project</li>
                <li>Stack: React + Spring Boot + MySQL</li>
                <li>Single authoritative stock ledger</li>
                <li>Public aggregate reporting only</li>
              </ul>
            </div>

            <div>
              <h4 className="footer-heading">Contact</h4>
              <ul className="footer-list">
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={14} /> support@bloodbridge.org
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Phone size={14} /> Helpline published by the network administrator
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={14} /> West Bengal, India
                </li>
                <li>
                  <Link to="/register">Register institution</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 BloodBridge Project. All rights reserved.</span>
            <span>Built for educational &amp; DSA microproject study · West Bengal, India</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
