import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Briefcase, LogIn, Menu, X, ExternalLink, MessageSquarePlus, UserPlus } from 'lucide-react';
import StepwayLogo from './StepwayLogo';
import EnquiryModal from './EnquiryModal';
import { ACTION_LINKS, CONTACT_INFO } from '../config/siteConfig';

const PAGE_LINKS = [
  { label: 'Course', to: '/', end: true },
  { label: '100% Real-Time Practice', to: '/real-time-practice' },
  { label: 'Success Stories', to: '/success-stories' },
  { label: 'Reviews & Ratings', to: '/reviews-ratings' },
];

export default function PublicLayout({ title, description, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', description);
      }
    }
  }, [title, description]);

  return (
    <div className="sw-landing-root">
      {/* Shared Header */}
      <header className="sw-header">
        <div className="sw-container sw-header-inner">
          <Link to="/" className="sw-brand-link" aria-label="Stepway Trainings Course Home">
            <StepwayLogo height={46} />
          </Link>

          <nav className="sw-nav-desktop" aria-label="Primary navigation">
            <ul className="sw-nav-list">
              {PAGE_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `sw-nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="sw-header-actions">
            <button
              type="button"
              className="sw-btn-outline sw-action-btn sw-enquire-btn"
              onClick={() => setEnquiryOpen(true)}
            >
              <MessageSquarePlus size={16} aria-hidden="true" />
              <span>Enquire</span>
            </button>

            {ACTION_LINKS.jobPortalUrl ? (
              <a
                href={ACTION_LINKS.jobPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sw-btn-outline sw-action-btn"
              >
                <Briefcase size={16} aria-hidden="true" />
                <span>Job Portal</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : (
              <NavLink
                to="/job-portal"
                className={({ isActive }) =>
                  `sw-btn-outline sw-action-btn ${isActive ? 'is-active-action' : ''}`
                }
              >
                <Briefcase size={16} aria-hidden="true" />
                <span>Job Portal</span>
              </NavLink>
            )}

            <NavLink
              to="/register"
              className={({ isActive }) =>
                `sw-btn-outline sw-action-btn sw-register-btn ${isActive ? 'is-active-action' : ''}`
              }
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>Register</span>
            </NavLink>

            {ACTION_LINKS.loginMode === 'external' && ACTION_LINKS.loginUrl ? (
              <a href={ACTION_LINKS.loginUrl} className="btn-signin-glossy sw-login-btn">
                <span className="btn-sheen" />
                <span className="btn-label sw-btn-label-flex">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Login</span>
                </span>
              </a>
            ) : (
              <Link to="/login" className="btn-signin-glossy sw-login-btn">
                <span className="btn-sheen" />
                <span className="btn-label sw-btn-label-flex">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Login</span>
                </span>
              </Link>
            )}

            <button
              type="button"
              className="sw-mobile-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-controls="sw-mobile-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav id="sw-mobile-drawer" className="sw-mobile-drawer" aria-label="Mobile navigation">
            <ul className="sw-mobile-nav-list">
              {PAGE_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `sw-mobile-nav-link ${isActive ? 'is-active' : ''}`
                    }
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="sw-mobile-actions">
              <button
                type="button"
                className="sw-btn-outline sw-action-btn sw-full-width sw-enquire-btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEnquiryOpen(true);
                }}
              >
                <MessageSquarePlus size={16} aria-hidden="true" />
                <span>Enquire</span>
              </button>

              {ACTION_LINKS.jobPortalUrl ? (
                <a
                  href={ACTION_LINKS.jobPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sw-btn-outline sw-action-btn sw-full-width"
                >
                  <Briefcase size={16} aria-hidden="true" />
                  <span>Job Portal</span>
                </a>
              ) : (
                <Link
                  to="/job-portal"
                  className="sw-btn-outline sw-action-btn sw-full-width"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Briefcase size={16} aria-hidden="true" />
                  <span>Job Portal</span>
                </Link>
              )}

              <Link
                to="/register"
                className="sw-btn-outline sw-action-btn sw-full-width sw-register-btn"
                onClick={() => setMobileMenuOpen(false)}
              >
                <UserPlus size={16} aria-hidden="true" />
                <span>Register</span>
              </Link>

              <Link
                to="/login"
                className="btn-signin-glossy sw-login-btn sw-full-width"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="btn-sheen" />
                <span className="btn-label sw-btn-label-flex">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Login</span>
                </span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Page Content */}
      <main>{children}</main>

      {/* Shared Footer */}
      <footer className="sw-footer">
        <div className="sw-container sw-footer-inner">
          <div className="sw-footer-brand">
            <StepwayLogo height={38} />
            <p className="sw-footer-address">{CONTACT_INFO.address}</p>
          </div>
          <div className="sw-footer-links">
            <Link to="/">Course</Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/real-time-practice">100% Real-Time Practice</Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/success-stories">Success Stories</Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/reviews-ratings">Reviews &amp; Ratings</Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/job-portal">Job Portal</Link>
            <span aria-hidden="true">&bull;</span>
            <Link to="/login">Login</Link>
            <span aria-hidden="true">&bull;</span>
            <a href={`tel:${CONTACT_INFO.phones[0]}`}>{CONTACT_INFO.phones[0]}</a>
            <span aria-hidden="true">&bull;</span>
            <a href={`tel:${CONTACT_INFO.phones[1]}`}>{CONTACT_INFO.phones[1]}</a>
          </div>
        </div>
      </footer>

      <EnquiryModal isOpen={enquiryOpen} onClose={() => setEnquiryOpen(false)} />
    </div>
  );
}
