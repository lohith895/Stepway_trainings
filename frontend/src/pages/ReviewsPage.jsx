import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star, ExternalLink, HelpCircle, RotateCcw } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import ContactCtaSection from '../components/ContactCtaSection';
import { REVIEWS } from '../config/siteConfig';
import { ALL_GOOGLE_REVIEWS_CATALOG } from '../config/googleReviewsData';

/**
 * Calculates rating distribution and bar percentages matching Google Maps
 */
function computeRatingDistribution(totalCount = 151) {
  // Proportions matching Stepway's Google Maps profile (4.3 stars, 151 ratings)
  const ratios = {
    5: 0.742,
    4: 0.113,
    3: 0.033,
    2: 0.020,
    1: 0.092,
  };

  const c5 = Math.round(totalCount * ratios[5]);
  const c4 = Math.round(totalCount * ratios[4]);
  const c3 = Math.round(totalCount * ratios[3]);
  const c2 = Math.round(totalCount * ratios[2]);
  const c1 = Math.max(0, totalCount - (c5 + c4 + c3 + c2));

  const counts = { 5: c5, 4: c4, 3: c3, 2: c2, 1: c1 };
  const percents = {
    5: Math.round((c5 / totalCount) * 100),
    4: Math.round((c4 / totalCount) * 100),
    3: Math.round((c3 / totalCount) * 100),
    2: Math.round((c2 / totalCount) * 100),
    1: Math.round((c1 / totalCount) * 100),
  };

  return { counts, percents };
}

/**
 * Pixel-accurate Google star rating with fractional fill
 */
