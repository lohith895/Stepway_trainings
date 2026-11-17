import React, { useState, useMemo } from 'react';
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
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import CourseCharts from '../components/CourseCharts';
import ContactCtaSection from '../components/ContactCtaSection';
import {
  BROCHURE_TOTALS,
  CONTACT_INFO,
  COURSE_HIGHLIGHTS,
  COURSE_MODULES,
  HERO_CONTENT,
  LEARNING_PATH,
  MODULE_CATEGORIES,
  STEPWAY_OVERVIEW,
} from '../config/siteConfig';

export default function CoursePage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedModules, setExpandedModules] = useState(() => new Set());

  const filteredModules = useMemo(() => {
    if (selectedCategory === 'All') {
      return COURSE_MODULES;
    }
    return COURSE_MODULES.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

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
    setExpandedModules(new Set(filteredModules.map((m) => m.number)));
  };

  const collapseAllModules = () => {
    setExpandedModules(new Set());
  };

  const handleScrollTo = (e, selector) => {
    e.preventDefault();
    const el = document.querySelector(selector);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <PublicLayout
      title="Stepway Trainings — Practical Accountant Training | Vijayawada"
      description="Build practical accounting skills for the workplace with Stepway Trainings in Vijayawada. 3-month certified course (538 hours: 192 class + 346 practice) covering Accounting, TallyPrime 7.2, GST, E-Way Bill, E-Invoice, TDS, TCS, and Income Tax with 100% Job Support."
    >
      {/* Hero Section — 3-Column Editorial & Showcase Layout in Stepway Theme */}
      <section className="sw-hero-section">
        <div className="sw-container">
          <div className="sw-hero-grid-3col">
            {/* Left Column: Headline, Copy & CTAs */}
            <div className="sw-hero-copy">
              <div className="sw-hero-maroon-bar" aria-hidden="true" />
              <h1 className="sw-hero-title">
                Build practical accounting skills,{' '}
                <span className="sw-hero-underline-wrap">
                  for the workplace.
                  <svg
                    className="sw-hero-underline-svg"
                    viewBox="0 0 220 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 8.5C58 3.5 148 2.5 218 6.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="sw-hero-subtitle">{HERO_CONTENT.supportingMessage}</p>

              <div className="sw-hero-cta-row">
                <a
                  href="#course-content"
                  className="btn-signin-glossy sw-hero-primary-btn"
                  onClick={(e) => handleScrollTo(e, '#course-content')}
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
                  onClick={(e) => handleScrollTo(e, '#contact-stepway')}
                >
                  <span>Contact Stepway</span>
                  <Phone size={15} aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Center Column: Offset Forest-Green Layered Showcase Card */}
            <div className="sw-hero-showcase-wrap">
              <div className="sw-hero-showcase-backing" aria-hidden="true" />
              <aside
                className="sw-hero-visual-card"
                aria-label="Practical Accountant Training 538-hour breakdown"
              >
                <div className="glossy-sheen-overlay" aria-hidden="true" />
                <div className="sw-showcase-top-label">
                  <span>PRACTICAL ACCOUNTANT TRAINING</span>
                  <span className="sw-showcase-rule" aria-hidden="true" />
                </div>

                {/* Clean Stylized GST Invoice Graphic (non-fabricated schematic) */}
                <div className="sw-invoice-stage">
                  <span className="sw-invoice-pill">Real GST Invoice Practice</span>
                  <div className="sw-invoice-sheet-back" aria-hidden="true" />
                  <div className="sw-invoice-sheet" aria-hidden="true">
                    <div className="sw-inv-head">
                      <span className="sw-inv-title">GST Invoice</span>
                      <div className="sw-inv-meta">
                        <span className="sw-inv-bar sw-w-60" />
                        <span className="sw-inv-bar sw-w-45" />
                      </div>
                    </div>
                    <div className="sw-inv-lines">
                      <span className="sw-inv-bar sw-w-75" />
                      <span className="sw-inv-bar sw-w-50" />
                    </div>
                    <div className="sw-inv-table">
                      <div className="sw-inv-thead" />
                      <div className="sw-inv-trow">
                        <span className="sw-inv-bar sw-w-55" />
                        <span className="sw-inv-bar sw-w-20" />
                      </div>
                      <div className="sw-inv-trow">
                        <span className="sw-inv-bar sw-w-45" />
                        <span className="sw-inv-bar sw-w-20" />
                      </div>
                      <div className="sw-inv-trow">
                        <span className="sw-inv-bar sw-w-65" />
                        <span className="sw-inv-bar sw-w-20" />
                      </div>
                    </div>
                    <div className="sw-inv-foot">
                      <span className="sw-inv-total-chip" />
                    </div>
                  </div>
                </div>

                {/* Bottom Hours Strip */}
                <div className="sw-showcase-hours-bar">
                  <div className="sw-showcase-total">
                    <span className="sw-showcase-total-lbl">
                      Total
                      <br />
                      Hours
                    </span>
                    <span className="sw-showcase-total-pill">{BROCHURE_TOTALS.totalHours}</span>
                  </div>

                  <div className="sw-showcase-split-list">
                    <div className="sw-showcase-split-item">
                      <span className="sw-mini-icon-box">
                        <BookOpen size={14} aria-hidden="true" />
                      </span>
                      <span>
                        <strong>{BROCHURE_TOTALS.classHours}</strong> Class Hours
                      </span>
                    </div>
                    <div className="sw-showcase-split-item">
                      <span className="sw-mini-icon-box">
                        <Laptop size={14} aria-hidden="true" />
                      </span>
                      <span>
                        <strong>{BROCHURE_TOTALS.practiceHours}</strong> Practice Hours
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>

            {/* Right Column: Stacked Fact Cards */}
            <div className="sw-hero-facts-stack" aria-label="Course facts">
              <div className="sw-fact-stack-card">
                <span className="sw-fact-icon-box">
                  <Clock size={18} aria-hidden="true" />
                </span>
                <span className="sw-fact-stack-text">3-month course</span>
              </div>

              <div className="sw-fact-stack-card">
                <span className="sw-fact-icon-box">
                  <Award size={18} aria-hidden="true" />
                </span>
                <span className="sw-fact-stack-text">Certified course</span>
              </div>

              <div className="sw-fact-stack-card">
                <span className="sw-fact-icon-box sw-fact-icon-maroon">
                  <Briefcase size={18} aria-hidden="true" />
                </span>
                <span className="sw-fact-stack-text">100% Job Support</span>
              </div>

              <div className="sw-fact-stack-card">
                <span className="sw-fact-icon-box">
                  <Laptop size={18} aria-hidden="true" />
                </span>
                <span className="sw-fact-stack-text">1 year online access</span>
              </div>
            </div>
          </div>

          {/* Bottom Contact Bar */}
          <div className="sw-hero-bottom-strip">
            <div className="sw-hero-contact-item">
              <span className="sw-contact-circle-icon">
                <Phone size={14} aria-hidden="true" />
              </span>
              <span>
                <a href={`tel:${CONTACT_INFO.phones[0]}`}>{CONTACT_INFO.phones[0]}</a>
                {' / '}
                <a href={`tel:${CONTACT_INFO.phones[1]}`}>{CONTACT_INFO.phones[1]}</a>
              </span>
            </div>
            <span className="sw-strip-sep" aria-hidden="true" />
            <div className="sw-hero-contact-item">
              <span className="sw-contact-circle-icon">
                <MapPin size={14} aria-hidden="true" />
              </span>
              <span>{CONTACT_INFO.address}</span>
            </div>
          </div>
        </div>
      </section>

      {/* What is Stepway & Trainer */}
      <section id="what-is-stepway" className="sw-section sw-section-cream">
        <div className="sw-container">
          <div className="sw-section-header">
            <span className="sw-section-kicker">About Stepway Trainings</span>
            <h2 className="sw-section-title">Practical Training Built for Real Workplaces</h2>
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
              <span className="sw-trainer-role">Lead Trainer</span>
              <h3 className="sw-trainer-name">{STEPWAY_OVERVIEW.trainer.name}</h3>
              <p className="sw-trainer-desc">{STEPWAY_OVERVIEW.trainer.description}</p>
              <p className="sw-trainer-summary">{STEPWAY_OVERVIEW.summary}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Practical Training Highlights */}
      <section id="highlights" className="sw-section">
        <div className="sw-container">
          <div className="sw-section-header">
            <span className="sw-section-kicker">Practical Approach</span>
            <h2 className="sw-section-title">What You Work With During Training</h2>
            <p className="sw-section-lead">
              Every stage combines guided instruction with hands-on software and portal practice.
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

      {/* Learning Journey */}
      <section id="learning-path" className="sw-section sw-section-sage">
        <div className="sw-container">
          <div className="sw-section-header">
            <span className="sw-section-kicker">Learning Journey</span>
            <h2 className="sw-section-title">From Accounting Foundations to Tax Filing</h2>
            <p className="sw-section-lead">
              A structured five-stage progression that builds workplace capability step by step.
            </p>
          </div>

          <ol className="sw-stepper">
            {LEARNING_PATH.map((item) => (
              <li key={item.step} className="sw-step-card">
                <div className="sw-step-badge" aria-hidden="true">
                  Stage {item.step}
                </div>
                <h3 className="sw-step-title">{item.title}</h3>
                <p className="sw-step-desc">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* All 11 Modules with Category Filter & Accordions */}
      <section id="course-content" className="sw-section">
        <div className="sw-container">
          <div className="sw-section-header sw-header-with-controls">
            <div>
              <span className="sw-section-kicker">Complete Syllabus</span>
              <h2 className="sw-section-title">All 11 Course Modules</h2>
              <p className="sw-section-lead">
                Filter by subject area or expand any module to review every topic covered.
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

          <div className="sw-filter-bar" role="group" aria-label="Filter modules by category">
            {MODULE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`sw-filter-pill ${selectedCategory === category ? 'is-active' : ''}`}
                aria-pressed={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="sw-modules-list">
            {filteredModules.map((mod) => {
              const isOpen = expandedModules.has(mod.number);
              const panelId = `module-panel-${mod.number}`;
              const btnId = `module-btn-${mod.number}`;

              return (
                <article key={mod.number} className={`sw-module-item ${isOpen ? 'is-open' : ''}`}>
                  <div className="sw-module-summary-card">
                    <div className="sw-module-top-row">
                      <div className="sw-module-title-wrap">
                        <span className="sw-module-num">Module {mod.number}</span>
                        <h3 className="sw-module-name">{mod.shortTitle || mod.title}</h3>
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
                      </div>
                    </div>

                    <p className="sw-module-one-liner">{mod.summary}</p>

                    <div className="sw-module-bottom-row">
                      <ul className="sw-skill-tags" aria-label={`Key skills in ${mod.shortTitle || mod.title}`}>
                        {mod.skillTags?.map((tag) => (
                          <li key={tag} className="sw-skill-tag">
                            {tag}
                          </li>
                        ))}
                      </ul>

                      <button
                        id={btnId}
                        type="button"
                        className="sw-view-topics-btn"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleModule(mod.number)}
                      >
                        <span>{isOpen ? 'Hide topics' : 'View topics'}</span>
                        <ChevronDown
                          size={17}
                          className={`sw-chevron ${isOpen ? 'rotated' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    hidden={!isOpen}
                    className="sw-module-panel"
                  >
                    {mod.topicGroups ? (
                      <div className="sw-topic-groups">
                        {mod.topicGroups.map((group) => (
                          <div key={group.groupTitle} className="sw-topic-group">
                            <h4 className="sw-topic-group-title">{group.groupTitle}</h4>
                            <ul className="sw-topic-list">
                              {group.items.map((topic, idx) => (
                                <li key={idx} className="sw-topic-item">
                                  <CheckCircle2
                                    size={16}
                                    className="sw-topic-icon"
                                    aria-hidden="true"
                                  />
                                  <span>{topic}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ul className="sw-topic-list">
                        {mod.topics.map((topic, idx) => (
                          <li key={idx} className="sw-topic-item">
                            <CheckCircle2 size={16} className="sw-topic-icon" aria-hidden="true" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Course Schedule & Workload Charts */}
      <section id="course-schedule" className="sw-section sw-section-cream">
        <div className="sw-container">
          <div className="sw-section-header">
            <span className="sw-section-kicker">Published Schedule &amp; Workload</span>
            <h2 className="sw-section-title">Course at a Glance</h2>
            <p className="sw-section-lead">
              The schedule and hour breakdown below are shown exactly as stated in the course
              material ({BROCHURE_TOTALS.classHours} class hours, {BROCHURE_TOTALS.practiceHours}{' '}
              practice hours, and {BROCHURE_TOTALS.totalHours} hours overall).
            </p>
          </div>

          <CourseCharts />
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}
