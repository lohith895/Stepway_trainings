import React, { useState } from 'react';
import {
  Phone,
  MapPin,
  Clock,
  Award,
  Briefcase,
  Laptop,
  BookOpen,
  ChevronDown,
  CheckCircle2,
  Calendar,
  Menu,
  X,
  LogIn,
  ExternalLink,
  Image as ImageIcon,
  MessageSquareQuote,
  Sparkles,
  ArrowRight,
  Layers,
  MessageCircle,
  UserPlus,
} from 'lucide-react';
import StepwayLogo from './StepwayLogo';
import CourseCharts from './CourseCharts';
import {
  ACTION_LINKS,
  BROCHURE_TOTALS,
  CONTACT_INFO,
  COURSE_HIGHLIGHTS,
  COURSE_MODULES,
  HERO_CONTENT,
  LEARNING_PATH,
  PRACTICE_PILLARS,
  REVIEWS,
  SCREENSHOT_PLACEHOLDERS,
  STEPWAY_OVERVIEW,
  SUCCESS_STORIES,
} from '../config/siteConfig';

const NAV_ITEMS = [
  { label: 'What is Stepway?', href: '#what-is-stepway' },
  { label: 'Course Content', href: '#course-content' },
  { label: '100% Real-Time Practice', href: '#real-time-practice' },
  { label: 'Success Stories', href: '#success-stories' },
  { label: 'Reviews & Ratings', href: '#reviews-ratings' },
];