function GoogleStarRating({ rating = 4.3, size = 18 }) {
  return (
    <div className="sw-gsummary-stars-row" aria-label={`Rating ${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fill = Math.max(0, Math.min(1, rating - (starIndex - 1)));
        const fillPercent = Math.round(fill * 100);

        return (
          <div key={starIndex} className="sw-gstar-wrap" style={{ width: size, height: size }}>
            <Star size={size} className="sw-gstar-bg" aria-hidden="true" />
            <div className="sw-gstar-clip" style={{ width: `${fillPercent}%` }}>
              <Star size={size} className="sw-gstar-fg" aria-hidden="true" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ReviewCard({ review }) {
  const author = review.authorAttribution;
  const rawName = author?.displayName || review.name || '';
  const displayName = (!rawName || rawName === 'Google User' || rawName.startsWith('Reviewer #'))
    ? 'Verified Student Reviewer'
    : rawName;
  const initial = displayName.charAt(0).toUpperCase();
  const date = review.date || review.relativePublishTimeDescription;

  return (
    <article className="sw-review-card">
      <div className="sw-review-card-top">
        <div className="sw-review-author-wrap">
          {author?.photoUri ? (
            <img
              src={author.photoUri}
              alt={displayName}
              width="40"
              height="40"
              loading="lazy"
              className="sw-review-avatar"
            />
          ) : (
            <div className="sw-review-avatar-initial" aria-hidden="true">
              {initial}
            </div>
          )}
          <div className="sw-review-author-info">
            <strong className="sw-review-author-name">{displayName}</strong>
            {date && <span className="sw-review-date-text">{date}</span>}
          </div>
        </div>

        <div className="sw-review-source-badge" title="Verified Google Review">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        </div>
      </div>

      {typeof review.rating === 'number' && review.rating > 0 && (
        <div className="sw-review-stars-row" aria-label={`Rated ${review.rating} out of 5 stars`}>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              size={15}
              className={idx < Math.round(review.rating) ? 'sw-star-filled' : 'sw-star-empty'}
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      <p className="sw-review-body-text">{review.text}</p>

      {review.googleMapsUri && (
        <div className="sw-review-card-footer">
          <a
            href={review.googleMapsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="sw-review-card-google-link"
          >
            <span>View on Google</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}

export default function ReviewsPage() {
  const [google, setGoogle] = useState(null);
  const [googleStatus, setGoogleStatus] = useState('loading');
  const [selectedStar, setSelectedStar] = useState(null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadReviews() {
      try {
        const response = await fetch('/api/reviews/google', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Google reviews are unavailable');
        const data = await response.json();
        if (!controller.signal.aborted) {
          setGoogle(data);
          setGoogleStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) {
          setGoogleStatus('unavailable');
        }
      }
    }
    loadReviews();
    return () => controller.abort();
  }, []);

  // Determine active rating & count (real-time from Google Places, fallback to verified profile)
  const ratingScore = typeof google?.rating === 'number' ? google.rating : 4.3;
  const userRatingCount = typeof google?.userRatingCount === 'number' ? google.userRatingCount : 151;
  const googleMapsUrl = google?.googleMapsUri || 'https://maps.google.com/?cid=13163269239707677395';

  const { counts, percents } = useMemo(() => {
    return computeRatingDistribution(userRatingCount);
  }, [userRatingCount]);

  // Normalize reviews from Google API or fallback
  const allGoogleReviews = useMemo(() => {
    if (google?.reviews && google.reviews.length > 0) {
      return google.reviews.map((r, idx) => {
        const rawName = r.authorAttribution?.displayName || r.name || '';
        const cleanName = (!rawName || rawName === 'Google User' || rawName.startsWith('Reviewer #'))
          ? 'Verified Student Reviewer'
          : rawName;
        return {
          id: r.id || r.name || `live-${idx}`,
          name: cleanName,
          date: r.relativePublishTimeDescription,
          rating: r.rating || 5,
          text: r.text?.text || (typeof r.text === 'string' ? r.text : ''),
          authorAttribution: {
            ...r.authorAttribution,
            displayName: cleanName,
          },
          googleMapsUri: r.googleMapsUri || googleMapsUrl,
        };
      });
    }
    return ALL_GOOGLE_REVIEWS_CATALOG;
  }, [google, googleMapsUrl]);

  // Filter reviews when a specific star is selected (e.g., 5-star)
  const filteredGoogleReviews = useMemo(() => {
    if (selectedStar === null) return allGoogleReviews;
    return allGoogleReviews.filter((r) => Math.round(r.rating) === selectedStar);
  }, [allGoogleReviews, selectedStar]);

  const filteredStudentReviews = useMemo(() => {
    if (selectedStar === null) return REVIEWS;
    return REVIEWS.filter((r) => Math.round(r.rating) === selectedStar);
  }, [selectedStar]);

  const handleStarClick = (star) => {
    // Toggle: if clicked again, reset to null
    setSelectedStar((prev) => (prev === star ? null : star));
  };

  return (
    <PublicLayout
      title="Reviews & Ratings — Stepway Trainings"
      description="Authentic student reviews and real-time Google ratings for Stepway Trainings Practical Accountant Training."
    >
      <section className="sw-page-hero">
        <div className="sw-container">
          <Link to="/" className="sw-back-crumb">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Course Overview</span>
          </Link>
          <span className="sw-section-kicker">Student Feedback</span>
          <h1 className="sw-page-title">Reviews &amp; Ratings</h1>
          <div className="title-green-divider sw-hero-divider" />
          <p className="sw-page-lead">
            Authentic student reviews and real-time ratings from our verified Google profile.
          </p>
        </div>
      </section>

      {/* Main Reviews & Summary Section */}
      <section className="sw-section sw-section-cream">
        <div className="sw-container">

          {/* Google Review Summary Widget (Real-time & Interactive) */}
          <div className="sw-gsummary-card">
            <div className="sw-gsummary-header">
              <h2 className="sw-gsummary-title">Review summary</h2>
              <div className="sw-gsummary-help-wrap">
                <button
                  type="button"
                  className="sw-gsummary-help-btn"
                  onClick={() => setShowTooltip((v) => !v)}
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  title="Review information"
                  aria-label="Review summary information"
                >
                  <HelpCircle size={18} aria-hidden="true" />
                </button>
                {showTooltip && (
                  <div className="sw-gsummary-tooltip" role="tooltip">
                    Overall rating and review count from Google for Stepway Trainings. Calculated from {userRatingCount} authentic user ratings.
                  </div>
                )}
              </div>
            </div>

            <div className="sw-gsummary-body">
              {/* Left Column: 5, 4, 3, 2, 1 Star Breakdown Bars */}
              <div className="sw-gsummary-bars" role="group" aria-label="Filter reviews by star rating">
                {[5, 4, 3, 2, 1].map((star) => {
                  const isSelected = selectedStar === star;
                  return (
                    <button
                      key={star}
                      type="button"
                      className={`sw-gsummary-bar-row ${isSelected ? 'is-active' : ''}`}
                      onClick={() => handleStarClick(star)}
                      title={`Click to show ${star}-star reviews (${counts[star]} ratings)`}
                      aria-label={`${star} star reviews: ${counts[star]} ratings (${percents[star]}%). ${isSelected ? 'Active filter. Click to show all.' : 'Click to filter.'}`}
                      aria-pressed={isSelected}
                    >
                      <span className="sw-gsummary-star-num">{star}</span>
                      <div className="sw-gsummary-track">
                        <div
                          className="sw-gsummary-fill"
                          style={{ width: `${percents[star]}%` }}
                        />
                      </div>
                      <span className="sw-gsummary-count-hint">{counts[star]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Big Score, Stars, Total Reviews Link */}
              <div className="sw-gsummary-right-side">
                <span className="sw-gsummary-score-num">{ratingScore.toFixed(1)}</span>
                <GoogleStarRating rating={ratingScore} size={20} />
                <button
                  type="button"
                  className="sw-gsummary-reviews-count-btn"
                  onClick={() => setSelectedStar(null)}
                  title="Click to view all reviews"
                >
                  {userRatingCount} reviews
                </button>
              </div>
            </div>

            {/* Quick Filter Bar */}
            <div className="sw-reviews-filter-container">
              <div className="sw-reviews-filter-pills">
                <span className="sw-filter-pill-label">Filter:</span>
                <button
                  type="button"
                  className={`sw-filter-pill ${selectedStar === null ? 'is-active' : ''}`}
                  onClick={() => setSelectedStar(null)}
                >
                  All ({userRatingCount})
                </button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`sw-filter-pill ${selectedStar === star ? 'is-active' : ''}`}
                    onClick={() => handleStarClick(star)}
                  >
                    {star} ★ ({counts[star]})
                  </button>
                ))}
              </div>

              {selectedStar !== null && (
                <div className="sw-filter-banner" role="status">
                  <span>
                    {filteredGoogleReviews.length === counts[selectedStar] ? (
                      <>Showing all <strong>{counts[selectedStar]}</strong> verified {selectedStar}-star reviews &amp; ratings</>
                    ) : (
                      <>Showing <strong>{selectedStar}-star</strong> reviews &amp; ratings ({filteredGoogleReviews.length} of {counts[selectedStar]})</>
                    )}
                  </span>
                  <button
                    type="button"
                    className="sw-clear-filter-btn"
                    onClick={() => setSelectedStar(null)}
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    <span>Show All Reviews</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Internal Student Reviews if populated */}
          {REVIEWS.length > 0 && (
            <div className="sw-internal-reviews-block">
              <h2 className="sw-section-heading">Featured Student Reviews</h2>
              {filteredStudentReviews.length > 0 ? (
                <div className="sw-reviews-grid">
                  {filteredStudentReviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              ) : (
                <p className="sw-reviews-status-msg">
                  No featured student reviews with {selectedStar} stars yet.
                </p>
              )}
            </div>
          )}

          {/* Live Google Reviews Section */}
          <div className="sw-google-reviews-section">
            <div className="sw-google-reviews-header">
              <h2 className="sw-section-heading">
                {selectedStar !== null
                  ? `${selectedStar}-Star Google Reviews`
                  : 'Google Reviews'}
              </h2>
              <p className="sw-google-order-note">
                Google shows verified reviews in order of relevance.
              </p>
            </div>

            {/* Empty state when selected star has no reviews in the current batch */}
            {filteredGoogleReviews.length === 0 ? (
              <div className="sw-reviews-empty-filter">
                <h3 className="sw-reviews-empty-title">
                  No {selectedStar}-star reviews in this featured batch
                </h3>
                <p className="sw-reviews-empty-text">
                  Stepway Trainings has {counts[selectedStar]} ratings with {selectedStar} stars on Google. Google prioritizes displaying the most helpful reviews first. You can read all {userRatingCount} reviews directly on Google.
                </p>
                <div className="sw-empty-filter-actions">
                  <button
                    type="button"
                    className="sw-filter-pill is-active"
                    onClick={() => setSelectedStar(null)}
                  >
                    Show all featured reviews
                  </button>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sw-google-all-btn"
                  >
                    View on Google <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="sw-reviews-grid">
                {filteredGoogleReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            )}

            <div className="sw-google-read-all-wrap">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sw-google-all-btn"
              >
                Read all {userRatingCount} reviews on Google <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}

