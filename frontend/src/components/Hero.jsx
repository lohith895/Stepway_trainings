import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-badge">
        <Sparkles size={16} />
        <span>Industry-Leading Certification & Training</span>
      </div>
      <h1 className="hero-title">
        Accelerate Your Career with <span className="highlight">Stepway Trainings</span>
      </h1>
      <p className="hero-subtitle">
        Hands-on technical training powered by modern enterprise stacks. Built with React, Spring Boot, MongoDB & JavaMail.
      </p>
      <div className="hero-actions">
        <a href="#trainings" className="btn btn-primary">
          Explore Courses <ArrowRight size={18} />
        </a>
        <a href="#contact" className="btn btn-outline">
          Send Inquiry
        </a>
      </div>
      
      <div className="features-strip">
        <div className="feature-item">
          <Zap size={20} className="feature-icon" />
          <span>Real-world Hands-on Labs</span>
        </div>
        <div className="feature-item">
          <ShieldCheck size={20} className="feature-icon" />
          <span>Recognized Certifications</span>
        </div>
      </div>
    </section>
  );
}

