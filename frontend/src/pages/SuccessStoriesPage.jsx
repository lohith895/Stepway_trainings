import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ArrowLeft } from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import ContactCtaSection from '../components/ContactCtaSection';
import { SUCCESS_STORIES } from '../config/siteConfig';

export function StoryCard({ story }) {
  return (
    <article className="sw-story-card">
      {story.photo && (
        <img src={story.photo} alt={story.name} className="sw-story-photo" />
      )}
      <h2 className="sw-story-name">{story.name}</h2>
      {story.role && <p className="sw-story-role">{story.role}</p>}
      <p className="sw-story-quote">{story.quote}</p>
    </article>
  );
}

export default function SuccessStoriesPage() {
  return (
    <PublicLayout
      title="Success Stories — Stepway Trainings"
      description="Authentic student success stories from Stepway Trainings Practical Accountant Training."
    >
      <section className="sw-page-hero">
        <div className="sw-container">
          <Link to="/" className="sw-back-crumb">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Course Overview</span>
          </Link>
          <span className="sw-section-kicker">Alumni &amp; Outcomes</span>
          <h1 className="sw-page-title">Success Stories</h1>
          <div className="title-green-divider sw-hero-divider" />
          <p className="sw-page-lead">
            Verified stories from Stepway Trainings graduates will be published on this page.
          </p>
        </div>
      </section>

      <section className="sw-section sw-section-cream">
        <div className="sw-container">
          {SUCCESS_STORIES.length > 0 ? (
            <div className="sw-stories-grid">
              {SUCCESS_STORIES.map((story) => (
                <StoryCard key={story.id} story={story} />
              ))}
            </div>
          ) : (
            <div className="sw-empty-placeholder-card">
              <Briefcase size={32} className="sw-placeholder-icon" aria-hidden="true" />
              <h2 className="sw-placeholder-heading">Student Success Stories Coming Soon</h2>
              <p className="sw-placeholder-text">
                Authentic student success stories supplied by Stepway Trainings will be added here.
              </p>
            </div>
          )}
        </div>
      </section>

      <ContactCtaSection />
    </PublicLayout>
  );
}
