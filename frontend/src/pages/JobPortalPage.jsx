import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ArrowLeft, ExternalLink } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import ContactCtaSection from '../components/ContactCtaSection';
import { ACTION_LINKS } from '../config/siteConfig';

export default function JobPortalPage() {
  return (
    <PublicLayout
      title="Job Portal — Stepway Trainings"
      description="Stepway Trainings Job Portal destination for Practical Accountant Training students."
    >
      <section className="sw-page-hero">
        <div className="sw-container">
          <Link to="/" className="sw-back-crumb">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Course Overview</span>
          </Link>
          <span className="sw-section-kicker">100% Job Support</span>
          <h1 className="sw-page-title">Job Portal</h1>
          <div className="title-green-divider sw-hero-divider" />
          <p className="sw-page-lead">
            Dedicated destination for Stepway Trainings&rsquo; Job Portal.
          </p>
        </div>
      </section>

      <section className="sw-section sw-section-cream">
        <div className="sw-container">
          {ACTION_LINKS.jobPortalUrl ? (
            <div className="sw-empty-placeholder-card">
              <Briefcase size={32} className="sw-placeholder-icon" aria-hidden="true" />
              <h2 className="sw-placeholder-heading">Stepway Job Portal</h2>
              <p className="sw-placeholder-text">
                Proceed to the configured Job Portal destination below.
              </p>
              <a
                href={ACTION_LINKS.jobPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-signin-glossy sw-hero-primary-btn"
                style={{ marginTop: '0.75rem' }}
              >
                <span className="btn-sheen" />
                <span className="btn-label sw-btn-label-flex">
                  <span>Open Job Portal</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </span>
              </a>
            </div>
          ) : (
            <div className="sw-empty-placeholder-card">
              <Briefcase size={32} className="sw-placeholder-icon" aria-hidden="true" />
              <h2 className="sw-placeholder-heading">Job Portal Coming Soon</h2>
              <p className="sw-placeholder-text">
                The Job Portal destination URL has not been configured yet. Once supplied, it can be
                enabled in <code>frontend/src/config/siteConfig.js</code> under{' '}
                <code>ACTION_LINKS.jobPortalUrl</code>.
              </p>
            </div>
          )}
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}
