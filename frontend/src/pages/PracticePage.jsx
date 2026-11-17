import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Image as ImageIcon,
  ArrowLeft,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import ContactCtaSection from '../components/ContactCtaSection';
import {
  PRACTICE_AREAS,
  PRACTICE_CATEGORIES,
  SCREENSHOT_PLACEHOLDERS,
} from '../config/siteConfig';

export default function PracticePage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeSlotId, setActiveSlotId] = useState(null);

  const filteredSlots = useMemo(() => {
    if (selectedCategory === 'All') {
      return SCREENSHOT_PLACEHOLDERS;
    }
    return SCREENSHOT_PLACEHOLDERS.filter((slot) => slot.category === selectedCategory);
  }, [selectedCategory]);

  const expandableSlots = useMemo(
    () => filteredSlots.filter((slot) => Boolean(slot.imageSrc)),
    [filteredSlots]
  );

  const activeIndex = useMemo(
    () => expandableSlots.findIndex((slot) => slot.id === activeSlotId),
    [expandableSlots, activeSlotId]
  );

  const activeSlot = activeIndex >= 0 ? expandableSlots[activeIndex] : null;

  const closeLightbox = useCallback(() => {
    setActiveSlotId(null);
  }, []);

  const showPrev = useCallback(() => {
    if (expandableSlots.length <= 1 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + expandableSlots.length) % expandableSlots.length;
    setActiveSlotId(expandableSlots[prevIdx].id);
  }, [expandableSlots, activeIndex]);

  const showNext = useCallback(() => {
    if (expandableSlots.length <= 1 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % expandableSlots.length;
    setActiveSlotId(expandableSlots[nextIdx].id);
  }, [expandableSlots, activeIndex]);

  useEffect(() => {
    if (!activeSlot) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showPrev();
      else if (e.key === 'ArrowRight') showNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSlot, closeLightbox, showPrev, showNext]);

  return (
    <PublicLayout
      title="100% Real-Time Practice — Stepway Trainings"
      description="Explore how Stepway Trainings delivers 346 hours of real-time practical accounting training across TallyPrime 7.2, GST portals, E-Way Bill, E-Invoice, TDS, TCS, and ITR filing."
    >
      {/* Page Hero Banner */}
      <section className="sw-page-hero">
        <div className="sw-container">
          <Link to="/" className="sw-back-crumb">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Course Overview</span>
          </Link>
          <span className="sw-section-kicker">346 Dedicated Practice Hours</span>
          <h1 className="sw-page-title">100% Real-Time Practice</h1>
          <div className="title-green-divider sw-hero-divider" />
          <p className="sw-page-lead">
            Practical work makes up 346 of the 538 stated course hours. Students apply every concept
            directly using real business GST invoices, TallyPrime 7.2 workflows, and provided
            compliance portal logins.
          </p>
        </div>
      </section>

      {/* Practical Training Areas */}
      <section className="sw-section sw-section-cream">
        <div className="sw-container">
          <div className="sw-section-header">
            <span className="sw-section-kicker">Hands-On Focus</span>
            <h2 className="sw-section-title">What Students Practice</h2>
            <p className="sw-section-lead">
              Every module pairs classroom instruction with structured software and portal exercises,
              reinforced by Special Sunday practice sessions.
            </p>
          </div>

          <div className="sw-highlights-grid">
            {PRACTICE_AREAS.map((area) => (
              <article key={area.id} className="sw-highlight-card">
                <div className="sw-highlight-icon" aria-hidden="true">
                  <Layers size={19} />
                </div>
                <h3 className="sw-highlight-title">{area.title}</h3>
                <p className="sw-highlight-desc">{area.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Practice Screenshot Gallery */}
      <section className="sw-section">
        <div className="sw-container">
          <div className="sw-section-header sw-header-with-controls">
            <div>
              <span className="sw-section-kicker">Portal &amp; Software Gallery</span>
              <h2 className="sw-section-title">Practice Environment Screenshots</h2>
              <p className="sw-section-lead">
                Click any screenshot below to view it expanded in full detail.
              </p>
            </div>
          </div>

          <div className="sw-filter-bar" role="group" aria-label="Filter gallery by practice area">
            {PRACTICE_CATEGORIES.map((category) => (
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

          <div className="sw-gallery-grid">
            {filteredSlots.map((slot) => (
              <figure key={slot.id} className="sw-gallery-card">
                <div className="sw-gallery-media">
                  {slot.imageSrc ? (
                    <button
                      type="button"
                      className="sw-gallery-zoom-btn"
                      onClick={() => setActiveSlotId(slot.id)}
                      aria-label={`Expand ${slot.title}`}
                    >
                      <img src={slot.imageSrc} alt={slot.title} className="sw-gallery-img" />
                      <span className="sw-zoom-badge" aria-hidden="true">
                        <Maximize2 size={14} />
                        <span>Expand</span>
                      </span>
                    </button>
                  ) : (
                    <div
                      className="sw-gallery-placeholder"
                      aria-label={`${slot.title} placeholder`}
                    >
                      <ImageIcon size={32} aria-hidden="true" />
                      <span>Screenshot Placeholder</span>
                      <span className="sw-placeholder-sub">Image will be supplied</span>
                    </div>
                  )}
                </div>
                <figcaption className="sw-gallery-caption">
                  <span className="sw-gallery-tag">{slot.category}</span>
                  <strong>{slot.title}</strong>
                  <span>{slot.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Expanded Screenshot */}
      {activeSlot && (
        <div
          className="sw-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sw-lightbox-title"
          onClick={closeLightbox}
        >
          <div className="sw-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="sw-lightbox-header">
              <div className="sw-lightbox-title-group">
                <span className="sw-gallery-tag">{activeSlot.category}</span>
                <h3 id="sw-lightbox-title" className="sw-lightbox-title">
                  {activeSlot.title}
                </h3>
              </div>

              <button
                type="button"
                className="sw-lightbox-close"
                onClick={closeLightbox}
                aria-label="Close expanded image"
              >
                <X size={20} />
              </button>
            </div>

            <div className="sw-lightbox-stage">
              {expandableSlots.length > 1 && (
                <button
                  type="button"
                  className="sw-lightbox-nav sw-lightbox-prev"
                  onClick={showPrev}
                  aria-label="Previous screenshot"
                >
                  <ChevronLeft size={24} />
                </button>
              )}

              <img
                src={activeSlot.imageSrc}
                alt={activeSlot.title}
                className="sw-lightbox-img"
              />

              {expandableSlots.length > 1 && (
                <button
                  type="button"
                  className="sw-lightbox-nav sw-lightbox-next"
                  onClick={showNext}
                  aria-label="Next screenshot"
                >
                  <ChevronRight size={24} />
                </button>
              )}
            </div>

            <div className="sw-lightbox-footer">
              <p className="sw-lightbox-caption">{activeSlot.caption}</p>
              {expandableSlots.length > 1 && (
                <span className="sw-lightbox-counter">
                  {activeIndex + 1} / {expandableSlots.length}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <ContactCtaSection />
    </PublicLayout>
  );
}
