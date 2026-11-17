import React from 'react';
import { Phone, MapPin, Calendar, MessageCircle } from 'lucide-react';
import { CONTACT_INFO } from '../config/siteConfig';

export default function ContactCtaSection({ id = 'contact-stepway' }) {
  return (
    <section id={id} className="sw-section sw-contact-section">
      <div className="sw-container">
        <div className="sw-contact-card">
          <div className="sw-contact-copy">
            <span className="sw-section-kicker sw-kicker-light">Admissions &amp; Enquiries</span>
            <h2 className="sw-contact-title">{CONTACT_INFO.courseName}</h2>
            <p className="sw-contact-subtitle">
              Speak directly with {CONTACT_INFO.brand} in Vijayawada for batch schedules,
              curriculum walkthroughs, and admissions.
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
  );
}