export default function LandingPage({ onNavigateToLogin }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState(() => new Set([1]));
  const [jobPortalNotice, setJobPortalNotice] = useState(false);

  const toggleModule = (modNum) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(modNum)) {
        next.delete(modNum);
      } else {
        next.add(modNum);
      }
      return next;
    });
  };

  const expandAllModules = () => {
    setExpandedModules(new Set(COURSE_MODULES.map((m) => m.number)));
  };

  const collapseAllModules = () => {
    setExpandedModules(new Set());
  };

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLoginClick = () => {
    setMobileMenuOpen(false);
    if (ACTION_LINKS.loginUrl) {
      window.location.href = ACTION_LINKS.loginUrl;
    } else if (onNavigateToLogin) {
      onNavigateToLogin();
    }
  };

  const handleRegisterClick = () => {
    setMobileMenuOpen(false);
    window.location.href = '/register';
  };

  const handleJobPortalClick = (e) => {
    setMobileMenuOpen(false);
    if (!ACTION_LINKS.jobPortalUrl) {
      e.preventDefault();
      setJobPortalNotice(true);
    }
  };

  return (
    <div className="sw-landing-root">
      {/* =========================================================
          1. STICKY HEADER & NAVIGATION
          ========================================================= */}
      <header className="sw-header">
        <div className="sw-container sw-header-inner">
          <a
            href="#top"
            className="sw-brand-link"
            onClick={(e) => handleNavClick(e, '#top')}
            aria-label="Stepway Trainings Home"
          >
            <StepwayLogo height={46} />
          </a>

          <nav className="sw-nav-desktop" aria-label="Primary navigation">
            <ul className="sw-nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="sw-nav-link"
                    onClick={(e) => handleNavClick(e, item.href)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="sw-header-actions">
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
              <button
                type="button"
                className="sw-btn-outline sw-action-btn"
                onClick={handleJobPortalClick}
              >
                <Briefcase size={16} aria-hidden="true" />
                <span>Job Portal</span>
              </button>
            )}

            <button
              type="button"
              className="sw-btn-outline sw-action-btn sw-register-btn"
              onClick={handleRegisterClick}
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>Register</span>
            </button>

            <button
              type="button"
              className="btn-signin-glossy sw-login-btn"
              onClick={handleLoginClick}
            >
              <span className="btn-sheen" />
              <span className="btn-label sw-btn-label-flex">
                <LogIn size={16} aria-hidden="true" />
                <span>Login</span>
              </span>
            </button>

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
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="sw-mobile-nav-link"
                    onClick={(e) => handleNavClick(e, item.href)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="sw-mobile-actions">
              <button
                type="button"
                className="sw-btn-outline sw-action-btn sw-full-width"
                onClick={handleJobPortalClick}
              >
                <Briefcase size={16} aria-hidden="true" />
                <span>Job Portal</span>
              </button>
              <button
                type="button"
                className="sw-btn-outline sw-action-btn sw-full-width sw-register-btn"
                onClick={handleRegisterClick}
              >
                <UserPlus size={16} aria-hidden="true" />
                <span>Register</span>
              </button>
              <button
                type="button"
                className="btn-signin-glossy sw-login-btn sw-full-width"
                onClick={handleLoginClick}
              >
                <span className="btn-sheen" />
                <span className="btn-label sw-btn-label-flex">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Login</span>
                </span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Job Portal Notice Modal (only shown when jobPortalUrl is not yet configured in siteConfig.js) */}
      {jobPortalNotice && (
        <div
          className="sw-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-portal-modal-title"
        >
          <div className="sw-modal-card">
            <div className="sw-modal-header">
              <h2 id="job-portal-modal-title" className="sw-modal-title">
                Job Portal Link Not Configured Yet
              </h2>
              <button
                type="button"
                className="sw-modal-close"
                aria-label="Close notice"
                onClick={() => setJobPortalNotice(false)}
              >
                <X size={20} />
              </button>
            </div>
            <p className="sw-modal-body">
              The Job Portal destination URL can be configured in{' '}
              <code>frontend/src/config/siteConfig.js</code> under <code>ACTION_LINKS.jobPortalUrl</code>.
            </p>
            <p className="sw-modal-body">
              For enquiries regarding 100% Job Support, call{' '}
              <a href={`tel:${CONTACT_INFO.phones[0]}`} className="sw-inline-link">
                {CONTACT_INFO.phones[0]}
              </a>{' '}
              or{' '}
              <a href={`tel:${CONTACT_INFO.phones[1]}`} className="sw-inline-link">
                {CONTACT_INFO.phones[1]}
              </a>
              .
            </p>
            <div className="sw-modal-footer">
              <button
                type="button"
                className="btn-signin-glossy sw-modal-ok-btn"
                onClick={() => setJobPortalNotice(false)}
              >
                <span className="btn-sheen" />
                <span className="btn-label">Close</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main id="top">
        {/* =========================================================
            HERO SECTION
            ========================================================= */}
        <section className="sw-hero-section">
          <div className="sw-container sw-hero-grid">
            <div className="sw-hero-copy">
              <div className="sw-course-eyebrow">
                <Award size={15} aria-hidden="true" />
                <span>
                  {CONTACT_INFO.brand} &bull; {CONTACT_INFO.courseName}
                </span>
              </div>

              <h1 className="sw-hero-title">{HERO_CONTENT.headline}</h1>
              <div className="title-green-divider sw-hero-divider" />

              <p className="sw-hero-subtitle">{HERO_CONTENT.supportingMessage}</p>

              {/* Published Course Facts */}
              <div className="sw-hero-facts" aria-label="Course facts">
                <div className="sw-fact-pill">
                  <Clock size={15} aria-hidden="true" />
                  <span>3-month course</span>
                </div>
                <div className="sw-fact-pill">
                  <Award size={15} aria-hidden="true" />
                  <span>Certified course</span>
                </div>
                <div className="sw-fact-pill sw-fact-maroon">
                  <Briefcase size={15} aria-hidden="true" />
                  <span>100% Job Support</span>
                </div>
                <div className="sw-fact-pill">
                  <BookOpen size={15} aria-hidden="true" />
                  <span>538 total hours (192 class + 346 practice)</span>
                </div>
                <div className="sw-fact-pill">
                  <Laptop size={15} aria-hidden="true" />
                  <span>Online access for 1 year</span>
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="sw-hero-cta-row">
                <a
                  href="#course-content"
                  className="btn-signin-glossy sw-hero-primary-btn"
                  onClick={(e) => handleNavClick(e, '#course-content')}
                >
                  <span className="btn-sheen" />
                  <span className="btn-label sw-btn-label-flex">
                    <span>Explore Course</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </span>
                </a>

                <a
                  href="#contact-stepway"
                  className="sw-btn-outline sw-hero-secondary-btn"
                  onClick={(e) => handleNavClick(e, '#contact-stepway')}
                >
                  <Phone size={16} aria-hidden="true" />
                  <span>Contact Stepway</span>
                </a>
              </div>

              {/* Direct Contact Strip */}
              <div className="sw-hero-contact-bar">
                <div className="sw-hero-contact-item">
                  <Phone size={15} aria-hidden="true" />
                  <span>
                    <a href={`tel:${CONTACT_INFO.phones[0]}`}>{CONTACT_INFO.phones[0]}</a>
                    {' / '}
                    <a href={`tel:${CONTACT_INFO.phones[1]}`}>{CONTACT_INFO.phones[1]}</a>
                  </span>
                </div>
                <div className="sw-hero-contact-item">
                  <MapPin size={15} aria-hidden="true" />
                  <span>{CONTACT_INFO.address}</span>
                </div>
              </div>
            </div>

            {/* Right Visual: Meaningful "100% Practical & Real-Time Training" Treatment */}
            <aside
              className="sw-hero-visual-card"
              aria-label="100% practical and real-time training overview"
            >
              <div className="glossy-sheen-overlay" aria-hidden="true" />
              <div className="sw-visual-badge">100% Practical &amp; Real-Time Training</div>
              <h2 className="sw-visual-heading">
                Built on {BROCHURE_TOTALS.totalHours} Hours of Structured Learning &amp; Practice
              </h2>

              <div className="sw-visual-hours-row">
                <div className="sw-visual-hour-box">
                  <span className="sw-hour-num">{BROCHURE_TOTALS.classHours}</span>
                  <span className="sw-hour-label">Class Hours</span>
                </div>
                <div className="sw-visual-plus" aria-hidden="true">
                  +
                </div>
                <div className="sw-visual-hour-box sw-hour-highlight">
                  <span className="sw-hour-num">{BROCHURE_TOTALS.practiceHours}</span>
                  <span className="sw-hour-label">Practice Hours</span>
                </div>
              </div>

              <div
                className="sw-visual-ratio-bar"
                role="img"
                aria-label="192 class hours versus 346 practice hours"
              >
                <div
                  className="sw-ratio-class"
                  style={{
                    width: `${(BROCHURE_TOTALS.classHours / BROCHURE_TOTALS.totalHours) * 100}%`,
                  }}
                />
                <div
                  className="sw-ratio-practice"
                  style={{
                    width: `${(BROCHURE_TOTALS.practiceHours / BROCHURE_TOTALS.totalHours) * 100}%`,
                  }}
                />
              </div>

              <ul className="sw-visual-checklist">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>Real company GST invoices &amp; business data</span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>TallyPrime 7.2 (Basic, Advanced, Technical &amp; Reports)</span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>GST, E-Way Bill &amp; E-Invoice portal logins provided</span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>TDS, TCS &amp; online Income Tax (ITR-1 to ITR-5)</span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>Special Sunday classes for real-time practice</span>
                </li>
              </ul>
            </aside>
          </div>
        </section>

        {/* =========================================================
            2. WHAT IS STEPWAY?
            ========================================================= */}
        <section id="what-is-stepway" className="sw-section sw-section-cream">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">About the Institute</span>
              <h2 className="sw-section-title">What is Stepway?</h2>
              <p className="sw-section-lead">{STEPWAY_OVERVIEW.tagline}</p>
            </div>

            <div className="sw-stats-grid">
              {STEPWAY_OVERVIEW.stats.map((stat) => (
                <div key={stat.label} className="sw-stat-card">
                  <div className="sw-stat-value">{stat.value}</div>
                  <div className="sw-stat-label">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="sw-trainer-card">
              <div className="sw-trainer-content">
                <span className="sw-trainer-role">Course Trainer</span>
                <h3 className="sw-trainer-name">{STEPWAY_OVERVIEW.trainer.name}</h3>
                <p className="sw-trainer-desc">{STEPWAY_OVERVIEW.trainer.description}</p>
                <p className="sw-trainer-summary">{STEPWAY_OVERVIEW.summary}</p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            3. COURSE HIGHLIGHTS / WHAT STUDENTS GET
            ========================================================= */}
        <section id="highlights" className="sw-section">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">What Students Get</span>
              <h2 className="sw-section-title">Course Highlights</h2>
              <p className="sw-section-lead">
                Designed around practical tools, live portal logins, and structured practice hours.
              </p>
            </div>

            <div className="sw-highlights-grid">
              {COURSE_HIGHLIGHTS.map((item) => (
                <article key={item.id} className="sw-highlight-card">
                  <div className="sw-highlight-icon" aria-hidden="true">
                    <Sparkles size={19} />
                  </div>
                  <h3 className="sw-highlight-title">{item.title}</h3>
                  <p className="sw-highlight-desc">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            4. LEARNING PATH (5-STEP JOURNEY)
            ========================================================= */}
        <section id="learning-path" className="sw-section sw-section-sage">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">Structured Progression</span>
              <h2 className="sw-section-title">Your 5-Step Learning Path</h2>
              <p className="sw-section-lead">
                From core accounting fundamentals to statutory compliance and ITR filing.
              </p>
            </div>

            <ol className="sw-stepper">
              {LEARNING_PATH.map((item) => (
                <li key={item.step} className="sw-step-card">
                  <div className="sw-step-badge" aria-hidden="true">
                    Step {item.step}
                  </div>
                  <h3 className="sw-step-title">{item.title}</h3>
                  <p className="sw-step-desc">{item.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* =========================================================
            5. COURSE CONTENT: ALL 11 MODULES
            ========================================================= */}
        <section id="course-content" className="sw-section">
          <div className="sw-container">
            <div className="sw-section-header sw-header-with-controls">
              <div>
                <span className="sw-section-kicker">Complete Curriculum</span>
                <h2 className="sw-section-title">Course Content — All 11 Modules</h2>
                <p className="sw-section-lead">
                  Expand any module below to inspect every topic covered in the syllabus.
                </p>
              </div>
              <div className="sw-accordion-controls">
                <button
                  type="button"
                  className="sw-btn-outline sw-small-btn"
                  onClick={expandAllModules}
                >
                  Expand All
                </button>
                <button
                  type="button"
                  className="sw-btn-outline sw-small-btn"
                  onClick={collapseAllModules}
                >
                  Collapse All
                </button>
              </div>
            </div>

            <div className="sw-modules-list">
              {COURSE_MODULES.map((mod) => {
                const isOpen = expandedModules.has(mod.number);
                const panelId = `module-panel-${mod.number}`;
                const btnId = `module-btn-${mod.number}`;

                return (
                  <div key={mod.number} className={`sw-module-item ${isOpen ? 'is-open' : ''}`}>
                    <h3 className="sw-module-heading">
                      <button
                        id={btnId}
                        type="button"
                        className="sw-module-trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleModule(mod.number)}
                      >
                        <div className="sw-module-title-wrap">
                          <span className="sw-module-num">Module {mod.number}</span>
                          <span className="sw-module-name">{mod.title}</span>
                        </div>

                        <div className="sw-module-meta">
                          <span className="sw-module-meta-pill">
                            {mod.classHours !== null
                              ? `${mod.classHours} class + ${mod.practiceHours} practice hrs`
                              : 'Hours: Not stated'}
                          </span>
                          <span className="sw-module-meta-pill sw-pill-duration">
                            {mod.duration}
                          </span>
                          <ChevronDown
                            size={20}
                            className={`sw-chevron ${isOpen ? 'rotated' : ''}`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      hidden={!isOpen}
                      className="sw-module-panel"
                    >
                      <ul className="sw-topic-list">
                        {mod.topics.map((topic, idx) => (
                          <li key={idx} className="sw-topic-item">
                            <CheckCircle2 size={16} className="sw-topic-icon" aria-hidden="true" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================
            6. COURSE SCHEDULE & REAL DATA VISUALIZATIONS
            ========================================================= */}
        <section id="course-schedule" className="sw-section sw-section-cream">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">Published Schedule &amp; Hours</span>
              <h2 className="sw-section-title">Course at a Glance</h2>
              <p className="sw-section-lead">
                Brochure-published breakdown of class hours, practice hours, and module durations (
                {BROCHURE_TOTALS.classHours} class hours + {BROCHURE_TOTALS.practiceHours} practice
                hours = {BROCHURE_TOTALS.totalHours} hours overall).
              </p>
            </div>

            {/* Real SVG/CSS Data Visualizations & Unified Schedule Table */}
            <CourseCharts />
          </div>
        </section>

        {/* =========================================================
            7. 100% REAL-TIME PRACTICE & SCREENSHOT GALLERY
            ========================================================= */}
        <section id="real-time-practice" className="sw-section">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">Hands-On Training</span>
              <h2 className="sw-section-title">100% Real-Time Practice</h2>
              <p className="sw-section-lead">
                Every core concept is reinforced with real business invoices, portal logins, and
                dedicated practice sessions.
              </p>
            </div>

            <div className="sw-practice-pillars">
              {PRACTICE_PILLARS.map((pillar, index) => (
                <div key={index} className="sw-pillar-item">
                  <Layers size={18} className="sw-pillar-icon" aria-hidden="true" />
                  <span>{pillar}</span>
                </div>
              ))}
            </div>

            <div className="sw-gallery-header">
              <h3 className="sw-gallery-title">Training &amp; Portal Practice Gallery</h3>
              <p className="sw-gallery-subtitle">
                Screenshot slots ready for real classroom and portal visuals.
              </p>
            </div>

            <div className="sw-gallery-grid">
              {SCREENSHOT_PLACEHOLDERS.map((slot) => (
                <figure key={slot.id} className="sw-gallery-card">
                  <div className="sw-gallery-media">
                    {slot.imageSrc ? (
                      <img src={slot.imageSrc} alt={slot.title} className="sw-gallery-img" />
                    ) : (
                      <div className="sw-gallery-placeholder" aria-label={`${slot.title} image placeholder`}>
                        <ImageIcon size={32} aria-hidden="true" />
                        <span>Screenshot Placeholder</span>
                      </div>
                    )}
                  </div>
                  <figcaption className="sw-gallery-caption">
                    <strong>{slot.title}</strong>
                    <span>{slot.caption}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            8. SUCCESS STORIES
            ========================================================= */}
        <section id="success-stories" className="sw-section sw-section-sage">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">Alumni Outcomes</span>
              <h2 className="sw-section-title">Success Stories</h2>
            </div>

            {SUCCESS_STORIES.length > 0 ? (
              <div className="sw-stories-grid">
                {SUCCESS_STORIES.map((story) => (
                  <article key={story.id} className="sw-story-card">
                    <h3 className="sw-story-name">{story.name}</h3>
                    {story.role && <p className="sw-story-role">{story.role}</p>}
                    <p className="sw-story-quote">{story.quote}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sw-empty-placeholder-card">
                <Briefcase size={28} className="sw-placeholder-icon" aria-hidden="true" />
                <p className="sw-placeholder-text">Student success stories will be added here.</p>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================
            9. REVIEWS & RATINGS
            ========================================================= */}
        <section id="reviews-ratings" className="sw-section">
          <div className="sw-container">
            <div className="sw-section-header">
              <span className="sw-section-kicker">Student Feedback</span>
              <h2 className="sw-section-title">Reviews &amp; Ratings</h2>
            </div>

            {REVIEWS.length > 0 ? (
              <div className="sw-reviews-grid">
                {REVIEWS.map((review) => (
                  <article key={review.id} className="sw-review-card">
                    <div className="sw-review-header">
                      <strong>{review.name}</strong>
                      {review.date && <span className="sw-review-date">{review.date}</span>}
                    </div>
                    <p className="sw-review-text">{review.text}</p>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sw-empty-placeholder-card">
                <MessageSquareQuote size={28} className="sw-placeholder-icon" aria-hidden="true" />
                <p className="sw-placeholder-text">Student reviews and ratings will be added here.</p>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================
            10. CONTACT / FINAL CALL TO ACTION
            ========================================================= */}
        <section id="contact-stepway" className="sw-section sw-contact-section">
          <div className="sw-container">
            <div className="sw-contact-card">
              <div className="sw-contact-copy">
                <span className="sw-section-kicker sw-kicker-light">Admissions &amp; Enquiries</span>
                <h2 className="sw-contact-title">{CONTACT_INFO.courseName}</h2>
                <p className="sw-contact-subtitle">
                  Speak directly with {CONTACT_INFO.brand} in Vijayawada for batch timings,
                  syllabus walkthroughs, and admissions.
                </p>

                <div className="sw-contact-details">
                  <div className="sw-contact-row">
                    <MapPin size={19} aria-hidden="true" />
                    <span>{CONTACT_INFO.address}</span>
                  </div>
                  <div className="sw-contact-row">
                    <Calendar size={19} aria-hidden="true" />
                    <span>3-month course &bull; 538 total hours &bull; 100% Job Support</span>
                  </div>
                </div>
              </div>

              <div className="sw-contact-actions">
                {CONTACT_INFO.phones.map((phone) => (
                  <div key={phone} className="sw-contact-pair">
                    <a
                      href={`tel:${phone}`}
                      className="btn-signin-glossy sw-call-btn"
                      aria-label={`Call ${phone}`}
                    >
                      <span className="btn-sheen" />
                      <span className="btn-label sw-btn-label-flex">
                        <Phone size={17} aria-hidden="true" />
                        <span>Call {phone}</span>
                      </span>
                    </a>

                    <a
                      href={`https://wa.me/91${phone}?text=${encodeURIComponent('Hello Stepway Trainings, I would like to know more about the Practical Accountant Training course.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sw-chat-btn"
                      aria-label={`Chat with ${phone} on WhatsApp`}
                    >
                      <MessageCircle size={17} aria-hidden="true" />
                      <span>Chat</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================
          FOOTER
          ========================================================= */}
      <footer className="sw-footer">
        <div className="sw-container sw-footer-inner">
          <div className="sw-footer-brand">
            <StepwayLogo height={38} />
            <p className="sw-footer-address">{CONTACT_INFO.address}</p>
          </div>
          <div className="sw-footer-links">
            <a href={`tel:${CONTACT_INFO.phones[0]}`}>{CONTACT_INFO.phones[0]}</a>
            <span aria-hidden="true">&bull;</span>
            <a href={`tel:${CONTACT_INFO.phones[1]}`}>{CONTACT_INFO.phones[1]}</a>
            <span aria-hidden="true">&bull;</span>
            <button type="button" className="sw-footer-login-link" onClick={handleLoginClick}>
              Student / Admin Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
