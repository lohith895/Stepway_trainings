import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star, ExternalLink } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import ContactCtaSection from '../components/ContactCtaSection';
import { REVIEWS } from '../config/siteConfig';

export function ReviewCard({ review }) {
  return (
    <article className="sw-review-card">
      <div className="sw-review-header">
        <strong className="sw-review-author">{review.name}</strong>
        {review.date && <span className="sw-review-date">{review.date}</span>}
      </div>
      {typeof review.rating === 'number' && review.rating > 0 && (
        <div className="sw-review-stars" aria-label={`Rated ${review.rating} out of 5`}>
          {Array.from({ length: Math.min(5, Math.round(review.rating)) }).map((_, idx) => (
            <Star key={idx} size={15} fill="currentColor" aria-hidden="true" />
          ))}
        </div>
      )}
      <p className="sw-review-text">{review.text}</p>
    </article>
  );
}

export default function ReviewsPage() {
  const [google, setGoogle] = useState(null);
  const [googleStatus, setGoogleStatus] = useState('loading');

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
        if (!controller.signal.aborted) setGoogleStatus('unavailable');
      }
    }
    loadReviews();
    return () => controller.abort();
  }, []);

  return (
    <PublicLayout
      title="Reviews & Ratings — Stepway Trainings"
      description="Authentic student reviews and Google Maps ratings for Stepway Trainings Practical Accountant Training."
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
            Authentic student reviews and ratings from our Google Maps profile and training alumni.
          </p>
        </div>
      </section>

      {/* Internal REVIEWS section if populated */}
      {REVIEWS.length > 0 && (
        <section className="sw-section sw-section-cream">
          <div className="sw-container">
            <h2 className="sw-section-heading">Featured Student Reviews</h2>
            <div className="sw-reviews-grid">
              {REVIEWS.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Live Google Maps Reviews Section */}
      <section className="sw-section sw-section-cream">
        <div className="sw-container">
          <div className="sw-google-reviews-header">
            <h2 className="sw-section-heading">Google Maps reviews</h2>
            {typeof google?.rating === 'number' && (
              <p className="sw-google-rating-summary">
                <span className="sw-google-rating-score">★ {google.rating} out of 5</span>
                {' · '}
                <span className="sw-google-rating-count">{google.userRatingCount} Google ratings</span>
              </p>
            )}
          </div>

          {googleStatus === 'loading' && (
            <p className="sw-reviews-status-msg" role="status">Loading Google reviews…</p>
          )}

          {googleStatus === 'unavailable' && (
            <p className="sw-reviews-status-msg" role="status">Google reviews are temporarily unavailable.</p>
          )}

          {google?.reviews?.length > 0 && (
            <>
              <p className="sw-google-order-note">Google Maps shows these reviews in order of relevance.</p>
              <div className="sw-reviews-grid">
                {google.reviews.map((review) => {
                  const author = review.authorAttribution;
                  return (
                    <div key={review.name} className="sw-google-review-item">
                      <div className="sw-google-author-bar">
                        {author?.photoUri && (
                          <img
                            src={author.photoUri}
                            alt=""
                            width="36"
                            height="36"
                            loading="lazy"
                            className="sw-google-author-avatar"
                          />
                        )}
                        {author?.uri && (
                          <a
                            href={author.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="sw-google-author-link"
                          >
                            Reviewer profile
                          </a>
                        )}
                      </div>
                      <ReviewCard
                        review={{
                          name: author?.displayName,
                          date: review.relativePublishTimeDescription,
                          rating: review.rating,
                          text: review.text?.text,
                        }}
                      />
                      {review.googleMapsUri && (
                        <a
                          href={review.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sw-google-card-link"
                        >
                          View this review on Google Maps <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="sw-google-read-all-wrap">
            <a
              href={google?.googleMapsUri ?? 'https://maps.google.com/?cid=13163269239707677395'}
              target="_blank"
              rel="noopener noreferrer"
              className="sw-google-all-btn"
            >
              Read all reviews on Google Maps <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}
