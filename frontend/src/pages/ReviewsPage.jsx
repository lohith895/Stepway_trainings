import React from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareQuote, ArrowLeft, Star } from 'lucide-react';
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
  return (
    <PublicLayout
      title="Reviews & Ratings — Stepway Trainings"
      description="Authentic student reviews and feedback for Stepway Trainings Practical Accountant Training."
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
            Authentic student reviews and ratings provided by Stepway Trainings will be displayed
            here.
          </p>
        </div>
      </section>

      <section className="sw-section sw-section-cream">
        <div className="sw-container">
          {REVIEWS.length > 0 ? (
            <div className="sw-reviews-grid">
              {REVIEWS.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          ) : (
            <div className="sw-empty-placeholder-card">
              <MessageSquareQuote size={32} className="sw-placeholder-icon" aria-hidden="true" />
              <h2 className="sw-placeholder-heading">Student Reviews &amp; Ratings Coming Soon</h2>
              <p className="sw-placeholder-text">
                Verified student reviews and ratings supplied by Stepway Trainings will be added
                here.
              </p>
            </div>
          )}
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}
