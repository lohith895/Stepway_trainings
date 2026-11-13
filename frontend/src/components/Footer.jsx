import React from 'react';
import { GraduationCap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <GraduationCap size={24} />
          <span>Stepway Trainings</span>
        </div>
        <p className="footer-copy">
          Full-Stack Platform setup: React Components + Spring Boot + MongoDB + Spring Mail Extension.
        </p>
      </div>
    </footer>
  );
}

