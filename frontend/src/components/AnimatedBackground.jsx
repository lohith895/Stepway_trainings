import React, { useEffect, useRef } from 'react';

export default function AnimatedBackground() {
  const particlesRef = useRef(null);

  useEffect(() => {
    const layer = particlesRef.current;
    if (!layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    layer.innerHTML = '';
    const mobile = window.matchMedia('(max-width: 640px)').matches;
    const count = mobile ? 12 : 22;

    for (let i = 0; i < count; i++) {
      const particle = document.createElement('i');
      const isMaroon = i % 7 === 0;

      particle.className = 'sw-particle';
      particle.style.left = `${Math.random() * 100}%`;
      particle.style.setProperty('--size', `${2 + Math.random() * 3}px`);
      particle.style.setProperty('--duration', `${16 + Math.random() * 12}s`);
      particle.style.setProperty('--delay', `${-Math.random() * 25}s`);
      particle.style.setProperty('--sway', `${-24 + Math.random() * 48}px`);
      particle.style.setProperty(
        '--particle-color',
        isMaroon ? 'var(--maroon)' : 'var(--green)'
      );
      particle.style.color = isMaroon ? 'var(--maroon)' : 'var(--green)';
      layer.appendChild(particle);
    }
  }, []);

  return (
    <div className="stepway-background" aria-hidden="true">
      <div className="sw-blob sw-sage" />
      <div className="sw-blob sw-center" />
      <div className="sw-blob sw-whisper" />
      <div className="sw-blob sw-blush" />
      <div className="sw-glow" />

      <svg className="sw-stairs" viewBox="0 0 440 230" fill="none">
        <path
          d="M35 190H145V155H205V120H265V85H325V50H385"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <svg className="sw-arrow sw-arrow-one" viewBox="0 0 210 34" fill="none">
        <path
          d="M2 17H190M174 2L202 17L174 32"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <svg className="sw-arrow sw-arrow-two" viewBox="0 0 210 34" fill="none">
        <path
          d="M2 17H190M174 2L202 17L174 32"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div ref={particlesRef} className="sw-particles" />
      <div className="sw-sheen sw-sheen-one" />
      <div className="sw-sheen sw-sheen-two" />
      <div className="sw-grain" />
    </div>
  );
}
